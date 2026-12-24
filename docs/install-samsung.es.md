# Instalar en Samsung (beta)

Una versión anterior funciona en una tele de 2025 con Tizen 9. La 1.0.0 pasa las pruebas automáticas, pero **todavía no se ha probado en una tele**. Puedes contar cómo te va en [Issues](https://github.com/cayetanogros/freehome-tv/issues).

Samsung solo acepta paquetes firmados para tu propia tele, así que no hay un instalador listo.

1. Instala [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download) con los paquetes **TV Extensions** y **Samsung Certificate Extension**.
2. En la tele, abre **Apps**, escribe `12345` con el mando, activa **Developer mode** e introduce la IP de tu ordenador. Reinicia la tele.
3. En Tizen Studio, abre **Device Manager**, busca la tele y conéctate.
4. En **Certificate Manager**, crea un perfil de certificado **Samsung** para esa tele. Guarda el certificado de autor: hace falta el mismo para actualizar.
5. Descarga y descomprime `FreeHomeTV-1.0.0-samsung-unsigned.zip` desde [Releases](https://github.com/cayetanogros/freehome-tv/releases).
6. Empaquétalo e instálalo. `tizen` está en la carpeta `tools/ide/bin` de Tizen Studio.

```sh
tizen package -t wgt -s TU_PERFIL -- carpeta-FreeHomeTV -o salida
tizen install -n FreeHomeTV.wgt -t NOMBRE_DE_TU_TELE -- salida
```

Usa el nombre del archivo `.wgt` que crea el primer comando.

## Diferencias con LG

- El botón Inicio abre el menú de Samsung. Abre FreeHome TV desde la fila de apps.
- Para salir de la app, usa **Ajustes → Sistema → Salir de FreeHome TV**.
- No se puede añadir un fondo desde el móvil, y la renovación de sesión de LG no existe.
