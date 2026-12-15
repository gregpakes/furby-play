// Keyed by the original roster names, never by editable nicknames.
// The same colours and motifs travel from the album to the 3D trail.
function look(coat,accent,trim,iris,pattern,crest) {
  const ink=['spots','rays','leaves','flames','diamonds'].includes(pattern)?trim:accent;
  return {coat,accent,trim,iris,pattern,ink,crest};
}

export const looks={
  Pip:       look('#51e4bf','#087f83','#c4f550','#20bc83','leaves','sprout'),
  Mochi:     look('#ff99c7','#cf3278','#fff3e0','#974dec','spots','puffs'),
  Fin:       look('#5dcfff','#1953bd','#82fff1','#ffad16','waves','fin'),
  Sunny:     look('#ffdc56','#e96524','#fff3ab','#04c3c8','rays','sun'),
  Plum:      look('#d665e9','#672393','#ff98d4','#4adedd','diamonds','wings'),
  Pepper:    look('#ff785d','#b7254c','#ffdb43','#82cb21','tiger','flame'),

  Pebble:    look('#98aac4','#344875','#91f6bd','#45d1ee','spots','sprout'),
  Honey:     look('#ffbf32','#85401e','#fff694','#69a924','bands','flower'),
  Frost:     look('#cbfbff','#3c80cc','#9cb0ff','#368be6','diamonds','crystal'),

  Cloud:     look('#f8f3ff','#8062ca','#ffaacb','#42bbef','scallops','puffs'),
  Buttercup: look('#fff38b','#ce5a38','#ff9c50','#7d50cf','spots','flower'),
  Lagoon:    look('#0acac4','#3146a6','#97ffec','#f99a2e','waves','puffs'),

  Dusk:      look('#554181','#231c52','#ff8ca2','#ffac1c','mask','tufts'),
  Maple:     look('#ff922e','#622637','#ffe4ab','#29c98b','tiger','tufts'),
  Mint:      look('#a2f6cd','#126a72','#ff99a8','#438fff','mask','fin'),

  Misty:     look('#ac99eb','#54399b','#ffdc89','#2ed2b0','scallops','crown'),
  Marigold:  look('#ffac27','#ab2456','#ffec75','#8f43c0','diamonds','crown'),
  Skye:      look('#71b2ff','#393692','#fff288','#ef738c','rays','crown'),

  Moon:      look('#383076','#191848','#6cefff','#8c94ff','spots','wings'),
  Saffron:   look('#ffca40','#742751','#ff733d','#25c2c9','bands','wings'),
  Snow:      look('#fffafa','#496b9e','#9dd9ff','#af52df','leaves','wings'),

  Ash:       look('#596481','#252239','#ff8152','#ffb12d','flames','crystal'),
  Peach:     look('#ffb58c','#d63b68','#ffe37a','#36ad92','flames','flame'),
  Ripple:    look('#80e9ff','#2756a5','#ffadc8','#5837ac','spots','puffs'),
  Splash:    look('#389fff','#34379a','#5effea','#ff7c47','flames','fin')
};
