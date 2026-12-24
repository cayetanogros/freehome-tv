# Studio, the optional web panel

Studio lets you upload videos and photos, choose backgrounds and design the screensaver from a computer or phone. The TVs work without it.

## What you need

- Your own domain or subdomain with **HTTPS**. Studio must be at its root, not in a subfolder.
- PHP 8.1 or later with PDO MySQL, on Apache or LiteSpeed. Ordinary shared hosting with cPanel is enough. On Nginx, block access to `core.php`, `manage.php`, `upload.php` and `seed.php`, and to PHP files in `media/`.
- An empty MySQL or MariaDB database, with its user and password.

## Install

1. Download `studio-1.0.0.zip` from [Releases](https://github.com/cayetanogros/freehome-tv/releases) and extract it in the public folder of your subdomain.
2. Open the address in a browser. The installer appears.
3. Fill in your email, a password for the panel and the database details.
4. For the **installation code**, open `.freehome-studio/install-code.txt` with your file manager. The folder is next to the public folder, not inside it. The code proves that the server is yours.
5. Press **Install**.

Do this right after uploading the files. The database password is stored in `.freehome-studio/connection.php`, outside the public folder.

## Pair a TV

1. In Studio, open **Settings** and press **Pair** next to LG or Samsung. A 12-digit code appears, valid for five minutes.
2. On the TV, open **Settings → System → Pair with Studio** and type the address of your panel and the code.

The TV checks for changes every minute while FreeHome TV is on screen. Each panel holds one LG and one Samsung selection.

## Links

You can add direct HTTPS links to MP4, WebM, JPG, PNG or WebP files on any public server. YouTube links are refused because they can show ads.

## Update

Extract the new ZIP over the old files. Your data lives in the database, in `media/` and in `.freehome-studio`. Back up those three.
