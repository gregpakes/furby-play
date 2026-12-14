import { ridgeX, trail, terrain, clamp } from './trail.js';

export const bands=[0xff4785,0xff8f28,0xffe12b,0x46e178,0x26c5ff,0x9561fe];
export const radius=i=>5.63-.316*i;
const z=trail(ridgeX)-8.1;
export const arch={x:ridgeX,y:terrain(ridgeX,z),z};

// The runner stays on the trail in the simulation. Animate the short trip
// away from the path in world space, just like a hop onto the theatre seat.
function slidePose(p,ride) {
  const {age,side,from}=ride;
  const climb=clamp(age/.65,0,1);
  const descent=clamp((age-.65)/1.24,0,1);
  const bounce=clamp((age-1.89)/.72,0,1);
  const angle=side*1.21*(.23*descent+.77*descent**2);
  const at=(a,b,c)=>a+(b-a)*climb+(c-b)*bounce;
  const x=at(from.x,ridgeX+5.28*Math.sin(angle),p.x);
  const y=at(from.y,arch.y+5.32*Math.cos(angle),p.y)
    +1.46*4*climb*(1-climb)+1.16*4*bounce*(1-bounce);
  const depth=at(from.z,z+.93,trail(p.x)+p.d);
  return {...p,x,y,d:depth-trail(x),roll:-angle*.5*(1-bounce),
    yaw:side*.5*Math.sin(descent*Math.PI),delighted:1,look:1,action:'sliding'};
}

export function rainbow(members,cue,random=Math.random) {
  let wait=1.25,next=0,party=0,beat=-1;
  const rides=new Map();
  function slide(i,side,quiet) {
    const m=members[i],{p}=m;
    const from={x:p.x,y:p.y,z:trail(p.x)+p.d};
    m.poseAtRidge(ridgeX+side*1.68,1.45,'sliding');
    cue('slide',i);
    if(quiet)m.finishPose();
    else rides.set(i,{age:0,side,from});
    wait=9+random()*5;
  }
  function dance(quiet) {
    stop();
    wait=7;
    party=6.4;
    beat=-1;
    members.forEach((m,i)=>{
      if(m.sleep || m.destination==='bed')return;
      const x=ridgeX+[0,-1.85,1.85,-.95,.95,-2.95][i];
      const d=i<3?1.18:3.08;
      if(quiet)m.poseAtRidge(x,d,'dancing');
      else m.walk(x,d,'dance');
    });
    cue('party');
  }
  function stop() {
    for(const m of members)m.finishPose();
    party=0;
    rides.clear();
  }
  function step(dt,visible,quiet,busy) {
    if(!visible) {
      if(party || rides.size || members.some(m=>m.destination==='slide' || m.p.action==='ready'))stop();
      wait=1.25;
      return;
    }
    for(const [i,ride] of rides) {
      const m=members[i];
      if(m.p.action!=='sliding')rides.delete(i);
      else if(quiet || (ride.age+=dt)>=2.61) {
        rides.delete(i);
        m.finishPose();
        if(!quiet)cue('landing',i);
      }
    }
    if(party>0) {
      party=Math.max(0,party-dt);
      const count=Math.min(15,Math.floor((6.4-party)/.4));
      if(count!==beat && party) {
        beat=count;
        cue('beat',beat);
      }
      if(!party)for(const m of members)if(m.p.action==='dancing'||m.destination==='dance')m.finishPose();
      return;
    }
    const queued=members.findIndex(m=>m.destination==='slide' || m.p.action==='ready');
    if(queued>=0) {
      const m=members[queued];
      if(quiet)m.finishPose();
      else if(!busy && m.p.action==='ready')
        slide(queued,random()<.5?-1:1,false);
      return;
    }
    if(busy || quiet || rides.size || (wait-=dt)>0)return;
    // Take turns. Never steal a friend from a player-directed journey.
    for(let j=0;j<members.length;j++) {
      const i=(next+j)%members.length,m=members[i];
      if(m.p.offer || m.p.look || !(m.p.action==='idle'||m.destination==='wander'))continue;
      next=(i+1)%members.length;
      m.walk(ridgeX,1.4,'slide');
      break;
    }
  }
  function pose(p,i,quiet) {
    const ride=rides.get(i);
    if(ride && p.action==='sliding')return slidePose(p,ride);
    if(p.action!=='dancing')return p;
    const t=quiet?0:(6.4-party)*Math.PI/.4;
    return {...p,y:p.y+.39*Math.abs(Math.sin(t)),yaw:.42*Math.sin(t),
      roll:.23*Math.sin(t+i*.47),squash:.15*Math.cos(t)**8,delighted:1,look:1};
  }
  return {step,slide,dance,pose,stop,get party(){return party;},get riding(){return rides.size>0;}};
}
