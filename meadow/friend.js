import * as T from 'three';
import { clamp, trail, pathFloor, water } from './trail.js';
import { shadow } from './shapes.js';

// Short tapered tufts following the ellipsoid normals give the coat a soft
// silhouette at close range. All strands share a single draw call.
function fleece(parent,color) {
  const pos=[],normals=[],tints=[];
  const count=6800;
  for (let i=0;i<count;i++) {
    const y=1-2*(i+.5)/count, radius=Math.sqrt(1-y*y);
    const x=radius*Math.cos(i*2.39996),z=radius*Math.sin(i*2.39996);
    if (z>.6) continue; // Keep tufts clear of the face and belly.
    const n=new T.Vector3(x,y,z);
    const a=new T.Vector3(z,0,-x).normalize().multiplyScalar(.025);
    const tip=n.clone().multiplyScalar(1.025+.06*(i%11)/10);
    tip.y-=.1*(1-y*y);
    for (const v of [n.clone().add(a),n.clone().sub(a),tip]) {
      pos.push(v.x*.72,v.y*.76,v.z*.66);
      const tint=(v===tip?1.14:.63)+.23*(i%7)/7+.19*y;
      tints.push(tint,tint,tint);
      normals.push(x,y,z);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  parent.add(new T.Mesh(g,new T.MeshLambertMaterial({color,vertexColors:true})));
}

export function friend(scene,shapes,coat,accent,style) {
  const {part,egg,bud,group}=shapes;
  const character=group(scene),root=group(character),body=group(root);
  const ball=(parent,c,x,y,z,w,h=w,d=w,shine=false)=>part(parent,w<.14?shapes.round:egg,c,x,y,z,w,h,d,shine);
  const cream=0xfff2ce, dark=0x331f39;
  const shade=shadow(character);
  const marker=part(character,shapes.ring,0xffe55c,0,0,0,.84,.61,.65);
  const [tilt,width,length,taper]=[
    [.48,.26,.43,.53],[.31,.22,.53,.03],[1.38,.24,.43,-.4],
    [.89,.255,.265,0],[1.02,.32,.439,-.27],[.69,.253,.48,.72]
  ][style];
  ball(body,coat,0,0,0,.72,.76,.66);
  fleece(body,coat);
  ball(body,cream,0,-.24,.385,.477,.445,.296);
  const ears=[],eyes=[],feet=[],paws=[];
  const earShape=egg.clone(), pos=earShape.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const t=pos.getY(i);
    pos.setX(i,pos.getX(i)*(1-t*taper));
    if (style===1 || style===2) pos.setZ(i,pos.getZ(i)-1.44*Math.max(0,t)**2);
  }
  earShape.computeVertexNormals();
  for (const sign of [-1,1]) {
    const ear=group(body,sign*.43,.43,-.07);
    ears.push(ear);
    part(ear,earShape,style===1?coat:accent,0,.18,0,width,length,.165);
    part(ear,earShape,style===2?coat:0xffa2ab,0,.193,.065,width*.72,length*.76,.119);
    ball(ear,cream,0,.1,.149,.092,.106,.045);
    if (style===4) ball(ear,0xffbeff,sign*.28,.03,0,.193,.235,.109);
    const paw=group(body,sign*.556,-.12,.33);
    ball(paw,coat,0,-.1,0,.142,.227,.158);
    ball(paw,cream,0,-.205,.084,.102,.103,.074);
    paws.push(paw);
    const foot=group(root,sign*.305,-.7,0);
    ball(foot,accent,0,.016,.12,.197,.137,.264);
    ball(foot,coat,0,.044,.19,.18,.106,.194);
    feet.push(foot);
    const socket=group(body,sign*.272,.159,.521);
    socket.rotation.y=sign*.27;
    socket.rotation.x=-.15;
    ball(socket,cream,0,0,0,.295,.297,.137);
    const lid=group(socket);
    ball(lid,dark,0,.013,.072,.216,.226,.091);
    ball(lid,0xfffaff,0,-.004,.078,.212,.219,.093);
    const gaze=group(lid,0,0,.121);
    ball(gaze,0x202037,0,0,0,.178,.199,.082,true);
    ball(gaze,accent,0,-.016,.02,.167,.172,.073,true);
    ball(gaze,0x191029,0,.025,.043,.14,.154,.067,true);
    ball(gaze,0xffffff,-.053,.089,.104,.047,.047,.021);
    ball(gaze,0xfffeda,.064,-.036,.099,.021,.021,.012);
    const smile=group(socket,0,.034,.171);
    for(const side of [-1,1]) {
      ball(smile,dark,side*.065,0,0,.088,.023,.019).rotation.z=-side*.52;
    }
    eyes.push({lid,gaze,smile});
    ball(body,0xff8499,sign*.437,-.065,.534,.118,.06,.047).rotation.y=sign*.61;
    ball(body,accent,sign*.27,.454,.447,.105,.027,.043).rotation.z=-sign*.25;
    ball(body,cream,sign*.074,-.045,.636,.125,.094,.071);
    for(let i=0;i<2;i++) {
      const tuft=ball(body,coat,sign*.58,.035-i*.123,.194,.183,.077,.101);
      tuft.rotation.z=sign*(.23-i*.52);
    }
  }
  const jaw=group(body,0,-.134,.681);
  ball(jaw,0x551f3e,0,0,0,.095,.092,.027);
  ball(jaw,0xff838d,0,-.041,.015,.067,.041,.024);
  ball(body,0x90334e,0,.016,.697,.068,.042,.039,true);
  const crown=group(body,0,.68,0);
  if (style===0) {
    ball(crown,0x518531,0,.109,0,.036,.18,.036);
    for(const s of [-1,1]) {
      const leaf=group(crown,0,.17,0);
      leaf.rotation.z=-s*(s<0?.85:1.12);
      ball(leaf,s<0?0x9cde29:0x75c02a,0,.213,0,.142,.283,.082);
      ball(leaf,0xdaef65,0,.175,.074,.016,.19,.014);
    }
  } else if (style===1) {
    for(let i=0;i<11;i++) {
      const a=i*.53,r=.18-i*.012;
      ball(crown,i<6?coat:accent,r*Math.sin(a),.132-r*Math.cos(a),.17+i*.012,.101-i*.004);
    }
  } else if (style===2 || style===5) {
    for(const s of [-1,0,1]) {
      const fin=part(crown,shapes.leaf,s?coat:accent,.143*s,.12,-.09,.125,.3-.08*Math.abs(s),.151);
      fin.rotation.set(-.51,0,-s*.62-.23);
    }
  } else if (style===3) {
    part(crown,shapes.stem,0xffac11,0,.105,0,.216,.23,.216);
    for(const s of [-1,0,1]){
      part(crown,shapes.cone,0xffca15,.153*s,.262,0,.109,.215,.11,-s*.29);
      ball(crown,0xffea7b,.18*s,.355,0,.049);
    }
    ball(crown,0xff4871,0,.144,.196,.064);
  } else {
    for(const s of [-1,1]) {
      ball(crown,accent,.133*s,.19,0,.034,.265,.035).rotation.z=-s*.56;
      ball(crown,0xffb9f7,.26*s,.38,0,.102);
    }
  }
  const tail=group(body,0,-.31,-.46);
  if (style===1 || style===3) ball(tail,cream,0,0,-.235,.237);
  else if (style===2) {
    for(const s of [-1,1]) ball(tail,accent,s*.206,.08,-.343,.28,.115,.185).rotation.z=s*.45;
  } else for(let i=0;i<5;i++) part(tail,bud,i===4?cream:coat,0,i*i*.025,-.157*i,.127+i*.025);
  function pose(p,quiet,attention,active) {
    const t=quiet?0:p.time, walk=p.action==='walking', held=p.action==='held';
    const flying=p.action==='flying';
    const step=walk?Math.sin(p.stride):0;
    const jump=quiet?0:.34*Math.sin(Math.PI*p.hop/.46);
    const bob=walk?Math.abs(step)*.095:jump;
    const breath=.019*Math.sin(3.1*t);
    const size=p.seated?.64:1;
    root.scale.setScalar(size);
    root.position.set(p.x,p.y+.82*size+bob+(p.wet?.055*Math.sin(5*t):0),trail(p.x)+p.d);
    root.rotation.set(0,p.yaw,p.roll,'ZXY');
    body.position.y=breath-p.squash*.69;
    body.scale.set(1+p.squash*.43,1+breath-p.squash,1+p.squash*.46);
    const curious=!quiet && p.action==='idle' && !p.look;
    const tiltHead=curious?.11*Math.sin(t*1.71):0;
    body.rotation.set(held?-.24:walk?.13:-.096+.037*Math.sin(t*2),
      curious?.16*Math.sin(t*1.13):0,tiltHead+step*.066);
    const happy=p.delighted>0;
    tail.rotation.y=.61*Math.sin(t*3.1);
    crown.rotation.z=.13*Math.sin(t*3.7)+step*.18;
    jaw.scale.y=p.action==='eating'?.58+.47*Math.sin(t*18):happy||held||flying?1:.61;
    ears.forEach((ear,i)=>{
      const s=i?1:-1;
      const twitch=Math.max(0,Math.cos(t*2.45+i*1.8))**24;
      ear.rotation.z=-s*(tilt+(held?.56:0)+.1*Math.sin(t*3+i)+.33*twitch+step*.11+jump*.74);
      ear.rotation.x=.13*Math.sin(t*3+i);
      paws[i].rotation.z=s*(held||flying?2.3:happy?1.56+.42*Math.sin(14*t):.14);
      paws[i].rotation.x=walk?step*s*.59:happy?-.78:-.29;
      feet[i].position.y=-.69+Math.max(0,s*step)*.175;
      feet[i].position.z=walk?Math.cos(p.stride)*s*.195:0;
      feet[i].rotation.x=flying||held?.65:step*s*.35;
      const {lid,gaze,smile}=eyes[i];
      smile.visible=happy && (p.look>0 || jump>.04);
      lid.visible=!smile.visible;
      lid.scale.y=quiet?1:Math.max(.055,1-p.blink);
      gaze.position.x=clamp(attention*.04,-.031,.031)-s*.012;
      gaze.position.y=held?.03:.009*Math.sin(t*1.87);
    });
    const ground=p.wet?water:pathFloor(p.x,p.d);
    const fall=clamp(p.y+jump-ground,0,4);
    shade.position.set(p.x,p.seated?.634:ground+.042,root.position.z);
    const h=(dx,dz)=>pathFloor(p.x+dx,p.d+dz+trail(p.x)-trail(p.x+dx));
    shade.quaternion.setFromUnitVectors(normal.set(0,0,1),slope.set(
      p.wet?0:h(-.2,0)-h(.2,0),.4,p.wet?0:h(0,-.2)-h(0,.2)).normalize());
    if (p.seated) shade.rotation.set(-Math.PI/2,0,0);
    shade.scale.set((.98+fall*.12)*size,(.64+fall*.12)*size,1);
    shade.material.opacity=.52-fall*.08;
    marker.visible=active && !flying && !held;
    marker.position.copy(shade.position);
    marker.position.y+=.02;
    marker.quaternion.copy(shade.quaternion);
  }
  const normal=new T.Vector3(),slope=new T.Vector3();
  return {pose,set visible(value) {character.visible=value;}};
}
