<?php
require_once __DIR__.'/upload.php';
function mediaLink($v){
 $u=field($v,4096);
 if(!filter_var($u,FILTER_VALIDATE_URL)||!str_starts_with($u,'https://')||parse_url($u,PHP_URL_USER)!==null||str_contains($u,'\\'))fail('Usa un enlace HTTPS directo sin credenciales.');
 if(preg_match('~(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$~i',rtrim(parse_url($u,PHP_URL_HOST),'.')))fail('YouTube puede mostrar anuncios. Usa el enlace HTTPS directo al archivo de vídeo.');
 return $u;
}
function category($pdo,$name){
 $name=field($name,50);
 query($pdo,'INSERT INTO gs_categories(name) VALUES (?) ON DUPLICATE KEY UPDATE id=id',[$name]);
 return query($pdo,'SELECT name FROM gs_categories WHERE name=?',[$name])->fetchColumn();
}
function catalogItems($pdo){
 $items=$pdo->query('SELECT id,name,category,url,poster,size,credit,star FROM gs_media ORDER BY id DESC')->fetchAll(PDO::FETCH_ASSOC);
 $types=[];
 try{$types=$pdo->query('SELECT media_id,kind FROM gs_media_kind')->fetchAll(PDO::FETCH_KEY_PAIR);}
 catch(PDOException $e){if($e->getCode()!=='42S02')throw $e;}
 foreach($items as &$item){
  $item['kind']=$types[$item['id']]??'auto';
  $item['type']=$item['kind']==='auto'?(preg_match('~\.(jpe?g|png|webp)$~i',parse_url($item['url'],PHP_URL_PATH)??'')?'image':'video'):$item['kind'];
  $file=mediaFile($item['url']);
  $item['uploaded']=$file!==null;
  if($file&&is_file(miniOf($file)))$item['thumb']=miniOf($item['url']);
 }
 return $items;
}
function states($pdo){
 $out=['LG'=>[], 'Samsung'=>[]];
 foreach($pdo->query('SELECT * FROM gs_profiles') as $r)$out[$r['tv']][$r['slot']]=json_decode($r['settings'],true);
 return $out;
}
function manage($pdo,$op,$a,$id){
 $pdo->exec("CREATE TABLE IF NOT EXISTS gs_categories(id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(50) UNIQUE NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
 $pdo->exec("CREATE TABLE IF NOT EXISTS gs_profiles(tv VARCHAR(10),slot VARCHAR(8),settings TEXT,PRIMARY KEY(tv,slot)) ENGINE=InnoDB");
 $pdo->exec("CREATE TABLE IF NOT EXISTS gs_keys(tv VARCHAR(10) PRIMARY KEY, digest CHAR(64) UNIQUE) ENGINE=InnoDB");
 $pdo->exec("CREATE TABLE IF NOT EXISTS gs_pair(tv VARCHAR(10) PRIMARY KEY,digest CHAR(64) UNIQUE,expires BIGINT) ENGINE=InnoDB");
 $pdo->exec("CREATE TABLE IF NOT EXISTS gs_link(id TINYINT PRIMARY KEY,linked TINYINT) ENGINE=InnoDB");
 $pdo->exec("INSERT IGNORE INTO gs_link VALUES (1,0)");
 $pdo->exec("CREATE TABLE IF NOT EXISTS gs_media_kind(media_id INT PRIMARY KEY,kind VARCHAR(8) NOT NULL) ENGINE=InnoDB");
 $pdo->beginTransaction();
 $pdo->query('SELECT id FROM gs_admin WHERE id=1 FOR UPDATE')->fetch();
 $pdo->exec('INSERT IGNORE INTO gs_categories(name) SELECT category FROM gs_media GROUP BY category ORDER BY MIN(id)');
 $linked=(bool)$pdo->query('SELECT linked FROM gs_link WHERE id=1')->fetchColumn();
 $extra=[];$trash=[];
 $ids=array_values(array_unique(array_map('intval',is_array($a['ids']??null)?$a['ids']:[$id])));
 $marks=implode(',',array_fill(0,max(1,count($ids)),'?'));
 if(!$ids||count($ids)>1000)fail('Revisa la selección.');
 switch($op){
 case 'list':break;
 case 'link':
  $tv=$a['tv'];
  if(!in_array($tv,['LG','Samsung'],true))fail('Elige el origen.');
  $linked=!empty($a['linked']);
  if($linked){
   $other=$tv==='LG'?'Samsung':'LG';
   $saved=states($pdo);
   foreach(['wall','saver'] as $slot){
    $cfg=$saved[$tv][$slot]??$saved[$other][$slot]??null;
    if(!$cfg)continue;
    $cfg['revision']=bin2hex(random_bytes(12));
    foreach(['LG','Samsung'] as $dest)query($pdo,'REPLACE INTO gs_profiles VALUES (?,?,?)',[$dest,$slot,json_encode($cfg)]);
   }
  }
  query($pdo,'UPDATE gs_link SET linked=? WHERE id=1',[(int)$linked]);break;
 case 'key':
  $tv=$a['tv'];if(!in_array($tv,['LG','Samsung'],true))fail('Elige televisor.');
  $key=(string)random_int(100000000000,999999999999);
  query($pdo,'REPLACE INTO gs_pair VALUES (?,?,UNIX_TIMESTAMP()+300)',[$tv,hash('sha256',$key)]);
  $extra=['key'=>$key];break;
 case 'apply':
  $slot=$a['slot'];$targets=isset($a['scope'])?match($a['scope']){'both'=>['LG','Samsung'],'LG'=>['LG'],'Samsung'=>['Samsung'],default=>[]}:($linked?['LG','Samsung']:$a['targets']);$cfg=$a['cfg'];
  if(!in_array($slot,['wall','saver'],true)||!is_array($targets)||!$targets||array_diff($targets,['LG','Samsung']))fail('Elige destino.');
  $ids=array_values(array_unique(array_map('intval',$cfg['ids'])));
  if(!$ids||array_diff($ids,array_column(catalogItems($pdo),'id')))fail('Revisa la selección.');
  $out=['ids'=>$ids,'revision'=>bin2hex(random_bytes(12))];
  foreach(['interval'=>[-1,30,60,300,600,900,1800,3600],'fit'=>[0,1,2],'color'=>[0,1,2,3],'idle'=>[0,15,30,60,90,120],'height'=>range(0,100),'shade'=>range(0,100),'dim'=>range(0,80),'fade'=>[0.5,1,1.5,2,3],'curve'=>[0,1,2]] as $k=>$allowed){
   if(!in_array($cfg[$k],$allowed,true))fail('Revisa los ajustes.');
   $out[$k]=$cfg[$k];
  }
  $out['imageSeconds']=$cfg['imageSeconds']??15;
  if(!in_array($out['imageSeconds'],[5,10,15,20,30,60,120,300,600],true))fail('Revisa la duración de las imágenes.');
  foreach(['shuffle','clock','date','weather'] as $k)$out[$k]=!empty($cfg[$k]);
  foreach($targets as $tv)query($pdo,'REPLACE INTO gs_profiles VALUES (?,?,?)',[$tv,$slot,json_encode($out)]);
  break;
 case 'category':
  $name=field($a['name'],50);
  if(query($pdo,'SELECT id FROM gs_categories WHERE name=? AND id<>?',[$name,$id])->fetchColumn())fail('La categoría ya existe.');
  if(!$id){category($pdo,$name);break;}
 case 'drop':
  $old=query($pdo,'SELECT name FROM gs_categories WHERE id=?',[$id])->fetchColumn();
  if(!$old)fail('Categoría inexistente.');
  if($op==='drop'){
   $name=query($pdo,'SELECT name FROM gs_categories WHERE id=? AND id<>?',[(int)$a['destination'],$id])->fetchColumn();
   if(!$name&&query($pdo,'SELECT COUNT(*) FROM gs_media WHERE category=?',[$old])->fetchColumn())fail('Crea otra categoría para mover el contenido.');
   query($pdo,'DELETE FROM gs_categories WHERE id=?',[$id]);
  }else query($pdo,'UPDATE gs_categories SET name=? WHERE id=?',[$name,$id]);
  query($pdo,'UPDATE gs_media SET category=? WHERE category=?',[$name,$old]);break;
 case 'star':query($pdo,'UPDATE gs_media SET star=1-star WHERE id=?',[$id]);break;
 case 'stars':query($pdo,"UPDATE gs_media SET star=? WHERE id IN ($marks)",[(int)!empty($a['star']),...$ids]);break;
 case 'move':
  $name=category($pdo,$a['category']??'');
  query($pdo,"UPDATE gs_media SET category=? WHERE id IN ($marks)",[$name,...$ids]);break;
 case 'upload':
  [$mid,$known]=finishUpload($pdo,$a);
  $extra=['id'=>$mid,'known'=>$known];break;
 case 'remove':
  foreach(states($pdo) as $tv=>$slots)foreach($slots as $slot=>$cfg){
   if(!array_intersect($cfg['ids'],$ids))continue;
   $cfg['ids']=array_values(array_diff($cfg['ids'],$ids));
   $cfg['revision']=bin2hex(random_bytes(12));
   query($pdo,'UPDATE gs_profiles SET settings=? WHERE tv=? AND slot=?',[json_encode($cfg),$tv,$slot]);
  }
  foreach(query($pdo,"SELECT url FROM gs_media WHERE id IN ($marks)",$ids)->fetchAll(PDO::FETCH_COLUMN) as $url)if($file=mediaFile($url))$trash[]=$file;
  query($pdo,"DELETE FROM gs_media_kind WHERE media_id IN ($marks)",$ids);
  query($pdo,"DELETE FROM gs_media WHERE id IN ($marks)",$ids);break;
 case 'edit':
 case 'add':
  $cat=category($pdo,$a['category']);
  $urls=array_unique(array_filter(array_map('trim',explode("\n",$a['urls']))));
  if(!count($urls)||count($urls)>($op==='edit'?1:50))fail('Revisa el número de enlaces.');
  $kind=$a['kind']??'auto';
  if(!in_array($kind,['auto','image','video'],true))fail('Tipo incorrecto.');
  $kinds=$a['kinds']??array_fill(0,count($urls),$kind);
  if(!is_array($kinds)||count($kinds)!==count($urls))fail('Revisa los tipos de contenido.');
  $current=$op==='edit'?query($pdo,'SELECT url FROM gs_media WHERE id=?',[$id])->fetchColumn():null;
  if($current&&mediaFile($current))$urls=[$current];
  foreach(array_values($urls) as $index=>$url){
   $kind=$kinds[$index]??'';
   if(!in_array($kind,['auto','image','video'],true))fail('Tipo incorrecto.');
   if($url!==$current)$url=mediaLink($url);
   $name=count($urls)===1&&trim($a['name']??'')?field($a['name'],100):(mb_substr(rawurldecode(pathinfo(parse_url($url,PHP_URL_PATH)?:'Vídeo',PATHINFO_FILENAME)),0,100)?:'Vídeo');
   $args=[$name,$cat,$url,hash('sha256',$url),mb_substr(trim($a['credit']??''),0,100)];
   try{
    if($op==='edit')query($pdo,'UPDATE gs_media SET poster=IF(digest=? AND ?<>\'image\',poster,NULL),size=IF(digest=?,size,0),name=?,category=?,url=?,digest=?,credit=? WHERE id=?',[$args[3],$kind,$args[3],...$args,$id]);
    else query($pdo,'INSERT INTO gs_media (name,category,url,digest,credit) VALUES (?,?,?,?,?)',$args);
    $mid=$op==='edit'?$id:(int)$pdo->lastInsertId();
    if($kind==='auto')query($pdo,'DELETE FROM gs_media_kind WHERE media_id=?',[$mid]);
    else query($pdo,'REPLACE INTO gs_media_kind VALUES (?,?)',[$mid,$kind]);
   }catch(PDOException $e){if($e->getCode()==='23000')fail('El enlace ya existe. No se guardaron cambios.');throw $e;}
  }break;
 default:fail('Acción desconocida.');
 }
 $result=['linked'=>$linked,'items'=>catalogItems($pdo),'categories'=>$pdo->query('SELECT * FROM gs_categories ORDER BY id')->fetchAll(PDO::FETCH_ASSOC),'profiles'=>states($pdo)];
 $pdo->commit();
 array_map('deleteMedia',$trash);
 result($result+$extra);
}
