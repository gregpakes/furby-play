# Furbling looks

![All 24 Furby Play residents, from Pip to Splash, rendered with the World models](furbling-looks.png)

Find a friend by their markings as well as their colour. Honey has wide bands and a flower, Maple has broken tiger stripes and pointed tufts, and Moon has bright spots and a winged crest. Nest siblings share an ear shape and a gold star. Open **Furblings** to see who’s who. In **World**, tap a Furbling to read their greeting. If they need care, they’ll ask for it first. Outfits come off for a wash and go back on afterwards.

| Star Furbling | Signature look | Nest family | Siblings |
| --- | --- | --- | --- |
| Pip the bookworm | Round glasses and a red bow tie | Little Sprouts | Pebble the trail scout, Honey the baker, Frost the skier |
| Mochi the dreamer | Nightcap and purple pyjamas | Cloud Hoppers | Cloud the snow angel, Buttercup the gardener, Lagoon the diver |
| Fin the captain | Sailor hat and red neckerchief | Wild Whiskers | Dusk the magician, Maple the rancher, Mint the matchmaker |
| Sunny the beach bum | Cat-eye glasses and a lei | Royal Stars | Misty the wizard, Marigold the queen, Skye the superhero |
| Plum the DJ | Headphones and a music note pendant | Moon Moths | Moon the stargazer, Saffron the ballerina, Snow the conductor |
| Pepper the slugger | Baseball cap and jersey | Fire Fuzzies | Ash the inventor, Peach the painter, Splash the lifeguard |

## The five retail Furby Connect toys

