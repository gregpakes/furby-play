import { bounds, clamp, playground, routineDuration, trail, theatreX, pond, groveX, doorstep } from './trail.js';
import { need } from '../public/progress.js';
import { friendTraits } from '../public/traits.js';
import { assignment } from '../public/village.js';

// Positions are anchored to the path. The camera never enters the simulation.
const starts=[[0,.55,-.42],[-2.04,.93,.82],[1.92,.08,-.87],[theatreX,.72,.48],[groveX,.94,-.71],[pond+.85,.28,-.64]];
const depth=p=>trail(p.x)+p.d;
const spacing=1.84;
const playRadius=4.3;

// Reserve space on arrival because reduced motion disables idle sidesteps.
function openSpot(x,others) {
  const occupied=others.map(m=>m.p.x);
  const candidates=[x,...occupied.flatMap(at=>[at+spacing,at-spacing])];
  return candidates.filter(at=>bounds(at)===at && occupied.every(pos=>Math.abs(pos-at)>1.8))
    .sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];
}

export function company(size,emit,random=Math.random) {
  function create([x,d,yaw],phase) {
    const sim=playground((kind,target)=>{
      const i=members.indexOf(sim);
      emit(kind,i,target);
      if (kind==='hug' || kind==='bounce' || kind==='apple') cheer(i);
    },random,{x,d,yaw,phase:phase*1.37,wanderSpeed:phase%2?2.4:1.05});
    return Object.assign(sim,{clock:1.3+phase*.52,cheer:null,due:.65+phase*1.36});
  }
  const members=starts.slice(0,size).map(create);
  // Keep positions and unfinished actions attached to their original friends.
  // Snacks also hold this array, so replace its contents in place.
  function regroup(order,door,quiet,arrival) {
    separate();
    // Residents come first in the cast. Only the one called out walks
    // from the door. A new guest gets a clear spot beside the path.
    const arriving=order.indexOf(-1);
    // Reserve retained positions first, regardless of the new cast order.
    const next=order.map((old,i)=>i===0 && arrival!==undefined ? undefined : members[old]);
    for (let i=0;i<next.length;i++) {
      if (next[i]) continue;
      const hatch=i===0 && arrival!==undefined;
      if (i===arriving && !hatch && door!==undefined && !quiet) {
        next[i]=create([door,doorstep(door),0],i);
        next[i].walk(door,0,'arrive');
        continue;
      }
      const [preferred,d,yaw]=hatch?[arrival,.6,0]:door===undefined?starts[i]:[door,0,0];
      const x=openSpot(preferred,next.filter(Boolean));
      next[i]=create([x,d,yaw],i);
      if (hatch) next[i].notice(x,trail(x)+3,true);
    }
    members.splice(0,members.length,...next);
  }

  // A wave travels out from the friend who was hugged or bounced.
  function cheer(index) {
    const source=members[index].p;
    for (const m of members) {
      if (m.p===source || m.p.action!=='idle') continue;
      const distance=Math.hypot(m.p.x-source.x,depth(m.p)-depth(source));
      if (distance<4.8) m.cheer={source,delay:distance*.16};
    }
  }
  function gather(x,leader) {
    separate();
    nextGame=1.35;
    // Put the caller in the middle unless the group is at the end of the
    // trail. Sort the rest by position so they cross as little as possible.
    const size=members.length, gap=spacing;
    const left=clamp(x-Math.floor(size/2)*gap,bounds(-Infinity),bounds(Infinity)-(size-1)*gap);
    const centre=Math.round((x-left)/gap);
    const line=members.filter((_,i)=>i!==leader).sort((a,b)=>a.p.x-b.p.x);
    line.splice(centre,0,members[leader]);
    line.forEach((m,i)=>{
      const distance=Math.abs(i-centre);
      if(m.p.action==='sleeping' || m.headingHome)return;
      m.walk(left+i*gap,distance?.38-distance*.21:.78,distance?'join':'call');
    });
  }
  // One pair at a time. Rotate who invites, then choose an idle neighbour
  // close enough to face across the path without standing on top of them.
  const games=['catch','chat','dance'];
  let pair,turn=0,game=0,nextGame=3.2,nextAudience=0;
  function separate() {
    if(pair)pair.done=true;
    pair=null;
  }
  function partner(i) {
    const p=members[i].p;
    let nearest=-1,best=playRadius;
    for(let j=0;j<members.length;j++){
      const other=members[j],q=other.p;
      if(i===j || other.cheer || !other.available() || Math.abs(p.x-q.x)<1.56)continue;
      const distance=Math.hypot(p.x-q.x,depth(p)-depth(q));
      if(distance<best){nearest=j;best=distance;}
    }
    return nearest;
  }
  function startPair(kind,a,b) {
    const first=members[a],second=members[b];
    const duration=kind==='watch'?routineDuration:kind==='chat'?3.8:3.6;
    pair={kind,a,b,round:Math.floor(game/games.length),age:0,duration};
    first.join(pair,kind==='watch'?null:second.p);
    second.join(pair,first.p);
    first.clock=second.clock=pair.duration+.8;
    nextAudience=pair.duration+3;
  }
  function startGroup(kind,participants,invitation=false) {
    const [a,b=-1]=participants;
    pair={kind,a,b,participants,invitation,age:0,duration:3.6};
    for(const i of participants)members[i].join(pair,kind==='catch'?members[i===a?b:a]?.p:null);
  }
  // Idle invitations use the same poses as a Backpack game, without moving
  // anyone away from their spot or sending a player action to the save.
  function invite(a,cast,village) {
    const leader=cast?.[a].pet;
    if(!leader || leader.sleep || need(leader) || assignment(village,cast[a].slot))return false;
    const [move]=friendTraits(leader);
    if(!move.earned || move.id==='catch')return false;
    const here=members[a].p,participants=[a];
    for(const [i,m] of members.entries()){
      if(i===a || m.cheer || !m.available() || m.headingHome || m.sleep)continue;
      const {pet,slot}=cast[i];
      if(pet && (need(pet) || assignment(village,slot)))continue;
      if(Math.hypot(here.x-m.p.x,depth(here)-depth(m.p))<playRadius)participants.push(i);
    }
    if(participants.length<2)return false;
    startGroup(move.id,participants,true);
    return true;
  }
  // A chosen game gathers the awake cast around the camera. Give each
  // participant the same cancellation token, just like an idle pair.
  function play(kind,a,b,x,quiet) {
    separate();
    const rest=members.map((_,i)=>i).filter(i=>i!==a && i!==b && !members[i].sleep && !members[i].headingHome);
    const order=[a,...(b>=0?[b]:[]),...rest];
    const participants=kind==='catch'?order.slice(0,2):order;
    const gap=kind==='hug'?1.23:1.86;
    const left=clamp(x-(order.length-1)*gap/2,bounds(-Infinity),bounds(Infinity)-(order.length-1)*gap);
    const line=rest.slice();
    line.splice(Math.floor(line.length/2),0,a,...(b>=0?[b]:[]));
    for(const [j,i] of line.entries()){
      const m=members[i];
      m.cheer=null;
      m.settle(left+j*gap,(i===a || i===b) ? .65 : -.24);
      m.due=5;
    }
    nextGame=8;
    if(quiet)return;
    startGroup(kind,participants);
  }
  function playTogether(dt,cast,village) {
    nextGame-=dt;
    nextAudience-=dt;
    if(pair && (pair.done || (pair.age+=dt)>=pair.duration))separate();
    if(pair || nextGame>0)return;
    for(let offset=0;offset<members.length;offset++){
      const a=(turn+offset)%members.length;
      if(members[a].cheer || !members[a].available())continue;
      if(!invite(a,cast,village)) {
        const b=partner(a);
        if(b===-1)continue;
        startPair(games[game%games.length],a,b);
        game++;
      }
      turn=(a+1)%members.length;
      nextGame=9.5+1.5*Math.sin(members[a].p.time);
      break;
    }
  }

  // Stagger the cast so that everyone gets a turn, even after a group
  // call. Don't use the movement RNG to choose animation timing.
  let gapUntilNext=0;
  function step(dt,quiet,busy=false,cast,village) {
    gapUntilNext-=dt;
    if(quiet || busy)separate();
    for (const m of members) m.step(dt,quiet);
    if(!quiet && !busy)playTogether(dt,cast,village);
    for (const m of members) {
      const p=m.p;
      if(p.task)continue;
      if(!quiet)m.due-=dt;
      if (m.cheer && (m.cheer.delay-=dt)<=0) {
        const {source}=m.cheer;
        m.cheer=null;
        if (!quiet && p.action==='idle' && !p.look) {
          m.notice(source.x,depth(source),true);
          m.clock=1.68;
        }
      }
      if (p.action!=='idle' || p.offer) continue;
      let near, distance=4.6;
      for (const other of members) {
        const q=other.p;
        if (p===q || q.action==='held' || q.action==='sleeping') continue;
        const gap=Math.hypot(q.x-p.x,depth(q)-depth(p));
        if (gap<distance) {near=other;distance=gap;}
      }
      m.clock-=dt;
      if (near && distance<1.66 && ['apple','walk','spring','swim','approach','depart','visit','return'].includes(near.destination) && !p.look) {
        // Give an approaching friend room, even if we're already standing at
        // their destination. Sidesteps are ambient and never earn care.
        const q=near.p;
        const sign=p.x>=q.x?1:-1;
        const target=q.x+sign*2.98;
        m.walk(bounds(target)===target?target:q.x-sign*1.82,.85,'aside');
      } else if (m.paired) {
        continue;
      } else if (!quiet && !m.cheer && m.due<=0 && gapUntilNext<=0 && m.perform()) {
        gapUntilNext=1.4;
        m.due=10.5+2.4*Math.sin(p.time);
        m.clock=3.3;
        if(!busy && !pair && nextAudience<=0 && nextGame>0){
          const a=members.indexOf(m),b=partner(a);
          if(b!==-1)startPair('watch',a,b);
        }
      } else if (near && !quiet && !m.routine && m.clock<=0 && p.look===0) {
        const q=near.p;
        m.clock=1.15+random()*1.9;
        if (distance<1.45 && q.action==='idle') {
          m.walk(q.x+(p.x>q.x?1:-1)*1.8,.68,'aside');
        } else {
          m.notice(q.x,depth(q),q.action==='flying' || random()<.44);
        }
      }
    }
  }
  function arrive(i,x) {
    members[i].settle(openSpot(x,members.filter((_,j)=>i!==j)),.55);
  }
  return {members,step,gather,play,regroup,separate,arrive,get pair(){return pair?.done?null:pair;}};
}
