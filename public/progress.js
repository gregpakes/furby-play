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

function pet(index, now) {
  return {name:friends[index][0], food:55, joy:65, clean:50, energy:75, hugs:0, updated:now};
}

export function restore(data, now = Date.now()) {
  const stars = integer(data?.stars);
  const pets = [pet(0,now)];
  if (Array.isArray(data?.pets)) {
    for (const [i, saved] of data.pets.slice(0,friends.length).entries()) {
      if (!saved || friends[i][3] > stars) break;
      const p = pet(i,now);
      if (typeof saved.name === 'string' && saved.name.trim()) p.name = saved.name.trim().slice(0,18);
      for (const k of Object.keys(meters)) if (Number.isFinite(saved[k])) p[k] = clamp(saved[k]);
      p.hugs = integer(saved.hugs);
      p.updated = Math.min(now, integer(saved.updated) || now);
      pets[i] = p;
    }
  }
  const wins = Object.fromEntries(games.map(g => [g,integer(data?.wins?.[g])]));
  const today = Object.keys(chores).filter(k => Array.isArray(data?.today) && data.today.includes(k));
  const state = {stars, pets, wins, today, day:data?.day, days:integer(data?.days),
    active:Math.min(pets.length-1,integer(data?.active))};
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
  return true;
}

export function careFor(state, action, snack) {
  refresh(state);
  const p = state.pets[state.active];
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
