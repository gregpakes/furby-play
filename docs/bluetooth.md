# Bluetooth findings for Android build 46846

The lists below are a static inventory of matching names in Unity metadata. Run `python3 scripts/catalogue.py /path/to/main.46846.com.hasbro.FurbyWorldAPPSTORE.obb` to repeat the scan. The names do not establish packet numbers, firmware support or the exact behaviour of a toy. Some internal names may be absent or shared with unrelated code.

Furby Play uses [GeneralPlus](https://github.com/Jeija/bluefluff/blob/master/doc/generalplus.md) for built-in reactions, lights, keepalive and sensor streaming. It never writes mood, name, firmware, files or motor settings. World saves live on the iPad.

The [FurBLE example](https://github.com/pdjstone/furby-web-bluetooth/blob/master/furble.js) maps orientation bits in byte 4 of a 0x21 report (counting from zero). Flying inverts the raw left and right tilt to match a toy facing the player. Side taps and Diving use their previous mapping. Test by gently tipping left, returning upright and tipping right. Shake, rocking and pickup flags in byte 3 are inferred from the second group and need hardware confirmation. The toilet and egg nest accept a fresh pickup report (TiltPickedUp, mask 0x40) as one option. This signal cannot tell where Furby is relative to the screen. The two side contacts are tracked independently so bringing a second hand to the toy works when the other side is already held. A held tail is timed locally. Sound detection and audio capture are unused.

The [action list](https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md) labels action 71 as eight scale notes. One real toy says the same syllable at different pitches. The keyboard sends pitched vocal commands by default. The vocal queue listens for GeneralPlus SequenceEnded (20 0e) after a note and enforces a minimum 1.8-second interval. A playing report extends the wait to a maximum of 3.5 seconds. Bluetooth writes, keepalives and physical sensor notifications continue during the wait. Test timing on the physical toy. The browser plays a locally generated WAV for each tap or tune, with Web Audio as a fallback.

For Dance Party and Fishing, input 24 supplies spoken prompts for the tail, tummy, sides and mouth. Connected Dance Party uses inputs 17 and 18 for its invitation, dance breaks and song. The specifics of the silent dance movements are uncertain. The game rules are original and use public command descriptions. Verify the actual phrases, movements and timing on the toy.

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
