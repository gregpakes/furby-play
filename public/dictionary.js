// The 2016 Connect name picker uses two syllables. Name meanings are
// independent of conversational Furbish, even where the spelling overlaps.
const endings = ['Bay','Boh','Boo','Dah','Doh','Doo','Kah','Koh','Tah','Toh'];
const meanings = {
  Ah: ["Happy Snuggler","Tiger Paws","Sugar Beach","Bear Hug","Bubble Bath","Cotton Candy","One Scoop","1000 Squeezes","Big Eats","Touch Down"],
  Bee: ["Hot Sizzle","Dancing Machine","Strong Beak","Big Gossip","Sweety Pie","Diamond Sparkles","Hot Dog","Rainbow Sprinkles","Honey Bunny","Star Light"],
  Dah: ["Chubby Cheeks","Shiny Celebrity","Poopy Pants","Big Daddy","Whale Sock","Big Splash","Smooth Dude","Star Runner","Big Spender","Big Bang"],
  Day: ["Chatty Bug","Fuzzy Tummy","Puppy Power","Big Fluff","Powder Puff","Rainbow Maker","Fuzzy Pumpkin","Moon Tiger","Lazer Bean","Belly Button"],
  Dee: ["Tiny Tot","Little Booger","Little Squeek","Elephant Hamster","Little Dude","Tiny Sun","Little Peanut","Little Monster","Baby Cupcake","Twinkle Toes"],
  Doo: ["Gourmet Spinach","Fire Sparkle","Motor Mouth","Handy Feet","Lazy Tummy","Smell Good","Shiny Princess","Big Heart","Shark Pig","Dancing Eyes"],
  Kee: ["Happy Tail","Bright Eyes","Space Traveler","Secret Power","Snow Flake","Floppy Ears","Busy Beak","Butter Tongue","Party Animal","Tail of Truth"],
  Loo: ["Silly Magnet","Goofy Gabber","Serious Smile","Big Funny","Jelly Belly","Furdonkulous","Joke Mountain","Crazy Heart","Hairy Joker","Happy Giggles"],
  May: ["Sometimes Maybe","Kissy Face","Robot Dancer","Loud Bark","Walkie Talkie","Fluffy Marshmallow","Furry Slippers","Speeding Turtle","Big Smooch","Busy Bee"],
  Noo: ["Golden Peanut","Sleeping Booty","Bull Kitty","Jumping Heart","Mess Builder","Cloud Sailor","Sugar Snapper","Starry Glitter","Ice Dream","Happy Cheeks"],
  Tay: ["Secret Sparkles","Swift Kicks","Candy Chomper","Big Magic","Flying Monkey","Big Smile","Seashell Whisper","Balloon Popper","Fire Weasel","Liquid Metal"],
  Toh: ["Little BigEars","Star Catcher","Ghost Foot","Big Muscle","Cookie Dough","Glitter Pebble","Puddle Hopper","Singing Waterfall","Moon Beamer","Season Keeper"],
  Way: ["Laughing Belly","Sweet Treat","Standing Donkey","Big Noodle","Sunset Dreamer","Giggle Master","Deep Tinker","Mad Science","Wacky Prank","Extra Sprinkles"]
};

