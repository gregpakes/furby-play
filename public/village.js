import { earn } from './egglets.js';

// A trip has one helper and one destination. Completion is derived from the
// clock, so going offline needs no background writes or catch-up timer.
export const supplies = {
  fruit:'Fruit', soap:'Soap', medicine:'Medicine'
};
export const places = {
  tree:   {name:'Orchard', item:'fruit', action:'Pick fruit'},
  bloom:  {name:'Dew flowers', item:'soap', action:'Gather bubbles'},
  gems:   {name:'Crystals', item:'medicine', action:'Find medicine'},
  fishing:{name:'Fishing', item:'fruit', action:'Cast a line', cost:'fruit'},
  flying: {name:'Flying', item:'medicine', action:'Fly the airship', cost:'soap'},
  diving: {name:'Diving', item:'soap', action:'Explore the reef', cost:'medicine'},
  dance:  {name:'Dance', item:'fruit', action:'Throw a party', cost:'all'}
};
const items = Object.keys(supplies);
const count = n => Number.isSafeInteger(n) && n>0 ? Math.min(n,9999) : 0;

export function restoreVillage(data, pets, now) {
  const bag = Object.fromEntries(items.map(k=>[k,count(data?.bag?.[k])]));
  const levels = {}, trips = {};
  for (const [id,place] of Object.entries(places)) {
    if (place.cost) levels[id] = Math.min(3,count(data?.levels?.[id]));
    const trip = data?.trips?.[id];
    if (!Number.isInteger(trip?.helper) || !pets[trip.helper] ||
        !Number.isSafeInteger(trip.end) || trip.end<=0 || (place.cost && !levels[id]) ||
        Object.values(trips).some(t=>t.helper===trip.helper)) continue;
    trips[id] = {helper:trip.helper,end:Math.min(now+60000,trip.end)};
  }
  return {bag,levels,trips};
}

export function price(v,id) {
  const cost = places[id].cost;
  if (!cost || v.levels[id]>=3) return null;
  const amount = [1,3,6][v.levels[id]];
  return Object.fromEntries((cost==='all'?items:[cost]).map(k=>[k,amount]));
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

export function outing(v,id,p) {
  const {item,cost} = places[id];
  const seconds = (cost ? 30 : 10) - (rank(p)-1)*2;
  const amount = (cost ? 2+v.levels[id] : 1) + Number(item===specialty(p));
  return {seconds,item,amount};
}

export function send(state,id,now=Date.now()) {
  const {village:v,active,pets} = state;
  const p = pets[active];
  if (p.away || v.trips[id] || assignment(v,active) ||
      (places[id].cost && (!v.levels[id] || p.sick))) return false;
  v.trips[id] = {helper:active,end:now+1000*outing(v,id,p).seconds};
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
  v.bag[item] = count(v.bag[item]+amount);
  p.trips = count(p.trips+1);
  if (places[id].cost) {
    p.clean = Math.max(0,p.clean-15);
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

export function need(p) {
  if (p.sick) return 'medicine';
  if (p.clean <= 25) return 'clean';
  if (p.energy <= 25) return 'energy';
  if (p.food <= 35) return 'food';
  if (p.joy <= 35) return 'joy';
}

export function useSupply(state,item) {
  const p = state.pets[state.active];
  const bag = state.village.bag;
  if (!Object.hasOwn(supplies,item) || !bag[item]) return false;
  const requested=need(p);
  const meter={fruit:'food',soap:'clean',medicine:'medicine'}[item];
  if (item==='medicine') {
    if (!p.sick) return false;
    p.sick=false;
    p.clean=Math.max(60,p.clean);
    p.energy=100;
  } else {
    if (p[meter]===100) return false;
    p[meter]=100;
  }
  if (requested===meter) earn(state.play,'wish');
  bag[item]--;
  p.joy=Math.min(100,p.joy+15);
  return true;
}

// Derive the next step from the bag and real trips, so a reload, a game
// reward or spending fruit on a feast cannot leave a tutorial out of sync.
export const sources = {fruit:'tree',soap:'bloom',medicine:'gems'};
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
