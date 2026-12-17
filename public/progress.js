import { needsRoom, maxBuildTime } from './cottage-levels.js';
import { restoreSleep, wake } from './sleep.js';
import { earn, maxEggs } from './egglets.js';
import { restoreVillage, places, specialty, supplies, foodSupply, spend, winSupplies } from './village.js';
import { restoreStyle } from './styles.js';
import { restoreWords } from './furbish.js';

// Save game progress locally. Optional backups encrypt this state only, without sensor reports.
export const friends = [
  ['Pip', 'Curious', 'apple', 0],
  ['Mochi', 'Sleepy', 'cake', 3],
  ['Fin', 'Adventurous', 'juice', 8],
  ['Sunny', 'Giggly', 'pizza', 15],
  ['Plum', 'Musical', 'iceCream', 24],
  ['Pepper', 'Cheeky', 'chilli', 35]
];
// Slots in pets record arrival order. kind identifies the drawing and tastes
// independently, so a nest hatch never consumes the next star unlock.
export const starCount = friends.length;
// Each row keeps its original save order, one kind per egg colour.
export const families = [
  ['Little Sprouts','🌱',['Pebble','Honey','Frost']],
  ['Cloud Hoppers','☁️',['Cloud','Buttercup','Lagoon']],
  ['Wild Whiskers','🐾',['Dusk','Maple','Mint']],
  ['Royal Stars','🌟',['Misty','Marigold','Skye']],
  ['Moon Moths','🦋',['Moon','Saffron','Snow']],
  ['Fire Fuzzies','🔥',['Ash','Peach','Splash']]
].map(([name,icon,members],row)=>{
  const kinds=members.map((member,tier)=>{
    const base=friends[(row+tier*2)%starCount];
    return friends.push([member,base[1],base[2],null])-1;
  });
  return {name,icon,kinds};
});
// The six star friends have beds too, without changing Nest rewards or egg order.
export const homes=[...families,
  {name:'Star Buds',icon:'⭐',kinds:[0,1,2]},
  {name:'Sunbeams',icon:'☀️',kinds:[3,4,5]}
];
export const homeOf=p=>homes.findIndex(f=>f.kinds.includes(p.kind));

// Stickers follow permanent kinds, including resting friends and older saves.
export const familyCount = (state,family) => family.kinds.filter(kind=>state.pets.some(p=>p.kind===kind)).length;
export const nextStar = state => state.pets.filter(p=>p.kind<starCount).length;
export const games = ['fishing','flying','diving','dance'];
export const chores = {food:'Give a snack', clean:'Wash a Furbling', game:'Win a game'};
export const meters = {food:'Fullness', joy:'Happiness', clean:'Cleanliness', energy:'Energy'};
export const saveVersion = 4;
export const worldKey = 'furby.world.v'+saveVersion;
export const linkKey = 'furby.backup.v'+saveVersion;
const clamp = n => Math.min(100, Math.max(0, n));
const integer = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;

const gardenMoves = ['catch','hug','dance'];

export const signatureMove = kind => ['catch','hug','catch','dance','dance','dance'][kind%6];
export const friendshipLevel = p => 1+Math.floor(p.hugs/5);

export function favouriteMove(p,index) {
  const preferred = signatureMove(index);
  return gardenMoves.reduce((best,move)=>p.moves[move]>p.moves[best]?move:best,preferred);
}

function pet(index, now) {
  return {kind:index, sick:false, trips:0, visits:{}, name:friends[index][0], away:false, food:55, joy:65, clean:50, energy:75, bath:'', hugs:0, updated:now,
    moves:{catch:0,hug:0,dance:0}};
}

