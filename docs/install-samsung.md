# Install on Samsung (beta)

An earlier version runs on a 2025 TV with Tizen 9. Version 1.0.0 passes the automated tests but **has not been tried on a TV yet**. Reports are welcome in [Issues](https://github.com/cayetanogros/freehome-tv/issues).

Samsung only accepts packages signed for your own TV, so there is no ready-made installer.

1. Install [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download) with the **TV Extensions** and **Samsung Certificate Extension** packages.
2. On the TV, open **Apps**, type `12345` with the remote, turn on **Developer mode** and enter the IP address of your computer. Restart the TV.
3. In Tizen Studio, open **Device Manager**, scan for the TV and connect to it.
4. In **Certificate Manager**, create a **Samsung** certificate profile for that TV. Keep the author certificate: you need the same one for updates.
5. Download and unzip `FreeHomeTV-1.0.0-samsung-unsigned.zip` from [Releases](https://github.com/cayetanogros/freehome-tv/releases).
6. Package and install it. `tizen` is in the `tools/ide/bin` folder of Tizen Studio.

```sh
tizen package -t wgt -s YOUR_PROFILE -- FreeHomeTV-folder -o output
tizen install -n FreeHomeTV.wgt -t YOUR_TV_NAME -- output
```

Use the name of the `.wgt` file that the first command creates.

## Differences from LG

- The Home button opens Samsung's menu. Open FreeHome TV from the app row.
- To leave the app, use **Settings → System → Exit FreeHome TV**.
- Adding a background from your phone and renewing an LG session are not available.
