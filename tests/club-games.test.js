import test from 'node:test';
import assert from 'node:assert/strict';
import {clubRound} from '../public/club-games.js';

const game=(id,level=1)=>clubRound(id,level,()=>.5);

test('flying needs changes of altitude and the upgraded gates accept wider approaches',()=>{
  const flight=game('flying');
  const {s}=flight;
  flight.step(10);
  assert.equal(s.time,0);
  for(let i=0;i<130 && !s.finished;i++){
    const gate=s.gates.find(g=>!g.result);
    if(s.y<gate.y)flight.press();
    else flight.release();
    flight.step(.1);
  }
  assert.equal(s.score,5);
  assert.equal(s.finished,true);
  for(const level of [1,2,3]){
    const held=game('flying',level);
    held.press();
    held.step(2);
    // At full lift we are 1.21 units above the centre of the first hoop.
    assert.equal(held.s.score,level===3?1:0);
    held.step(20);
    assert.equal(held.s.misses,3);
    assert.ok(held.s.score<5);
  }
});

test('diving needs five pearls, a sting costs air once and tanks extend the dive',()=>{
  for(const level of [1,2,3]){
    const tank=game('diving',level);
    tank.press(0,0);
    tank.step(40);
    assert.equal(tank.s.finished,true);
    assert.ok(Math.abs(tank.s.time-(12+6*level))<.02);
    assert.equal(tank.s.score,0);
  }
  const dive=game('diving',3);
  const {s}=dive;
  dive.press(1.7,0);
  dive.step(1.2);
  assert.equal(s.misses,1);
  assert.ok(Math.abs(s.air-25.8)<.01);
  for(let i=0;i<5;i++){
    dive.press(s.pearl.x,s.pearl.y);
    dive.step(1.8);
    assert.equal(s.score,i+1);
  }
  assert.equal(s.finished,true);
});

test('dance grades direction and timing once per beat, with a wider window at each level',()=>{
  for(const [level,expected] of [[1,0],[2,1],[3,2]]){
    const dance=game('dance',level);
    const {s}=dance;
    dance.press(1);
    for(const [i,early] of [0.19,0.25].entries()){
      const note=s.beats[i];
      dance.step(note.at-s.time-early);
      dance.press(note.side);
    }
    dance.step(s.beats[2].at-s.time);
    dance.press(-s.beats[2].side);
    dance.press(s.beats[2].side);
    assert.equal(s.score,expected);
    dance.step(20);
    assert.equal(s.misses,12-expected);
    assert.equal(s.finished,true);
  }
  const perfect=game('dance');
  perfect.press(-1);
  for(const {at,side} of perfect.s.beats){
    perfect.step(at-perfect.s.time);
    perfect.press(side);
  }
  assert.equal(perfect.s.score,8);
  assert.equal(perfect.s.misses,0);
});
