import { waitForCue } from './furby.js';
import { examples } from './furbish.js';
import { practice } from './practice.js';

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
    term, english, group, example:group==='Words' && examples.find(e=>e.term===term),
    keys:[term,english,other].map(compact),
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

export function dictionary(connection, vocabulary) {
  const book = document.getElementById('dictionary');
  const field = book.querySelector('input');
  const results = book.querySelector('ul');
  const feedback = book.querySelector('#bookStatus');
  const note = book.querySelector('small');
  const game = book.querySelector('#practice');
  const filters = book.querySelectorAll('[data-filter]');
  const toy = connection.toy;
  let group = 'All', online, lifetime = new AbortController();
  let pending = Promise.resolve(), busy = false;
  const quiz = practice(vocabulary,new Map(words),term=>
    speak(signal=>term ? toy.sayWord(term,signal) : toy.praise(signal)));

  function lock(value) {
    busy = value;
    for (const button of book.querySelectorAll('[data-recording],[data-example],#repeatWord,#nextWord')) {
      button.disabled = value;
    }
  }
  function cancel() {
    lifetime.abort();
    lifetime = new AbortController();
    pending = Promise.resolve();
    lock(false);
  }
  // Answers can arrive mid-clue. Queue the praise behind it, and honour the
  // previous recording's remaining time even after a quick close/reopen.
  function speak(send) {
    if (!online || book.hidden || document.hidden) return;
    const {signal} = lifetime;
    lock(true);
    const job = pending = pending.then(async()=>{
      await waitForCue(toy.vocalDelay,signal);
      if (!signal.aborted && !book.hidden && !document.hidden) await send(signal);
    });
    job.finally(()=>{if (pending===job) lock(false);});
  }

  book.querySelector('#browse').onclick = ()=>select('All');
  function display() {
    for (const b of filters) b.setAttribute('aria-pressed',String(b.dataset.filter===group));
    const learning = group==='Practice';
    book.querySelector('#browse').setAttribute('aria-pressed',String(!learning));
    book.querySelector('.bookFilters').hidden = learning;
    field.hidden = results.hidden = feedback.hidden = note.hidden = learning;
    game.hidden = !learning;
    if (learning) return quiz.start(online);
    const rows = lookup(field.value,group);
    feedback.textContent = rows.length ? rows.length+' '+(rows.length===1?'match':'matches') : 'No matches. Try a shorter sound or an English word.';
    note.textContent = group==='Names'
      ? online ? 'Hear a name on Furby. His name stays the same.' : 'Connect Furby to hear names.'
      : online ? 'Listen for the word in Furby’s line. Name meanings are separate.' : 'Connect Furby to hear examples, or practise with text.';
    // Only the static glossary is used as markup. Search text stays in the input.
    results.innerHTML = rows.map(row=>{
      const example = row.example;
      const label = row.group==='Names'?'Name':row.group==='Phrases'?'Phrase':'Word';
      const detail = example ? '<div class="where">'+example.hint+'</div>' : '';
      const score = example && vocabulary.scores[row.term];
      const mark = score ? '<div class="wordMark">'+(score===2?'✓ Mastered':'1 of 2 correct')+'</div>' : '';
      const control = online && row.recording!==null
        ? `<button data-recording="${row.recording}" aria-label="Hear ${row.term} on Furby">Hear</button>`
        : online && example ? `<button data-example="${row.term}" aria-label="Hear example for ${row.term}">Hear example</button>` : '<em>'+label+'</em>';
      return `<li><div><strong>${row.term}</strong><span>${row.english}</span>${online?detail:''}${mark}</div>${control}</li>`;
    }).join('');
    lock(busy);
    results.scrollTop = 0;
  }
  field.oninput = display;
  function select(next) {
    if (group===next) return;
    cancel();
    group=next;
    display();
  }
  for (const b of filters) b.onclick = ()=>select(b.dataset.filter);
  results.onclick = event=>{
    const button = event.target.closest('[data-recording],[data-example]');
    if (!button || busy || !online) return;
    const {example,recording} = button.dataset;
    speak(signal=>example ? toy.sayWord(example,signal) : toy.sayName(Number(recording),signal));
    feedback.textContent = button.getAttribute('aria-label');
  };
  document.getElementById('backups').addEventListener('close',()=>{
    if (book.hidden) return;
    if (group==='Practice') quiz.sync(online);
    else display();
  });
  return {
    show(visible) {
      cancel();
      book.hidden = !visible;
      if (!visible) {
        if (group==='Practice') group='All';
        return;
      }
      online = connection.state==='connected';
      display();
    },
    cancel,
    sync() {
      if (book.hidden) return;
      if (document.querySelector('dialog[open]')) cancel();
      if (online===(connection.state==='connected')) return;
      cancel();
      online = connection.state==='connected';
      if (group==='Practice') quiz.sync(online);
      else display();
    }
  };
}
