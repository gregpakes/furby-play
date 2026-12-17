import test from 'node:test';
import assert from 'node:assert/strict';
import { Group,Vector3 } from 'three';
import { meadowAppearance } from '../public/art.js';
import { friend } from '../meadow/friend.js';
import { shapes } from '../meadow/shapes.js';
import {playground,gripHeight,trail,tree,pathFloor,bounds,orchardCap,pondSpring,cottages,doorstep,spur,pond} from '../meadow/trail.js';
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
  walk(orchardCap,-.35,'spring');
  play(1.9);
  assert.equal(p.action,'flying');
  assert.ok(p.y>3);
  play(5);
  assert.equal(p.wet,true);
  assert.equal(p.action,'idle');
  assert.equal(events.filter(e=>e==='bounce').length,3);
  assert.equal(events.filter(e=>e==='splash').length,1);
  assert.ok(events.includes('ripple'));
});

test('only a completed mushroom ride marks a pond splash for an Egglet bonus',()=>{
  const splashes=[];
  const sim=playground((kind,cap)=>{if(kind==='splash')splashes.push(cap);},()=>.8);
  function play(seconds) {
    for(let i=0;i<seconds*120;i++)sim.step(1/120,true);
  }
  sim.walk(orchardCap,-.35,'spring');
  play(2);
  assert.deepEqual(splashes,[]);
  play(6);
  const last=pondSpring(pond);
  assert.deepEqual(splashes,[last]);
  sim.walk(last,-.35,'spring');
  play(3.6);
  assert.equal(sim.p.action,'flying');
  sim.walk(pond,0,'swim');
  play(6);
  assert.deepEqual(splashes,[last,undefined]);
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

test('friends wander at their own pace and keep a readable cadence on fast trips',()=>{
  const {members}=company(2,assert.fail,()=>.5);
  function stepsPerSecond(sim,kind){
    const {p}=sim;
    sim.settle(0,0);
    const start=p.stride;
    sim.walk(0,4.5,kind);
    for(let i=0;i<60;i++)sim.step(1/120);
    return 2*(p.stride-start)/Math.PI;
  }
  const [stroll,hurry]=members.map(m=>stepsPerSecond(m,'wander'));
  assert.ok(Math.abs(stroll-2)<.01 && hurry>3);
  assert.ok(members[1].p.d>members[0].p.d);
  for(const m of members){
    assert.ok(stepsPerSecond(m,'walk')>hurry);
    assert.ok(Math.abs(m.p.d-3.35/2)<.001);
    assert.ok(stepsPerSecond(m,'call')<4.01);
  }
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

test('calling six friends brings everyone into line within 1.5 seconds even at the ends of the path',()=>{
  for(const x of [bounds(-Infinity),0,pond,bounds(Infinity)]) {
    const washed=[];
    const {members,step,gather}=company(6,(kind,i)=>{if(kind==='splash')washed.push(i);});
    // Both the selected friend and a companion can be a whole trail away.
    const far=x>0?bounds(-Infinity):bounds(Infinity);
    members[0].settle(far,0);
    members[1].settle(far,2);
    gather(x,1);
    for(let i=0;i<120*1.5;i++) step(1/120,true);
    assert.ok(members.every(m=>m.p.action==='idle'));
    assert.ok(Math.abs(members[1].p.x-x)<.03);
    const positions=members.map(m=>m.p.x).sort((a,b)=>a-b);
    assert.ok(positions.every((pos,i)=>bounds(pos)===pos && (!i || pos-positions[i-1]>1.75)));
    assert.ok(washed.every(i=>i===1));
  }
});

test('a food offer pauses a walk and withdrawing it resumes the original destination',()=>{
  const {p,walk,play,events}=meadow();
  walk(-5,-1.55);
  play(.2);
  const here=[p.x,p.d];
  p.offer={look:.45};
  play(.9);
  assert.deepEqual([p.x,p.d],here);
  assert.equal(p.yaw,.45);
  p.offer=null;
  play(2);
  assert.ok(Math.abs(p.x+5)<.03 && Math.abs(p.d+1.55)<.03);
  assert.deepEqual(events,[]);
});

test('a dropped apple feeds only its recipient and nearby friends cheer',()=>{
  const events=[];
  const {members,step}=company(3,(kind,i)=>events.push([kind,i]),()=>.3);
  members[1].feed();
  for(let i=0;i<60;i++)step(1/120,false);
  assert.equal(members[1].p.action,'eating');
  assert.ok(members[0].p.hop>0);
  for(let i=0;i<180;i++)step(1/120,false);
  assert.deepEqual(events,[['apple',1]]);
});

test('all cottage paths reach their doors and return to the near grass without earning care',()=>{
  for(const x of cottages) {
    const events=[];
    const sim=playground(kind=>events.push(kind),()=>.5,{x:x-2});
    sim.walk(x,doorstep(x),'visit');
    for(let i=0;i<750;i++)sim.step(1/120,true);
    assert.equal(sim.p.action,'idle');
    assert.ok(Math.abs(sim.p.d-doorstep(x))<.03 && Math.abs(sim.p.x-x)<.03);
    // Let the visitor return on its own before walking on to the near grass.
    for(let i=0;i<1400 && sim.p.d<0;i++){
      sim.step(1/120);
      assert.ok(Math.abs(sim.p.x-spur(x,sim.p.d))<.1);
    }
    assert.ok(sim.p.d>=0);
    sim.walk(x,4.6);
    for(let i=0;i<760;i++)sim.step(1/120,true);
    assert.ok(sim.p.d>4.5);
    assert.deepEqual(events,[]);
  }
});

test('the selected ear holds its position through swings on every coat and ear style',()=>{
  const kit=shapes(),tip=new Vector3(),hand=new Vector3();
  for(let style=0;style<6;style++){
    const model=friend(new Group(),kit,meadowAppearance(style));
    for(const side of [-1,1]){
      const {p,hold,launch,play}=meadow();
      hold(0,2,side);
      hold(1.25,3,-side,19);
      play(.05,false);
      assert.equal(p.ear,side);
      assert.ok(p.roll<side*.34);
      for(const delay of [.01,.08,.17,1.8]){
        play(delay,false);
        model.pose(p,false,0,true);
        hand.set(p.x,p.y+gripHeight,trail(p.x)+p.d);
        assert.ok(model.earPoint(side,tip).distanceTo(hand)<1e-6);
        assert.ok(model.earPoint(-side,tip).distanceTo(hand)>.6);
      }
      assert.ok(Math.abs(p.roll-side*.34)<.003);
      hold(-1,3,side,-24);
      play(.02,true);
      assert.equal(p.roll,side*.34);
      launch(0,0);
      assert.equal(p.ear,0);
      play(3);
      assert.equal(p.action,'idle');
    }
  }
});

test('faster lateral drags produce more lean, reverse through centre and settle after a pause',()=>{
  const {p,hold,play}=meadow();
  const drag=(speed,seconds,hz)=>{
    for(let i=0;i<Math.round(hz*seconds);i++){
      hold(p.x+speed/hz,3,1,speed);
      play(1/hz,false);
    }
    return p.roll-.34;
  };
  const slow=drag(2,1,60);
  play(2,false);
  const fast=drag(20,.2,60);
  assert.ok(slow<0 && slow>-.26);
  assert.ok(fast<-.92 && Math.abs(fast)>4*Math.abs(slow));
  const reverse=drag(-20,.2,60);
  assert.ok(reverse>.91 && reverse<=1.23);
  play(.35,false);
  assert.ok(p.roll<.34);
  play(2,false);
  assert.ok(Math.abs(p.roll-.34)<.006);
  const coarse=drag(20,.2,30);
  play(2,false);
  const fine=drag(20,.2,120);
  assert.ok(Math.abs(coarse-fine)<.02);
});

test('friends follow the winding paths in both directions without earning care',()=>{
  for (const x of cottages) for (const arriving of [true,false]) {
    const sim=playground(assert.fail,()=>.5,{x,d:arriving?doorstep(x):0});
    const goal=arriving?0:doorstep(x);
    sim.walk(x,goal,arriving?'arrive':'rest');
    for (let i=0;i<360 && sim.destination;i++) {
      sim.step(1/120);
      assert.ok(Math.abs(sim.p.x-spur(x,sim.p.d))<.1);
      assert.equal(sim.p.y,pathFloor(sim.p.x,sim.p.d));
    }
    assert.equal(sim.p.action,'idle');
    assert.ok(Math.abs(sim.p.d-goal)<.03);
  }
});

test('changing the group keeps ongoing actions with their friends and resizes the call line',()=>{
  const events=[];
  const {members,step,gather,regroup}=company(3,(...args)=>events.push(args));
  const lead=members[2];
  regroup([2,0,1,-1],cottages[0],false);
  assert.equal(members[3].p.d,doorstep(cottages[0]));
  assert.equal(members[0],lead);
  lead.greet();
  assert.deepEqual(events,[['hug',0,undefined]]);
  regroup([0,3],cottages[1],true);
  gather(0,0);
  for(let i=0;i<400;i++)step(1/120,true);
  assert.ok(Math.abs(members[0].p.x)<.03);
  assert.ok(Math.abs(members[1].p.x+1.84)<.03);
  regroup([0,-1],cottages[1],true);
  assert.equal(members[1].p.d,0);
  assert.equal(members[1].p.action,'idle');
});

test('regrouping two new members reserves space at the cottage',()=>{
  for (const quiet of [false,true]) {
    const {members,regroup,step}=company(3,assert.fail,()=>.45);
    const door=cottages[5];
    // Pip stays out. The two newcomers replace the other members.
    regroup([0,-1,-1],door,quiet);
    const [,splash,other]=members;
    assert.equal(splash.destination,quiet?undefined:'arrive');
    assert.equal(other.p.action,'idle');
    for(let frame=0;frame<3*120;frame++){
      const a=splash.p,b=other.p;
      assert.ok(Math.hypot(a.x-b.x,trail(a.x)+a.d-trail(b.x)-b.d)>1.55);
      step(1/120,quiet);
    }
    assert.equal(splash.p.action,'idle');
    assert.equal(splash.p.x,door);
  }
});

test('returning friends get clear spots on a still trail',()=>{
  const {members,regroup}=company(3,assert.fail);
  const mochi=members[1];
  const spaced=()=>members.forEach((m,i)=>{
    for (const other of members.slice(i+1)) assert.ok(Math.abs(m.p.x-other.p.x)>1.8);
  });
  // Send Pip home, then call Pip back.
  regroup([1,2],undefined,true);
  assert.equal(members[0],mochi);
  spaced();
  regroup([0,-1,1],undefined,true);
  assert.equal(members[0],mochi);
  spaced();
  // Two friends from the same cottage should also be separately tappable.
  regroup([0,-1,2],cottages[0],true);
  regroup([0,-1,1],cottages[0],true);
  spaced();
});

test('a hatchling has its own place on a still trail, even after successive hatches',()=>{
  const {members,regroup}=company(3,assert.fail);
  const pip=members[0];
  regroup([-1,0,2],undefined,true,0);
  assert.equal(members[1],pip);
  assert.equal(pip.p.x,0);
  for (const x of [0,bounds(Infinity),bounds(Infinity)]) {
    regroup([-1,...members.map((_,i)=>i)],undefined,true,x);
    const [baby,...others]=members;
    assert.equal(baby.p.x,bounds(baby.p.x));
    assert.ok(others.every(m=>Math.abs(m.p.x-baby.p.x)>1.8));
  }
});

test('outdoor routines take turns, repeat between walks and give no rewards',()=>{
  const events=[],starts=[],walking=new Set();
  const {members,step,regroup}=company(3,kind=>events.push(kind),()=>.65);
  for(let tick=0;tick<45*120;tick++) {
    const before=members.map(m=>m.routine);
    step(1/120,false);
    members.forEach((m,i)=>{
      if(m.routine && !before[i])starts.push({i,tick});
      if(m.destination==='wander')walking.add(i);
      if(m.routine)assert.equal(m.p.action,'idle');
    });
  }
  for(const i of members.keys())assert.ok(starts.filter(s=>s.i===i).length>=2);
  for(let j=1;j<starts.length;j++)assert.ok(starts[j].tick-starts[j-1].tick>=1.39*120);
  assert.equal(walking.size,3);
  assert.deepEqual(events,[]);
  regroup([2,0,-1],undefined,false);
  for(let tick=0;tick<600;tick++) {
    step(1/120,true);
    assert.ok(members.every(m=>!m.routine));
  }
  for(let tick=0;tick<1800 && !members[2].routine;tick++)step(1/120,false);
  assert.ok(members[2].routine);
});

test('interruptions and reduced motion end a routine immediately',()=>{
  for(const interrupt of [
    m=>m.greet(),m=>m.feed(),m=>m.walk(1),m=>m.hold(0,2),m=>m.notice(1,1,true),
    m=>m.step(.01,true),m=>{m.p.offer={look:1};m.step(.01);}
  ]) {
    const m=playground(()=>{});
    assert.ok(m.perform());
    m.step(.1);
    assert.ok(m.routine>0);
    interrupt(m);
    assert.equal(m.routine,0);
  }
});

test('a solo resident keeps its simulation through a hatch, departure and return',()=>{
  const {members,regroup}=company(1,assert.fail,()=>.45);
  const pip=members[0];
  regroup([-1,0],undefined,true,0);
  const baby=members[0];
  assert.equal(members[1],pip);
  assert.ok(Math.abs(baby.p.x-pip.p.x)>1.8);
  regroup([1],cottages[0],true);
  assert.deepEqual(members,[pip]);
  regroup([0,-1],cottages[0],true);
  assert.equal(members.length,2);
  assert.equal(members[0],pip);
  assert.ok(Math.abs(members[1].p.x-pip.p.x)>1.8);
});
