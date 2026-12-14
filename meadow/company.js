import { bounds, clamp, playground, trail, theatreX, pond, groveX, doorstep } from './trail.js';

// Positions are anchored to the path. The camera never enters the simulation.
const starts=[[0,.55,-.42],[-2.04,.93,.82],[1.92,.08,-.87],[theatreX,.72,.48],[groveX,.94,-.71],[pond+.85,.28,-.64]];
const depth=p=>trail(p.x)+p.d;
const spacing=1.84;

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
    },random,{x,d,yaw,phase:phase*1.37});
    return Object.assign(sim,{clock:1.3+phase*.52,cheer:null,due:.65+phase*1.36});
  }
  const members=starts.slice(0,size).map(create);
  // Keep positions and unfinished actions attached to their original friends.
  // Snacks also hold this array, so replace its contents in place.
  function regroup(order,door,quiet,arrival) {
    // A returning friend or a new guest may inherit an occupied starting slot.
    // Reserve all retained positions first, regardless of the new cast order.
    const next=order.map((old,i)=>i===0 && arrival!==undefined ? undefined : members[old]);
    for (let i=0;i<next.length;i++) {
      if (next[i]) continue;
      const hatch=i===0 && arrival!==undefined;
      if (!hatch && door!==undefined && !quiet) {
        next[i]=create([door,doorstep,0],i);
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
    // Put the caller in the middle unless the group is at the end of the
    // trail. Sort the rest by position so they cross as little as possible.
    const size=members.length, gap=spacing;
    const left=clamp(x-Math.floor(size/2)*gap,bounds(-Infinity),bounds(Infinity)-(size-1)*gap);
    const centre=Math.round((x-left)/gap);
    const line=members.filter((_,i)=>i!==leader).sort((a,b)=>a.p.x-b.p.x);
    line.splice(centre,0,members[leader]);
    line.forEach((m,i)=>{
      const distance=Math.abs(i-centre);
      m.walk(left+i*gap,distance?.38-distance*.21:.78,distance?'join':'call');
    });
  }
  // Stagger the cast so that everyone gets a turn, even after a group
  // call. Don't use the movement RNG to choose animation timing.
  let gapUntilNext=0;
  function step(dt,quiet) {
    gapUntilNext-=dt;
    for (const m of members) m.step(dt,quiet);
    for (const m of members) {
      const p=m.p;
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
        if (p===q || q.action==='held') continue;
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
      } else if (!quiet && !m.cheer && m.due<=0 && gapUntilNext<=0 && m.perform()) {
        gapUntilNext=1.4;
        m.due=10.5+2.4*Math.sin(p.time);
        m.clock=3.3;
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
  return {members,step,gather,regroup};
}
