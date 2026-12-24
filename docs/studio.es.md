# Studio, el panel web opcional

Con Studio subes vídeos y fotos, eliges fondos y diseñas el salvapantallas desde el ordenador o el móvil. Las teles funcionan sin él.

## Qué necesitas

- Un dominio o subdominio propio con **HTTPS**. Studio tiene que estar en la raíz, no en una subcarpeta.
- PHP 8.1 o posterior con PDO MySQL, en Apache o LiteSpeed. Basta un alojamiento compartido normal con cPanel. En Nginx, bloquea el acceso a `core.php`, `manage.php`, `upload.php` y `seed.php`, y a los archivos PHP de `media/`.
- Una base de datos MySQL o MariaDB vacía, con su usuario y contraseña.

## Instalación

1. Descarga `studio-1.0.0.zip` desde [Releases](https://github.com/cayetanogros/freehome-tv/releases) y extráelo en la carpeta pública de tu subdominio.
2. Abre la dirección en el navegador. Aparece el instalador.
3. Rellena tu correo, una contraseña para el panel y los datos de la base.
4. Para el **código de instalación**, abre `.freehome-studio/install-code.txt` con el administrador de archivos. La carpeta está junto a la pública, no dentro. El código demuestra que el servidor es tuyo.
5. Pulsa **Instalar**.

Hazlo justo después de subir los archivos. La contraseña de la base se guarda en `.freehome-studio/connection.php`, fuera de la carpeta pública.

## Vincular una tele

1. En Studio, abre **Ajustes** y pulsa **Vincular** junto a LG o Samsung. Aparece un código de 12 cifras, válido cinco minutos.
2. En la tele, abre **Ajustes → Sistema → Vincular Studio** y escribe la dirección de tu panel y el código.

La tele busca cambios cada minuto mientras FreeHome TV está en pantalla. Cada panel guarda una selección para LG y otra para Samsung.

## Enlaces

Puedes añadir enlaces HTTPS directos a archivos MP4, WebM, JPG, PNG o WebP de cualquier servidor público. Los de YouTube se rechazan porque pueden mostrar anuncios.

## Actualizar

Extrae el ZIP nuevo sobre los archivos anteriores. Tus datos están en la base, en `media/` y en `.freehome-studio`. Haz copia de esas tres cosas.
