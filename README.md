# Furby Play

[Furby Play](https://furby-play.com/) is a touch-friendly Bluetooth remote and a collection of original activities for a 2016 Furby Connect. Use the five buttons across the top, or along the bottom on phones.

| Open | What you can do |
| --- | --- |
| **Remote** | Change the antenna light and try Reactions, Café or Routines. |
| **World** | Visit the Garden, look after friends in Care and collect stickers. |
| **Games** | Earn stars in four games or play five quick rounds of Furby says. |
| **Entertainment** (**Media** on small screens) | Make a tune on the rainbow piano, join in with Songs or watch clips in Movie Theatre. |
| **Furbish** | Search the dictionary or practise with clues. |

The gear opens **Settings** for connection help, saves and, when a toy is connected, **Inside Furby**.

## Furby World

Open [Furby World](https://furby-play.com/#world) in Safari. Connect Furby for physical play. Each game listens for the toy’s sensors and shows the last movement received. **Show buttons** lets you help from the screen. When disconnected you can play a touch-only preview. Switching between connected play and preview restarts the current round.

![Pip, Mochi and Fin playing together in the garden](docs/world.png)

- **Garden** starts with Pip. Each friend you hatch joins the garden. Tap one to choose who gets a snack, a wash, a hug or a nap. Tap the selected friend again to pet them, or tap their name beside the egg to rename them. A tongue press feeds the selected friend.
- **Play together** by lifting Furby to pass the ball, wiggling the antenna to teach everyone the selected friend’s dance, or patting the head for a group hug. The buttons also work without the toy. Friends sometimes start playing on their own. Only your turns trigger Furby and save progress. A pair becomes Close pals after five shared turns and Best friends after twelve. The Friends tab shows favourite playmates and dances learned.
- **Games** awards two stars per win in four activities. In Fishing, wait for Furby to ask for a tail pull, then press its tongue with a finger to feed it the catch. In Dance Party, follow Furby’s spoken requests for a tummy rub, a squeeze or a tail pull. Use **Hear again** to repeat either game’s prompt. In Flying start upright, then hold a tilt for a quarter of a second and straighten up between steps. Tapping the left or right side also steers. Green locks the star in place. Steering pauses during take-off and celebrations. In Diving tilt between shells and pat the head when the antenna turns green. Leaving a game or opening help stops that round.
- **Friends** has six original pets. The five eggs open at 3, 8, 15, 24 and 35 total stars. Tap **Send away** beside a friend to give them a break or **Bring in** to invite them back. At least one friend stays in the garden. Only friends in the garden join group play and the Movie Theatre audience. Your choices and each friend’s progress are saved.
- **Rename a friend** by choosing their picture in **Friends**, editing their name and tapping **Save & play**. If they’re away, bring them in first.
- **Stickers** shows your goals. Give a snack, wash a friend and win a game for one extra star each per local day. Completing all three earns two more stars. The first win of the day earns enough for your first friend egg.

### Play with the toy

![Melon loaded in the Food Cannon](docs/cannon.png)

**Food Cannon**, **Toilet**, **Egg nest** and **Cleaning station** are in **World → Care**. The Garden also suggests a next step based on your progress. Use the tabs to leave an activity. There is no countdown. **Hear again** repeats the toy’s prompt. **Show button** lets you help if a sensor misses a move. Care activities leave the sound to Furby.

1. **Food Cannon** — Tap or drag a snack, then tap Launch or pull the launch button down. Shake Furby gently for fizzy pop, pull the tail for beans or chilli, or tickle the tummy for juice. For melon, press the tongue with a finger and wipe the splats. Wipe steam away for soup. Clear the frost and pat the head for ice cream. Only virtual food goes in the cannon.
2. **Toilet** — Feed Furby first. Lift Furby above the toilet picture, keeping the toy off the glass. You can also tap the tummy, either side or the picture to see which surprise appears. Wiggle the antenna or tap Flush. Each flush earns an egg. The seven cannon foods unlock different surprises. Quick Feed also works and gives a rainbow.
3. **Egg nest** — Lift Furby again to lay an egg. A tap on the tummy, either side or the nest works too. Pat the head three times or tap the shell to hatch it. Silver, Gold and Diamond eggs take turns and earn one, two and three stars respectively. Collect Pebble, Honey and Frost in Stickers. These hatchlings are separate from the six friends you can name and care for.
4. **Cleaning station** — Keep the real toy dry. Tap a coloured drop or wiggle the antenna to adjust the virtual shower. Each friend has a favourite temperature. Follow Furby’s hot or cold clues, pat the head to shampoo and press the tongue with a finger to brush teeth. Wait for the antenna to turn green after gargling, then lift Furby to dry off. If you’re already holding Furby, tap the tummy or either side. Use the matching buttons whenever needed.

![Pip with shampoo bubbles in the cleaning station](docs/bath.png)

Finishing a bath counts towards **Wash a friend** once per day, just like the quick **Wash** button in the Garden. Each friend remembers their own bath step. Select that friend and open **Cleaning station** to continue.

The latest feeding challenge, toilet stage, waiting eggs, shell cracks and collections are part of the world save. Reopening a partly cleared screen starts that wipe step again.

Progress saves automatically in the current browser profile on the tablet. Clearing website data removes this local copy and any saved recovery code. Progress is separate from Bluetooth permission and does not change the toy’s saved state.

### Save & restore

Tap **Settings → Save & restore**. The default is local only.

1. On the device with your progress, choose **Enable cloud saves**. The existing world is backed up too.
2. Copy the recovery code somewhere private outside Safari. Anyone who has it can access, replace or delete the cloud save. There is no account or password reset.
3. Check for **Cloud saved** before clearing website data. **Sync pending** means the latest change may only be on the tablet. Reopen the page when online or choose **Sync now**.
4. On a fresh device, enter the code and choose **Find backup**. Review the stars, date and friend count before restoring. The app keeps up to five cloud versions per code. If devices disagree, choose which world to keep. The app does not merge scores.
5. **Stop syncing here** removes the local link. **Delete cloud copies** removes the active cloud record, leaving local progress intact. A device can link one world at a time.

Local progress saves immediately. Cloud saves group changes until a three-second pause, or about 15 seconds during continuous play. **Sync now** and hiding the tab both try to upload pending changes immediately. After a successful sync, returning to an unchanged tab within a minute skips the automatic cloud check. Use **Sync now** to check for changes on another device sooner.

**Download save** and **Open save file** also work without cloud saves. The JSON file contains pet names and progress in plain text. Keep it private. Importing a file unlinks the previous cloud save on this device.

The browser generates a random 128-bit recovery code and derives separate keys for access and AES-GCM encryption. The Worker stores a hash of the access token, a revision number and encrypted snapshots in D1. The recovery code, Bluetooth identifiers and raw touch reports are excluded from uploads. The Worker checks revisions before writes, limits requests and rejects oversized snapshots.

## Choose a personality

Open **Remote → Reactions → Personality** under the antenna colours, or use the same button in **World → Garden**. Pick **DJ**, **Princess**, **Ninja**, **Pirate**, **Cat** or **Popstar**. Tap **Preview** to hear a built-in dream and see the antenna colour on a connected toy. Tap **Choose** to save it. Closing the picker leaves your choice unchanged.

Try **Say hi** in Reactions, then pat Furby’s head. Release it and tap the tummy within six seconds to find a surprise. The personality button gives a hint for the next one. Each personality has two surprises. You can repeat them, and **Default** restores the usual reactions while keeping your discoveries. Your choice and discoveries are part of Furby World saves.

These styles use existing recordings and lights. Some clips include a yawn or a snore. The labels on screen describe the reaction and may differ from the words you hear. Automatic greetings follow **Let Furby start conversations**. The piano, game prompts and care activities keep their original controls. Switching cancels queued reactions. A sound already playing on Furby can finish.

![Personality picker with Pirate ready to preview](docs/personalities.png)

## Let Furby start conversations

Tap **Connected** at the top of the screen, turn on **Let Furby start conversations**, then close the panel. The switch starts off and is remembered in this browser. Turn it off in the same place to cancel pending invitations. It leaves manual controls and the garden’s silent animations available.

Furby greets once per page session, including when you first enable the switch. A Bluetooth retry keeps that session. Leave **Remote → Reactions** or **World → Garden** open for about a minute to hear the first request. Furby waits for 45 seconds of quiet, leaves at least 90 seconds between invitations and stops after two unanswered requests until you interact again. Other activities, open dialogs, hidden tabs and lost connections pause the feature.

| Invitation | How to answer |
| --- | --- |
| Snack | Press the tongue with a finger. Keep real food away. |
| Cuddle | Pat Furby’s head. |
| Catch | Tap the tummy during the invitation. Lifting still plays catch in the garden outside invitations. |
| Dance | Wiggle the antenna once Furby has asked. |

You can also tap the yellow speech bubble. In the garden, answering counts as the usual activity for the selected friend. Remote answers play the reaction only. Suggestions take account of hunger, happiness, energy and the activities you play together. Each friend’s counts for catch, cuddles and dancing are included in the world save. An ignored prompt never awards stars or changes the friend’s needs.

## Inside Furby

Connect the toy and open **Settings → Inside Furby**. Open **Stored packs** to see the IDs, which pack is active and any other recognised clip titles. Tap **Check again** to repeat the check.

**Stored** means the toy has data for a pack. A smaller file may be an interrupted download. Inside Furby shows the size reported by the toy alongside the full size in the English catalogue. **Check again** reads the current details and cannot resume a download. The usual games and built-in reactions work independently of the theatre packs.

If the active pack matches the English catalogue, the numbered buttons ask the toy to play individual reactions from the original Movie Theater. Let each reaction finish before tapping the next. The iPad stays quiet in this panel. For video playback, open [Movie Theatre](#movie-theatre). Some toys have no downloads left.

Checking is read-only. No pack information goes to cloud saves. See [how the check and restore work](docs/bluetooth.md#inside-furby).

### Restore the English TU011010 pack

If Furby has a partial TU011010, no active pack and a free slot large enough, **Inside Furby** offers **Restore complete pack**. This experimental feature writes to Furby’s storage. Bluetooth tests use a simulated toy.

1. Fit fresh batteries, connect in Safari and keep the iPad online. Allow several minutes.
2. Tap **Restore complete pack** and read the warning. **Start restore** downloads the [archived pack](https://github.com/Furby-ReConnect/Furby-Connect-World-CDN/blob/524043ed2bd3be3f65a40a2b8373491ea4afc4df/output/live/dlc/tu011010.dlc) directly from GitHub, checks it against the partial file and sends a separate copy over Bluetooth.
3. Keep Furby close and the tab visible with the screen awake. Wait for **verified and active** before trying a reaction. The original partial row can still appear under **Stored packs**.

Stopping, switching apps or losing the connection may leave another partial file occupying a slot. Reconnect and tap **Check again**. If **Activate saved pack** appears, tap it and then **Activate pack** to use the complete copy without another transfer. The app cannot erase files or resume an interrupted transfer.

## Furbish dictionary

Open **Furbish → Dictionary**. Search in either language, with or without spaces or hyphens. Try “friend”, “noo lah” or “I love you”. The Words and Phrases sections span several generations of Furby. The Names section lists 130 names and meanings from the 2016 Connect app. A name can mean something different from a spoken word.

With Furby connected, tap **Hear example** beside one of 12 words. Look below the meaning for a hint about where the word occurs in the recording. **Noo-lah** comes at the end of a greeting. The [documented examples](docs/bluetooth.md#spoken-furbish) still need a listening check on a real toy.

Choose **Practice** to hear a clue and pick one of three English meanings. Use **Replay** to listen again or **Show word** to read along. Without a connection the game shows the word automatically. Try again after a miss. A correct answer earns a spoken reaction from a connected Furby.

Get a word right twice to master it. Look for the **First word**, **Wise owl** and **Furbish expert** stickers in Furby World after mastering 1, 6 and 12 words. The dictionary marks your progress beside each word. Your scores stay in the app and travel with Furby World file exports and optional encrypted cloud saves. Practising leaves the toy’s vocabulary unchanged.

![Furbish practice with a written clue and three choices](docs/practice.png)

Connect a toy to use **Hear** next to a name. This requests a built-in recording and leaves the toy’s name unchanged. The [community action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md) documents 129 recordings under input 33. Tay-Tah has no documented recording. Pronunciation and available clips may vary by toy. The dictionary works locally and does not use a microphone.

Vocabulary references include the [original Furbish dictionary](https://manuals.plus/m/0fc7f54f098358c67cc1266dcf9978740fc54b766eb9b8b752e9fdba97fb5cc0), the [Connect guide](https://manuals.plus/m/71d697055cf29a5e993499f43ba21c7720ad1e86b15c200cbabe2824bb7a85dd) and the [Furbish language reference](https://official-furby.fandom.com/wiki/Furbish_(language)).

## Remote

| Activity | What to try |
| --- | --- |
| Reactions | Say hello, tickle, sing, munch, meow or hiccup. |
| Café | Pick one of six snacks and listen for a crunch, a slurp or even a pizza rap. |
| Routines | Give Furby a pretend shower, brush its teeth, visit the toilet, cuddle, sing a lullaby or yawn. These buttons play built-in reactions. They do not change saved care levels or put the toy to sleep. |

**Games → Furby says** gives you five prompts. Match each one by touching the toy’s head, tummy, side or antenna, or use the picture buttons. This game is just for fun and awards no stars.

While connected, gently pull the tail or press the tongue with a finger. The speech bubble should say **Toot!** or **Nom nom!** and the page asks Furby to play a matching reaction. Release before trying again. Pet the head, tickle the tummy or side, or wiggle the antenna for other reactions. During Furby says, these four gestures answer the prompts.

The new activities and physical reactions need testing with a real toy. Tap **Connected** and look for the detected input while tilting or touching Furby. Close the guide to resume reactions. In Preview, the picture and speech bubble respond to the buttons without a Bluetooth connection. The piano and game also work on screen.

![Furby Play in landscape preview mode](docs/preview.png)

Tap **Settings → How to connect** for a guide that changes with the connection state. Once paired, tap **Connected** and use **Turn antenna blue** to test the toy.

Read [how the original Android activities worked](docs/original-activities.md) and [ideas for Furby Play](docs/feature-ideas.md).

## Entertainment

On a phone, tap **Media**. Choose **Piano** to make a tune, **Songs** to sing along or **Movie Theatre** to watch clips with or without Furby.

### Rainbow piano

Play the eight keys. **Play back** repeats your last eight notes and **Clear** starts a new tune. The tablet plays every note, including during Bluetooth play. The antenna follows the note Furby is singing. **Furby sings along** is on by default. Fast taps play immediately on the tablet and wait their turn on the toy. Tap **Stop** beside the waiting count to cancel the remaining vocals and keep the tune. Uncheck it to play the tablet sound alone at a faster pace. Some toys sing “Do” at every pitch.

![A four-note tune on the rainbow piano](docs/piano.png)

### Sing along with Furby

Open **Entertainment → Songs**. Try **Twinkle Twinkle** for repeated notes, **Hot Cross Buns** for a beatbox break or **Rainbow Hop** for both beatboxing and dancing. Furby sings the lead pitch and the iPad fills in faster notes. Turn off **iPad music** to hear Furby alone. Some toys sing “Do” at every pitch.

Tap the highlighted key or gently wiggle the antenna once per cue. Let go before the next beat. During a dance or beatbox break, any key counts. Gold dots show where you joined in. Tap **Play again** for another go. The piano keeps your own tune when you switch activities.

**Stop** cancels the remaining notes and movements. Furby can finish the sound or movement already in progress. Switching songs, leaving the activity, hiding the page or disconnecting also stops the performance. The **iPad music** setting stays in this browser.

![Rainbow Hop with the Sol key highlighted](docs/songs.png)

### Movie Theatre

Open **Entertainment → Movie Theatre**. Tap a picture on the big blue TV to start a clip. Use the glowing arrows to browse or choose a pack from the menu above the pictures. The audience dances along while the video plays. Tap the orange back arrow to stop a clip and return to the posters. The picker returns automatically after each clip. Use the video controls to pause or rewind. If Safari waits for a second tap, press Play on the video.

![The Movie Theatre with three choices on the TV and six friends on the dance floor](docs/movie-theatre.png)

**All 35 clips** shows each video once across 11 English packs. Try **TU010950** for The Sign, Grandma Drummer and Cake by the Ocean. Tapping a picture downloads that video (about 4–14 MB) directly from the [Furby-ReConnect archive](https://github.com/Furby-ReConnect/Furby-Connect-World-CDN). An internet connection is required.

Connect Furby before opening the theatre. If it has a complete, active [supported pack](docs/bluetooth.md#movie-theatre), the theatre opens that pack and marks its clips with **♪**. The same mark follows those clips when you browse another pack. Other clips play in **Video only** mode. Without a toy you can watch all 35.

Choosing a pack only filters the videos. The theatre never installs or activates packs. See [Inside Furby](#inside-furby) to check your toy.

Changing clips, leaving the theatre or switching apps stops playback. A reaction that has already started on the toy may finish.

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
- **Connected → Forget this Furby** removes the saved choice and asks the browser to forget the device if supported.
- Clearing site data, revoking permissions, changing the site address or using a browser without saved-device support may require choosing the toy again.

To check persistence on real hardware, close the tab while connected, reopen the bookmark and check that the same toy connects without a picker. Repeat with the toy asleep, then wake it. If Bluetooth access is missing, check extension and Bluetooth permissions and avoid Private Browsing.

The piano keeps the last eight notes in memory until you clear them or reload the page. The page requests live sensor updates while it is visible and connected. No raw touch history is saved. See the [Bluetooth command inventory and testing notes](docs/bluetooth.md).

### How connection counts work

After a successful Bluetooth connection, the browser reports two opaque keys to `/api/connected`. A random seed stored only in this browser generates one key for the profile and a separate key for each Furby it connects to. The report excludes the seed, Bluetooth ID, toy name, touch reports and save data. The browser skips reporting if Global Privacy Control or Do Not Track is on, or if local storage is unavailable. A failed report can retry on the next connection.

The browser remembers the last eight successfully reported pairing keys to avoid repeat requests when switching toys. D1 still ignores duplicates if a key falls out of this list.

- **Connected browser profiles** counts each reporting profile once, even if it connects several toys.
- **Furby pairings** counts each distinct toy within a reporting profile once. Reconnecting, including after sleep, adds nothing while the ID and profile stay the same.

These are estimates from the start of reporting. Shared profiles can represent several people. Another browser, clearing site data or a changed Bluetooth ID can count the same toy again. Previews, failed attempts and earlier connections have no reports. The server cannot independently verify a Bluetooth connection.

The Worker uses the IP address for rate limiting. D1 keeps the two sets of keys separately from saves without recording a link between them or a history of connections. Only totals go to the `furby_play_totals` Analytics Engine dataset. The Worker publishes after each new registration and daily at 03:17 UTC, so the dashboard can show lifetime totals even after older samples expire. The dashboard uses `index1 = 'lifetime'`, `double1` for profiles and `double2` for pairings.

## Pull requests and deployment

Create a branch from the latest `main` and open a pull request. [PR checks](.github/workflows/checks.yml) run a Wrangler dry run, Node tests and Playwright tests in Chromium and WebKit. Wait for them to pass before merging.

[Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) handles production releases from `main`. Check the build log in Cloudflare after merging, then open [furby-play.com](https://furby-play.com/). To roll back code, revert the change through a PR. Applied D1 migrations stay in place, so keep them compatible with the previous Worker.

### Production setup

In Cloudflare, open **Workers & Pages → furby-play → Settings → Builds**. Connect the existing Worker to `gregpakes/furby-play` on GitHub. Use the repository root and the following settings.

| Setting | Value |
| --- | --- |
| Production branch | `main` with automatic builds enabled |
| Non-production branch builds and previews | Disabled |
| Build command | `npm run check` |
| Deploy command | `npx wrangler d1 migrations apply SAVES --remote && npx wrangler deploy` |
| Build variable | `NODE_VERSION=22.21.1` |

The Cloudflare build token needs permission to deploy the Worker and apply D1 migrations. GitHub Actions needs no Cloudflare credentials. Analytics Engine creates the connection totals dataset on its first write. Grafana can show the totals after the first successful report or daily refresh.

The [Worker with static assets](https://developers.cloudflare.com/workers/static-assets/) redirects HTTP visits to HTTPS for Web Bluetooth. Keep the same hostname for everyday play. A different hostname has its own permissions and storage.

## Local development and tests

Use Node.js 22.21 or later and npm.

```sh
npm ci
npx playwright install --only-shell chromium webkit
npm test
npx wrangler d1 migrations apply SAVES --local
npm run dev
```

Run `npm run icons` after changing the mascot to regenerate the Home Screen PNGs.

The test suite runs a protocol test and browser tests against a local Worker. Localhost works for development. An ordinary HTTP address on a home network does not give an iPad the secure context required for Web Bluetooth.

## Credits

Thank you to **[Furby-ReConnect](https://github.com/Furby-ReConnect)** for preserving the **[Furby Connect World CDN](https://github.com/Furby-ReConnect/Furby-Connect-World-CDN)**. Their archive supplies the Movie Theatre videos, the catalogues that tell us when Furby reacts and the English TU011010 file used by **Inside Furby** for optional restores.

The controller uses community documentation from [bluefluff](https://github.com/Jeija/bluefluff/tree/master/doc), including the [action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md), and the [FurBLE](https://github.com/pdjstone/furby-web-bluetooth) example. It sends built-in actions, antenna colours, a keepalive, sensor controls, pack queries and selected reactions. The optional restore supports only TU011010. It cannot install firmware or arbitrary files.

Fredoka and Nunito are bundled with their SIL Open Font Licences in `public/fonts/`. This is an unofficial project independent of Hasbro. The original APK, expansion archives, images and audio are excluded from the repository.