export function restore(data, now = Date.now()) {
  const stars = integer(data?.stars);
  const pets = [pet(0,now)];
  const play = restorePlay(data?.play);
  if (Array.isArray(data?.pets)) {
    const seen = new Set();
    let star = 0;
    for (const [i, saved] of data.pets.slice(0,friends.length).entries()) {
      const kind = saved?.kind ?? i;
      if (!saved || !Number.isInteger(kind) || !friends[kind] || seen.has(kind) || (!i && kind!==0)) break;
      if (kind<starCount) {
        if (kind!==star++ || friends[kind][3]>stars) break;
      } else if (!play.eggs[kind%3] || play.eggs[kind%3]<=Math.floor((kind-starCount)/3)) break;
      seen.add(kind);
      const p = pet(kind,now);
      p.sick = saved.sick===true;
      p.trips = Math.min(9999,integer(saved.trips));
      for (const [id,place] of Object.entries(places)) {
        const visits=integer(saved.visits?.[id]);
        if (!place.cost && visits) p.visits[id]=Math.min(2,visits);
      }
      p.away = saved.away === true;
      if (typeof saved.name === 'string' && saved.name.trim()) p.name = saved.name.trim().slice(0,18);
      for (const k of Object.keys(meters)) if (Number.isFinite(saved[k])) p[k] = clamp(saved[k]);
      if (bathSteps.includes(saved.bath)) p.bath = saved.bath;
      p.hugs = integer(saved.hugs);
      for (const move of gardenMoves) p.moves[move] = Math.min(9999,integer(saved.moves?.[move]));
      p.updated = Math.min(now, integer(saved.updated) || now);
      restoreSleep(p,saved.sleep,now);
      const until=saved.buildUntil;
      if(kind!==0 && (until===0 || (Number.isSafeInteger(until) && until>now && until<=now+maxBuildTime)))
        p.buildUntil=until;
      pets[i] = p;
    }
  }
  const wins = Object.fromEntries(games.map(g => [g,integer(data?.wins?.[g])]));
  const today = Object.keys(chores).filter(k => Array.isArray(data?.today) && data.today.includes(k));
  const state = {stars, pets, wins, today, style:restoreStyle(data?.style), furbish:restoreWords(data?.furbish), play, village:restoreVillage(data?.village,pets,now), garden:restoreGarden(data?.garden,pets.length), day:data?.day, days:integer(data?.days),
    active:Math.min(pets.length-1,integer(data?.active))};
  if (!starReady(state)) play.starCracks=-1;
  // Older saves counted nest eggs as stickers. Keep them as residents too,
  // without displacing the player's group of active friends.
  for (let kind=starCount;kind<friends.length;kind++) {
    if (play.eggs[kind%3]>Math.floor((kind-starCount)/3) && !pets.some(p=>p.kind===kind)) {
      pets.push({...pet(kind,now),away:true});
      state.garden.learned.push(0);
    }
  }
  for (const i of gardenFriends(state).slice(6)) {wake(pets[i]);pets[i].away=true;}
  if (pets[state.active].away) {
    state.active = gardenFriends(state)[0] ?? state.active;
    pets[state.active].away = false;
  }
  refresh(state,now);
  return state;
}

export function load() {
  try {
    const value = localStorage.getItem(worldKey);
    if (value !== null) return restore(JSON.parse(value));
    // Older tabs drop unknown fields such as Egglets when they save.
    // Copy the newest world once, keeping the exact bytes used to distinguish
    // pending cloud edits from a clean save. Only move its matching link.
    for (let version=saveVersion-1; version>=1; version--) {
      const legacy = localStorage.getItem('furby.world.v'+version);
      if (legacy === null) continue;
      const state = restore(JSON.parse(legacy));
      const oldLink = 'furby.backup.v'+version;
      try {
        const link = localStorage.getItem(oldLink);
        if (link !== null) localStorage.setItem(linkKey,link);
        localStorage.setItem(worldKey,legacy);
        if (link !== null) localStorage.removeItem(oldLink);
      } catch { /* If storage is full, keep playing and retry on reload. */ }
      return state;
    }
    return restore();
  }
  catch { return restore(); }
}
export function save(state) {
  try { localStorage.setItem(worldKey, JSON.stringify(state)); return true; }
  catch { return false; }
}

export function refreshDay(state, now) {
  const day = new Date(now).toDateString();
  if (state.day !== day) {
    state.day = day;
    state.today = [];
  }
}

const meterHour=3600000;
export function nextMeterUpdate(state) {
  return Math.min(...state.pets.map(p=>p.updated))+meterHour;
}

