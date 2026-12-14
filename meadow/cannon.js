import * as T from 'three';
import { cannonX as x, clamp, terrain, trail } from './trail.js';
import { glint } from './shapes.js';

// The counter, barrel and treats share the same space and camera on the trail
// and in close-up. The pet's serving spot is a pose, like a cinema seat.
export function foodCannon(scene,kit,cue,served) {
  const {group,assemble,round,stem,bud,star,ring,leaf}=kit;
  const z=trail(x)-4.45, y=terrain(x,z);
  const root=group(scene,x,y,z);
  const teal=0x12bfcc,berry=0xd7356b,gold=0xffb622,cream=0xfff4ba,ink=0x3b286e;
  const pivot=group(root,0,2.52,0),scoop=group(pivot);
  const centre=new T.Vector3(x,y+2.8,z);
  const target=new T.Sphere(centre,2.49);
  assemble(root,add=>{
    add(round,0x61c53d,0,-.44,0,4.94,1.02,3.59);
    add(round,0xaadf37,0,-.21,0,4.66,.91,3.35);
    add(stem,berry,0,.33,0,3.78,.83,2.64);
    add(stem,gold,0,.68,0,3.38,.31,2.32);
    add(round,cream,0,.79,0,2.99,.16,1.99);
    add(round,ink,0,1.11,0,2,.42,1.31);
    add(round,teal,0,1.28,0,1.91,.36,1.27);
    for(const side of [-1,1]) {
      add(stem,0x663793,side*1.22,1.93,0,.43,1.63,.74,.14*side);
      add(round,gold,side*1.14,2.52,0,.56,.568,.53);
      add(round,berry,side*1.14,2.52,.34,.317,.32,.28);
      for(let j=0;j<5;j++) {
        const dx=side*(3.1+.39*j);
        add(leaf,j%2?0x149c77:0x6ed225,dx,.64,-.8,.44,.92+.31*Math.cos(j*5),.39,-side*j*.21);
        add(bud,j%2?0xff6d97:0xffad30,dx,.93+.38*Math.sin(j),-.48,.234);
      }
    }
    for(let j=-5;j<=5;j++) {
      const a=j*.26;
      add(bud,cream,3.24*Math.sin(a),.468,2.26*Math.cos(a),.102);
    }
  });
  assemble(scoop,add=>{
    add(round,ink,0,-.34,0,1.13,1.34,1.13);
    add(stem,teal,0,.65,0,1.25,2.1,1.25,Math.PI);
    for(const h of [.14,1.29])add(stem,cream,0,h,0,1.22+.14*h,.155,1.22+.14*h,Math.PI);
    add(round,berry,0,1.74,0,1.58,.45,1.58);
    add(round,gold,0,1.93,0,1.59,.337,1.59);
    add(round,ink,0,2.064,0,1.264,.29,1.264);
    add(round,0x1d1244,0,2.145,0,1.03,.237,1.03);
    add(ring,cream,0,2.197,0,1.27,1.27,1.1,0,0,Math.PI/2);
    add(star,gold,0,.704,1.13,.44,.44,.4);
    for(const s of [-1,1]) for(let j=0;j<3;j++)
      add(round,gold,s*(1.13+.22*j),.54+j*.28,-.18,.47,.16,.42,s*.43);
  });
  const treats={apple:group(scoop),iceCream:group(scoop),chilli:group(scoop)};
  assemble(treats.apple,add=>{
    add(round,0xff2e47,0,0,0,.62,.61,.61);
    add(stem,0x754629,0,.61,0,.063,.32,.063,-.35);
    add(leaf,0x85e63b,.28,.72,0,.326,.128,.12,.36);
    add(round,cream,-.2,.23,.535,.065,.093,.048);
  });
  assemble(treats.iceCream,add=>{
    add(kit.cone,0xf6ad51,0,-.31,0,.438,1.12,.438,Math.PI);
    add(round,0xff8bac,0,.28,0,.62,.48,.62);
    add(round,cream,0,.62,0,.39,.26,.37);
    add(round,berry,.12,.85,0,.183);
  });
  assemble(treats.chilli,add=>{
    for(let i=0;i<10;i++)add(round,0xff341a,.35-.091*i,.32-.144*i+.009*i*i,0,.345-.026*i);
    add(leaf,0x69d032,.41,.65,0,.16,.29,.15,-.43);
  });
  const sparks=new T.InstancedMesh(glint(),new T.MeshBasicMaterial({color:0xffed75}),26);
  sparks.visible=sparks.frustumCulled=false;
  root.add(sparks);
  const starPose=new T.Object3D(),pos=new T.Vector3(),orientation=new T.Quaternion();
  const seat={action:'idle',x:x-1.74,d:z+1.25-trail(x-1.74),hop:0,roll:0,look:0,blink:0,squash:0,
    seated:true,seatHeight:y+.924,size:.87,delighted:0,time:0,yaw:.47};
  let amount=0,open=false,loaded,elapsed=0,playing=false,reply=0,joy;
  function setOpen(value) {
    open=value;
    loaded=null;
    playing=false;
    reply=0;
  }
  function load(item) {
    if(!open || playing || !Object.hasOwn(treats,item))return;
    loaded=item;
    cue('pick');
  }
  function launch() {
    if(!loaded || playing || !open)return;
    elapsed=0;
    playing=true;
    cue('pop');
  }
  function update(camera,dt,quiet,inside) {
    amount=quiet?Number(open):clamp(amount+(open?1:-1)*dt*1.53,0,1);
    root.visible=!inside && (amount>0 || Math.abs(camera.position.x-x)<camera.position.z*camera.aspect*.42+9);
    if(!root.visible)return false;
    const k=amount*amount*(3-2*amount);
    if(playing) {
      elapsed=quiet?1:Math.min(1,elapsed+dt*1.28);
      if(elapsed===1) {
        playing=false;
        reply=1.28;
        joy=served(loaded);
        loaded=null;
      }
    }
    const t=playing?elapsed:0;
    const lift=quiet?0:Math.sin(t*Math.PI)**2;
    pivot.rotation.x=.278+.944*k-lift*1.09;
    scoop.position.y=-.38*Math.sin(Math.PI*Math.min(1,t*4));
    for(const [id,treat] of Object.entries(treats)){
      treat.visible=id===loaded;
      if(!treat.visible)continue;
      treat.position.y=2.51+Math.max(0,t-.33)*12;
      treat.rotation.x=-pivot.rotation.x;
      treat.rotation.z=t*6.28;
    }
    if(!k)return false;
    const distance=10.64*Math.max(1,.94/camera.aspect);
    pos.set(x,y+3.59-lift*1.63,z+distance);
    camera.position.lerp(pos,k);
    orientation.setFromAxisAngle(axis,-.05+lift*.43);
    camera.quaternion.slerp(orientation,k);
    camera.updateMatrixWorld();
    const pop=quiet?0:clamp((t-.34)*1.52,0,1);
    sparks.visible=pop>0;
    if(sparks.visible) {
      for(let i=0;i<sparks.count;i++) {
        const a=i*2.4,r=(2+i%5*.49)*pop;
        starPose.position.set(Math.cos(a)*r,4.52+pop*4+r*Math.sin(a),2);
        starPose.scale.setScalar(.16*Math.sin(Math.PI*pop));
        starPose.rotation.z=a+pop*3;
        starPose.updateMatrix();
        sparks.setMatrixAt(i,starPose.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
    reply=Math.max(0,reply-dt);
    seat.time=quiet?0:seat.time+dt;
    seat.y=seat.seatHeight+(!quiet && reply?.33*Math.sin(Math.PI*reply/1.28):0);
    seat.yaw=reply?(joy===0?-.65:.08):.48;
    seat.delighted=joy===0?0:reply;
    seat.action=reply?'eating':'idle';
    seat.offer=loaded?{look:.65}:null;
    return k>.46;
  }
  const axis=new T.Vector3(1,0,0);
  return {setOpen,load,launch,update,seat,hit:ray=>ray.intersectsSphere(target),
    get busy(){return open || amount>0;},
    get moving(){return playing || reply>0 || amount!==Number(open);}
  };
}
