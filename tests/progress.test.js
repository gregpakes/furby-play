import test from 'node:test';
import assert from 'node:assert/strict';
import { careFor, hatch, restore, refresh, wish } from '../public/progress.js';

test('daily tasks award once, then reset by local day, games remain repeatable',()=>{
  const s = restore();
  assert.equal(careFor(s,'food','apple'),1);
  assert.equal(careFor(s,'food','cake'),0);
  assert.equal(careFor(s,'clean'),1);
  assert.equal(careFor(s,'fishing'),5);
  assert.equal(careFor(s,'dance'),2);
  assert.equal(s.stars,9);
  assert.equal(s.days,1);
  refresh(s,Date.now()+86400000);
  assert.deepEqual(s.today,[]);
  assert.equal(s.stars,9);
});

test('unlock boundaries, switching, safe bounds and recovery',()=>{
  const s = restore({stars:-3,pets:[{food:400,energy:-1}],active:7});
  assert.equal(s.active,0);
  assert.equal(s.pets[0].energy,0);
  assert.equal(s.pets[0].food,100);
  assert.equal(hatch(s),false);
  s.stars = 35;
  for (let i=1;i<=5;i++) {assert.ok(hatch(s));assert.equal(s.active,i);}
  assert.equal(hatch(s),false);
  refresh(s,Date.now()+7*86400000);
  assert.equal(s.pets[5].energy,100);
  assert.equal(s.pets[5].clean,20);
  assert.match(wish(s.pets[5]),/bath/);
  assert.equal(s.pets.length,6);
});
