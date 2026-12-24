# LG Home button helper

`helper.ipk` is the unmodified helper of [Clean Your TV for LG webOS 1.34.0](https://github.com/Razdva122/clean-your-tv-lg-webos), commit `676869aa4cf75be33fc8aa72e458812fa1f7d2c7`, MIT License (see `LICENSE` and `THIRD_PARTY_NOTICES.md`). Its source code is in that repository.

`tools/build_helper.py` checks its SHA-256 and changes it to open this app. `fast-home.js` is the code added here: a faster start, and a restart after three quick presses. `home-guard.js` runs in the startup service: every few seconds it checks that the helper is alive and starts it again if not.
