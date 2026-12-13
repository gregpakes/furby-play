# Furby Play

A touch-friendly Bluetooth remote for a 2016 Furby Connect. Choose an antenna colour and pick an activity.

| Activity | What to try |
| --- | --- |
| Play | Say hello, tickle, sing, munch, meow or hiccup. |
| Piano | Play the eight keys. **Play back** repeats your last eight notes and **Clear** starts a new tune. In preview, the browser plays the notes. While connected, the toy sings them and its antenna changes colour. |
| Café | Pick one of six snacks and listen for a crunch, a slurp or even a pizza rap. |
| Care | Give Furby a pretend shower, brush its teeth, visit the toilet, cuddle, sing a lullaby or yawn. These buttons play built-in reactions. They do not change saved care levels or put the toy to sleep. |
| Furby says | Match five prompts by touching the toy's head, tummy, side or antenna. You can always tap the picture buttons instead. |

While connected, gently pull the tail or press the tongue with a finger. The speech bubble should say **Toot!** or **Nom nom!** and the page asks Furby to play a matching reaction. Release before trying again. Pet the head, tickle the tummy or side, or wiggle the antenna for other reactions. During Furby says, these four gestures answer the prompts.

The new activities and physical reactions need testing with a real toy. In Preview, the picture and speech bubble respond to the buttons without a Bluetooth connection. The piano and game also work on screen.

![Furby Play in landscape preview mode](docs/preview.png)

Tap **How to connect** for a guide that changes with the connection state. Once paired, use **Turn antenna blue** to test the toy.

See [feature ideas and notes from the Android app](docs/feature-ideas.md) for possible next steps.

## Use it on an iPad

1. Open [furby-play.com](https://furby-play.com/) in a regular Safari tab on iPadOS 18 or later. Bookmark the address so you return to the same site.
2. Install [beacio](https://apps.apple.com/gb/app/beacio/id6761301368). In Settings → Apps → Safari → Extensions → beacio, turn on **Allow Extension** for your Safari profile. Under **Permissions**, allow this site. If only **Other Websites** appears, beacio's [iPad instructions](https://beacio.com/setup) recommend setting it to **Allow**, which gives the extension access across websites. Reload the Safari tab.
3. Turn on Bluetooth, wake Furby and keep it nearby. Close any other app using the toy.
4. Tap **Connect Furby**. Approve Bluetooth access and select **Furby**. Once the indicator says **Connected**, tap **Blue** to check the antenna and **Say hi** to check speech.
5. Leave the tab in the foreground during play. The iPad talks directly to the toy. No companion computer is needed.

For a Home Screen shortcut, tap **Share → Add to Home Screen**. If you see **Open as Web App**, switch it off so the shortcut opens in Safari with the Bluetooth extension.

The automated tests simulate Bluetooth. The [beacio developer documentation](https://beacio.com/docs) describes support for retrieving previously approved devices. Actual behaviour depends on the extension, permissions and toy firmware.

## What gets remembered

The page saves the browser's site-specific device ID in local storage after a successful connection. On future visits it calls `navigator.bluetooth.getDevices()` and reconnects only to that ID. It never chooses a different toy just because it shares the name Furby.

If the toy sleeps or moves out of range, the open page retries at intervals of 1, 2, 4, 8 and then 12 seconds. Wake the toy and bring the page back to the foreground. iPadOS can suspend background pages.

- **Disconnect** pauses automatic retries until you tap **Reconnect**.
- **How to connect → Forget this Furby** removes the saved choice and asks the browser to forget the device if supported.
- Clearing site data, revoking permissions, changing the site address or using a browser without saved-device support may require choosing the toy again.

To check persistence on real hardware, close the tab while connected, reopen the bookmark and check that the same toy connects without a picker. Repeat with the toy asleep, then wake it. If Bluetooth access is missing, check extension and Bluetooth permissions and avoid Private Browsing.

The piano keeps the last eight notes in memory until you clear them or reload the page. The page requests live sensor updates while it is visible and connected. No touch history is saved.

## Deploy on Cloudflare Workers

This [Worker with static assets](https://developers.cloudflare.com/workers/static-assets/) redirects HTTP visits to the home page to HTTPS so Web Bluetooth can run. Wrangler serves the site files from `public/`. There is no account system or application analytics. Bluetooth commands and the saved device ID stay on the tablet.

This repository targets the custom domain `furby-play.com`. For a separate deployment, change the domain in `wrangler.jsonc` to one you own, or remove `routes` and set `workers_dev` to `true` for a workers.dev address.

Use Node.js 22.21 or later and npm. Run the following from the repository root.

```sh
npm ci
npm run check
npx wrangler login
npm run deploy
```

Open the HTTPS URL printed by Wrangler. Use a stable hostname for everyday play. A different preview hostname has its own permissions and storage.

## Local development and tests

```sh
npm ci
npx playwright install --only-shell chromium webkit
npm test
npm run dev
```

Run `npm run icons` after changing the mascot to regenerate the Home Screen PNGs.

The test suite runs a protocol test and browser tests against a local Worker. Localhost works for development. An ordinary HTTP address on a home network does not give an iPad the secure context required for Web Bluetooth.

## Credits

The controller uses community documentation from [bluefluff](https://github.com/Jeija/bluefluff/tree/master/doc), including the [action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md), and the [FurBLE](https://github.com/pdjstone/furby-web-bluetooth) example. It sends built-in actions, antenna colours and a keepalive. It has no firmware or content upload feature.

Fredoka and Nunito are bundled with their SIL Open Font Licences in `public/fonts/`. This is an unofficial project independent of Hasbro. It includes no Furby Connect World APK or game data.