export function refresh(state, now = Date.now()) {
  refreshDay(state,now);
  // Absences never cost a pet or stars. A long rest restores energy.
  for (const p of state.pets) {
    if(p.sleep?.until<=now)wake(p);
    const hours = Math.floor((now - p.updated) / meterHour);
    if (hours < 1) continue;
    for (const k of ['food','joy']) p[k] = Math.max(Math.min(20,p[k]), p[k] - hours * 3);
    // Keep quarter points so short visits and a single long absence cost
    // the same. Time alone never drives a meter below its resting floor.
    p.clean = Math.max(Math.min(20,p.clean),p.clean-hours/4);
    p.energy = clamp(p.energy + hours * 4);
    p.updated += hours * meterHour;
  }
}

function welcome(state,kind) {
  let slot=state.pets.findIndex(p=>p.kind===kind);
  // Leave a ready egg intact when every place is reserved for a nap.
  if ((slot<0 || state.pets[slot].away) && !makeRoom(state)) return false;
  if (slot<0) {
    slot=state.pets.length;
    state.pets.push({...pet(kind,Date.now()),away:true,buildUntil:0});
    state.garden.learned.push(0);
  } else {
    // A reunion egg brings a gift even after the collection is complete.
    const item=specialty(state.pets[slot]);
    const bag=state.village.bag;
    bag[item]=Math.min(9999,bag[item]+2);
  }
  wake(state.pets[slot]);
  state.pets[slot].away=false;
  state.active=slot;
  return true;
}

export function starReady(state) {
  const kind=nextStar(state);
  return kind<starCount && state.stars>=friends[kind][3];
}

// Nest friends inherit their family's favourite snack and other tastes.
// The same fruit and juice get the same reaction from Feed and the bag.
const tastes = {
  apple:   {apple:4,juice:3,cake:2,pizza:1,iceCream:3,chilli:0, fizz:3,melon:4,beans:1,soup:2, soap:2,shampoo:0,medicine:4,balm:1},
  cake:    {apple:2,juice:3,cake:4,pizza:1,iceCream:3,chilli:0, fizz:2,melon:3,beans:0,soup:3, soap:4,shampoo:1,medicine:0,balm:3},
  juice:   {apple:1,juice:4,cake:0,pizza:3,iceCream:2,chilli:3, fizz:4,melon:2,beans:3,soup:1, soap:0,shampoo:3,medicine:2,balm:4},
  pizza:   {apple:3,juice:0,cake:3,pizza:4,iceCream:1,chilli:2, fizz:1,melon:3,beans:4,soup:3, soap:1,shampoo:4,medicine:3,balm:2},
  iceCream:{apple:0,juice:3,cake:3,pizza:2,iceCream:4,chilli:1, fizz:3,melon:2,beans:1,soup:0, soap:3,shampoo:2,medicine:4,balm:1},
  chilli:  {apple:3,juice:1,cake:2,pizza:3,iceCream:0,chilli:4, fizz:0,melon:1,beans:3,soup:4, soap:0,shampoo:4,medicine:3,balm:2}
};
const reactions = [
  {label:'Strongly disliked',feeling:'really dislikes',reply:'Yuck! No more!',joy:0},
  {label:'Disliked',feeling:'isn’t keen on',reply:'Not for me…',joy:2},
  {label:'Neutral',feeling:'doesn’t mind',reply:'That’s okay.',joy:5},
  {label:'Liked',feeling:'likes',reply:'I like that!',joy:15},
  {label:'Favourite',feeling:'loves',reply:'My favourite!',joy:25}
];

export function preference(p,item) {
  const profile=tastes[friends[p.kind][2]];
  return reactions[profile[item==='fruit'?'apple':item]];
}

export function requestedSupply(p) {
  const request=need(p);
  return Object.keys(supplies).filter(k=>supplies[k].need===request)
    .sort((a,b)=>preference(p,b).joy-preference(p,a).joy)[0];
}

export function canUse(p,item) {
  const {need}=supplies[item];
  return need==='medicine'?p.sick:p[need]<100;
}

// The orchard supplies juice directly and fruit for the other favourite snacks.
export function favouriteSnack(p) {
  const snack=friends[p.kind][2];
  return {snack,item:foodSupply(snack)};
}

export function feedFavourite(state,index) {
  const p=state.pets[index];
  const {snack,item}=favouriteSnack(p);
  refresh(state);
  if (!canUse(p,item)) return false;
  const earned=careFor(state,'food',snack,index);
  return earned===false ? false : {snack,earned};
}

