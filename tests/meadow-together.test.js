import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {company} from '../meadow/company.js';
import {shapes} from '../meadow/shapes.js';
import {together} from '../meadow/together.js';
import {meadowAppearance} from '../public/art.js';
import {friends,restore} from '../public/progress.js';

function orchard(cast,village) {
  const events=[];
  const group=company(3,kind=>events.push(kind),()=>.65);
  function advance(seconds,quiet=false,busy=false){
    for(let i=0;i<seconds*120;i++)group.step(1/120,quiet,busy,cast,village);
  }
  return {group,advance,events};
}

test('nearby friends watch a solo trick, then take turns playing without awarding care',()=>{
  const {group,advance,events}=orchard();
  const games=[];
  let last;
  for(let i=0;i<3600;i++){
    advance(1/120);
    const {pair,members}=group;
    if(!pair || pair===last)continue;
    last=pair;
    const {a,b,kind}=pair;
    assert.equal(members.filter(m=>m.paired).length,2);
    assert.equal(members[a].p.action,'idle');
    assert.equal(members[b].p.action,'idle');
    assert.equal(members[b].routine,0);
    if(kind==='watch'){
      advance(.1);
      assert.ok(members[a].routine>0);
    }else games.push(kind);
  }
  assert.deepEqual(games.slice(0,3),['catch','chat','dance']);
  assert.deepEqual(events,[]);
});

for(const [slot,move,line] of [[1,'hug','Group hug!'],[3,'dance','Dance party!']]) {
  test('an earned '+move+' invites nearby friends without awarding progress',()=>{
    const state=restore({stars:15,pets:[{},{},{},{}]});
    const cast=[slot,0,2].map(slot=>({slot,pet:state.pets[slot]}));
    const {group,advance,events}=orchard(cast,state.village);
    state.pets[slot].moves[move]=3;
    const before=structuredClone(state);
    for(let i=0;i<60 && group.pair?.participants?.length!==3;i++)advance(.5);
    const {pair,members}=group;
    assert.equal(pair.kind,move);
    assert.equal(pair.a,0);
    assert.deepEqual(pair.participants,[0,1,2]);
    const draw=together(new Group(),shapes());
    const {poses,speech}=draw({...pair,age:1},members,cast);
    assert.equal(speech.line,line);
    assert.equal(poses.filter(Boolean).length,3);
    assert.deepEqual(state,before);
    assert.deepEqual(events,[]);
    members[2].hold(0,2);
    assert.equal(group.pair,null);
  });
}

test('an unearned trait, a trip or an unmet need keeps a resident from starting a party',()=>{
  for(const reason of ['unearned','trip','hungry']) {
    const state=restore({stars:8,pets:[{},{moves:{hug:3}},{}]});
    const cast=[1,0,2].map(slot=>({slot,pet:state.pets[slot]}));
    if(reason==='unearned')state.pets[1].moves.hug=2;
    if(reason==='trip')state.village.trips.tree={helper:1};
    if(reason==='hungry')state.pets[1].food=12;
    const {group,advance}=orchard(cast,state.village);
    advance(4);
    assert.equal(group.pair.kind,'catch',reason);
  }
});

test('a pickup, food, a call, a cast change or reduced motion ends both halves of a game',()=>{
  for(const interrupt of [
    (g,m)=>m.hold(m.p.x,2),
    (g,m,advance)=>{m.p.offer=true;advance(.1);},
    g=>g.gather(0,0),
    g=>g.regroup([2,1,0]),
    (g,m,advance)=>advance(.1,true),
    (g,m,advance)=>advance(.1,false,true)
  ]){
    const {group,advance}=orchard();
    advance(4);
    assert.equal(group.pair.kind,'catch');
    interrupt(group,group.members[group.pair.b],advance);
    assert.ok(!group.pair);
    assert.ok(group.members.every(m=>!m.paired));
  }
});

test('a distant or occupied friend never joins a pair',()=>{
  const {group,advance}=orchard();
  const [,left,right]=group.members;
  left.p.x=-10;
  right.p.offer=true;
  advance(2);
  assert.ok(group.members[0].routine);
  assert.ok(!group.pair);
  advance(20,true);
  assert.ok(!group.pair);
});

test('the same ball arcs between both beaks and disappears on interruption',()=>{
  const scene=new Group(),draw=together(scene,shapes());
  const {group,advance}=orchard();
  advance(4);
  const {pair,members}=group;
  const ball=scene.getObjectByName('catch ball');
  function at(pass){
    draw({...pair,age:(.12+.76*pass/3)*pair.duration},members);
    assert.ok(ball.visible);
    return ball.position.clone();
  }
  const start=at(0),peak=at(.5),end=at(1);
  assert.ok(start.x<peak.x && peak.x<end.x);
  assert.ok(peak.y>Math.max(start.y,end.y)+.8);
  assert.ok(at(2).distanceTo(start)<1e-6);
  assert.ok(at(3).distanceTo(end)<1e-6);
  draw(null);
  assert.equal(ball.visible,false);
});

test('reactions follow the trick, replies follow the speaker, and a dance partner copies the leader',()=>{
  const draw=together(new Group(),shapes());
  const cast=[...friends.map((_,i)=>meadowAppearance(i)),{identity:'Poppy'},{identity:'Ripple'}];
  const replies=new Set();
  for(const look of cast){
    const renamed={...look,name:'Buddy'};
    const frame=(kind,age)=>draw({a:0,b:1,round:0,kind,age,duration:4},[],[renamed,renamed]);
    const reaction=frame('watch',2);
    assert.equal(reaction.poses[0],undefined);
    assert.equal(reaction.speech.speaker,1);
    if(look.identity==='Honey')assert.equal(reaction.speech.line,'Save me one!');
    if(look.identity==='Mochi')assert.ok(reaction.poses[1].blink>.5);
    assert.equal(frame('chat',1).speech.speaker,0);
    const reply=frame('chat',3);
    assert.equal(reply.speech.speaker,1);
    assert.ok(reply.poses[1].mouth>0);
    replies.add(reply.speech.line);
  }
  assert.equal(replies.size,cast.length);
  const dance=age=>draw({a:0,b:1,kind:'dance',age,duration:4}).poses;
  const lead=dance(1);
  assert.notEqual(lead[0].kick,lead[1].kick);
  assert.ok(Math.abs(lead[0].kick-dance(1+.074*4)[1].kick)<1e-6);
});

test('Backpack games share one animation, stop on pickup and keep sleepers in place',()=>{
  const {group,advance,events}=orchard();
  const {members}=group;
  const draw=together(new Group(),shapes());
  group.play('dance',0,1,0,false);
  advance(.3);
  assert.equal(draw(group.pair,members).poses.length,3);
  members[2].hold(0,2);
  assert.equal(group.pair,null);
  members[2].sleep=true;
  const x=members[2].p.x;
  group.play('hug',1,0,8,false);
  assert.deepEqual(group.pair.participants,[1,0]);
  assert.equal(members[2].p.x,x);
  group.play('catch',0,1,0,false);
  advance(.5);
  assert.ok(draw(group.pair,members).poses[1].mouth>=0);
  advance(4);
  assert.equal(group.pair,null);
  assert.deepEqual(events,[]);
});
