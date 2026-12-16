import * as T from 'three';
import { clamp, trail, pathFloor, water, gripHeight, stepLength } from './trail.js';
import { shadow } from './shapes.js';
import { gait, routine } from './routines.js';
import { tripAction } from './trip-actions.js';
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
function stepFoot(foot,phase,weight,pace,extraLift) {
  const swing=phase<1;
  const t=swing?phase:phase-1;
  const lift=swing?Math.sin(Math.PI*t):0;
  const reach=swing?2*t*t*(3-2*t)-t-.5:.5-t;
  const kick=weight*lift*lift;
  foot.position.y=-.69+(.16+extraLift)*kick;
  foot.position.z=weight*stepLength(pace)*reach+.22*(1-pace)*kick;
  foot.rotation.x=weight*lift*(.39*Math.cos(Math.PI*t)-.52);
}

export function friend(scene,shapes,look) {
  const {accent,trim,iris,crest,style,nest,pet}=look;
  const {part,egg,group}=shapes;
  const character=group(scene),root=group(character),body=group(root);
  const ball=(parent,c,x,y,z,w,h=w,d=w,shine=false)=>part(parent,w<.14?shapes.round:egg,c,x,y,z,w,h,d,shine);
  const shade=shadow(character);
  const marker=part(character,shapes.ring,0xffe55c,0,0,0,.81,.59,.65);
  const {fleece,coatColour}=plush(look);
  body.add(fleece);
  // Root the antenna in the fleece, behind the forehead crest.
  part(body,shapes.stem,trim,0,.78,0,.052,.3,.052,true);
  const bulb=new T.Mesh(shapes.round,new T.MeshPhongMaterial({
    color:trim,emissive:accent,specular:0xffffff,shininess:24
  }));
  bulb.name='antennaBulb';
  bulb.position.y=.95;
  bulb.scale.setScalar(.12);
  body.add(bulb);
  const {angle,grip,geometry,material}=pinna(look);
  const ears=[],eyes=[],feet=[];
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
  // Crest pieces move with the existing blow-dry and petting poses.
  const crown=group(body,0,.42,.434);
  crown.rotation.x=-.66;
  const plumes=group(crown);
  const costume=shapes.dress(body,look.outfit);
  const tuft=(x,y,width,height,tilt,c=trim)=>{
    const mesh=part(plumes,shapes.leaf,c,x,y,0,width,height,.066);
    mesh.rotation.z=tilt;
  };
  for (const s of [-1,1]) {
    switch (crest) {
      case 'sprout':
        tuft(.098*s,.113,.09,s<0?.16:.21,-s*.84,s<0?accent:trim);
        break;
      case 'puffs':
        ball(plumes,trim,.13*s,.085,0,.105);
        break;
      case 'flower':
        tuft(.112*s,.079,.077,.141,-s*1.46);
        tuft(.072*s,.17,.076,.134,-s*.51);
        break;
      case 'wings':
        tuft(.123*s,.138,.081,.204,-s*.69);
        tuft(.126*s,.026,.059,.137,-s*1.34,accent);
        break;
      case 'tufts':
        part(plumes,shapes.cone,accent,.206*s,.124,0,.134,.315,.114).rotation.z=-s*.38;
        tuft(.202*s,.11,.061,.101,-s*.38);
        break;
      case 'crown':
      case 'crystal':
        part(plumes,shapes.cone,trim,.13*s,.115,0,.1,.29,.095).rotation.z=-s*.48;
        break;
      case 'sun':
        tuft(.16*s,.057,.068,.158,-s*1.13);
        tuft(.102*s,.134,.076,.176,-s*.58,accent);
        break;
      case 'fin':
        tuft(s*.098,.082,.08,.158,-.63);
        break;
      case 'flame':
        tuft(.103*s,.096,.065,.155,-s*.5,accent);
        break;
    }
  }
  if (crest==='puffs') ball(plumes,trim,0,.174,0,.14);
  if (crest==='flower') ball(plumes,accent,0,.108,.054,.086);
  if (crest==='crown' || crest==='crystal')
    part(plumes,shapes.cone,crest==='crown'?trim:accent,0,.16,0,.123,.39,.112);
  if (crest==='fin' || crest==='flame' || crest==='sun')
    tuft(.012,.15,.101,.202,crest==='fin'?-.62:crest==='flame'?-.23:0);
  if (nest) part(crown,shapes.star,0xffe459,0,-.028,.118,.102,.102,.102,true);
  const tail=group(body,0,-.255,-.497);
  if (style===1 || style===3) ball(tail,trim,0,.018,-.166,.19);
  else for (const s of [-1,0,1]) {
    const plume=part(tail,shapes.leaf,s?accent:trim,s*.108,0,-.164,.103,.22,.091);
    plume.rotation.set(-1.22,-s*.34,0);
  }
  const anchor=new T.Vector3(),hangOffset=new T.Vector3();
  let heldAt=-Infinity;
  function earPoint(side,out) {
    return ears[side===1?1:0].localToWorld(out.copy(grip));
  }
  const perform=routine(root,shapes,look.identity);
  const work=tripAction(character,shapes);
  function pose(p,quiet,attention,active,reaction,member,shared) {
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
    // Only the outdoor pass supplies a trail member. Activities and direct
    // interactions always own the whole pose, even during a camera blend.
    const outside=member && !p.offer && !reaction && !p.wet && !p.seated && !p.bathing;
    const task=work(outside && p.task,p,quiet);
    const free=outside && !quiet && !task;
    const available=free && p.action==='idle';
    const act=perform(available?member.routine:0) || task || (available && shared);
    const strideStyle=free && walk && member.destination==='wander'?gait(look.identity,step):null;
    const motion=act || strideStyle;
    const jump=(quiet?0:.34*Math.sin(Math.PI*p.hop/.46))+(act?.bounce??0);
    const breath=.019*Math.sin(3.1*t);
    const asleep=p.action==='sleeping';
    const wind=p.wind||0, puff=p.puff||0;
    costume.visible=!p.bathing;
    plumes.visible=!look.outfit.coversCrest || !!p.bathing;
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
    const idle=1-(act?.weight??0);
    const curious=!p.offer && !quiet && p.action==='idle' && !p.look;
    const tiltHead=curious?idle*.11*Math.sin(t*1.71):0;
    const nod=.42-.21*pace;
    body.rotation.set(p.offer?-.26:held?-.24:walk?-.13+nod*dip:-.096+.037*Math.sin(t*2),
      curious?idle*.16*Math.sin(t*1.13):.095*step,tiltHead+step*.21);
    // Keep the planted foot still during a wandering sway or bounce.
    // A performance can move the entire actor, including both feet.
    if(act){
      root.position.x+=act.side??0;
      root.rotation.y+=act.spin??0;
    } else if(strideStyle){
      body.position.x+=strideStyle.side??0;
      body.position.y+=strideStyle.bounce??0;
    }
    if(motion){
      body.rotation.x+=motion.pitch??0;
      body.rotation.y+=motion.turn??0;
      body.rotation.z+=motion.lean??0;
      body.position.y-=.62*(motion.squish??0);
      body.scale.y-=motion.squish??0;
    }
    const part=reaction?.part;
    const smiling=part==='tummy' || part==='side';
    const happy=p.delighted>0 || smiling;
    bulb.material.emissiveIntensity=part?3:1+(act?.glow??0);
    tail.rotation.set(0,p.showTail?.76+.15*Math.sin(t*5):.61*Math.sin(t*3.1),0);
    const stretch=p.stretch||0;
    tail.position.set(p.showTail?-.22:0,-.255,p.showTail?-.65-.13*stretch:-.497);
    tail.scale.setScalar(p.showTail?1.88:1);
    tail.scale.z+=1.04*stretch;
    crown.rotation.z=.13*Math.sin(t*3.7)-step*.12+wind*(.69+.38*Math.sin(t*30));
    jaw.rotation.x=wind?.91:p.offer?.91:p.action==='eating'?.41+.38*Math.sin(t*18):happy||held||flying?.56:.04+.18*weight+.09*rise;
    jaw.rotation.x+=act?.mouth??0;
    const glance=curious?.13*Math.tanh(6*Math.sin(t*1.78+style)):0;
    const gaze=(act?.gaze??0)+idle*clamp((p.offer?.look??attention)*.22+glance,-.2,.2);
    const height=(act?.eyes??0)+idle*(p.offer||held?.13:walk?.045:curious?.091*Math.sin(t*2.1):-.025);
    const swing=held?p.roll-.34*p.ear:0;
    ears.forEach((ear,i)=>{
      const s=i?1:-1;
      const twitch=quiet?0:Math.max(0,Math.cos(t*2.45+i*1.8))**24;
      ear.rotation.z=-s*(angle+(p.offer?-.35:held?.41:0)+.071*Math.sin(t*3+i)+.27*twitch+flop+jump*.74)-lag;
      ear.rotation.z-=s*(motion?.ears??0);
      if(asleep)ear.rotation.z-=s*.44;
      ear.rotation.z+=wind*(.6+.42*Math.cos(t*25+i))+s*puff*.57;
      ear.rotation.x=-.08+.1*Math.sin(t*3+i)-wind*.47;
      ear.rotation.y=s*(.34+.11*Math.sin(t*2+i));
      const pinned=held && p.ear===s;
      ear.scale.y=pinned?1.17+.17*Math.abs(swing):1;
      if(pinned)ear.rotation.set(-.035,s*.06,-s*.052);
      else ear.rotation.z+=swing*.25;
      if(weight)stepFoot(feet[i],(stride/Math.PI+1-i)%2,weight,pace,motion?.foot??0);
      else {
        const kick=Math.max(0,s*(act?.kick??0));
        feet[i].position.y=-.69+.245*kick;
        feet[i].position.z=.56*kick;
        feet[i].rotation.x=held?.39+s*.25*Math.sin(8*t):flying?.65:-.74*kick;
      }
      feet[i].rotation.z=.37*swing;
      const lid=Math.max(p.blink??0,act?.blink??0,i===0?act?.wink??0:0);
      eyes[i](gaze-s*.038,height,asleep || part==='rock'?1:quiet?0:lid,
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
  return {
    model:character,pose,earPoint,
    // Use the last rendered position, including the sideways sway and lift
    // of a routine. Hidden actors may still carry a pose from another room.
    get centre(){return character.visible?root.position:null;},
    set visible(value){character.visible=value;}
  };
}