// Common words from several generations. The third field holds spelling variants.
const words = [
  ['Noo-lah','Friend','buddy'], ['May-may','Love'], ['May-lah','Hug'], ['May-tah','Kiss'],
  ['Ah-tah','Food','feed'], ['Ay-tay','Hungry','a-tay eat'], ['Ah-ah','Eat'], ['Oo-loo','Full'],
  ['Yumm-wah','Tasty','delicious'], ['Nee-may','Sweet'], ['Wah-tah','Water'], ['Oo-koo','Cold'],
  ['Kah','I or me','my'], ['Oo-nye','You','u-nye'], ['Ee-tay','Yes','e-tah'], ['Boo','No or stop'],
  ['Doo?','What?','question'], ['Doo-moh','Please'], ['Dah-kah','Thanks'], ['Ah-noo','Help'],
  ['Koh-koh','Again','more'], ['Toh-dye','Finished','done'], ['May-bee','Maybe'],
  ['Noo-loo','Happy'], ['Boo-noo-loo','Sad'], ['Boh-bay','Worried','scared'],
  ['Ee-day','Good','e-day okay'], ['Doo-loo','Funny'], ['Doo-ay','Fun'], ['Loo-loo','Joke'],
  ['Loo-lay','Play'], ['Doo-ay-loo-lah','Game'], ['Who-bye','Hide'], ['Noh-lah','Dance'],
  ['Dah-no-lah','Party'], ['Wee-tee','Sing'], ['Wah-tee','Song'], ['Ee-kah lee-koo','Music'],
  ['Lee-koo','Sound'], ['Ay-ay','Look','see'], ['Noo-noo','Talk'], ['Nee-tye','Tickle'],
  ['Ah-may','Pet'], ['Dee-tee-tah','Tail'], ['Koo-bah','Shake'], ['Way-loh','Sleep'],
  ['Way-loo','Dream'], ['Dah','Big'], ['Dee','Little','small'], ['Mee-mee','Very'],
  ['Oo-tye','Up','u-tye'], ['Nah-bah','Down'], ['Ay-loh','Light','a-loh'], ['Dah-ay-loh','Sun'],
  ['Tee-tah','Tree'], ['Lay-lah','Home'], ['Tah-ee-day','Gift','present'], ['Toh-loo','Like']
];
const phrases = [
  ['Kah may-may oo-nye','I love you'], ['Oo-nye boh doo?','How are you?'],
  ['Dah-ay-loh oo-tye','Good morning'], ['Dah-ay-loh nah-bah','Good night'],
  ['Dah-kah oo-nye','Thank you'], ['Kah toh-loo oo-nye','I like you'],
  ['Kah ay-tay','I’m hungry','kah a-tay'], ['Kah noo-loo','I’m happy'],
  ['May-lah doo-moh','A hug, please'], ['Ah-may koh-koh','Pet me again'],
  ['Kah toh-loo ee-kah lee-koo','I like music'], ['Dah doo-ay!','So much fun!']
];
const names = Object.entries(meanings).flatMap(([first,row]) =>
  row.map((meaning,i)=>[first+'-'+endings[i],meaning]));
const compact = value => value.toLowerCase().replace(/[^a-z0-9]/g,'');
let voice = 0;
const entries = Object.entries({Words:words,Phrases:phrases,Names:names}).flatMap(([group,list]) =>
  list.map(([term,english,other=''])=>({
    term, english, group, keys:[term,english,other].map(compact),
    // Input 33 skips Tay-Tah. Later recordings continue without a gap.
    recording:group==='Names' && term!=='Tay-Tah' ? voice++ : null
  })));

export function lookup(query, group='All') {
  const q = compact(query);
  const found = entries.filter(e=>(group==='All' || group===e.group) && e.keys.some(k=>k.includes(q)));
  if (!q) return found;
  const score = e => e.keys.includes(q) ? 0 : e.keys.some(k=>k.startsWith(q)) ? 1 : 2;
  return found.sort((a,b)=>score(a)-score(b));
}

export function dictionary(connection, sync) {
  const book = document.getElementById('dictionary');
  const field = book.querySelector('input');
  const results = book.querySelector('ul');
  const feedback = book.querySelector('[role=status]');
  const filters = book.querySelectorAll('[data-filter]');
  let group = 'All', online, lifetime;
  function display() {
    online = connection.state==='connected';
    const rows = lookup(field.value,group);
    feedback.textContent = rows.length ? rows.length+' '+(rows.length===1?'match':'matches') : 'No matches. Try a shorter sound or an English word.';
    for (const b of filters) b.setAttribute('aria-pressed',String(b.dataset.filter===group));
    book.querySelector('small').textContent = group==='Names'
      ? online ? 'Hear a name on Furby. His name stays the same.' : 'Connect Furby to hear names.'
      : 'Furbish varies between toys. Name meanings are separate.';
    // Only the static glossary is used as markup. Search text stays in the input.
    results.innerHTML = rows.map(row =>
      `<li><div><strong>${row.term}</strong><span>${row.english}</span></div>
        ${online && row.recording!==null ? `<button data-recording="${row.recording}" aria-label="Hear ${row.term} on Furby">Hear</button>` :
          `<em>${row.group==='Names'?'Name':row.group==='Phrases'?'Phrase':'Word'}</em>`}</li>`).join('');
    results.scrollTop = 0;
  }
  field.oninput = display;
  for (const b of filters) b.onclick = () => {group=b.dataset.filter;display();};
  results.onclick = event=>{
    const button = event.target.closest('[data-recording]');
    if (!button || !online) return;
    connection.toy.sayName(Number(button.dataset.recording),lifetime.signal);
    feedback.textContent = button.getAttribute('aria-label');
  };
  book.querySelector('[data-close]').onclick = ()=>book.close();
  book.onclose = ()=>{lifetime.abort();sync();};
  for (const btn of document.querySelectorAll('[data-dictionary]')) {
    btn.onclick = ()=>{
      lifetime = new AbortController();
      book.showModal();
      sync();
      display();
    };
  }
  return ()=>{if(book.open && online!==(connection.state==='connected'))display();};
}
