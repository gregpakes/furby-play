# What you could play in Furby Connect World 2.2.2

The original app gave the physical Furby and the little on-screen Furblings different jobs. Furblings gathered supplies. Feeding the toy could start a short game where Furby asked for help, waited for a particular touch and reacted to what the player did.

These findings come from reading the Android build 46846 APK and matching expansion offline. I checked the English prompts against the Unity configuration, event sequences and game code metadata. I haven't run the original app with a toy. A configured interaction may depend on progress, language or downloaded content.

## Play with the physical toy

**Food Cannon.** Drag food into the launcher and pull the lever. The app had separate reactions when the player loaded food and when Furby ate it. It tracked preferences and fullness. Some foods triggered a follow-up activity.

| Food or effect | What the player did | What the files show |
| --- | --- | --- |
| Fizzy drink | Shake Furby | A five-second prompt, a response to the shake and burps |
| Gassy food | Pull Furby's tail | A seven-second window and a sequence of fart reactions |
| Messy fruit | Touch the tongue when fruit gets stuck, then wipe the splat off the screen | A ten-second mouth prompt followed by a spit reaction and a cleanup game |
| Cold food | Clear the frost and pat Furby's head for brain freeze | A wipe stage, a head-pat prompt and a recovery reaction |
| Steaming food | Wipe steam from the screen | The cleanup succeeds once half the affected area is clear |
| Spicy food | Pull the tail | A separate response where Furby spits the food out |
| Liquid spray | Poke the tummy | The liquid spray sequence listens for a tummy press |

The times above apply to individual prompts. Some sequences repeat a prompt before giving up.

**Toilet.** Food affected what happened later. When Furby needed to go, the player held the toy over the on-screen toilet and squeezed its sides. The files contain different outcomes for fizzy, sweet, cold, messy and gassy foods, along with a reward prompt.

The default toilet sequence starts with a hold-over-device event (26), then a spoken squeeze request and a squeeze event (19). The English prompt asks the player to hold Furby above the toilet. I found no instruction to rest the toy on the glass. The input list includes a pickup signal (`TiltPickedUp`, index 14 in the second group), but the configuration alone does not establish exactly how the original app detected the hold. Furby Play accepts lifting as a shortcut and also lets the player tap the tummy, either side or the picture.

**Eggs.** Playing with the connected toy could earn Silver, Gold or Diamond eggs. The laying sequence includes a squeeze and a celebration. There was also an egg machine with a crank, timed nests and a hatching activity.

**Learning and music.** A teaching sequence asks for three antenna wiggles within eight seconds and leads to a dance demonstration. The Movie Theater let Furby react to clips and sing along. Its prompts mention downloads, so the local files alone cannot establish which videos would play today.

## What the four clubs did

Players repaired clubs, dragged in Furblings and returned to collect the items they earned. Each level added a place for another Furbling. Traits influenced collection speed, rarity and quantity. Here are the configured Furbling counts for levels 1 through 4.

| Club | Each place provided | Level 1 | Level 2 | Level 3 | Level 4 |
| --- | --- | ---: | ---: | ---: | ---: |
| Party | Dance space | 2 | 10 | 18 | 26 |
| Fishing | Fishing spot | 3 | 14 | 22 | 30 |
| Diving | Submarine | 8 | 16 | 24 | 34 |
| Flying | Airship | 12 | 20 | 28 | 40 |

Trees supplied food, water flowers supplied cleaning items, and crystals supplied care items. Quests rewarded assigning Furblings, collecting supplies, caring for friends and hatching eggs. The original tutorial includes repairing a club and waiting for a Furbling to start its task. I found no evidence of the timed reel, lane steering or memory rounds used in Furby Play.

## Where to check

- The APK includes the native Unity libraries. The expansion contains the game-specific configuration and the English text.
- In the expansion under `assets/live/AssetBundles/Android/`, inspect `localization/text.en` for the club instructions, quests, physical prompts and toy features. Check `club/moduleconfig` for the level table and `ftue/moduleconfig` for tutorial steps.
- In `furby/moduleconfig`, follow the food tags in `FurbyReactionsConfig` to each reaction's `CannonLoaded` and `CannonFired` events. Follow `SuccessFile` to see what comes next. For example, the messy fruit path continues through `MessyFruitSpit` and `MessyFruitSuccess`.
- The Unity metadata in `assets/bin/Data/Managed/Metadata/global-metadata.dat` names the physical inputs, wipe interaction, club task timers and reward collection methods. The extracted game files remain outside this repository.
