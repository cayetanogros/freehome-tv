# Make your own version

1. Fork or clone this repository and run `npm install`. You need Node.js 18 or later and Python 3.9 or later.
2. Edit `brand.json`:

| Field | What it is |
| --- | --- |
| `name` | Name shown on the TV and in Studio |
| `id` | LG app ID, such as `org.example.home`. Lowercase, at least three parts. Do not change it after installing |
| `samsungPackage` | Samsung package ID: exactly 10 letters or digits |
| `vendor`, `version` | Your name and a version such as `1.0.0` |
| `accent` | Selection color in the app and main color of Studio, such as `#33cc99`. Empty keeps the defaults |
| `studio` | Address of your panel, such as `https://tv.example.org`. Empty lets each person type it on the TV |
| `media` | Public folder with the included backgrounds, used by the Studio preview |
| `weather` | `null`, or a default city: `{"name": "Paris", "lat": 48.85, "lon": 2.35}` |

3. For your own logo, replace `brand/logo.png` (wide) and `brand/icon.png`, both with a transparent background, and run `python3 tools/build_logo.py`. It needs Google Chrome.
4. Run `npm run build`. The LG app, the Home button helper, the unsigned Samsung app and Studio appear in `build/`.

To change the included backgrounds, edit `app/catalog.json` and the files in `app/media/`, `app/previews/` and `studio/public/assets/`.

Keep the `LICENSE` and `THIRD_PARTY.md` files with your version.
