<?php
// Files arrive in chunks, so the PHP upload_max_filesize limit does not apply.
const CHUNK_MAX=4194304;
const VIDEO_MAX=1073741824;
const IMAGE_MAX=41943040;
const THUMB_MAX=409600;
const MEDIA_DIR=__DIR__.'/media';
function uploadPath(string $id):string{
 if(!preg_match('/^[a-f0-9]{32}$/D',$id))fail('Subida desconocida.',404);
 return PRIVATE_DIR.'/uploads/'.$id;
}
function dropUpload(string $path):void{foreach(['.part','.json','.thumb'] as $ext)if(is_file($path.$ext))unlink($path.$ext);}
function uploadMeta(string $path):array{
 if(!is_file($path.'.json')||!is_file($path.'.part'))fail('La subida ha caducado. Vuelve a añadir el archivo.',404);
 return json_decode(file_get_contents($path.'.json'),true);
}
function startUpload(array $a):never{
 $ext=strtolower(pathinfo(field($a['name']??'',255),PATHINFO_EXTENSION));$size=$a['size']??0;
 $video=in_array($ext,['mp4','m4v','webm'],true);
 if(!$video&&!in_array($ext,['jpg','jpeg','png','webp'],true))fail('Formato no compatible. Usa MP4, WebM, JPG, PNG o WebP.');
 if(!is_int($size)||$size<1)fail('El archivo está vacío.');
 if($size>($video?VIDEO_MAX:IMAGE_MAX))fail($video?'El vídeo supera 1 GB.':'La imagen supera 40 MB.');
 $dir=PRIVATE_DIR.'/uploads';
 if(!is_dir($dir)&&!@mkdir($dir,0700,true)&&!is_dir($dir))fail('El servidor no permite guardar archivos.',500);
 foreach(glob($dir.'/*.json') as $old)if(filemtime($old)<time()-86400)dropUpload(substr($old,0,-5));
 $free=@disk_free_space($dir);
 if($free!==false&&$free<$size+52428800)fail('No queda espacio en el servidor.',507);
 $id=bin2hex(random_bytes(16));
 if(file_put_contents($dir.'/'.$id.'.json',json_encode(['size'=>$size]))===false||!touch($dir.'/'.$id.'.part'))fail('No se pudo iniciar la subida.',500);
 result(['upload'=>$id]);
}
function receiveUpload():never{
 $path=uploadPath($_SERVER['HTTP_X_UPLOAD']);$meta=uploadMeta($path);
 $thumb=isset($_SERVER['HTTP_X_THUMB']);
 $expected=(int)($_SERVER['CONTENT_LENGTH']??0);$max=$thumb?THUMB_MAX:CHUNK_MAX;
 if($expected<1||$expected>$max)fail('Fragmento incorrecto.',413);
 $data=file_get_contents('php://input',false,null,0,$max+1);
 if(strlen($data)!==$expected)fail('Se interrumpió el envío.');
 if($thumb){
  if(file_put_contents($path.'.thumb',$data)!==$expected)fail('No queda espacio en el servidor.',507);
  result(['ok'=>true]);
 }
 $f=fopen($path.'.part','c+b');flock($f,LOCK_EX);
 $have=fstat($f)['size'];
 // A retried chunk may already be stored. The client continues from this offset.
 if((int)($_SERVER['HTTP_X_OFFSET']??-1)!==$have)result(['offset'=>$have]);
 if($have+$expected>$meta['size'])fail('El archivo no coincide con el tamaño anunciado.');
 fseek($f,$have);
 if(@fwrite($f,$data)!==$expected||!@fflush($f)){ftruncate($f,$have);fail('No queda espacio en el servidor.',507);}
 result(['offset'=>$have+$expected]);
}
// Trust the content, not the name or the type sent by the browser.
function sniffMedia(string $file):?string{
 $head=file_get_contents($file,false,null,0,16);
 if(substr($head,4,4)==='ftyp')return in_array(substr($head,8,4),['qt  ','heic','heix','hevc','mif1','msf1','avif','avis'],true)?null:'mp4';
 if(str_starts_with($head,"\x1A\x45\xDF\xA3"))return 'webm';
 $info=@getimagesize($file);
 if(!$info||$info[0]*$info[1]>60000000)return null;
 return [IMAGETYPE_JPEG=>'jpg',IMAGETYPE_PNG=>'png',IMAGETYPE_WEBP=>'webp'][$info[2]]??null;
}
function mediaFile(string $url):?string{
 if(!preg_match('~/media/([a-f0-9]{32}\.(?:mp4|webm|jpg|png|webp))$~D',$url,$m)||parse_url($url,PHP_URL_HOST)!==parse_url('//'.$_SERVER['HTTP_HOST'],PHP_URL_HOST))return null;
 return is_file(MEDIA_DIR.'/'.$m[1])?MEDIA_DIR.'/'.$m[1]:null;
}
function miniOf(string $file):string{return preg_replace('/\.[a-z0-9]+$/D','-mini.jpg',$file);}
function deleteMedia(string $file):void{foreach([$file,miniOf($file)] as $f)if(is_file($f))unlink($f);}
// Returns [media id, already present].
function finishUpload(PDO $pdo,array $a):array{
 global $dev;
 $path=uploadPath($a['upload']??'');$meta=uploadMeta($path);
 clearstatcache();
 if(filesize($path.'.part')!==$meta['size'])fail('El archivo no llegó completo. Vuelve a intentarlo.');
 $ext=sniffMedia($path.'.part');
 if(!$ext){dropUpload($path);fail('El contenido no es un MP4, WebM, JPG, PNG o WebP válido.');}
 if(!preg_match('/^[a-z0-9.-]+(:\d+)?$/iD',$_SERVER['HTTP_HOST']))fail('Servidor no reconocido.');
 $cat=category($pdo,$a['category']??'');
 $name=field($a['name']??'',100);$credit=mb_substr(trim($a['credit']??''),0,100);
 $base=substr(hash_file('sha256',$path.'.part'),0,32);
 $url=($dev?'http':'https').'://'.$_SERVER['HTTP_HOST'].'/media/'.$base.'.'.$ext;
 $known=query($pdo,'SELECT id FROM gs_media WHERE digest=?',[hash('sha256',$url)])->fetchColumn();
 $file=MEDIA_DIR.'/'.$base.'.'.$ext;
 if($known&&is_file($file)){dropUpload($path);return [(int)$known,true];}
 if(!is_dir(MEDIA_DIR)&&!@mkdir(MEDIA_DIR,0755))fail('El servidor no permite guardar archivos.',500);
 chmod(MEDIA_DIR,0755);
 if(!rename($path.'.part',$file))fail('No se pudo guardar el archivo.',500);
 chmod($file,0644);
 $mini=@getimagesize($path.'.thumb');
 if($mini&&$mini[2]===IMAGETYPE_JPEG&&rename($path.'.thumb',miniOf($file)))chmod(miniOf($file),0644);
 dropUpload($path);
 if($known)return [(int)$known,true];
 try{query($pdo,'INSERT INTO gs_media (name,category,url,digest,size,credit) VALUES (?,?,?,?,?,?)',[$name,$cat,$url,hash('sha256',$url),$meta['size'],$credit]);}
 catch(PDOException $e){deleteMedia($file);throw $e;}
 return [(int)$pdo->lastInsertId(),false];
}
