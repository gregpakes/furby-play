# What else could Furby Play do?

These are candidates for future work. They have not been tested on a physical Furby. Start with the music keyboard because the controller already sends both kinds of command it needs.

## Ideas to try on the toy

| Idea | What happens during play | Smallest useful test |
| --- | --- | --- |
| Rainbow piano | Switch the eight antenna colours into musical keys. Each tap lights the toy and asks it to sing a note. Play back a short tune and try to copy it. | Try the eight documented notes in order, then two quick taps. Check how quickly a new note can start and whether the light stays on during singing. |
| Snack café | Choose a crunchy snack, a spicy dish or a treat. Furby might munch, slurp or ask for more. | Compare a crunch, a spicy reaction and a happy response. Use named, hand-picked reactions for each snack. |
| Furby says | The iPad asks for a tummy tickle or an antenna wiggle. Furby cheers when the toy detects it. | Check whether beacio delivers sensor notifications. Map one touch and one release. Count each tickle only once. |
| Pick a Furbish name | Listen to names such as Ah-Bay or Way-Toh and keep a favourite on the iPad. | Play two names, save the choice locally and reload. The toy can speak a prerecorded name. This does not rename the toy. |
| Daily adventures | Complete three tasks such as making Furby sing, lighting the antenna and finding a snack. Save stickers or a new character trait locally. | Keep progress in the same browser profile. Make preview activities available without a connected toy. |

## What the Android package tells us

The Furby Connect World 2.2.2 APK (build 46846) contains the Unity runtime and compiled game code. Its launcher checks for the separate expansion file `main.46846.com.hasbro.FurbyWorldAPPSTORE.obb`. That file was absent from the package reviewed. The APK alone cannot establish the full set of scenes, item tables, rewards or media.

- The Unity library contains references to `DanceAction`, `LevelUpBehaviour`, `FurblingMemory`, `FurblingTraitModel` and animation learning. These suggest ways to make original characters remember skills and preferences.
- References to `DailyQuests`, completed quests, timed tasks and saved rewards support the idea of small, repeatable challenges. They do not tell us the original rules.
- The Android Bluetooth client includes device discovery, queued writes and characteristic notifications. Furby Play already subscribes to notifications when possible, but it would need to read and interpret the data for touch games.
- The package includes movie playback and Zappar code scanning components. Their presence alone does not recover original media or prove what each code unlocked. None of the ideas above needs the original downloads, a camera or a firmware update.

## Where the toy commands come from

The community [action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md) documents octave notes (input 71, index 0, subindex 0, variants 0–7), 129 spoken names (input 33), food reactions (14, 15 and 26), beatboxing (17) and care activities (56). These are clues for testing individual reactions on different toys and language versions.

The [GeneralPlus protocol notes](https://github.com/Jeija/bluefluff/blob/master/doc/generalplus.md) describe action commands, light colours and sensor reports. [FurBLE](https://github.com/pdjstone/furby-web-bluetooth) shows one way to decode touch and antenna movement. Test sensor delivery in Safari first, then decide whether a game can rely on it.
