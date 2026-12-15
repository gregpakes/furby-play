import { hatchStar } from './star-egg.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { restore, families, homes, careStep, toggleVisit } from '../public/progress.js';
import { buildTime, cottageLevel, maxBuildTime, startBuilds } from '../public/cottage-levels.js';
import { fallAsleep } from '../public/sleep.js';

const status=(s,f,now)=>cottageLevel(s.pets.filter(p=>f.kinds.includes(p.kind)),now);

test('a first hatch queues a porch, then new siblings build in order, even after a reload',()=>{
  const now=500000,f=families[0],s=restore({play:{ready:3}},now);
  assert.equal(status(s,f,now).level,0);
  for(let i=0;i<3;i++){
    careStep(s,'lay');
    for(let j=0;j<3;j++)careStep(s,'crack');
  }
  assert.equal(status(s,f,now).builder.kind,f.kinds[0]);
  assert.equal(status(s,f,now).builder.buildUntil,0);
  const family=s.pets.filter(p=>f.kinds.includes(p.kind));
  startBuilds(family,now);
  startBuilds(family,now+10000);
  assert.deepEqual(family.map(p=>p.buildUntil-now),[60000,240000,540000]);
  let t=now;
  for(let i=0;i<3;i++){
    const {level,builder}=status(s,f,t);
    assert.equal(level,i);
    assert.equal(builder.kind,f.kinds[i]);
    const mid=t+buildTime(i+1)/2;
    const back=restore(JSON.parse(JSON.stringify(s)),mid);
    assert.equal(status(back,f,mid).progress,.5);
    t=builder.buildUntil;
    assert.equal(status(back,f,t-1).level,i);
    assert.equal(status(back,f,t).level,i+1);
  }
  assert.equal(status(restore(s,t),f,t).builder,undefined);
});

test('a sibling arriving during construction joins the queue without resetting it',()=>{
  const family=[{}, {buildUntil:0}];
  startBuilds(family,1000);
  family.push({buildUntil:0});
  startBuilds(family,91000);
  assert.equal(cottageLevel(family,91000).progress,.5);
  assert.equal(family[2].buildUntil,481000);
  assert.equal(cottageLevel(family,481000).level,3);
});

test('only a new member upgrades a home, including star unlocks and legacy saves',()=>{
  const now=500000,s=restore({stars:35,play:{eggs:[6,6,6],ready:1,cracks:2}},now);
  assert.ok(families.every(f=>status(s,f,now).level===3));
  careStep(s,'crack');
  assert.equal(status(s,families[0],now).level,3);
  assert.equal(status(s,families[0],now).builder,undefined);
  assert.ok(hatchStar(s));
  const star=homes[6];
  assert.equal(status(s,star,now).level,1);
  assert.equal(status(s,star,now).builder.kind,1);
  toggleVisit(s,0);
  fallAsleep(s.pets[s.active],null,now);
  assert.equal(status(s,star,now).level,1);
  assert.equal(status(s,star,now).builder.kind,1);
  const bad=restore({stars:8,pets:[{buildUntil:0},{buildUntil:-1},{buildUntil:now+maxBuildTime+1}]},now);
  assert.equal(status(bad,star,now).level,3);
});
