# Instalar en LG

Necesitas un ordenador en la misma red que la tele y [Node.js](https://nodejs.org) 18 o posterior. La tele no se rootea.

## 1. Prepara la tele

1. Crea una cuenta gratuita en [webostv.developer.lge.com](https://webostv.developer.lge.com).
2. En la tele, instala **Developer Mode** desde la tienda de LG, ábrela e inicia sesión.
3. Activa **Dev Mode Status**. La tele se reinicia.
4. Abre otra vez Developer Mode y activa **Key Server**. Apunta la dirección IP y la passphrase que aparecen.

## 2. Conecta el ordenador

```sh
npm install -g @webos-tools/cli
ares-setup-device --add tv -i "host=IP_DE_LA_TELE" -i "port=9922" -i "username=prisoner"
ares-novacom -d tv --getkey
```

El último comando pide la passphrase.

## 3. Instala la app

Descarga `com.freehome.tv_1.0.0_all.ipk` desde [Releases](https://github.com/cayetanogros/freehome-tv/releases).

```sh
ares-install -d tv com.freehome.tv_1.0.0_all.ipk
ares-launch -d tv com.freehome.tv
```

Se abre FreeHome TV. Para actualizar, instala el paquete nuevo encima. Si desinstalas, pierdes los ajustes.

## 4. Haz que el botón Inicio la abra (opcional)

De serie, el botón Inicio sigue abriendo el menú de LG. El Helper lo cambia y además abre FreeHome TV al encender la tele.

```sh
ares-install -d tv home-button-helper_0.11.18_arm.ipk
ares-launch -d tv com.local.nativehome -p '{"nativeHomeStart":true}'
```

La tele pide permiso la primera vez. Acéptalo con el mando.

- **Una pulsación** abre tus favoritos.
- **Tres pulsaciones rápidas** abren el menú original de LG. El Helper vuelve a arrancar solo a los pocos segundos.
- Si el botón deja de funcionar, repite la línea de `ares-launch`.
- Para quitarlo: `ares-install -d tv --remove com.local.nativehome`

El Helper es experimental y depende de cómo se comporte el software de LG. Conserva el identificador del proyecto del que procede, Clean Your TV, así que no uses los dos en la misma tele.

## 5. Mantén la sesión activa

La sesión de Developer Mode de LG caduca y, cuando ocurre, se eliminan las apps de desarrollo. FreeHome TV comprueba el tiempo restante y la renueva sola. Está en **Ajustes → Sistema → Sesión de LG**. La tele tiene que conectarse a Internet de vez en cuando, y LG puede cambiar este servicio.

## El tiempo

Elige tu ciudad en **Ajustes → Pantalla de inicio → Ciudad del tiempo** y actívalo en **Hora, fecha y tiempo**.
