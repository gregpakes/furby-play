# Bluetooth findings for Android build 46846

The lists below are a static inventory of matching names in Unity metadata. Run `python3 scripts/catalogue.py /path/to/main.46846.com.hasbro.FurbyWorldAPPSTORE.obb` to repeat the scan. The names do not establish packet numbers, firmware support or the exact behaviour of a toy. Some internal names may be absent or shared with unrelated code.

Furby Play uses [GeneralPlus](https://github.com/Jeija/bluefluff/blob/master/doc/generalplus.md) for built-in reactions, lights, keepalive, sensor streaming and theatre packs. It never writes mood, name, firmware or motor settings. World saves live on the iPad.

The [FurBLE example](https://github.com/pdjstone/furby-web-bluetooth/blob/master/furble.js) maps orientation bits in byte 4 of a 0x21 report (counting from zero). Flying inverts the raw left and right tilt to match a toy facing the player. Side taps and Diving use their previous mapping. Test by gently tipping left, returning upright and tipping right. Shake, rocking and pickup flags in byte 3 are inferred from the second group and need hardware confirmation. The toilet, egg nest and cleaning station accept a fresh pickup report (TiltPickedUp, mask 0x40) or a new side or tummy touch. For drying, wait for green after the gargle before trying any of these inputs. This signal cannot tell where Furby is relative to the screen. The two side contacts are tracked independently so bringing a second hand to the toy works when the other side is already held. A held tail is timed locally. Sound detection and audio capture are unused.

The [action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md) labels action 71 as eight scale notes. One real toy says the same syllable at different pitches. The keyboard sends pitched vocal commands by default. The vocal queue listens for GeneralPlus SequenceEnded (20 0e) after a note and enforces a minimum 1.8-second interval. A playing report extends the wait to a maximum of 3.5 seconds. Bluetooth writes, keepalives and physical sensor notifications continue during the wait. Test timing on the physical toy. The browser plays a locally generated WAV for each tap or tune, with Web Audio as a fallback.

Songs shares the piano queue. Each cue sends an antenna colour and one vocal command (input 71) or a built-in dance or beatbox command (input 18). The screen and accompaniment start when the command reaches the Bluetooth writer. The iPad plays the shorter notes within a cue. Joining in adds no extra commands to the queue.

To check on the toy, turn off **iPad music** and play **Twinkle Twinkle**. Listen for two low notes, two higher notes, two higher still and a step back down, then watch for a dance. Stop and immediately restart during a note. The next song should wait briefly and start at the beginning. Try **Rainbow Hop** to check the high notes, beatbox break and final dance. Wiggle the antenna, release it and check that each cue earns at most one gold dot.

For Dance Party and Fishing, input 24 supplies spoken prompts for the tail, tummy, sides and mouth. Connected Dance Party uses inputs 17 and 18 for its invitation, dance breaks and song. The specifics of the silent dance movements are uncertain. The game rules are original and use public command descriptions. Verify the actual phrases, movements and timing on the toy.

## Where’s Pip? and Windmill Hill

The [community action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md) describes the following built-in actions. The four fields are decimal. These games use the speech timing from the piano and cancel pending replies when you leave. No movie pack is needed.

| What to try on a 2016 Connect | What to check |
| --- | --- |
| In **Treehouse**, use **Hide Pip** to pick a door. Pat the head, squeeze a side, then tickle the tummy. Try quick touches too. | Listen for up or down (55, 2, 17 or 18, 0). Check the antenna glows blue or pink on the squeeze. Listen for an apple crunch (14, 0, 0, 1) or whistle (56, 1, 1, 2). The clues should play in order. |
| Pause after the first pat. Then squeeze and pause again. | Listen for a request to squeeze (24, 1, 4, 1) and then a tummy rub (24, 0, 0, 4). Asking for all three clues quickly should skip the requests. |
| Wiggle the antenna after the motor settles. Press the tongue to confirm. Try a miss and a first-guess win. | A wiggle moves the highlight without using a guess. Listen for a giggle on a miss and look for stars in the eyes on a find (55, 2, 15, 0). A first-guess find adds a dance. Tickle for rainbow eyes and another dance. |
| In **Echo Hill**, hide Pip under mushroom 9 and try 1, 5 and 8. Pat the head to repeat. | Count four, two and one yellow flashes, with dark gaps, matching the dots. Listen for a giggle one hop away. A repeat costs no guesses. |
| In **Sneaky toot**, ask for all three clues. Repeat the one marked **Pffft!**. | Exactly one clue should be reversed and followed by a toot (input 7), including on replay. Leave during a clue and check no queued reply follows. |
| On **Windmill Hill**, pat once and give the tail a gentle tug. | Check for a whistle (56, 1, 1, 2), a musical toot (input 7) and an invitation to squeeze (24, 1, 4, 1). Holding the tail should plant just once. |
| Squeeze a side and copy all three sounds. | Check for rainbow eyes (55, 2, 2, 3) and a dance. Wiggle for a beatbox encore. Try leaving before the dance and check it stays cancelled. |

Browser tests simulate Bluetooth. Check the sound, motion, language and timing on the toy, especially the delay before an antenna wiggle counts after a motor movement.

## Inside Furby

The [FurBLE reader](https://github.com/pdjstone/furby-web-bluetooth/blob/master/furble.js) describes the GeneralPlus slot reports. On demand, the app sends `0x72` and looks at the filled and active masks at byte offsets 3 and 7. It requests each reported slot with `0x73` and the slot number, one at a time. The matching reply gives an eight-byte file ID, a three-byte size and a four-byte Adler-32 checksum. These fields start at offsets 2, 10 and 13 respectively. Integers are big-endian.

The local [English index](../public/pack-index.js) comes from the [archived theatre catalogues](https://github.com/Furby-ReConnect/Furby-Connect-World-CDN/tree/524043ed2bd3be3f65a40a2b8373491ea4afc4df/output/live/dlc). We checked the size and Adler-32 of 40 English files against their listings. TU011940 lacks a matching catalogue entry. TU011840 and TU012770 assign some of the same cues to different clips across releases, so neither offers playback. For the remaining 38 packs we kept only action numbers common to all versions of each clip. Labels are derived from video filenames.

For a shorter file, Inside Furby shows the percentage of the catalogue size stored on the toy. A short file suggests an interrupted download. The [TU011010 entry in dlc16](https://github.com/Furby-ReConnect/Furby-Connect-World-CDN/blob/524043ed2bd3be3f65a40a2b8373491ea4afc4df/output/live/dlc/dlc16#L845-L850) lists 845,292 bytes with checksum `C76416EE`. The first 173,220 bytes of the archived file have checksum `B61BF6E3`. Reading stored details requires no download. Larger files and equal-sized files with a different checksum get separate explanations.

Playback requires a complete scan and exactly one active, filled slot with a matching ID, byte count and checksum. A tap sends the standard specific action command for input 75, index 0, with a sub-index and specific from the matched clip. Inside Furby plays one reaction per tap. The site bundles no pack binaries, videos or firmware.

### Movie Theatre

Opening the theatre requests the same slot scan on a connected toy. All 38 packs with known reaction mappings support numbered buttons. The 15 packs below have usable timings for 43 distinct clips. The other 23 videos play without toy commands. A generated copy must match exactly one of the 38 downloadable packs by size and Adler-32. Switching to another Bluetooth session clears this permission and requires a fresh scan. The activity suppresses garden actions and conversation prompts.

Browsing does not change the toy. Posters and playback prefer a matching active pack, then a verified stored copy from the selected shelf, then the first stored match in catalogue order. After the video downloads, the player asks for **Switch & play** before activating a stored pack, waits for verification and leaves that pack active. A failed switch stops the selection. Reconnection during playback can rejoin a matching active track without initiating another switch.

If no installed pack matches, the player offers **Watch only** or **Install pack** for a matching pack that fits, preferring the selected shelf. Installation opens the pack library for a fresh scan and review. Only **Send & activate** starts the transfer. Clips without a synced track, free space or a reliable scan play without reactions.

The [movie library](../public/movie-library.js) matches each English pack and clip separately using the [archived catalogues](https://github.com/Furby-ReConnect/Furby-Connect-World-CDN/tree/524043ed2bd3be3f65a40a2b8373491ea4afc4df/output/live/dlc). The active pack determines the sub-index and timing for each file. For example, Cake by the Ocean starts with sub-index 1 at 0.23 seconds on TU011010 and sub-index 4 at 0.48 seconds on TU010950. The menu selection has no effect on this mapping.

The recovered timings come from `dlc17`, `dlc18`, `dlc18_`, `dlc19`, `dlc28`, `dlc29` and `toydlcweek005`. For TU013390 the three listed tracks agree in both timing catalogues and the MP4 sizes match `dlc28`. Later catalogues (`dlc31`–`dlc52`) reuse event sequences across different titles. Where timings conflict, the title remains available for manual reactions. Skipping a title on the video shelf preserves the original pack index of every following title.

| Active pack | Synchronised clips in sub-index order |
| --- | --- |
| TU011010 | Grandma Drummer · Cake by the Ocean · Just Like Fire · Cat Plays Soccer Goalie · Party Rock |
| TU010950 | Dog Steals · The Sign · I Know What You Did · Grandma Drummer · Cake by the Ocean |
| TU010600 | Corgi Hop · Stay · Cheap Thrills · Dog Steals · The Sign |
| TU011880 | Hanazuki · Call Me Maybe · The Sign · Birthday Cake · Gangnam Style |
| TU011920 | Birthday Cake · Gangnam Style · Cake by the Ocean · Pirate Captain · Best Day of My Life |
| TU012640 | Pirate Captain · Best Day of My Life · Party Rock · Dog Pancake · Ho Hey |
| TU012700 | Dog Pancake · Ho Hey · Monster Mash · Ping Pong · No |
| TU012720 | Ping Pong · No · Make Some Noise · Bulldog Cowboy · U Can’t Touch This |
| TU012750 | Bulldog Cowboy · U Can’t Touch This · Jingle Bell Rock · Lumberjack · Down |
| TU012760 | Lumberjack · Jingle Bell Rock · Best Time Ever · Corgi Hop · Still Into You |
| TU022140 | Best Song · Gorilla · Cat Sing · Superfurb · Dog Hand |
| TU011090 | Cat Plays Soccer Goalie · We Don’t Talk Anymore · Boy Weightlifter · Make Some Noise |
| TU011100 | Boy Weightlifter · Pommel Mushroom |
| TU013390 | Jump · Gangnam Style · MLP Valentine |
| TU002560 | Nunchucks · Cat Takes Bath · My House |

The [player](../public/cinema.js) requests only the selected MP4 from the pinned archive with SHA-256 integrity metadata and plays a local blob. The download and pack check can run together. Clips with a reaction track wait for any pending check so the opening cue can fire. Video-only clips start as soon as the download finishes. Animation frames and media `timeupdate` events share one position in the active pack’s cue list. After a reconnect, a new scan must verify a matching track before the toy can join at the next cue. Pausing, seeking or leaving cancels pending reactions. Jumping ahead skips missed cues. The final event has `waitForEnd` set and a time of 99.9, or 0 on TU002560. We send it once on the media `ended` event. My House also has a separate opening cue at zero. This interpretation and the audible timing still need a physical toy check.

Example timings for TU011010 from [dlc16](https://github.com/Furby-ReConnect/Furby-Connect-World-CDN/blob/524043ed2bd3be3f65a40a2b8373491ea4afc4df/output/live/dlc/dlc16#L845)

| Clip | Sub-index | Cue times in seconds | Specifics including end |
| --- | ---: | --- | --- |
| Grandma Drummer | 0 | 1.02, 10.97, 15.94, 21.18 | 2–6 |
| Cake by the Ocean | 1 | 0.23, 16.33 | 3–5 |
| Just Like Fire | 2 | 0, 11.85 | 3–5 |
| Cat Plays Soccer Goalie | 3 | 1.44, 7.53, 13.83, 19.34 | 2–6 |
| Party Rock | 4 | 0.53, 15.74 | 3–5 |

### Movie pack downloads and activation

**Furby packs** in Movie Theatre and **Inside Furby** offer all 38 mapped English packs after a complete scan with a clear active state. The theatre also lists clip titles before pairing. The library uses the [slot capacities reported on hardware](https://github.com/taituo/fluffkit/blob/main/docs/companion.md#what-a-real-furby-taught-us). Two slots hold 2 MB, six hold 1 MB and six hold 0.5 MB. TU002560 needs slot 0 or 1. Ten packs fit any size. The remaining 27 require space among slots 0–7.

Only **Send & activate** in World or **Download & activate** and **Start restore** in Settings request a pinned English file from `media.furby-play.com`. The browser checks its byte count, Adler-32 and [SHA-256](../public/pack-index.js). When recovering a partial TU011010 with no active pack, it also compares the checksum of the corresponding prefix with Furby’s partial file report. It rereads all occupied slots and requires an unchanged inventory, including which pack is active, and enough free space.

[Hardware reports](https://github.com/taituo/fluffkit/blob/main/docs/companion.md#what-a-real-furby-taught-us) describe reboots when reusing a partial filename. The app announces a fresh `TU98####.DLC` name with `0x50` and lets Furby choose the slot. It never sends a delete or deactivate command. After `24 02` it sends up to 20 bytes per write on `dab90758`, one at a time. Each write runs alongside a 5 ms timer. The next chunk waits for both, so a slow Bluetooth bridge adds no extra fixed pause. The progress estimate uses the average rate since the first chunk and excludes final verification. An ambiguous write ends the transfer. Replaying an unnumbered chunk could duplicate data. See [FurBLE](https://github.com/pdjstone/furby-web-bluetooth/blob/master/furble.js) and [PyFluff](https://github.com/martinwoodward/PyFluff/blob/main/pyfluff/dlc.py).

After `24 05` and a delay for late errors, a fresh scan must show the new name, full size and Adler-32 alongside the unchanged earlier entries. Only then does the controller send load (`0x60` with the reported slot) and activate (`0x61`), waiting for `0xdc` after each. A final scan must show that slot active. A verified stored copy uses the same load, activate and final scan without a transfer. Earlier files must still be present. The toy reports metadata only, so the browser can check SHA-256 on the download only. Automated tests simulate the receiver. Transfer timing, activation and reaction audio still need confirmation on a physical toy.

For a physical test in iPad Safari with beacio, open **World → Movie Theatre → Furby packs**. Install TU022120 alongside TU011010, wait for **verified and active**, then select **Try reactions → Believer → 2**. Check the sound and motion on the toy. Switch back to TU011010 with **Activate** and try Just Like Fire. Confirm the selected pack in Stored packs and listen for the correct audio. [Hardware testing](https://github.com/taituo/fluffkit/blob/main/docs/companion.md#what-a-real-furby-taught-us) found that switching a stored pack can update movements immediately while audio needs a power cycle. Restart and reconnect if necessary.

## Write methods (54)

- `Packet`, `RSSIRequest`, `FirmwareVersionRequest`, `PowerChange`, `PowerReportRequest`
- `CommTest`, `TimestampSet`, `TimestampRequest`, `DisconnectRequest`, `AckModeRequest`
- `MuteAudioRequest`, `SetConnParamRequest`, `ConnParamRequest`, `MessageRequest`, `GPFirmwareVersionRequest`
- `FactoryDataTest`, `SetLCDBacklight`, `ToggleDebugScreen`, `SetBodyCamMotor`, `SetAntennaLED`
- `SetName`, `SetMoodMeter`, `SetState`, `EnableFurbyToFurbyReports`, `ToggleFurbyToFurbyScan`
- `ActivateGroups`, `GetActiveGroups`, `TimedActivateGroups`, `DeleteTimedGroups`, `SendNotification`
- `SendCustomNotification`, `LoadDLC`, `ActivateDLC`, `DeactivateDLC`, `GetSlotsInfo`
- `GetSlotInfo`, `DeleteSlot`, `ReturnToFactory`, `GetFreeSpace`, `FileTransferRequest`
- `FileTransferData`, `FastFileTransferData`, `FileDelete`, `GetFileSize`, `GetFileChecksum`
- `PlaySequenceMood`, `PlaySequenceIndex`, `PlaySequenceSubIndex`, `PlaySequenceSpecific`, `QueueSequenceMood`
- `QueueSequenceIndex`, `QueueSequenceSubIndex`, `QueueSequenceSpecific`, `CancelQueuedSequence`

## Packet names (61)

- `AckMode`, `BufferOverrun`, `CommTest`, `Disconnect`, `Firmware`
- `MuteAudio`, `PowerChange`, `PowerReport`, `RSSI`, `ReportConnParam`
- `SetConnParam`, `SetTimestamp`, `TimestampReport`, `CurrentMode`, `FactoryDataTest`
- `FurbyMet`, `FurbyToFurbyInfo`, `GPFirmware`, `ImHereSignal`, `Message`
- `PhysicalInputs`, `SetLCDBacklight`, `SetLanguage`, `SetMoodMeter`, `SetName`
- `SetState`, `ToggleDebugScreen`, `ToggleFurbyToFurby`, `ActivateDLC`, `DLCReport`
- `DeactivateDLC`, `LoadDLC`, `FastFileTransferData`, `FileDelete`, `FileTransferData`
- `FileTransferMessage`, `FileTransferRequest`, `GetFileChecksum`, `GetFileSize`, `GetFreeSpace`
- `ReturnToFactory`, `ActivateGroups`, `DeleteTimedGroups`, `GetActiveGroups`, `TimedActivateGroups`
- `CancelQueuedSequence`, `PlaySequenceIndex`, `PlaySequenceMood`, `PlaySequenceSpecific`, `PlaySequenceSubIndex`
- `QueueSequenceIndex`, `QueueSequenceMood`, `QueueSequenceSpecific`, `QueueSequenceSubIndex`, `SendCustomNotification`
- `SendNotification`, `SetAntennaLed`, `SetBodyCamMotor`, `DeleteSlot`, `GetSlotInfo`
- `GetSlotsInfo`

## First input group (16)

- `SensorHead`, `SensorTummy`, `SensorLeft`, `SensorRight`, `SwitchTail`
- `SwitchMouth`, `AntennaFront`, `AntennaBack`, `AntennaLeft`, `AntennaRight`
- `Unknown1`, `Unknown2`, `VoiceLow`, `VoiceHigh`, `SharpSound`
- `Music`

## Second input group (16)

- `TiltUpright`, `TiltUpsideDown`, `TiltLandscapeLeft`, `TiltLandscapeRight`, `TiltOnFace`
- `TiltOnBack`, `TiltLeft`, `TiltRight`, `TiltUNUSED`, `TiltShake`
- `TiltRightedAfterUpsideDown`, `TiltRockingOnBack`, `TiltRightedAfterRockingOnBack`, `TiltJolted`, `TiltPickedUp`
- `TiltThrown`

## Action names (76)

- `None`, `HeadSensor`, `TummySensor`, `LeftSideSensor`, `RightSideSensor`
- `BothSideSensors`, `Antenna`, `Tail`, `VoiceHigh`, `Shake`
- `UpsideDown`, `RightedUpAfterUpsideDown`, `RockingOnBack`, `RightedUpAfterRockingOnBack`, `MouthChew`
- `MouthFollowup`, `MouthMisc`, `BPMResponses`, `DanceMoves`, `TailPulledAndHeld`
- `SharpSound`, `Jolted`, `SickState`, `HungryState`, `HangoutUpright`
- `HangoutLyingOnBack`, `HangoutLyingOnFace`, `WakeUp`, `Sleep`, `Transformation`
- `Furby_2_Furby`, `Furbling`, `NamePhrases`, `Names`, `Connected`
- `Naming`, `Notifications`, `Entry_Exit`, `Daily_Spin`, `Egg_Nurture`
- `Menu_NPC`, `Achievements`, `Tasks`, `Talking_Furblings`, `Cinema`
- `World`, `Interactive_Objects`, `Info_Furbling`, `IAP`, `Storage`
- `Unlock`, `Expansion`, `Rewards`, `Surprise`, `Quests`
- `Awesome_Games`, `Nurture`, `Social_Media`, `Gifts`, `Inventory`
- `Special_Furbling`, `Daily_Tasks`, `AccessoryIsland`, `In_game_Creatures`, `Snapshot_Captured`
- `Physical_Play`, `SclInteractionBetweenFriends`, `Social_Cloud`, `Furbling_Learn_from_Furby`, `Furby_Learning`
- `Misc`, `Antenna_Sounds`, `NewContent`, `Food_Cannon`, `SleepMask`
- `AntennaButton`

## Spoken Furbish

The dictionary uses built-in reactions from the [bluefluff action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md). These are community transcriptions. The four command fields below are decimal, following the usual `13 00` prefix in hex. Name previews stay on input 33 even when the name and word have the same spelling.

| Word | Meaning | Input, index, subindex, specific | Listen for |
| --- | --- | --- | --- |
| Noo-lah | Friend | 39, 3, 1, 5 | End of a greeting |
| May-may | Love | 1, 3, 0, 11 | After a hum |
| Noo-loo | Happy | 6, 3, 0, 6 | Repeated |
| Ah-tah | Food | 15, 0, 2, 2 | Repeated in a line about eating |
| Loo-lay | Play | 24, 0, 0, 1 | Before the English translation |
| Ee-tay | Yes | 1, 0, 0, 6 | End of an exclamation |
| Boo-noo-loo | Sad | 9, 1, 1, 1 | Beginning of the line |
| Dah-no-lah | Party | 9, 3, 0, 3 | After a cheer |
| Ah-may | Pet | 1, 0, 0, 0 | Beginning of the line |
| Doo-moh | Please | 25, 0, 0, 3 | Before a request for a scratch |
| May-lah | Hug | 5, 3, 0, 1 | After the word for big |
| Oo-nye | You | 3, 3, 0, 7 | After a giggle |

On a connected 2016 toy, use **Dictionary → Words** to play each example. Check that the target is audible at the indicated point. In **Practice**, try **Replay**, answer during the clue and listen for praise (39, 1, 9, 0) after it finishes. A wrong answer should let you retry quietly. Closing the dictionary during a clue should cancel pending praise. The browser tests verify command order with simulated Bluetooth. The clips and timing still need confirmation by ear.

## Personalities

Use [Personality Dreams in the community action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md#74---personality-dreams) for greetings and discoveries. The four decimal action fields are 74, 0, group and clip. Pat and tummy reactions use shorter built-in actions. All use the regular playback command (`13 00` in hex) and antenna colours use `14`. Selecting a personality writes only to the world save. The feature never requests or modifies packs, firmware or the toy's stored settings.

| Style | Group | Greeting clip | Head then tummy | Second combination | Second clip |
| --- | --- | --- | --- | --- | --- |
| DJ | 0 | 0 | 1 | Tummy twice | 2 |
| Princess | 1 | 0 | 1 | Head twice | 2 |
| Ninja | 2 | 0 | 1 | Tummy then head | 2 |
| Pirate | 3 | 2 | 0 | Tummy twice | 1 |
| Cat | 5 | 0 | 1 | Head twice | 2 |
| Popstar | 4 | 2 | 0 | Tummy then head | 1 |

On a real toy, preview each greeting and compare its light with the picker. Try each combination with separate taps within 6.5 seconds, releasing each sensor before repeating it. Try a quick switch while a recording is playing, then disconnect and reconnect. Check that no old reaction starts after the switch. With conversations off, reconnecting should be quiet. The simulated Bluetooth tests check command order. The recordings and timing need confirmation on hardware.
