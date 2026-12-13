import { restoreStyle } from './styles.js';
import { restoreWords } from './furbish.js';

// Save game progress locally. Optional backups encrypt this state only, without sensor reports.
export const friends = [
  ['Pip', 'Curious', 'apple', 0, '#83e9aa', '#299876'],
  ['Mochi', 'Sleepy', 'cake', 3, '#ffadcb', '#de5589'],
  ['Fin', 'Adventurous', 'juice', 8, '#8edcff', '#368bd5'],
  ['Sunny', 'Giggly', 'pizza', 15, '#ffda70', '#ef9134'],
  ['Plum', 'Musical', 'iceCream', 24, '#c9afff', '#8656d1'],
  ['Pepper', 'Cheeky', 'chilli', 35, '#ffab7e', '#e45a54']
];
export const games = ['fishing','flying','diving','dance'];
export const chores = {food:'Give a snack', clean:'Wash a friend', game:'Win a game'};
export const meters = {food:'Fullness', joy:'Happiness', clean:'Cleanliness', energy:'Energy'};
export const worldKey = 'furby.world.v1';
const clamp = n => Math.min(100, Math.max(0, n));
const integer = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;

const gardenMoves = ['catch','hug','dance'];

export function favouriteMove(p,index) {
  const preferred = ['catch','hug','catch','dance','dance','dance'][index];
  return gardenMoves.reduce((best,move)=>p.moves[move]>p.moves[best]?move:best,preferred);
}

function pet(index, now) {
  return {name:friends[index][0], away:false, food:55, joy:65, clean:50, energy:75, bath:'', hugs:0, updated:now,
    moves:{catch:0,hug:0,dance:0}};
}

export function restore(data, now = Date.now()) {
  const stars = integer(data?.stars);
  const pets = [pet(0,now)];
  if (Array.isArray(data?.pets)) {
    for (const [i, saved] of data.pets.slice(0,friends.length).entries()) {
      if (!saved || friends[i][3] > stars) break;
      const p = pet(i,now);
      p.away = saved.away === true;
      if (typeof saved.name === 'string' && saved.name.trim()) p.name = saved.name.trim().slice(0,18);
      for (const k of Object.keys(meters)) if (Number.isFinite(saved[k])) p[k] = clamp(saved[k]);
      if (bathSteps.includes(saved.bath)) p.bath = saved.bath;
      p.hugs = integer(saved.hugs);
      for (const move of gardenMoves) p.moves[move] = Math.min(9999,integer(saved.moves?.[move]));
      p.updated = Math.min(now, integer(saved.updated) || now);
      pets[i] = p;
    }
  }
  const wins = Object.fromEntries(games.map(g => [g,integer(data?.wins?.[g])]));
  const today = Object.keys(chores).filter(k => Array.isArray(data?.today) && data.today.includes(k));
  const state = {stars, pets, wins, today, style:restoreStyle(data?.style), furbish:restoreWords(data?.furbish), play:restorePlay(data?.play), garden:restoreGarden(data?.garden,pets.length), day:data?.day, days:integer(data?.days),
    active:Math.min(pets.length-1,integer(data?.active))};
  if (pets[state.active].away) {
    state.active = gardenFriends(state)[0] ?? state.active;
    pets[state.active].away = false;
  }
  refresh(state,now);
  return state;
}

export function load() {
  try { return restore(JSON.parse(localStorage.getItem(worldKey))); }
  catch { return restore(); }
}
export function save(state) {
  try { localStorage.setItem(worldKey, JSON.stringify(state)); return true; }
  catch { return false; }
}

export function refresh(state, now = Date.now()) {
  const day = new Date(now).toDateString();
  if (state.day !== day) {
    state.day = day;
    state.today = [];
  }
  // Absences never cost a pet or stars. A long rest restores energy.
  for (const p of state.pets) {
    const hours = Math.floor((now - p.updated) / 3600000);
    if (hours < 1) continue;
    for (const k of ['food','clean','joy']) p[k] = Math.max(Math.min(20,p[k]), p[k] - hours * 3);
    p.energy = clamp(p.energy + hours * 4);
    p.updated += hours * 3600000;
  }
}

export function hatch(state) {
  if (!(state.stars >= friends[state.pets.length]?.[3])) return false;
  state.active = state.pets.length;
  state.pets.push(pet(state.active, Date.now()));
  state.garden.learned.push(0);
  return true;
}

export function careFor(state, action, snack) {
  refresh(state);
  const p = state.pets[state.active];
  if (action === 'food' && !state.play.meal) state.play.meal = 'snack';
  const game = games.includes(action);
  const favourite = snack === friends[state.active][2];
  const task = game ? 'game' : action;
  const gains = {
    food: {food:35, joy:favourite ? 25 : 5},
    joy: {joy:30},
    energy: {energy:45, joy:5},
    clean: {clean:45, joy:10},
    game: {joy:30, energy:-12, food:-10, clean:-8}
  };
  for (const [stat, delta] of Object.entries(gains[task])) p[stat] = clamp(p[stat]+delta);
  p.hugs += game || favourite ? 2 : 1;
  let earned = 0;
  if (game) {
    state.wins[action]++;
    earned = 2;
  }
  if (task in chores && !state.today.includes(task)) {
    state.today.push(task);
    earned++;
    if (state.today.length === Object.keys(chores).length) {
      earned += 2;
      state.days++;
    }
  }
  state.stars += earned;
  return earned;
}