// Both the tree and the quick Food Cannon snack can feed a visiting guest.
export function giveApple(state,friend) {
  if (friend.slot!==undefined) return careFor(state,'food','apple',friend.slot);
  if (!spend(state.village.bag,'fruit')) return false;
  friend.guestPlay.meal ||= 'snack';
  return 0;
}

export function useSupply(state,item) {
  const p=state.pets[state.active], bag=state.village.bag;
  if (!Object.hasOwn(supplies,item) || !bag[item]) return false;
  refresh(state);
  if (!canUse(p,item) || !spend(bag,item)) return false;
  const {need:meter}=supplies[item];
  const taste=preference(p,item);
  if (need(p)===meter) earn(state.play,'wish');
  if (meter==='medicine') {
    p.sick=false;
    p.clean=Math.max(60,p.clean);
    p.energy=100;
    p.joy=clamp(p.joy+taste.joy);
    return {earned:0,taste};
  }
  p[meter]=100;
  return {earned:applyCare(state,meter,taste),taste};
}

export function careFor(state, action, snack, index=state.active) {
  const item=action==='food'?foodSupply(snack):action==='clean'?'soap':null;
  if (item && !spend(state.village.bag,item)) return false;
  return finishCare(state,action,snack,index);
}

// Baths and Food Cannon games were paid for at the pump or at launch.
function finishCare(state,action,snack,index=state.active) {
  refresh(state);
  const pet=state.pets[index];
  wake(pet);
  return applyCare(state,action,preference(pet,snack),pet);
}

function applyCare(state, action, taste, p=state.pets[state.active]) {
  if (action === 'food' && !state.play.meal) state.play.meal = 'snack';
  const game = games.includes(action);
  const task = game ? 'game' : action;
  const requested = need(p);
  const gains = {
    food: {food:35, joy:taste?.joy ?? 5},
    joy: {joy:30},
    energy: {energy:45, joy:5},
    clean: {clean:45, joy:taste?.joy ?? 10},
    game: {joy:30, energy:-12, food:-10, clean:-1}
  };
  for (const [stat, delta] of Object.entries(gains[task])) p[stat] = clamp(p[stat]+delta);
  if (requested===task && need(p)!==requested) earn(state.play,'wish');
  p.hugs += game || taste===reactions[4] ? 2 : 1;
  let earned = 0;
  if (game) {
    const item=places[action].item;
    const {bag,levels}=state.village;
    bag[item]=Math.min(9999,bag[item]+winSupplies(levels[action]));
    state.wins[action]++;
    earn(state.play,'win');
    earned = 2;
  }
  if (task in chores && !state.today.includes(task)) {
    state.today.push(task);
    earn(state.play,'goal');
    earned++;
    if (state.today.length === Object.keys(chores).length) {
      earned += 2;
      state.days++;
      earn(state.play,'list');
    }
  }
  state.stars += earned;
  return earned;
}

export const thoughts = {medicine:'💊',clean:'🫧',energy:'💤',food:'🍎',joy:'💕'};

export function need(p) {
  if (p.sick) return 'medicine';
  if (p.clean <= 25) return 'clean';
  if (p.energy <= 25) return 'energy';
  if (p.food <= 35) return 'food';
  if (p.joy <= 35) return 'joy';
}

const wishes = {energy:'Time for a nap…',joy:'Can I have a hug?'};
export function wish(p) {
  const request=need(p);
  if (wishes[request]) return wishes[request];
  if (request) {
    const item=supplies[requestedSupply(p)].name;
    return request==='clean' ? item+' for my bath, please!' : item+', please!';
  }
  return p.hugs > 9 ? 'Best friends!' : 'Let’s play!';
}

// Each friend likes a particular shower setting. Only the final lift counts
// as a wash, using the same daily award as the quick care button.
export const drops = ['cold','cool','mild','warm','hot'];
const bathSteps = [...drops,'shampoo','brush','dry'];
const favouriteTemperatures = ['mild','warm','cool','mild','cool','warm'];
export const comfyDrop = index => favouriteTemperatures[index%6];

