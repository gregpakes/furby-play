import * as T from 'three';
import { clamp, trail, pathFloor, water, gripHeight, stepLength } from './trail.js';
import { shadow } from './shapes.js';
import { eye } from './eyes.js';
import { pinna, plush } from './plumage.js';

// Interpolate in world space so the same actor reaches the seat and
// retraces the hop when the camera pulls back, even on a quick exit.
export function seatPose(p,seat,k,arc) {
  if (k===1) return seat;
  const x=p.x+(seat.x-p.x)*k;
  const z=trail(p.x)+p.d;
  const turn=seat.yaw-p.yaw;
  return {...seat,x,d:z+(trail(seat.x)+seat.d-z)*k-trail(x),
    y:p.y+(seat.y-p.y)*k+arc*Math.sin(Math.PI*k),
    seatHeight:p.y+((seat.seatHeight??.634)-p.y)*k,
    yaw:p.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*k,
    pitch:(seat.pitch??0)*k,size:1+(seat.size-1)*k};
}

// Each foot spends half the cycle flat, travelling back at trail speed.
// Match that velocity at both ends of the swing so the toes roll through
// lift-off and come down softly ahead of the body.
function stepFoot(foot,phase,weight,pace) {
  const swing=phase<1;
  const t=swing?phase:phase-1;
  const lift=swing?Math.sin(Math.PI*t):0;
  const reach=swing?2*t*t*(3-2*t)-t-.5:.5-t;
  const kick=weight*lift*lift;
  foot.position.y=-.69+.16*kick;
  foot.position.z=weight*stepLength(pace)*reach+.22*(1-pace)*kick;
  foot.rotation.x=weight*lift*(.39*Math.cos(Math.PI*t)-.52);
}

