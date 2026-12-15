import { bathX, bathZ, bathBase, pathFloor, trail, clamp, advanceStride } from './trail.js';

const smooth=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const turn=(from,to,t)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*t;

// Freeze trail goals while the bather walks. Only visitors get a new
// home, at the foot of the shower, without triggering trail rewards.
export function bathWalk(members,seat,arrived) {
  let wanted=-1,index=-1,elapsed=0,approach,duration,start,pose,landing,pending;
  const depth=bathZ-trail(bathX);
  function begin(camera) {
    index=wanted;
    const p=members[index].p;
    // Skip only the off-screen stretch of a long journey.
    const span=(camera.position.z+4)*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
    const edge=span+Math.abs(camera.position.x-bathX)+3;
    const x=clamp(p.x,bathX-edge,bathX+edge);
    start=x===p.x?{...p}:{x,d:1,y:pathFloor(x,1),yaw:Math.sign(bathX-x)*Math.PI/2};
    approach=Math.min(1.55,Math.hypot(start.x-bathX,start.d-1)/8);
    duration=approach+1.35;
    elapsed=0;
    pose={...p,x:start.x,y:start.y,d:start.d,yaw:start.yaw,action:'walking',
      roll:0,squash:0,hop:0,delighted:0,wet:false,seated:true,size:1,walkWeight:0};
    // Search outwards on both sides. A friend between spots can block two.
    for(let n=0;;n++){
      landing=Math.ceil(n/2)*(n%2?-1.9:1.9);
      const x=bathX+landing,z=trail(x)+1;
      if(members.every(({p},i)=>i===index || Math.hypot(p.x-x,trail(p.x)+p.d-z)>1.63))break;
    }
  }
  function select(i) {
    // Set the trail position before another trip can start. The separate
    // exit pose keeps walking while the trail simulation is paused.
    if(index>=0 && index===wanted && index!==i)members[index].settle(bathX+landing,1);
    wanted=i;
    pending=i>=0;
  }
  function update(camera,dt,quiet) {
    if(index!==wanted && index!==-1) {
      // Stop at the path on the way down. Never rewind the walk from home.
      const remaining=approach-elapsed;
      elapsed+=quiet?remaining:clamp(remaining,-dt*1.24,dt*1.24);
      if(Math.abs(elapsed-approach)<.0001)index=-1;
    }
    if(index===-1 && wanted>=0)begin(camera);
    if(index===-1)return 0;
    const inbound=index===wanted;
    if(inbound)elapsed=quiet?duration:Math.min(duration,elapsed+dt);
    if(elapsed===duration){
      if(pending && inbound){pending=false;arrived();}
      return 1;
    }
    // Walk along the path, turn up the bank, step over both low rims
    // and turn to face the player. The camera follows the climb.
    const t=clamp((elapsed-approach)/1.13,0,1);
    const along=approach?Math.min(1,elapsed/approach):1;
    const x=mix(start.x,bathX,along)+landing*smooth(1-t)*along;
    const d=mix(mix(start.d,1,along),depth,t);
    const dx=x-pose.x,dz=trail(x)+d-trail(pose.x)-pose.d;
    const dist=Math.hypot(dx,dz);
    const radius=Math.hypot(x-bathX,trail(x)+d-bathZ);
    const pad=smooth(clamp((4.16-radius)/.68,0,1));
    const top=smooth(clamp((2.67-radius)/.65,0,1));
    const surface=mix(pathFloor(x,d),mix(bathBase+.45,seat.seatHeight,top),pad);
    const settle=smooth(clamp((elapsed-approach-1.13)/.22,0,1));
    const towards=dist>.0001?Math.atan2(dx,dz):pose.yaw;
    pose.yaw=turn(pose.yaw,turn(towards,0,settle),Math.min(1,dt*12+settle));
    if(!inbound)pose.yaw=turn(0,pose.yaw,Math.min(1,Math.abs(elapsed-approach)/.17));
    pose.time+=dt;
    advanceStride(pose,dist,dt);
    pose.action=settle?'idle':'walking';
    pose.x=x;
    pose.d=d;
    pose.y=pose.seatHeight=inbound?mix(start.y,surface,Math.min(1,elapsed/.23)):surface;
    pose.size=mix(1,seat.size,smooth(t));
    return smooth(t);
  }
  return {update,select,get index(){return index;},
    get landingX(){return index<0?bathX:bathX+landing;},
    get pose(){return elapsed===duration?seat:pose;},
    get busy(){return wanted>=0 || index>=0;}};
}
