<?php
declare(strict_types=1);
ini_set('display_errors','0');
umask(0077);
define('PRIVATE_DIR',__DIR__.'/../.freehome-studio'.(in_array(PHP_SAPI,['cli-server','cli'],true)?'-test':''));
define('CONFIG',PRIVATE_DIR.'/connection.php');
$dev=in_array(PHP_SAPI,['cli-server','cli'],true) && getenv('STUDIO_TEST')==='1';
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' https: blob:; media-src 'self' https: blob:; object-src 'none'; style-src 'self' 'unsafe-inline'");
ini_set('session.use_strict_mode','1');
session_name($dev?'studio_test':'__Host-studio');
session_set_cookie_params(['secure'=>!$dev,'httponly'=>true,'samesite'=>'Lax','path'=>'/']);
session_start();
$_SESSION['csrf']??=bin2hex(random_bytes(24));
function result(array $body,int $status=200):never{
 http_response_code($status);header('Content-Type: application/json; charset=utf-8');
 echo json_encode($body,JSON_UNESCAPED_UNICODE);exit;
}
function fail(string $error,int $status=400):never{result(['error'=>$error],$status);}
// $c is the array saved in connection.php by the installer.
function db(array $c):PDO{
 return new PDO('mysql:host='.$c['host'].';port='.$c['port'].';dbname='.$c['name'].';charset=utf8mb4',$c['user'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
}
function query(PDO $pdo,string $sql,array $args=[]):PDOStatement{
 $stmt=$pdo->prepare($sql);$stmt->execute($args);return $stmt;
}
function signedIn():bool{return isset($_SESSION['email']) && time()<($_SESSION['until']??0);}
function openSession(string $email):void{
 session_regenerate_id(true);
 $_SESSION=['csrf'=>bin2hex(random_bytes(24)),'email'=>$email,'until'=>time()+8*3600];
}
function login(string $email):never{openSession($email);result(['ok'=>true]);}
// "Recordarme": the browser keeps a random token, the database only its hash.
const REMEMBER_FOR=180*86400;
define('REMEMBER',$dev?'studio_remember':'__Host-studio-remember');
function rememberCookie(string $token,int $expires):void{
 global $dev;
 setcookie(REMEMBER,$token,['expires'=>$expires,'secure'=>!$dev,'httponly'=>true,'samesite'=>'Lax','path'=>'/']);
}
function rememberDigest():?string{
 $token=$_COOKIE[REMEMBER]??'';
 return is_string($token)&&preg_match('/^[a-f0-9]{64}$/D',$token)?hash('sha256',$token):null;
}
function remember(PDO $pdo):void{
 $pdo->exec('CREATE TABLE IF NOT EXISTS gs_remember(digest CHAR(64) PRIMARY KEY,expires BIGINT NOT NULL) ENGINE=InnoDB');
 query($pdo,'DELETE FROM gs_remember WHERE expires<=? OR digest=?',[time(),rememberDigest()??'']);
 $token=bin2hex(random_bytes(32));$expires=time()+REMEMBER_FOR;
 query($pdo,'INSERT INTO gs_remember VALUES (?,?)',[hash('sha256',$token),$expires]);
 rememberCookie($token,$expires);
}
function resume():void{
 $digest=rememberDigest();
 if(!$digest||!is_file(CONFIG))return;
 // Any failure here falls back to the normal login form.
 try{
  $pdo=db(require CONFIG);
  $email=query($pdo,'SELECT a.email FROM gs_remember r JOIN gs_admin a ON a.id=1 WHERE r.digest=? AND r.expires>?',[$digest,time()])->fetchColumn();
  if(!$email){rememberCookie('',1);return;}
  $expires=time()+REMEMBER_FOR;
  query($pdo,'UPDATE gs_remember SET expires=? WHERE digest=?',[$expires,$digest]);
 }catch(Throwable){return;}
 rememberCookie($_COOKIE[REMEMBER],$expires);
 openSession($email);
}
function forget():void{
 $digest=rememberDigest();
 if(!$digest)return;
 if(is_file(CONFIG))query(db(require CONFIG),'DELETE FROM gs_remember WHERE digest=?',[$digest]);
 rememberCookie('',1);
}
function field($v,int $max):string{
 if(!is_string($v)||!trim($v)||mb_strlen(trim($v))>$max)fail('Revisa los campos obligatorios y su longitud.');
 return trim($v);
}
function seedItems(string $lang):array{
 $items=json_decode(explode("\n",file_get_contents(__DIR__.'/seed.php'),2)[1],true,flags:JSON_THROW_ON_ERROR);
 foreach($items as &$v){$v['name']=$v['name'][$lang];$v['category']=$v['category'][$lang];}
 return $items;
}
// Proves that whoever installs the panel can read files on this server.
function installCode():string{
 $file=PRIVATE_DIR.'/install-code.txt';
 if(!is_dir(PRIVATE_DIR)&&!@mkdir(PRIVATE_DIR,0700)&&!is_dir(PRIVATE_DIR))fail('El servidor debe permitir crear la carpeta .freehome-studio fuera de la raíz web.',500);
 if(!is_file($file)){
  $f=@fopen($file,'x');
  if($f){fwrite($f,strtoupper(implode('-',str_split(bin2hex(random_bytes(8)),4)))."\n");fclose($f);}
 }
 $code=trim((string)@file_get_contents($file));
 if(strlen($code)!==19)fail('No se pudo crear el código de instalación.',500);
 return $code;
}
function setup(array $a):never{
 if(is_file(CONFIG))fail('La cuenta ya está creada.',409);
 if(!hash_equals(installCode(),strtoupper(trim((string)($a['code']??'')))))fail('El código de instalación no coincide.',403);
 $email=strtolower(field($a['email']??'',190));$pw=$a['password']??'';
 if(!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($pw)<12||strlen($pw)>72)fail('Introduce un correo válido y una contraseña de 12 a 72 bytes.');
 if($pw!==($a['confirm']??''))fail('Las contraseñas del panel no coinciden.');
 $server=field($a['host']??'',190);
 if(!preg_match('/^([a-z0-9._-]+)(?::(\d{1,5}))?$/iD',$server,$m))fail('Revisa el servidor de la base de datos.');
 $connection=['host'=>$m[1],'port'=>(int)($m[2]??3306),'name'=>field($a['database']??'',64),'user'=>field($a['user']??'',80),'password'=>(string)($a['secret']??'')];
 if(!preg_match('/^[a-z0-9_$-]+$/iD',$connection['name']))fail('Revisa el nombre de la base de datos.');
 if($connection['password']===$pw)fail('Usa contraseñas diferentes para la base de datos y el panel.');
 $lock=fopen(PRIVATE_DIR.'/setup.lock','c');flock($lock,LOCK_EX);clearstatcache();
 if(is_file(CONFIG))fail('El panel ya está activo.',409);
 try{$pdo=db($connection);}catch(Throwable){fail('No se pudo conectar con la base de datos. Revisa el servidor, el nombre, el usuario y la contraseña.');}
 $pdo->exec("CREATE TABLE IF NOT EXISTS gs_admin(id TINYINT PRIMARY KEY,email VARCHAR(190) NOT NULL,hash VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
 $pdo->exec("CREATE TABLE IF NOT EXISTS gs_media(id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(100),category VARCHAR(50),url TEXT NOT NULL,digest CHAR(64) UNIQUE,poster VARCHAR(80),size BIGINT DEFAULT 0,credit VARCHAR(100),star TINYINT DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
 $pdo->exec("CREATE TABLE IF NOT EXISTS gs_attempts(ip CHAR(64) PRIMARY KEY,n INT,started BIGINT) ENGINE=InnoDB");
 $tmp=PRIVATE_DIR.'/connection.tmp';
 if(!file_put_contents($tmp,"<?php return ".var_export($connection,true).";"))fail('No se pudo guardar la configuración privada.');
 $pdo->beginTransaction();
 if(!$pdo->query("SELECT COUNT(*) FROM gs_admin")->fetchColumn()){
 query($pdo,'INSERT INTO gs_admin VALUES (1,?,?)',[$email,password_hash($pw,PASSWORD_DEFAULT)]);
 foreach(seedItems(($a['lang']??'')==='es'?'es':'en') as $v)query($pdo,'INSERT INTO gs_media (name,category,url,digest,poster,size,credit) VALUES (?,?,?,?,?,?,?)',[$v['name'],$v['category'],$v['url'],hash('sha256',$v['url']),$v['poster'],$v['size'],$v['credit']]);
 }else{fail('La base ya tiene un administrador. No se han sobrescrito sus datos.',409);}
 $pdo->commit();
 if(!rename($tmp,CONFIG))fail('Revisa los permisos del directorio privado.');
 @unlink(PRIVATE_DIR.'/install-code.txt');
 login($email);
}