[Hasbro’s launch announcement](https://newsroom.hasbro.com/news-releases/news-release-details/furby-connect-brings-fans-world-surprises) introduced Pink and Teal and described three further colours. The [Connect catalogue](https://official-furby.fandom.com/wiki/Furby_Connect) and [Furbylogy](https://furbylogy.fyi/en/encyclopedia/furby-connect/) distinguish the five retail colours from prototypes.

| Colour | Visual cues |
| --- | --- |
| [Teal](https://official-furby.fandom.com/wiki/Teal_Furby_Connect) | Green-blue coat, cyan rings, dark teal inside the ears |
| [Pink](https://official-furby.fandom.com/wiki/Pink_Furby_Connect) | Soft pink coat with hotter pink ear centres and feet |
| [Blue](https://official-furby.fandom.com/wiki/Blue_Furby_Connect) | Sky-blue fur and rings with much deeper blue ear centres |
| Magenta | Saturated purple-pink fur, darker purple detailing |
| Coral | Warm orange-pink fur with stronger red-orange detailing |

The toys share a yellow beak, separate eye rings, large ears, a light-up antenna and a tail. The repeated colour on the ears, eyes and feet makes each toy recognisable even when most of its fur is hidden.

## The 79 Furblings in Connect World

I checked the Android 2.2.2 expansion, build 46846. Under `assets/live/AssetBundles/Android/furbling/`, the `moduleconfig` bundle links each character to its family, prefab and eye texture. Following those links gives **79 entries in 25 families** and nine eye textures in use. The configuration has 28 common, 21 rare, 14 super rare, seven legendary and nine promotional entries. Counting every prefab would also pick up unused designs.

The table groups those entries by family ID. It uses readable names for the characters, cross-checked against the [community family list](https://official-furby.fandom.com/wiki/Furby_Connect_World/List_of_Virtual_Furblings). Colour notes describe the local art files. Lighting, movement and accessories can change the appearance in play.

| Family | Members and distinguishing details |
| --- | --- |
| Thrill Seekers | Wrestler in red and gold, coral Surfer with pale motifs, cyan and pink Roller Skater, violet Skateboarder |
| Circus | Peach-pink Cotton Candy, blue Cannon Flyer with gold zigzags, blue Acrobat with lime trim |
| College | Orange TV Lover with lilac trim, pink Cheerleader with a chevron, blue Geek with pink frames |
| Dance Party | Mauve Hip-hop dancer, hot pink Dancer with teal trim, neon Glowstick on a dark base |
| Dinosaur | Black, teal and red dinosaur themes |
| Elementals | Earth with foliage, Ice with a frosty blue fade, dark Lightning with yellow trim, Fire with a bright flame border |
| Gassy | Yellow Explosive Farter, red Farter with blue trim, purple Burper with green trim |
| Healthy Living | Golden Fruit Lover, indigo Vegetarian, rose Fitness fan, turquoise Beach Lover with a warm band |
| High School | Mint Chatty with pink trim, orange Gym fan, purple Bubble Gum with white dots |
| Indie Music | Cream Loud with red trim, purple Emo with a small star, berry Indie Rock with dark detailing |
| Magic | Purple Wizard with gold edging, dark Sorceress with a heart, green Fairy with a leafy edge, grey and bronze Potion Master |
| Mariachi | Trumpet, Guitar and Violin share dark coats with red, purple and turquoise trim respectively |
| Outer Space | Speckled blue Moon, orange Astronaut with dark equipment, fiery yellow Sun |
| Panda | Purple, coral and pink panda themes |
| Lazy | Teal Sleepy with pink trim, blue Sneezy with orange trim, red Sickly with yellow trim |
| Royalty | Gold Pharaoh with blue trim, cream Roman with a red sash, steel-blue Knight |
| Science | Pink and blue Laser Eyes, golden Scientist with a drip pattern, russet Hoverboard rider with blue trim |
| Seasonal | Purple Halloween with a ghost, dark Candy Skull with a framed motif, striped Candy Cane, red and gold Lunar New Year |
| Slobs | Pale blue Messy, olive Smelly, ochre Bad Breath |
| Super Heroes | Blue Hurricane with a mask, chocolate Super Jumper with turquoise trim, red Super Speed with yellow bolts |
| Tiger | Yellow and blue tiger themes |
| Time Era | Gold Viking, tan Cowboy with a dark band, purple Napoleon with a white emblem |
| Friendship | Star Skater in blue and lime |
| Hungry | Tan Meat Eater, purple Junk Food fan, yellow Greedy with red trim, lilac Sweet Tooth with pink trim |
| Youthful | Lime Happy, red Bouncy, green Hyper and deep pink Giggly |

Furby Play uses original artwork. The roster in [looks.js](../public/looks.js) pairs a coat and trim with a pattern, crest and iris colour. The [outfit list](../public/outfits.js) adds a role, a greeting and matching clothing. The game selects them by permanent kind, so nicknames, arrival order and washing cannot change a friend's design.

## What to watch for in World

During a pause on the trail, each Furbling can perform a short [3D animation](../meadow/routines.js). The movements also carry through to their walks. Look for Mochi’s sleepy sway, Plum’s bounce and Fin’s high steps.

| Furbling | Favourite pastime | Furbling | Favourite pastime |
| --- | --- | --- | --- |
| Pip | Follows the lines in a book and turns a page | Mochi | Nods off until a sleep bubble pops |
| Fin | Scans the horizon through a telescope | Sunny | Keeps a beach ball in the air with both feet |
| Plum | Bounces to a beat as notes float up | Pepper | Kicks a baseball high and watches it fall |
| Pebble | Searches the ground with a magnifying glass | Honey | Flips a buttered pancake |
| Frost | Slaloms and lands in a spray of snow | Cloud | Catches a snowflake on the beak and sneezes |
| Buttercup | Smells a flower as it opens | Lagoon | Blows a trail of bubbles |
| Dusk | Fans and flips three cards | Maple | Dances a two-step and winks |
| Mint | Blows a heart-shaped kiss | Misty | Conjures a ring of stars |
| Marigold | Greets the crowd with a curtsy | Skye | Leaps into the air and lands with a puff |
| Moon | Follows a shooting star | Saffron | Spins on one foot and takes a bow |
| Snow | Conducts with a baton | Ash | Startles when a spinning gear starts smoking |
| Peach | Paints a colourful arch | Splash | Scans the water and signals with a whistle |

With a neighbour nearby, a solo trick can get a [reaction](../meadow/together.js). A friend might shush everyone when Mochi falls asleep or ask Honey to save them a pancake. Pairs also play catch, dance in imitation of each other and chat about what to play. Pip suggests story time and Peach wants to paint a rainbow.

The routines give way to play and care. They earn no rewards, make no sound and stay off with reduced motion enabled.
