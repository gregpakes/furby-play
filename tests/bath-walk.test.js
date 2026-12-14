import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { bathWalk } from '../meadow/bath-walk.js';
import { bathX, bathZ, bathBase, pathFloor, playground, trail } from '../meadow/trail.js';
import { frameTrail } from '../meadow/framing.js';

function setup(start=0) {
  const camera=new PerspectiveCamera(33,1.5,.1,150);
  frameTrail(camera,bathX,20.5,0);
  const members=[start,bathX+5,2].map(x=>playground(assert.fail,()=>.5,{x}));
  const seat={x:bathX,d:bathZ-trail(bathX),size:2,seatHeight:bathBase+.61};
  const arrivals=[];
  const visit=bathWalk(members,seat,()=>arrivals.push(visit.index));
  return {members,arrivals,visit,frame:(quiet=false)=>visit.update(camera,1/60,quiet)};
}

test('the bather walks in from the trail, turns, and comes to rest in front of the shower',()=>{
  const {members,arrivals,visit,frame}=setup();
  const untouched=structuredClone(members[1].p);
  members[0].walk(22);
  visit.select(0);
  frame();
  assert.ok(visit.pose.x<bathX-9);
  const saw=new Set();
  for(let i=0;i<195;i++){
    const zoom=frame();
    if(zoom>0 && zoom<1) {
      assert.equal(visit.pose.action,'walking');
      saw.add('climb');
    }
    if(visit.pose.x<bathX-2 && visit.pose.stride>0)saw.add('approach');
  }
  assert.deepEqual([...saw],['approach','climb']);
  assert.deepEqual(arrivals,[0]);
  visit.select(-1);
  for(let i=0;i<45;i++)frame();
  assert.ok(visit.pose.d<0 && visit.pose.d>bathZ-trail(bathX));
  for(let i=0;i<55;i++)frame();
  assert.equal(visit.busy,false);
  const {p}=members[0];
  assert.equal(p.x,bathX);
  assert.equal(p.y,pathFloor(p.x,p.d));
  assert.equal(p.action,'idle');
  for(let i=0;i<900;i++)members[0].step(1/60);
  assert.ok(Math.abs(p.x-bathX)<2);
  assert.deepEqual(members[1].p,untouched);
});

test('leaving early cancels the prompt and swapping friends leaves room at the station',()=>{
  const {members,arrivals,visit,frame}=setup(bathX-3);
  visit.select(0);
  for(let i=0;i<47;i++)frame();
  visit.select(-1);
  for(let i=0;i<80;i++)frame();
  assert.deepEqual(arrivals,[]);
  assert.equal(members[0].p.x,bathX);
  visit.select(1);
  assert.equal(frame(true),1);
  visit.select(2);
  assert.equal(frame(true),1);
  assert.deepEqual(arrivals,[1,2]);
  visit.select(-1);
  assert.equal(frame(true),0);
  assert.equal(new Set(members.map(m=>m.p.x)).size,3);
  assert.ok(members.every(m=>Math.abs(m.p.x-bathX)<4));
});
