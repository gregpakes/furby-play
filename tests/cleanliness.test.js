import test from 'node:test';
import assert from 'node:assert/strict';
import { restore, refresh, careFor, bathStep, comfyDrop } from '../public/progress.js';
import { gather, send } from '../public/village.js';
import { meadowAppearance } from '../public/art.js';
import { plush } from '../meadow/plumage.js';

test('time takes six points a day, including across frequent reloads, without penalising a long absence',()=>{
  const start=Date.now(),hour=3600000;
  const data={stars:8,pets:[{clean:95},{clean:50},{clean:10}]};
  let frequent=restore(data,start);
  const once=restore(data,start);
  for(let i=1;i<=24;i++)frequent=restore(JSON.parse(JSON.stringify(frequent)),start+hour*i);
  refresh(once,start+24*hour);
  const values=s=>s.pets.map(p=>p.clean);
  assert.deepEqual(values(frequent),[89,44,10]);
  assert.deepEqual(values(once),values(frequent));
  refresh(once,start+hour*24*90);
  assert.deepEqual(values(once),[20,20,10]);
});

test('games and club trips only muddy the participant, and one complete shower removes even heavy mud',()=>{
  const state=restore({stars:3,pets:[{clean:95},{clean:10}],village:{levels:{flying:1},bag:{shampoo:1}}});
  const [pip,mochi]=state.pets;
  careFor(state,'dance');
  assert.ok(send(state,'flying'));
  state.active=1;
  gather(state,'flying',state.village.trips.flying.end);
  assert.equal(pip.clean,92);
  assert.equal(mochi.clean,10);
  for(const key of [comfyDrop(mochi.kind),'head','mouth'])bathStep(state,key);
  assert.equal(mochi.clean,10);
  assert.equal(bathStep(state,'lift').stars,1);
  assert.equal(bathStep(state,'lift'),null);
  assert.deepEqual(restore(state).pets.map(p=>p.clean),[92,95]);
});

test('the 3D coat gets progressively muddier and rinses back to its exact markings',()=>{
  const {fleece,coatColour}=plush(meadowAppearance(0));
  const colors=fleece.geometry.attributes.color;
  const original=colors.array.slice();
  function difference(clean,rinse=0) {
    coatColour(clean,rinse);
    return colors.array.reduce((sum,c,i)=>sum+Math.abs(c-original[i]),0);
  }
  assert.equal(difference(95),0);
  const light=difference(75),medium=difference(50),heavy=difference(20);
  assert.ok(0<light && light<medium && medium<heavy);
  const wet=difference(20,.44);
  assert.ok(wet>0 && wet<heavy);
  assert.equal(difference(20,1),0);
  assert.equal(difference(20),heavy);
  assert.equal(difference(95),0);
});
