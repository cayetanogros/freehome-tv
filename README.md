<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/logo-dark.png"><img src="docs/img/logo-light.png" width="420" alt="FreeHome TV"></picture></p>

<p align="center"><b>A quiet home screen for LG and Samsung TVs. Your apps, your background, no ads.</b><br>English · <a href="README.es.md">Español</a></p>

<p align="center"><a href="https://cdn.jsdelivr.net/gh/cayetanogros/freehome-tv@main/docs/freehome-tv-en.mp4"><img src="docs/img/video-en.jpg" width="820" alt="Watch the 54-second video"></a><br><a href="https://cdn.jsdelivr.net/gh/cayetanogros/freehome-tv@main/docs/freehome-tv-en.mp4">▶ Watch the video (54 s)</a></p>

## The problem

You press Home because you want to open Netflix. The TV answers with a promotional banner, rows of themes you never open, a wall of apps, suggestions from services you do not have and, on some models, plain advertising.

| Before: LG | After: FreeHome TV |
| --- | --- |
| ![LG factory menu](docs/img/before-lg-en.jpg) | ![FreeHome TV home screen](docs/img/home-en.jpg) |

| Before: Samsung | After: FreeHome TV |
| --- | --- |
| ![Samsung factory menu](docs/img/before-samsung-en.jpg) | ![FreeHome TV with another background](docs/img/home-cinema-en.jpg) |

The "before" pictures are redrawn from photos of real TVs. Show names and artwork are placeholders. The "after" pictures are the app itself.

## What you get

- **No ads on your home screen.** No banners, no recommendations, no sponsored tiles.
- **Your favorites, one press away.** Choose the apps and HDMI inputs you use, in your order. Everything else disappears.
- **Completely yours.** Card style, size, shape, corners, spacing, colors, clock, position and animations. Save up to five designs.
- **Living backgrounds.** 20 videos and 2 images included, stored on the TV. Add your own with a direct link to any public file, so there is no ad before or during the video.
- **Smart backgrounds.** A different scene for each part of the day.
- **Screensaver** with clock, date and weather, and smooth fades between videos.
- **English and Spanish**, following the language of the TV.
- **No account and no tracking.** The only outside requests are the weather for the city you choose, the links you add, LG's own session service if you leave renewal on, and your own panel if you pair one.

| Customize | Gallery |
| --- | --- |
| ![Customize](docs/img/customize-en.jpg) | ![Gallery](docs/img/gallery-en.jpg) |
| **Smart backgrounds** | **Studio, the optional web panel** |
| ![Smart backgrounds](docs/img/schedule-en.jpg) | ![Studio](docs/img/studio-en.jpg) |

## Install

| | Status | Guide |
| --- | --- | --- |
| **LG webOS** | In daily use on a 2026 model. Needs webOS 22 or later. | [Install on LG](docs/install-lg.md) |
| **Samsung Tizen** | **Beta.** You sign the package yourself, and the Home button still opens Samsung's menu. | [Install on Samsung](docs/install-samsung.md) |
| **Studio** (optional) | PHP 8.1 and MySQL or MariaDB hosting. | [Install the panel](docs/studio.md) |

Packages are in [Releases](https://github.com/cayetanogros/freehome-tv/releases).

## Make your own version

The name, IDs, accent color, panel address and default city live in one file, [brand.json](brand.json). Replace the two images in `brand/`, run one command and you get your own packages: [White-label guide](docs/white-label.md).

## Good to know

- FreeHome TV replaces the home screen you see. It does not block ads inside other apps such as YouTube.
- On LG it uses Developer Mode, without rooting the TV. The app can renew the Developer Mode session, but LG may change or end that program at any time.
- It does not delete anything from the TV. Uninstall the app and the factory menu is back.

## Development

```sh
npm install
npm test                 # logic and translations
npm run test:browser     # needs Google Chrome
npm run build            # needs Python 3.9 or later, writes to build/
```

Open `app/index.html` in Chrome to try the interface with the arrow keys, Enter and Escape. See [docs/development.md](docs/development.md).

## Credits and license

Code: [MIT](LICENSE). The LG Home button helper is an adapted build of [Clean Your TV](https://github.com/Razdva122/clean-your-tv-lg-webos) (MIT, Gathin and OmkarK97). Cinema videos 03, 04, 05, 07 and 09 by [@doganuraldesign](https://www.instagram.com/doganuraldesign/), shared here with permission. Everything else is listed in [THIRD_PARTY.md](THIRD_PARTY.md).

This project is not affiliated with LG, Samsung or any streaming service. Their names and logos belong to their owners and only identify the apps they open.
