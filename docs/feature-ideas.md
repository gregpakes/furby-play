# What else could Furby Play do?

Furby World now has four original games, local pet names, hatching, daily care goals and stickers. The remote includes the piano, café, care reactions and Furby says. Spoken Furbish names remain a proposal. See the [command inventory](bluetooth.md) for the hardware testing notes.

## Ideas to try on the toy

| Idea | What happens during play | Smallest useful test |
| --- | --- | --- |
| Rainbow piano | Switch the eight antenna colours into musical keys. Each tap plays a piano tone on the tablet and changes the antenna colour. The toy can optionally sing along. Play back a short tune and try to copy it. | Try the eight documented notes in order, then two quick taps. Check how quickly a new note can start and whether the light stays on during singing. |
| Snack café | Choose a crunchy snack, a spicy dish or a treat. Furby might munch, slurp or ask for more. | Compare a crunch, a spicy reaction and a happy response. Use named, hand-picked reactions for each snack. |
| Furby says | The iPad asks for a tummy tickle or an antenna wiggle. A matching touch earns a star. The toy gets a laugh command after five matches. | Check whether beacio delivers sensor notifications. Map one touch and one release. Count each tickle only once. |
| Care | Try a pretend shower, a cuddle or a lullaby. | Check that each button plays a different reaction. |
| Pick a Furbish name | Listen to names such as Ah-Bay or Way-Toh and keep a favourite on the iPad. | Play two names, save the choice locally and reload. The toy can speak a prerecorded name. This does not rename the toy. |
| Daily adventures | Complete three tasks such as making Furby sing, lighting the antenna and finding a snack. Save stickers or a new character trait locally. | Keep progress in the same browser profile. Make preview activities available without a connected toy. |

## What the Android package tells us

The Furby Connect World 2.2.2 APK (build 46846) contains the Unity runtime and compiled game code. Its launcher checks for the separate expansion file `main.46846.com.hasbro.FurbyWorldAPPSTORE.obb`. The standalone APK omits this file. A separate 2.2.2 XAPK contains a matching APK and an expansion with 1,461 entries. The file list includes hatching, food, nurture and rewards, plus sound bundles for fishing and the cinema. These names are useful leads for new activities. They do not establish that the original online services still work.

- The Unity library contains references to `DanceAction`, `LevelUpBehaviour`, `FurblingMemory`, `FurblingTraitModel` and animation learning. These suggest ways to make original characters remember skills and preferences.
- References to `DailyQuests`, completed quests, timed tasks and saved rewards support the idea of small, repeatable challenges. They do not tell us the original rules.
- The Android Bluetooth client includes device discovery, queued writes and characteristic notifications. The expansion metadata names head, tummy, side and antenna inputs as well as tail and mouth switches. Furby Play listens throughout visible, connected play. It uses the [FurBLE sensor mapping](https://github.com/pdjstone/furby-web-bluetooth/blob/master/furble.js) for tail pulls and tongue presses and ignores repeated reports of a held input.
- The package includes movie playback and Zappar code scanning components. Their presence alone does not recover original media or prove what each code unlocked. None of the ideas above needs the original downloads, a camera or a firmware update.

## Where the toy commands come from

The community [action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md) documents octave notes (input 71, index 0, subindex 0, variants 0–7), 129 spoken names (input 33), food reactions (14, 15 and 26), beatboxing (17) and care activities (56). These are clues for testing individual reactions on different toys and language versions.

The [GeneralPlus protocol notes](https://github.com/Jeija/bluefluff/blob/master/doc/generalplus.md) describe action commands, light colours and sensor reports. [FurBLE](https://github.com/pdjstone/furby-web-bluetooth) shows one way to decode touch and antenna movement. If Safari does not deliver these events, each prompt also has a matching button.
