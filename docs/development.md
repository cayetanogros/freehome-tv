# Development notes

| Folder | Contents |
| --- | --- |
| `app/` | The TV interface: plain HTML, CSS and JavaScript, no framework |
| `service/` | LG service that receives a link from a phone on the same private network |
| `renewal-service/` | LG service that renews the Developer Mode session |
| `helper/` | Clean Your TV helper (MIT) and the code added to it for the Home button |
| `samsung/` | Files that differ on Tizen. `build.py` adapts `app/` |
| `studio/public/` | The web panel, PHP and JavaScript |
| `docs/source/` | Source of the pictures, video and music in the documentation |

**Generated files.** `app/brand.js`, `app/library.js`, `studio/public/i18n.js` and `studio/public/seed.php` come from `brand.json`, `app/catalog.json` and `app/i18n.js`. Refresh them with `python3 tools/build.py --sync`.

**Languages.** Texts are written in Spanish in the code and translated by `app/i18n.js` as they reach the page. English is in `app/lang-en.js` and `studio/public/lang-en.js`. `npm test` fails if a text has no translation.

**Video loops.** LG's native loop freezes for over a second on each lap. `app/loop.js`, `app/stream.js` and `app/fragments.js` feed the video through Media Source Extensions instead, and return to the native loop if anything fails. The TV can only play one video at a time, so fades use the first picture of the next video.

**Studio test.** It needs an empty database that can be deleted:

```sh
DB_HOST=127.0.0.1:3306 DB_NAME=test DB_USER=root DB_PASSWORD= node tests/studio.cjs
```

**Documentation media.** `node docs/source/shots.cjs` and `node docs/source/render.cjs en docs/freehome-tv-en.mp4`. The video needs ffmpeg.
