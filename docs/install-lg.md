# Install on LG

You need a computer on the same network as the TV and [Node.js](https://nodejs.org) 18 or later. The TV is not rooted.

## 1. Prepare the TV

1. Create a free account at [webostv.developer.lge.com](https://webostv.developer.lge.com).
2. On the TV, install **Developer Mode** from the LG store, open it and sign in.
3. Turn on **Dev Mode Status**. The TV restarts.
4. Open Developer Mode again and turn on **Key Server**. Note the IP address and the passphrase shown on the screen.

## 2. Connect the computer

```sh
npm install -g @webos-tools/cli
ares-setup-device --add tv -i "host=TV_IP" -i "port=9922" -i "username=prisoner"
ares-novacom -d tv --getkey
```

The last command asks for the passphrase.

## 3. Install the app

Download `com.freehome.tv_1.0.0_all.ipk` from [Releases](https://github.com/cayetanogros/freehome-tv/releases).

```sh
ares-install -d tv com.freehome.tv_1.0.0_all.ipk
ares-launch -d tv com.freehome.tv
```

FreeHome TV opens. To update later, install the new package over the old one. Uninstalling deletes your settings.

## 4. Make the Home button open it (optional)

By default the Home button still opens LG's menu. The helper changes that, and also opens FreeHome TV when the TV starts.

```sh
ares-install -d tv home-button-helper_0.11.17_arm.ipk
ares-launch -d tv com.local.nativehome -p '{"nativeHomeStart":true}'
```

The TV asks for permission the first time. Accept it with the remote.

- **One press** opens your favorites.
- **Three quick presses** open LG's original menu. The helper starts again by itself after a few seconds.
- If the button stops working, run the `ares-launch` line again.
- To remove it: `ares-install -d tv --remove com.local.nativehome`

The helper is experimental and depends on how LG's software behaves. It keeps the package ID of the project it comes from, Clean Your TV, so do not use both on the same TV.

## 5. Keep the session alive

LG's Developer Mode session expires, and developer apps are removed when it does. FreeHome TV checks the time left and renews the session on its own. See **Settings → System → LG session**. The TV needs to be online from time to time, and LG can change this service.

## Weather

Choose your city in **Settings → Home screen → Weather city**, then turn the weather on in **Time, date and weather**.
