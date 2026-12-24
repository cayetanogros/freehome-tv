<?php
require __DIR__.'/core.php';
set_exception_handler(function(Throwable $e){fail('No se pudo completar la operación. Revisa la conexión y los permisos del servidor.',500);});
if($_SERVER['REQUEST_METHOD']==='POST'){
 if(!hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CSRF']??''))fail('Recarga la página para continuar.',403);
 if(isset($_SERVER['HTTP_X_UPLOAD'])){
  if(!signedIn())fail('Tu sesión ha caducado. Recarga la página.',401);
  require __DIR__.'/upload.php';receiveUpload();
 }
 if((int)($_SERVER['CONTENT_LENGTH']??0)>64000)fail('Demasiados enlaces.');
 $a=json_decode(file_get_contents('php://input'),true);
 $op=$a['op']??'';
 if($op==='setup')setup($a);
 if($op==='out'){forget();$_SESSION=[];session_destroy();result(['ok'=>true]);}
 if(!is_file(CONFIG))fail('Falta activar el panel.',403);
 $pdo=db(require CONFIG);
 if($op==='login'){
  $ip=hash('sha256',$_SERVER['REMOTE_ADDR']);
  query($pdo,'INSERT INTO gs_attempts VALUES (?,1,UNIX_TIMESTAMP()) ON DUPLICATE KEY UPDATE n=IF(started<UNIX_TIMESTAMP()-600,1,n+1),started=IF(n=1,UNIX_TIMESTAMP(),started)',[$ip]);
  if(query($pdo,'SELECT n FROM gs_attempts WHERE ip=?',[$ip])->fetchColumn()>10)fail('Demasiados intentos. Espera diez minutos.',429);
  $admin=$pdo->query('SELECT * FROM gs_admin WHERE id=1')->fetch();
  if(!password_verify($a['password']??'',$admin['hash'])||strtolower(trim($a['email']??''))!==$admin['email'])fail('Revisa el correo y la contraseña.',403);
  query($pdo,'DELETE FROM gs_attempts WHERE ip=?',[$ip]);
  if(!empty($a['remember']))remember($pdo);
  login($admin['email']);
 }
 if(!signedIn())fail('Tu sesión ha caducado. Recarga la página.',401);
 $id=(int)($a['id']??0);
 require __DIR__.'/manage.php';
 if($op==='start')startUpload($a);
 manage($pdo,$op,$a,$id);
}
if(!signedIn())resume();
$mode=signedIn()?'library':(is_file(CONFIG)?'login':'setup');
if($mode==='setup')installCode();
?>
<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FreeHome TV Studio</title><link rel="icon" href="assets/marca.png"><link rel="stylesheet" href="style.css?v=1.0.0">
<body data-mode="<?=$mode?>" data-csrf="<?=$_SESSION['csrf']?>">
<?php if($mode!=='library'): ?>
<main class="auth"><section><div class="brand"><img src="assets/freehome.png" alt="FreeHome TV"><span>Studio</span></div>
<form id="auth" method="post" action="/"><h1><?=$mode==='login'?'Iniciar sesión':'Instalar Studio'?></h1>
<label>Correo electrónico<input name="email" type="email" required autocomplete="username"></label>
<label>Contraseña del panel<input type="password" name="password" autocomplete="<?=$mode==='login'?'current-password':'new-password'?>" minlength="12" required></label>
<?php if($mode==='login'): ?>
<label class="keep"><input type="checkbox" name="remember" value="1">Recordarme en este navegador</label>
<?php else: ?>
<label>Repetir contraseña<input name="confirm" type="password" required autocomplete="new-password"></label>
<h2>Base de datos MySQL o MariaDB</h2>
<label>Servidor<input name="host" value="localhost" required maxlength="190" autocapitalize="none" spellcheck="false"></label>
<label>Nombre de la base de datos<input name="database" required maxlength="64" autocapitalize="none" spellcheck="false"></label>
<label>Usuario<input name="user" required maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
<label>Contraseña de la base de datos<input name="secret" type="password" autocomplete="off"></label>
<h2>Código de instalación</h2>
<label>Código<input name="code" required maxlength="19" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></label>
<small>Está en el archivo install-code.txt, dentro de la carpeta .freehome-studio de tu servidor, junto a la carpeta pública de la web.</small>
<?php endif; ?>
<p role="alert"></p><button disabled class="gold"><?=$mode==='login'?'Entrar':'Instalar'?></button></form>
</section><div class="photo"></div></main>
<?php else: ?>
<div class="mast"><div class="brand"><img src="assets/freehome.png" alt="FreeHome TV"><span>Studio</span></div>
<div id="pages"><button data-page="design">Personalización</button><button data-page="library">Biblioteca</button><button data-page="account">Ajustes</button></div><small>Studio</small><button id="leave" aria-label="Cerrar sesión" title="Cerrar sesión"></button></div>
<main id="design" class="shell"></main>
<main id="account" class="shell" hidden><h1>Ajustes</h1><p><?=htmlspecialchars($_SESSION['email'])?></p><div id="devices"></div></main>
<main id="library" class="workspace shell" hidden><div hidden id="shade"></div><header><button id="menu" aria-label="Abrir menú"></button><h1 id="heading">Biblioteca</h1>
<div class="search"><span id="glass"></span><input id="query" type="search" placeholder="Buscar contenido" aria-label="Buscar contenido"></div>
<button id="add" class="gold"><span>＋</span> Añadir<span class="optional"> contenido</span></button></header>

<div id="side">
<div class="filterrow"><strong>Tipo</strong><nav id="views" aria-label="Tipo de contenido"></nav><button id="onlyFav"></button></div>
<div class="filterrow"><strong>Categorías</strong><nav id="categories" aria-label="Categorías"></nav><button id="manage">Editar categorías</button></div>
</div>
<div class="toolbar"><h2 id="count"></h2><button id="pick" aria-pressed="false">Seleccionar varios</button><button id="badges"></button><select aria-label="Ordenar" id="sort"><option value="curated">Recomendados</option><option value="recent">Más recientes</option><option value="name">Nombre</option><option value="category">Categoría</option></select>
<button id="grid" title="Cuadrícula" aria-label="Cuadrícula"></button><button id="rows" title="Lista" aria-label="Lista"></button></div>
<div id="tiles"></div><div id="bulk" hidden></div></main>
<dialog id="modal"></dialog><div id="tray" role="region" aria-label="Subidas" hidden></div><div id="dropHint"><b>Suelta para añadir</b></div><div id="toast" role="status" hidden></div>
<?php endif; ?>
<script src="lang-en.js?v=1.0.0"></script><script src="i18n.js?v=1.0.0"></script><script src="app.js?v=1.0.0"></script></body></html>
