<?php
require __DIR__.'/core.php';
require __DIR__.'/manage.php';
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: X-Studio-Key');
if($_SERVER['REQUEST_METHOD']==='OPTIONS')exit;
if($_SERVER['REQUEST_METHOD']==='POST'&&is_file(CONFIG)){
 $code=$_POST['code']??'';
 if(!preg_match('/^[0-9]{12}$/D',$code))fail('Código incorrecto.',403);
 $pdo=db(require CONFIG);
 $pdo->beginTransaction();
 $tv=query($pdo,'SELECT tv FROM gs_pair WHERE digest=? AND expires>UNIX_TIMESTAMP() FOR UPDATE',[hash('sha256',$code)])->fetchColumn();
 if(!$tv||$tv!==($_POST['tv']??''))fail('Código incorrecto o caducado.',403);
 query($pdo,'DELETE FROM gs_pair WHERE tv=?',[$tv]);
 $key=bin2hex(random_bytes(32));
 query($pdo,'REPLACE INTO gs_keys VALUES (?,?)',[$tv,hash('sha256',$key)]);
 $pdo->commit();result(['key'=>$key]);
}
if(!preg_match('/^([a-f0-9]{64})$/D',$_SERVER['HTTP_X_STUDIO_KEY']??'', $m)||!is_file(CONFIG))fail('Acceso restringido.',403);
$pdo=db(require CONFIG);
$pdo->beginTransaction();
$tv=query($pdo,'SELECT tv FROM gs_keys WHERE digest=?',[hash('sha256',$m[1])])->fetchColumn();
if(!$tv)fail('Acceso restringido.',403);
result(['tv'=>$tv,'items'=>catalogItems($pdo),'profiles'=>states($pdo)[$tv]]);
