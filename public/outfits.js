// Signature costumes belong to the roster, even when a player renames a pet.
// Keep the two colours together for the 3D pieces and the illustrated versions.
function outfit(role,greeting,colour,detail,pieces) {
  const coversCrest=!!pieces.hat && !['phones','muffs','ribbon'].includes(pieces.hat);
  return {role,greeting,colour,detail,coversCrest,...pieces};
}

export const outfits={
  Pip:outfit('Bookworm','One more chapter?','#282452','#ff6245',{frames:'round',wear:'bow'}),
  Mochi:outfit('Dreamer','Five more minutes…','#8654d9','#fff4aa',{hat:'nightcap',wear:'pyjamas'}),
  Fin:outfit('Captain','All paws on deck!','#fff9e9','#ed3948',{hat:'sailor',wear:'tie'}),
  Sunny:outfit('Beach bum','Race you to the waves!','#008d99','#ff5086',{frames:'cat',wear:'lei'}),
  Plum:outfit('DJ','Drop the beat!','#37205e','#ffd644',{hat:'phones',wear:'note'}),
  Pepper:outfit('Slugger','Catch this!','#d82543','#fff7cc',{hat:'cap',wear:'jersey'}),

  Pebble:outfit('Trail scout','I found a shortcut!','#ffcc72','#188363',{hat:'safari',wear:'tie'}),
  Honey:outfit('Baker','Lick the spoon?','#fffcf4','#e63356',{hat:'chef',wear:'apron'}),
  Frost:outfit('Skier','Last one down is a snowball!','#172c65','#ff524a',{frames:'goggles',wear:'scarf'}),

  Cloud:outfit('Snow angel','Let’s catch snowflakes!','#f28bc5','#56e6dc',{hat:'muffs',wear:'scarf'}),
  Buttercup:outfit('Gardener','My daisies just bloomed!','#ffbf47','#318661',{hat:'straw',wear:'flower'}),
  Lagoon:outfit('Diver','I spotted a seahorse!','#104773','#ff6638',{frames:'goggles',wear:'float'}),

  Dusk:outfit('Magician','Pick a card!','#201630','#df54e8',{hat:'top',wear:'cape'}),
  Maple:outfit('Rancher','Howdy, partner!','#914324','#fa3936',{hat:'cowboy',wear:'tie'}),
  Mint:outfit('Matchmaker','Who needs a hug?','#ec3975','#fff2df',{frames:'heart',wear:'dots'}),

  Misty:outfit('Wizard','Poof! You’re a frog!','#463591','#ffce45',{hat:'wizard',wear:'cape'}),
  Marigold:outfit('Queen','Cake for everyone!','#a91c59','#ffe153',{hat:'tiara',wear:'royal'}),
  Skye:outfit('Superhero','To the rescue!','#253190','#ef304b',{frames:'mask',wear:'cape'}),

  Moon:outfit('Stargazer','A shooting star! Wish!','#ffcc4a','#5548ae',{frames:'round',wear:'moon'}),
  Saffron:outfit('Ballerina','Twirl with me!','#e83578','#ffadc3',{hat:'ribbon',wear:'tutu'}),
  Snow:outfit('Conductor','And a one, two, three!','#282844','#ed3f59',{hat:'top',wear:'tux'}),

  Ash:outfit('Inventor','It only smokes a little!','#1c6785','#ffb733',{hat:'pilot',wear:'overalls'}),
  Peach:outfit('Painter','You’ve got paint on you!','#df3253','#424caa',{hat:'beret',wear:'paint'}),
  Ripple:outfit('Swimmer','Pop the bubbles!','#572d91','#ff5c91',{frames:'round',wear:'float'}),
  Splash:outfit('Lifeguard','No running by the pool!','#f53447','#ffec70',{hat:'visor',wear:'whistle'})
};
