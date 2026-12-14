import * as T from 'three';
import { clamp, trail, pathFloor, water } from './trail.js';
import { shadow } from './shapes.js';

// Short tapered tufts following the ellipsoid normals give the coat a soft
// silhouette at close range. All strands share a single draw call.
function fleece(parent,color) {
  const pos=[],normals=[];
  const count=4100;
  for (let i=0;i<count;i++) {
    const y=1-2*(i+.5)/count, radius=Math.sqrt(1-y*y);
    const x=radius*Math.cos(i*2.39996),z=radius*Math.sin(i*2.39996);
    if (z>.6) continue; // Keep tufts clear of the face and belly.
    const n=new T.Vector3(x,y,z);
    const a=new T.Vector3(z,0,-x).normalize().multiplyScalar(.018);
    const tip=n.clone().multiplyScalar(1.02+.038*(i%11)/10);
    tip.y-=.066*(1-y*y);
    for (const v of [n.clone().add(a),n.clone().sub(a),tip]) {
      pos.push(v.x*.72,v.y*.76,v.z*.66);
      normals.push(x,y,z);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  parent.add(new T.Mesh(g,new T.MeshLambertMaterial({color})));
}

export function friend(scene,shapes,coat,accent) {
  const {part,egg,bud,group}=shapes;
  const root=group(scene), body=group(root);
  const ball=(parent,c,x,y,z,w,h=w,d=w,shine=false)=>part(parent,egg,c,x,y,z,w,h,d,shine);
  const cream=0xfff2ce, dark=0x331f39;
  const shade=shadow(scene);
  ball(body,coat,0,0,0,.72,.76,.66);
  fleece(body,coat);
  ball(body,cream,0,-.24,.385,.477,.445,.296);
  const ears=[],eyes=[],feet=[],paws=[];
  for (const sign of [-1,1]) {
    const ear=group(body,sign*.43,.43,-.07);
    ears.push(ear);
    // Rounded ear tips using a tapered cross-section.
    const earShape=egg.clone(), pos=earShape.attributes.position;
    for(let i=0;i<pos.count;i++) pos.setX(i,pos.getX(i)*(1-pos.getY(i)*.53));
    earShape.computeVertexNormals();
    part(ear,earShape,accent,0,.16,0,.26,.43,.165);
    part(ear,earShape,0xff9ca3,0,.18,.069,.187,.327,.11);
    ball(ear,0xffd1ac,0,.1,.14,.117,.125,.055);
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
    eyes.push({lid,gaze});
    ball(body,0xff94a0,sign*.445,-.065,.504,.118,.06,.037).rotation.y=sign*.61;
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
  ball(crown,0x518531,0,.109,0,.036,.18,.036);
  for(const s of [-1,1]) {
    const leaf=group(crown,0,.17,0);
    leaf.rotation.z=-s*(s<0?.85:1.12);
    ball(leaf,s<0?0x9cde29:0x75c02a,0,.213,0,.142,.283,.082);
    ball(leaf,0xdaef65,0,.175,.074,.016,.19,.014);
  }
  const tail=group(body,0,-.31,-.46);
  for(let i=0;i<5;i++) part(tail,bud,i===4?cream:coat,0,i*i*.025,-.157*i,.127+i*.025);
  function pose(p,quiet,attention) {
    const t=quiet?0:p.time, walk=p.action==='walking', held=p.action==='held';
    const flying=p.action==='flying';
    const step=walk?Math.sin(p.stride):0;
    const bob=walk?Math.abs(step)*.095:0;
    const breath=.019*Math.sin(3.1*t);
    root.position.set(p.x,p.y+.82+bob+(p.wet?.055*Math.sin(5*t):0),trail(p.x)+p.d);
    root.rotation.set(0,p.yaw,p.roll,'ZXY');
    body.position.y=breath-p.squash*.69;
    body.scale.set(1+p.squash*.43,1+breath-p.squash,1+p.squash*.46);
    body.rotation.set(held?-.24:walk?.13:-.096+.037*Math.sin(t*2),0,.058*Math.sin(t*2.7)+step*.066);
    const happy=p.delighted>0;
    tail.rotation.y=.61*Math.sin(t*3.1);
    crown.rotation.z=.13*Math.sin(t*3.7)+step*.18;
    jaw.scale.y=p.action==='eating'?.58+.47*Math.sin(t*18):happy||held||flying?1:.61;
    ears.forEach((ear,i)=>{
      const s=i?1:-1;
      const twitch=Math.max(0,Math.cos(t*2.45+i*1.8))**24;
      ear.rotation.z=-s*(.52+(held?.74:0)+.1*Math.sin(t*3+i)+.33*twitch+step*.11);
      ear.rotation.x=.13*Math.sin(t*3+i);
      paws[i].rotation.z=s*(held||flying?2.3:happy?1.56+.42*Math.sin(14*t):.14);
      paws[i].rotation.x=walk?step*s*.59:happy?-.78:-.29;
      feet[i].position.y=-.69+Math.max(0,s*step)*.175;
      feet[i].position.z=walk?Math.cos(p.stride)*s*.195:0;
      feet[i].rotation.x=flying||held?.65:step*s*.35;
      const {lid,gaze}=eyes[i];
      lid.scale.y=quiet?1:Math.max(.055,1-p.blink);
      gaze.position.x=clamp(attention*.04,-.031,.031)-s*.012;
      gaze.position.y=held?.03:.009*Math.sin(t*1.87);
    });
    const ground=p.wet?water:pathFloor(p.x,p.d);
    const fall=clamp(p.y-ground,0,4);
    shade.position.set(p.x,ground+.042,root.position.z);
    const h=(dx,dz)=>pathFloor(p.x+dx,p.d+dz+trail(p.x)-trail(p.x+dx));
    shade.quaternion.setFromUnitVectors(normal.set(0,0,1),slope.set(
      p.wet?0:h(-.2,0)-h(.2,0),.4,p.wet?0:h(0,-.2)-h(0,.2)).normalize());
    shade.scale.set(.98+fall*.12,.64+fall*.12,1);
    shade.material.opacity=.45-fall*.08;
  }
  const normal=new T.Vector3(),slope=new T.Vector3();
  return {root,pose};
}
