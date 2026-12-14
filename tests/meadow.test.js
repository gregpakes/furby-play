import test from 'node:test';
import assert from 'node:assert/strict';
import {playground,tree,pathFloor,bounds} from '../meadow/trail.js';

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