export function wish(p) {
  if (p.clean <= 25) return 'Can I have a bath?';
  if (p.energy <= 25) return 'Time for a nap…';
  if (p.food <= 35) return 'Snack, please!';
  if (p.joy <= 35) return 'Can I have a hug?';
  return p.hugs > 9 ? 'Best friends!' : 'Let’s play!';
}

// Each friend likes a particular shower setting. Only the final lift counts
// as a wash, using the same daily award as the quick care button.
export const drops = ['cold','cool','mild','warm','hot'];
const bathSteps = [...drops,'shampoo','brush','dry'];
const favouriteTemperatures = ['mild','warm','cool','mild','cool','warm'];
export const comfyDrop = index => favouriteTemperatures[index];

export function bathStep(state,action) {
  const p = state.pets[state.active];
  if ((!p.bath || drops.includes(p.bath)) && drops.includes(action)) {
    p.bath = action===comfyDrop(state.active) ? 'shampoo' : action;
  } else if (p.bath==='shampoo' && action==='head') p.bath='brush';
  else if (p.bath==='brush' && action==='mouth') p.bath='dry';
  else if (p.bath==='dry' && action==='lift') {
    p.bath='';
    return {done:true, stars:careFor(state,'clean')};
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

function restorePlay(data) {
  const dish = key => typeof key === 'string' && Object.hasOwn(recipes,key);
  const meal = dish(data?.meal) || data?.meal === 'snack' ? data.meal : '';
  const pending = dish(data?.pending) ? data.pending : '';
  const ready = Math.min(999999,integer(data?.ready));
  return {
    pending, step:pending ? Math.min(integer(data.step),recipes[pending][2].length-1) : 0,
    meal, flush:!!meal && data?.flush === true,
    ready, cracks:ready && Number.isInteger(data?.cracks) ? Math.min(2,Math.max(-1,data.cracks)) : -1,
    eggs:treasures.map((_,i)=>Math.min(999999,integer(data?.eggs?.[i]))),
    found:Object.keys(recipes).filter(k=>Array.isArray(data?.found) && data.found.includes(k))
  };
}

export function nextEgg(play) {
  return play.eggs.reduce((a,b)=>a+b,0) % treasures.length;
}

export function careStep(state, action) {
  const p = state.play;
  const before = state.stars;
  if (p.pending && recipes[p.pending][2][p.step] === action) {
    if (++p.step === recipes[p.pending][2].length) {
      careFor(state,'food',p.pending);
      if (!p.flush) p.meal = p.pending;
      p.pending = '';
      p.step = 0;
      state.stars++;
    }
  } else if (action === 'squeeze' && p.meal && !p.flush) {
    p.flush = true;
  } else if (action === 'flush' && p.flush) {
    if (p.meal !== 'snack' && !p.found.includes(p.meal)) p.found.push(p.meal);
    p.flush = false;
    p.meal = '';
    p.ready++;
    state.stars++;
  } else if (action === 'lay' && p.ready && p.cracks < 0) {
    p.cracks = 0;
  } else if (action === 'crack' && p.ready && p.cracks >= 0 && ++p.cracks === 3) {
    const tier = nextEgg(p);
    state.stars += tier + 1;
    p.eggs[tier]++;
    p.cracks = -1;
    p.ready--;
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

export function toggleVisit(state,i) {
  const pet = state.pets[i];
  if (!pet) return;
  if (i===state.active) {
    const next = gardenFriends(state).find(j=>j!==i);
    if (next===undefined) return;
    state.active = next;
  }
  pet.away = !pet.away;
}

export function favouritePal(state,i,candidates=state.pets.keys()) {
  let pal, score = 0;
  for (const j of candidates) {
    const together = state.garden.bonds[pair(i,j)] || 0;
    if (i!==j && together>score) { pal=j; score=together; }
  }
  return {pal,score,level:score>=12?'Best friends':score>=5?'Close pals':'Playmates'};
}

export function playTogether(state,move,leader,partner) {
  refresh(state);
  const {pets,garden} = state;
  // Count the player's choice once for the selected friend, even if another
  // friend is holding the ball. Autonomous garden play never calls this.
  const {moves} = pets[state.active];
  moves[move] = Math.min(9999,moves[move]+1);
  const group = move!=='catch';
  for (const i of gardenFriends(state)) {
    if (!group && i!==leader && i!==partner) continue;
    pets[i].joy = clamp(pets[i].joy + (move==='hug'?15:6));
    if (move==='hug') pets[i].hugs++;
    if (move==='dance') garden.learned[i] |= 1<<leader;
    if (i===leader) continue;
    const key = pair(i,leader);
    garden.bonds[key] = Math.min(9999,(garden.bonds[key] || 0)+1);
  }
}