export function bathStep(state,action,p=state.pets[state.active]) {
  if ((!p.bath || drops.includes(p.bath)) && drops.includes(action)) {
    p.bath = action===comfyDrop(p.kind) ? 'shampoo' : action;
  } else if (p.bath==='shampoo' && action==='head') {
    if (!spend(state.village.bag,'shampoo')) return null;
    p.bath='brush';
  } else if (p.bath==='brush' && action==='mouth') p.bath='dry';
  else if (p.bath==='dry' && action==='lift') {
    p.bath='';
    // Day visitors can play the same steps without washing a resident.
    const slot=state.pets.indexOf(p);
    if (slot<0) return {done:true,stars:0};
    earn(state.play,'bath');
    const stars=finishCare(state,'clean',undefined,slot);
    // One full shower takes off even the last patch of mud.
    p.clean=Math.max(95,p.clean);
    return {done:true,stars};
  } else return null;
  return {done:false};
}

// One shared belly and nest for the physical toy, regardless of the selected friend.
export const recipes = {
  fizz: ['🥤','Fizzy pop',['shake'],'Buuurp!','🫧','Bubble bath'],
  melon: ['🍉','Melon',['mouth','wipe'],'Splat!','🍓','Berry swirl'],
  iceCream: ['🍦','Ice cream',['wipe','head'],'All better!','❄️','Snowflake'],
  beans: ['🫘','Beans',['tail'],'Poooot!','💨','Whoosh'],
  chilli: ['🌶️','Chilli',['tail'],'Fire out!','🔥','Fireball'],
  soup: ['🍜','Hot soup',['wipe'],'Steam gone!','☁️','Fluffy cloud'],
  juice: ['🧃','Juice',['tummy'],'Splooosh!','🌊','Tidal wave']
};
export const treasures = ['Silver','Gold','Diamond'];

// Only recipes have a challenge to resume. A quick apple is paid for on delivery.
export function launchFood(state,dish,play=state.play) {
  if (play.pending || play.flush || !Object.hasOwn(recipes,dish)) return false;
  if (!spend(state.village.bag,foodSupply(dish))) return false;
  play.pending=dish;
  play.step=0;
  return true;
}

const shellMarks = n => Number.isInteger(n) ? Math.min(2,Math.max(-1,n)) : -1;

function restorePlay(data) {
  const dish = key => typeof key === 'string' && Object.hasOwn(recipes,key);
  const meal = dish(data?.meal) || data?.meal === 'snack' ? data.meal : '';
  const pending = dish(data?.pending) ? data.pending : '';
  const ready = Math.min(maxEggs,integer(data?.ready));
  return {
    egglets:integer(data?.egglets),
    // Keep only permanent discoveries. Hiding spots and duet turns are local
    // to the current round, including when two people share the screen.
    secrets:['orchard','grove','whistle','toot','duet'].filter(id=>
      Array.isArray(data?.secrets) && data.secrets.includes(id)),
    pending, step:pending ? Math.min(integer(data.step),recipes[pending][2].length-1) : 0,
    meal, flush:!!meal && data?.flush === true,
    ready, cracks:ready ? shellMarks(data.cracks) : -1,
    starCracks:shellMarks(data?.starCracks),
    eggs:treasures.map((_,i)=>Math.min(999999,integer(data?.eggs?.[i]))),
    found:Object.keys(recipes).filter(k=>Array.isArray(data?.found) && data.found.includes(k))
  };
}

export function nextEgg(play) {
  return play.eggs.reduce((a,b)=>a+b,0) % treasures.length;
}

export function nextFamily(play) {
  return families[play.eggs[nextEgg(play)]%families.length];
}

// Keep both shells when switching eggs. A failed final tap (all six places
// reserved for naps) leaves the selected egg at two cracks.
function eggStep(state,action,star) {
  const p=state.play;
  if (star ? !starReady(state) : !p.ready) return;
  const marks=star?'starCracks':'cracks';
  if (action==='lay') {
    if (p[marks]<0) p[marks]=0;
    return;
  }
  if (p[marks]<0) return;
  if (p[marks]<2) {
    p[marks]++;
    return;
  }
  if (star) {
    if (!welcome(state,nextStar(state))) return;
  } else {
    const tier=nextEgg(p);
    if (!welcome(state,nextFamily(p).kinds[tier])) return;
    state.stars+=tier+1;
    p.eggs[tier]++;
    p.ready--;
  }
  p[marks]=-1;
}

