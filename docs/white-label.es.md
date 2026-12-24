# Haz tu propia versión

1. Haz un fork o clona este repositorio y ejecuta `npm install`. Necesitas Node.js 18 o posterior y Python 3.9 o posterior.
2. Edita `brand.json`:

| Campo | Qué es |
| --- | --- |
| `name` | Nombre que se ve en la tele y en Studio |
| `id` | Identificador de la app de LG, como `org.example.home`. En minúsculas y con tres partes como mínimo. No lo cambies después de instalar |
| `samsungPackage` | Identificador del paquete de Samsung: exactamente 10 letras o cifras |
| `vendor`, `version` | Tu nombre y una versión como `1.0.0` |
| `accent` | Color de la selección en la app y color principal de Studio, como `#33cc99`. Vacío mantiene los de serie |
| `studio` | Dirección de tu panel, como `https://tv.example.org`. Vacío permite escribirla en la tele |
| `media` | Carpeta pública con los fondos incluidos, para la vista previa de Studio |
| `weather` | `null` o una ciudad inicial: `{"name": "París", "lat": 48.85, "lon": 2.35}` |

3. Para poner tu logo, cambia `brand/logo.png` (alargado) y `brand/icon.png`, los dos con fondo transparente, y ejecuta `python3 tools/build_logo.py`. Necesita Google Chrome.
4. Ejecuta `npm run build`. La app de LG, el Helper del botón Inicio, la app de Samsung sin firmar y Studio aparecen en `build/`.

Para cambiar los fondos incluidos, edita `app/catalog.json` y los archivos de `app/media/`, `app/previews/` y `studio/public/assets/`.

Conserva los archivos `LICENSE` y `THIRD_PARTY.md` en tu versión.
