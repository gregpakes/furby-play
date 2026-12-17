import { earn } from './egglets.js';

// A trip has one helper and one destination. Completion is derived from the
// clock, so going offline needs no background writes or catch-up timer.
export const supplies = {
  fruit:   {name:'Fruit',    need:'food',     voice:'apple'},
  juice:   {name:'Juice',    need:'food',     voice:'juice'},
  soap:    {name:'Soap',     need:'clean',    voice:'shower'},
  shampoo: {name:'Shampoo',  need:'clean',    voice:'shower'},
  medicine:{name:'Medicine', need:'medicine', symptom:'Sneezes'},
  balm:    {name:'Balm',     need:'medicine', symptom:'Itchy fur'}
};
export const places = {
  tree:   {name:'Orchard', item:'fruit', extra:'juice', action:'Pick fruit'},
  bloom:  {name:'Dew flowers', item:'soap', extra:'shampoo', action:'Gather soap'},
  gems:   {name:'Crystals', item:'medicine', extra:'balm', action:'Find medicine'},
  fishing:{name:'Fishing', item:'fruit', action:'Cast a line', cost:'fruit'},
  flying: {name:'Flying', item:'medicine', action:'Fly the airship', cost:'soap'},
  diving: {name:'Diving', item:'soap', action:'Explore the reef', cost:'medicine'},
  dance:  {name:'Dance', item:'fruit', action:'Throw a party', cost:'all'}
};
const items = Object.keys(supplies);
const clubMaterials = ['fruit','soap','medicine'];
export const sources = {};
for (const [id,{item,extra}] of Object.entries(places)) {
  if (extra) sources[item]=sources[extra]=id;
}
const count = n => Number.isSafeInteger(n) && n>0 ? Math.min(n,9999) : 0;

// A saved village, including an empty bag, always keeps its actual balance.
const starter = {fruit:4,juice:2,soap:3,shampoo:3};
export function restoreVillage(data, pets, now) {
  const stock=data ? data.bag : starter;
  const bag = Object.fromEntries(items.map(k=>[k,count(stock?.[k])]));
  const levels = {}, trips = {};
  for (const [id,place] of Object.entries(places)) {
    if (place.cost) levels[id] = Math.min(3,count(data?.levels?.[id]));
    const trip = data?.trips?.[id];
    if (!Number.isInteger(trip?.helper) || !pets[trip.helper] ||
        !Number.isSafeInteger(trip.end) || trip.end<=0 || (place.cost && !levels[id]) ||
        Object.values(trips).some(t=>t.helper===trip.helper)) continue;
    trips[id] = {helper:trip.helper,end:Math.min(now+60000,trip.end)};
    if (place.extra && trip.item===place.extra) trips[id].item=trip.item;
  }
  return {bag,levels,trips};
}

export const foodSupply = dish => dish==='juice' || dish==='fizz' ? 'juice' : 'fruit';

export function spend(bag,item) {
  if (!Object.hasOwn(supplies,item) || !bag[item]) return false;
  bag[item]--;
  return true;
}

export function price(v,id) {
  const cost = places[id].cost;
  if (!cost || v.levels[id]>=3) return null;
  const amount = [1,3,6][v.levels[id]];
  return Object.fromEntries((cost==='all'?clubMaterials:[cost]).map(k=>[k,amount]));
}

export function build(state,id) {
  const v=state.village;
  const bill = price(v,id);
  if (!bill || v.trips[id] || Object.entries(bill).some(([k,n])=>v.bag[k]<n)) return false;
  for (const [k,n] of Object.entries(bill)) v.bag[k]-=n;
  v.levels[id]++;
  earn(state.play,'build');
  return true;
}

export function specialty(p) {
  return ['fruit','soap','medicine','fruit','medicine','soap'][p.kind%6];
}
export const rank = p => 1 + Number(p.trips>=3) + Number(p.trips>=8);
export const assignment = (v,i) => Object.keys(v.trips).find(k=>v.trips[k].helper===i);

const bundleSize = 5;
// The Games screen also allows wins before the club has been repaired.
export const winSupplies = level => bundleSize * Math.max(1,level);

export function outing(v,id,p,item=v.trips[id]?.item ?? places[id].item) {
  const {cost} = places[id];
  const seconds = (cost ? 30 : 10) - (rank(p)-1)*2;
  const bundles = cost ? 2+v.levels[id] : 1;
  const amount = bundleSize*bundles + Number(item===specialty(p));
  return {seconds,item,amount:Math.min(amount,9999-v.bag[item])};
}

export function send(state,id,now=Date.now(),item=places[id].item) {
  const {village:v,active,pets} = state;
  const p = pets[active];
  if (item!==places[id].item && item!==places[id].extra) return false;
  if (p.away || v.trips[id] || assignment(v,active) ||
      (places[id].cost && (!v.levels[id] || p.sick))) return false;
  v.trips[id] = {helper:active,end:now+1000*outing(v,id,p,item).seconds};
  if (item!==places[id].item) v.trips[id].item=item;
  return true;
}

export function gather(state,id,now=Date.now()) {
  const v = state.village;
  const trip = v.trips[id];
  if (!trip || now<trip.end) return null;
  const p = state.pets[trip.helper];
  const {item,amount} = outing(v,id,p);
  delete v.trips[id];
  earn(state.play,places[id].cost?'club':'gather');
  v.bag[item] += amount;
  p.trips = count(p.trips+1);
  if (places[id].cost) {
    p.clean = Math.max(0,p.clean-2);
    p.food = Math.max(0,p.food-10);
    if (p.clean<=25) p.sick=true;
    state.stars++;
  } else {
    p.visits[id]=Math.min(2,(p.visits[id] || 0)+1);
  }
  return {item,amount};
}

// Only deliberate collections teach a routine. Offers never reserve a spot.
export function familiarPlaces(state,i) {
  const pet=state.pets[i], v=state.village;
  if (pet.away || pet.sick || assignment(v,i)) return [];
  return Object.keys(pet.visits).filter(id=>pet.visits[id]>=2 && !v.trips[id]);
}

// Derive the next step from the bag and real trips, so a reload, a game
// reward or spending fruit on a feast cannot leave a tutorial out of sync.
export function clubPlan(state,club,now=Date.now()) {
  const {village:v,active}=state;
  const closed=Object.keys(v.levels).filter(id=>!v.levels[id]);
  const busy=assignment(v,active);
  if (club && v.levels[club]) return;
  const source=club || busy;
  const goal=closed.includes(club) ? club :
    closed.find(id=>source && sources[places[id].cost]===source) || closed[0];
  if (!goal) return;
  const bill=price(v,goal);
  const missing=Object.keys(bill).filter(item=>v.bag[item]<bill[item]);
  if (!missing.length) return {goal,id:goal,action:'build',bill};
  const needed=missing.map(item=>sources[item]);
  const id=needed.find(id=>v.trips[id]) || busy || needed[0];
  if (!v.trips[id]) return {goal,id,action:'send'};
  return {goal,id,action:v.trips[id].end>now?'wait':'collect'};
}