export function careStep(state, action, star=false) {
  const p = state.play;
  const before = state.stars;
  if (p.pending && recipes[p.pending][2][p.step] === action) {
    if (++p.step === recipes[p.pending][2].length) {
      finishCare(state,'food',p.pending);
      earn(p,'cannon');
      if (!p.flush) p.meal = p.pending;
      p.pending = '';
      p.step = 0;
      state.stars++;
    }
  } else if (action === 'squeeze' && p.meal && !p.flush) {
    p.flush = true;
  } else if (action === 'flush' && p.flush) {
    if (p.meal !== 'snack' && !p.found.includes(p.meal)) {
      p.found.push(p.meal);
      earn(p,'surprise');
    }
    p.flush = false;
    p.meal = '';
    earn(p,'flush');
    state.stars++;
  } else if (action === 'lay' || action === 'crack') {
    eggStep(state,action,star);
  }
  return state.stars - before;
}

// Relationships use the friends' permanent slots, independent of nicknames.
// Store each pair once. Friend i and j share the same bond in either order.
const pair = (i,j) => Math.min(i,j)+'-'+Math.max(i,j);
function restoreGarden(data,count) {
  const bonds = {};
  for (let i=0;i<count;i++) {
    for (let j=0;j<i;j++) {
      const key = pair(i,j);
      const score = integer(data?.bonds?.[key]);
      if (score) bonds[key] = Math.min(score,9999);
    }
  }
  const learned = Array.from({length:count},(_,i)=>integer(data?.learned?.[i]) & ((1<<count)-1));
  return {bonds,learned};
}

// Keep permanent friend slots even when only part of the collection is playing.
export function gardenFriends(state) {
  return state.pets.flatMap((p,i)=>p.away ? [] : [i]);
}

function makeRoom(state) {
  const present=gardenFriends(state);
  if (present.length<6) return true;
  // A nap may have finished while the cottage or egg screen was open.
  refresh(state);
  const awake=present.filter(i=>!state.pets[i].sleep);
  const resting=awake.find(i=>i!==state.active && !needsRoom(state.pets[i])) ??
    awake.find(i=>i!==state.active) ?? awake[0];
  if (resting===undefined) return false;
  state.pets[resting].away=true;
  return true;
}

export function toggleVisit(state,i) {
  const pet = state.pets[i];
  if (!pet || (!pet.away && needsRoom(pet))) return false;
  if (pet.away) {
    if (!makeRoom(state)) return false;
    if (state.pets[state.active].away) state.active=i;
  } else if (i===state.active) {
    const next = gardenFriends(state).find(j=>j!==i);
    if (next===undefined) return false;
    state.active = next;
  }
  wake(pet);
  pet.away = !pet.away;
  return true;
}

export function favouritePal(state,i,candidates=state.pets.keys()) {
  let pal, score = 0;
  for (const j of candidates) {
    const together = state.garden.bonds[pair(i,j)] || 0;
    if (i!==j && together>score) { pal=j; score=together; }
  }
  return {pal,score,level:score>=12?'Best friends':score>=5?'Close pals':'Playmates'};
}

export function playTogether(state,move,leader,partner,participants=gardenFriends(state)) {
  refresh(state);
  const {pets,garden} = state;
  // Count the player's choice once for the selected friend, even if another
  // friend is holding the ball. Autonomous trail play never calls this.
  const {moves} = pets[state.active];
  moves[move] = Math.min(9999,moves[move]+1);
  const group = move!=='catch';
  for (const i of participants) {
    if (!group && i!==leader && i!==partner) continue;
    const hugging = move==='hug' && i===state.active && need(pets[i])==='joy';
    pets[i].joy = clamp(pets[i].joy + (move==='hug'?15:6));
    if (hugging && need(pets[i])!=='joy') earn(state.play,'wish');
    if (move==='hug') pets[i].hugs++;
    if (move==='dance') garden.learned[i] |= 1<<leader;
    if (i===leader) continue;
    const key = pair(i,leader);
    garden.bonds[key] = Math.min(9999,(garden.bonds[key] || 0)+1);
  }
}