export function friend(scene,shapes,{coat,accent,style,nest,pet}) {
  const {part,egg,group}=shapes;
  const character=group(scene),root=group(character),body=group(root);
  const ball=(parent,c,x,y,z,w,h=w,d=w,shine=false)=>part(parent,w<.14?shapes.round:egg,c,x,y,z,w,h,d,shine);
  const shade=shadow(character);
  const marker=part(character,shapes.ring,0xffe55c,0,0,0,.81,.59,.65);
  const {fleece,coatColour}=plush(coat,accent,style);
  body.add(fleece);
  // Root the antenna in the fleece, behind the forehead crest.
  part(body,shapes.stem,0xffd4ef,0,.78,0,.052,.3,.052,true);
  const bulb=new T.Mesh(shapes.round,new T.MeshPhongMaterial({
    color:0xff70ac,emissive:0xb42158,specular:0xffffff,shininess:24
  }));
  bulb.name='antennaBulb';
  bulb.position.y=.95;
  bulb.scale.setScalar(.12);
  body.add(bulb);
  const {angle,grip,geometry,material}=pinna(coat,accent,style);
  const ears=[],eyes=[],feet=[];
  const iris=[0x42d398,0x9167e8,0xffb629,0x1bc5cb,0xfa7b47,0x84cf29][style];
  const footShape=shapes.round.clone();
  const pos=footShape.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), z=pos.getZ(i);
    const toes=Math.max(0,z)**2*(.17*Math.cos(10*x)+.19);
    pos.setXYZ(i,x*(1+.21*z),pos.getY(i),z+toes);
  }
  footShape.computeVertexNormals();
  for (const sign of [-1,1]) {
    const ear=group(body,sign*.354,.35,-.052);
    const shell=new T.Mesh(geometry,material);
    shell.scale.x=sign;
    ear.add(shell);
    ears.push(ear);
    const foot=group(root,sign*.263,-.7,0);
    foot.name='foot';
    foot.rotation.y=sign*.22;
    part(foot,footShape,accent,0,0,.062,.204,.139,.244);
    feet.push(foot);
    // A shallow coloured rim follows the curve of the face. The iris can
    // glance across the whites without moving the whole eye.
    const socket=group(body,sign*.239,.113,.552);
    socket.rotation.y=sign*.32;
    socket.rotation.x=-.22;
    eyes.push(eye(socket,egg,accent,iris,sign*[-.085,-.17,.15,-.03,.06,.24][style]));
  }
  const beak=group(body,0,-.072,.61);
  ball(beak,0xffbd14,0,.018,.059,.118,.069,.124,true);
  ball(beak,0x7b2639,0,-.026,.046,.106,.036,.115);
  const jaw=group(beak,0,-.026,0);
  ball(jaw,0xff8316,0,-.024,.062,.102,.042,.111,true);
  ball(jaw,0xff6d76,0,.002,.098,.072,.021,.057);
  // Crests are small enough to keep a clear silhouette between the ears.
  const crown=group(body,0,.42,.434);
  crown.rotation.x=-.66;
  const tuft=(x,y,width,height,tilt,c=accent)=>{
    const mesh=part(crown,shapes.leaf,c,x,y,0,width,height,.066);
    mesh.rotation.z=tilt;
  };
  if (style===0) {
    for (const s of [-1,1]) tuft(.06*s,.05,.074,.139,-s*.58,s<0?0x4cc43a:0xa9e528);
  } else if (style===1) {
    for (const s of [-1,1]) tuft(.049*s,.022,.078,.119,-s*.63,0xd0457d);
  } else if (style===3) {
    for (const s of [-1,0,1]) tuft(.084*s,.054,.053,s?.105:.156,-s*.45,0xe3761e);
    ball(crown,0xff4871,0,.006,.065,.053);
  } else if (style===4) {
    for (const s of [-1,1]) {
      tuft(.084*s,.064,.071,.151,-s*.74);
      tuft(.065*s,-.018,.045,.075,-s*1.19,0xf981d3);
    }
  } else {
    for(const s of [-1,0,1]) tuft(.069*s,.045,.069,s?.11:.155,-s*.53-.21);
  }
  if (nest) part(crown,shapes.star,0xffe459,0,-.012,.075,.099,.099,.099,true);
  const tail=group(body,0,-.255,-.497);
  if (style===1 || style===3) ball(tail,0xfff6ed,0,.018,-.166,.19);
  else for (const s of [-1,0,1]) {
    const plume=part(tail,shapes.leaf,s?accent:coat,s*.108,0,-.164,.103,.22,.091);
    plume.rotation.set(-1.22,-s*.34,0);
  }
  const anchor=new T.Vector3(),hangOffset=new T.Vector3();
  let heldAt=-Infinity;
  function earPoint(side,out) {
    return ears[side===1?1:0].localToWorld(out.copy(grip));
  }
  function pose(p,quiet,attention,active,reaction) {
    const t=quiet?0:p.time, walk=!p.offer && p.action==='walking', held=p.action==='held';
    const flying=p.action==='flying' || p.action==='sliding';
    const weight=walk && !quiet?p.walkWeight??1:0;
    const stride=weight?p.stride:0;
    const pace=p.pace??.5;
    const wave=Math.sin(stride);
    const step=wave*weight;
    const rise=step*wave;
    const dip=weight-rise;
    // The ear above the landing foot folds a beat behind the body.
    const flop=weight*.15*Math.cos(2*stride-.85);
    const lag=weight*.24*Math.sin(stride-1.25);
    const jump=quiet?0:.34*Math.sin(Math.PI*p.hop/.46);
    const breath=.019*Math.sin(3.1*t);
    const asleep=p.action==='sleeping';
    const wind=p.wind||0, puff=p.puff||0;
    if(pet)coatColour(pet.clean,p.rinse);
    fleece.scale.set(1+.18*puff,1+.17*puff,1);
    crown.scale.setScalar(1+.34*wind+.46*puff);
    const size=p.seated?p.size??.64:1;
    root.scale.setScalar(size);
    root.position.set(p.x,p.y+.82*size+jump+(p.wet?.055*Math.sin(5*t):0),trail(p.x)+p.d);
    root.rotation.set(p.pitch??0,p.yaw,p.roll,'ZXY');
    // Rock over the supporting foot. Only the plush body bobs, leaving
    // the planted sole at ground level through the weight transfer.
    const squash=p.squash+.06*dip;
    body.position.set(-.115*step,breath-squash*.69-.075*dip+.035*rise,0);
    body.scale.set(1+squash*.43,1+breath-squash,1+squash*.46);
    const curious=!p.offer && !quiet && p.action==='idle' && !p.look;
    const tiltHead=curious?.11*Math.sin(t*1.71):0;
    const nod=.42-.21*pace;
    body.rotation.set(p.offer?-.26:held?-.24:walk?-.13+nod*dip:-.096+.037*Math.sin(t*2),
      curious?.16*Math.sin(t*1.13):.095*step,tiltHead+step*.21);
    const part=reaction?.part;
    const smiling=part==='tummy' || part==='side';
    const happy=p.delighted>0 || smiling;
    bulb.material.emissiveIntensity=part?3:1;
    tail.rotation.set(0,p.showTail?.76+.15*Math.sin(t*5):.61*Math.sin(t*3.1),0);
    const stretch=p.stretch||0;
    tail.position.set(p.showTail?-.22:0,-.255,p.showTail?-.65-.13*stretch:-.497);
    tail.scale.setScalar(p.showTail?1.88:1);
    tail.scale.z+=1.04*stretch;
    crown.rotation.z=.13*Math.sin(t*3.7)-step*.12+wind*(.69+.38*Math.sin(t*30));
    jaw.rotation.x=wind?.91:p.offer?.91:p.action==='eating'?.41+.38*Math.sin(t*18):happy||held||flying?.56:.04+.18*weight+.09*rise;
    const glance=curious?.13*Math.tanh(6*Math.sin(t*1.78+style)):0;
    const gaze=clamp((p.offer?.look??attention)*.22+glance,-.2,.2);
    const height=p.offer||held?.13:walk?.045:curious?.091*Math.sin(t*2.1):-.025;
    const swing=held?p.roll-.34*p.ear:0;
    ears.forEach((ear,i)=>{
      const s=i?1:-1;
      const twitch=quiet?0:Math.max(0,Math.cos(t*2.45+i*1.8))**24;
      ear.rotation.z=-s*(angle+(p.offer?-.35:held?.41:0)+.071*Math.sin(t*3+i)+.27*twitch+flop+jump*.74)-lag;
      if(asleep)ear.rotation.z-=s*.44;
      ear.rotation.z+=wind*(.6+.42*Math.cos(t*25+i))+s*puff*.57;
      ear.rotation.x=-.08+.1*Math.sin(t*3+i)-wind*.47;
      ear.rotation.y=s*(.34+.11*Math.sin(t*2+i));
      const pinned=held && p.ear===s;
      ear.scale.y=pinned?1.17+.17*Math.abs(swing):1;
      if(pinned)ear.rotation.set(-.035,s*.06,-s*.052);
      else ear.rotation.z+=swing*.25;
      if(weight)stepFoot(feet[i],(stride/Math.PI+1-i)%2,weight,pace);
      else {
        feet[i].position.y=-.69;
        feet[i].position.z=0;
        feet[i].rotation.x=held?.39+s*.25*Math.sin(8*t):flying?.65:0;
      }
      feet[i].rotation.z=.37*swing;
      eyes[i](gaze-s*.038,height,asleep || part==='rock'?1:quiet?0:p.blink,
        smiling || happy && (p.look>0 || jump>.04));
    });
    if (reaction && !quiet) express(reaction);
    if(held) {
      // Move the complete articulated model about the selected ear. This
      // cancels the tip displacement caused by tilt, breathing and sway.
      earPoint(p.ear,anchor);
      hangOffset.set(p.x,p.y+gripHeight,trail(p.x)+p.d).sub(anchor);
      root.position.add(hangOffset);
      heldAt=p.time;
    } else if(flying && !p.seated && !quiet && p.time-heldAt<.14) {
      // Carry the last swing into flight, then settle onto the throw arc.
      root.position.addScaledVector(hangOffset,1-(p.time-heldAt)/.14);
    } else heldAt=-Infinity;
    const ground=p.wet?water:pathFloor(p.x,p.d);
    const fall=clamp(p.y+jump-ground,0,4);
    shade.visible=p.action!=='sliding';
    shade.position.set(p.x,p.seated?(p.seatHeight??.634):ground+.042,root.position.z);
    const h=(dx,dz)=>pathFloor(p.x+dx,p.d+dz+trail(p.x)-trail(p.x+dx));
    shade.quaternion.setFromUnitVectors(normal.set(0,0,1),slope.set(
      p.wet?0:h(-.2,0)-h(.2,0),.4,p.wet?0:h(0,-.2)-h(0,.2)).normalize());
    if (p.seated) shade.rotation.set(-Math.PI/2,0,0);
    shade.scale.set((.98+fall*.12)*size,(.64+fall*.12)*size,1);
    shade.material.opacity=.52-fall*.08;
    marker.visible=(active || !!p.offer) && !flying && !held;
    const radius=p.offer?1.26+.09*Math.sin(t*11):1;
    marker.scale.set(.81*radius,.59*radius,.65);
    marker.position.copy(shade.position);
    marker.position.y+=.02;
    marker.quaternion.copy(shade.quaternion);
  }
  function express({part,age,duration}) {
    // Ease into the pose, hold it briefly and return to the underlying gait.
    const phase=age/duration;
    const amount=Math.sin(Math.PI*Math.min(.5,phase*2,(1-phase)*2))**2;
    const wave=cycles=>amount*Math.sin(phase*cycles*2*Math.PI);
    switch (part) {
      case 'left':
      case 'right':
        root.rotation.z+=(part==='left'?1:-1)*.61*amount;
        break;
      case 'inverted':
        root.position.y+=.78*amount;
        root.rotation.z+=Math.PI*amount;
        break;
      case 'rock':
        body.rotation.z+=.34*wave(2);
        body.rotation.x+=.26*amount;
        break;
      case 'shake':
        root.rotation.z+=.32*wave(5);
        ears.forEach(ear=>ear.rotation.x+=.45*wave(5));
        break;
      case 'side':
        body.scale.x*=1-.2*amount;
        body.scale.y*=1+.12*amount;
        ears.forEach((ear,i)=>ear.rotation.z+=(i?1:-1)*.65*amount);
        break;
      case 'tummy':
        body.rotation.z+=.24*wave(4);
        root.position.y+=.22*Math.abs(wave(2));
        jaw.rotation.x+=.32*wave(4);
        break;
      case 'tail':
      case 'heldTail':
        body.rotation.y+=1.25*amount;
        tail.scale.z+=1.25*amount;
        tail.rotation.x=.44*wave(part==='tail'?2:5);
        jaw.rotation.x+=.68*amount;
        break;
    }
  }
  const normal=new T.Vector3(),slope=new T.Vector3();
  return {model:character,pose,earPoint,set visible(value) {character.visible=value;}};
}
