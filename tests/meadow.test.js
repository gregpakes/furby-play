import test from 'node:test';
import assert from 'node:assert/strict';
import {playground,tree,pathFloor,bounds} from '../meadow/trail.js';
import {company} from '../meadow/company.js';
import {careFor,restore} from '../public/progress.js';

function meadow() {
  const events=[];
  const sim=playground(e=>events.push(e),()=>.8);
  function play(seconds,quiet=true) {
    for(let i=0;i<seconds*120;i++) sim.step(1/120,quiet);
  }
  return {...sim,events,play};
}

test('a friend turns to walk, eats once at the tree and stays close while wandering',()=>{
  const {p,walk,play,events}=meadow();
  walk(tree+.82,.12,'apple');
  play(.4);
  assert.ok(p.yaw< -1);
  assert.deepEqual(events,[]);
  play(.5);
  assert.equal(p.action,'eating');
  assert.equal(p.y,pathFloor(p.x,p.d));
  play(12,false);
  assert.deepEqual(events,['apple']);
  assert.ok(Math.abs(p.x-tree-.82)<1.8);
});

test('mushrooms launch a chain of rebounds into water, ripples never repeat care',()=>{
  const {p,walk,play,events}=meadow();
  walk(3.3,-.35,'spring');
  play(1.4);
  assert.equal(p.action,'flying');
  assert.ok(p.y>3);
  play(5);
  assert.equal(p.wet,true);
  assert.equal(p.action,'idle');
  assert.equal(events.filter(e=>e==='bounce').length,3);
  assert.equal(events.filter(e=>e==='splash').length,1);
  assert.ok(events.includes('ripple'));
});

test('a held friend stays put and a high-speed fling settles inside the world',()=>{
  const {p,hold,launch,play,events,greet}=meadow();
  hold(-24,3);
  play(3);
  assert.equal(p.x,-24);
  assert.equal(p.y,3);
  launch(-90,30);
  greet();
  assert.equal(p.action,'flying');
  play(5);
  assert.equal(p.x,bounds(p.x));
  assert.equal(p.action,'idle');
  assert.equal(p.y,pathFloor(p.x,p.d));
  assert.ok(!events.includes('hug'));
});

test('nearby friends cheer in response to a hug without triggering extra care',()=>{
  const events=[];
  const {members,step}=company(6,(kind,i)=>events.push([kind,i]),()=>.3);
  members[0].greet();
  for(let i=0;i<60;i++) step(1/120,false);
  assert.ok(members[1].p.hop>0);
  assert.ok(members[2].p.hop>0);
  assert.equal(members[3].p.hop,0);
  assert.deepEqual(events,[['hug',0]]);
});

test('a friend makes room for a snack and the eater gets care even after switching',()=>{
  const state=restore({stars:3,pets:[{},{}]});
  const {members,step}=company(2,(kind,i)=>{
    if (kind==='apple') careFor(state,'food','apple',i);
  });
  members[0].walk(tree+.82,.12,'apple');
  state.active=1;
  for(let i=0;i<120;i++) step(1/120,true);
  assert.ok(Math.abs(members[0].p.x-members[1].p.x)>1.6);
  assert.equal(state.active,1);
  assert.equal(state.pets[0].food,90);
  assert.equal(state.pets[1].food,55);
  assert.equal(state.stars,4);
});

test('calling six friends spaces them out even at the ends of the path',()=>{
  for(const x of [-25,0,20,33]) {
    const washed=[];
    const {members,step,gather}=company(6,(kind,i)=>{if(kind==='splash')washed.push(i);});
    gather(x,1);
    for(let i=0;i<1440;i++) step(1/120,true);
    assert.ok(Math.abs(members[1].p.x-x)<.03);
    const positions=members.map(m=>m.p.x).sort((a,b)=>a-b);
    assert.ok(positions.every((pos,i)=>bounds(pos)===pos && (!i || pos-positions[i-1]>1.75)));
    assert.ok(washed.every(i=>i===1));
  }
});
