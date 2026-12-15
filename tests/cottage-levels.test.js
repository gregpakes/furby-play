import test from 'node:test';
import assert from 'node:assert/strict';
import { restore, families, homes, careStep, hatch, toggleVisit } from '../public/progress.js';
import { buildTime, cottageLevel } from '../public/cottage-levels.js';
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
  for(let i=0;i<3;i++){
    const t=now+i*buildTime;
    const {level,builder}=status(s,f,t);
    assert.equal(level,i);
    assert.equal(builder.kind,f.kinds[i]);
    builder.buildUntil=t+buildTime;
    const back=restore(JSON.parse(JSON.stringify(s)),t+buildTime/2);
    assert.equal(status(back,f,t+buildTime/2).progress,.5);
    assert.equal(status(back,f,t+buildTime-1).level,i);
    assert.equal(status(back,f,t+buildTime).level,i+1);
  }
  assert.equal(status(restore(s,now+3*buildTime),f,now+3*buildTime).builder,undefined);
});

test('only a new member upgrades a home, including star unlocks and legacy saves',()=>{
  const now=500000,s=restore({stars:35,play:{eggs:[6,6,6],ready:1,cracks:2}},now);
  assert.ok(families.every(f=>status(s,f,now).level===3));
  careStep(s,'crack');
  assert.equal(status(s,families[0],now).level,3);
  assert.equal(status(s,families[0],now).builder,undefined);
  assert.ok(hatch(s));
  const star=homes[6];
  assert.equal(status(s,star,now).level,1);
  assert.equal(status(s,star,now).builder.kind,1);
  toggleVisit(s,0);
  fallAsleep(s.pets[s.active],null,now);
  assert.equal(status(s,star,now).level,1);
  assert.equal(status(s,star,now).builder.kind,1);
  const bad=restore({stars:8,pets:[{buildUntil:0},{buildUntil:-1},{buildUntil:now+buildTime+1}]},now);
  assert.equal(status(bad,star,now).level,3);
});
