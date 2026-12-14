import * as T from 'three';
import { bathX as x, bathZ as z, bathBase as y, trail, clamp } from './trail.js';
import { glint } from './shapes.js';

const aqua=0x31deed, blue=0x1460ca, gold=0xffac17, cream=0xfff6dc, pink=0xff4683;
const size=1.48;

// A tiled splash pad and a flower shower. All prop positions are local to
// the pad. Only the friend's temporary pose is in trail coordinates.
export function cleaningStation(scene,kit) {
  const {group,part,round,egg,box,stem,ring,assemble}=kit;
  const root=group(scene,x,y,z);
  root.scale.setScalar(size);
  const disc=new T.CylinderGeometry(1,1,1,48);
  const hose=new T.TubeGeometry(new T.CatmullRomCurve3([
    [-1.83,.84,-.7],[-1.83,2.85,-.7],[-1.48,3.42,-.64],[-.51,3.66,-.35],[0,3.45,0]
  ].map(p=>new T.Vector3(...p))),32,.09,10);
  const tile=new T.CylinderGeometry(2.31,2.31,.32,4,1,false,-Math.PI/24,Math.PI/12);
  assemble(root,add=>{
    add(disc,blue,0,-.24,0,2.42,.75,2.42);
    add(disc,cream,0,.14,0,2.45,.11,2.45);
    add(disc,aqua,0,.21,0,2.36,.08,2.36);
    for (let i=0;i<24;i++) {
      const a=i*Math.PI/12;
      add(tile,i%2?0x248af1:0x55efff,0,.14,0,1,1,1,0,a);
      if (Math.cos(a)<-.22) {
        for (let j=0;j<3;j++)
          add(box,(i+j)%2?blue:aqua,2.28*Math.sin(a),.42+j*.33,2.28*Math.cos(a),.59,.32,.18,0,a);
        add(box,cream,2.28*Math.sin(a),1.26,2.28*Math.cos(a),.61,.08,.22,0,a);
      }
    }
    add(disc,cream,0,.3,0,1.52,.16,1.52);
    add(disc,0x45c7dc,0,.38,0,1.39,.05,1.39);
    add(ring,0x9affff,0,.4,0,1.27,1.27,.47,0,0,Math.PI/2);
    // A water reservoir with a little temperature gauge.
    add(hose,gold,0,0,0,1);
    add(stem,gold,-1.83,.86,-.7,.51,1.25,.51);
    for (const h of [.36,1.49,2.84]) add(disc,cream,-1.83,h,-.7,.52,.16,.52);
    add(stem,0x219df6,-1.83,2.16,-.7,.45,1.26,.45,Math.PI);
    add(round,0xa6ffff,-1.83,2.52,-.7,.454,.065,.454);
    add(round,0xffffff,-1.98,2.1,-.312,.048,.29,.034);
    for (const h of [1.62,2.74]) add(disc,gold,-1.83,h,-.7,.56,.135,.56);
    add(round,blue,-1.83,.94,-.29,.335,.335,.089);
    add(round,cream,-1.83,.94,-.23,.29,.29,.062);
    for(let i=-2;i<=2;i++){
      const a=i*.59;
      add(round,[blue,aqua,0x4acf75,gold,pink][i+2],-1.83+.2*Math.sin(a),.94+.2*Math.cos(a),-.168,.047);
    }
    // Petals around the spray plate and a matching pink shampoo pump.
    add(egg,gold,0,3.33,0,.51,.24,.51);
    add(disc,blue,0,3.18,0,.56,.12,.56);
    for(let i=0;i<11;i++){
      const a=i*2*Math.PI/11;
      add(egg,cream,.54*Math.sin(a),3.28,.54*Math.cos(a),.17,.13,.24,0,a);
    }
    add(disc,blue,1.83,.58,-.6,.54,.65,.54);
    add(disc,cream,1.83,.93,-.6,.62,.12,.62);
    add(egg,pink,1.83,1.45,-.6,.41,.55,.36);
    add(round,cream,1.83,1.46,-.27,.26,.26,.054);
    add(kit.star,gold,1.83,1.47,-.202,.181);
    add(disc,gold,1.83,1.97,-.6,.217,.19,.217);
    add(stem,blue,1.83,2.14,-.6,.076,.23,.076);
    add(round,pink,1.67,2.25,-.6,.37,.088,.12,.12);
  });
  const dial=group(root,-1.83,.94,-.114);
  part(dial,round,0x60276d,0,.073,0,.028,.152,.024);
  part(dial,round,pink,0,0,.03,.063);
  const cap=group(root,0,2.17,.27),brush=group(root,0,1.41,1.13);
  const towel=group(root,0,.95,1.03);
  assemble(cap,add=>{
    for(let i=0;i<17;i++){
      const a=i*2.4,r=Math.sqrt(i/17);
      add(round,i%3?0xffffff:0xb8faff,.65*r*Math.sin(a),.27*(1-r),.38*r*Math.cos(a),.19+.04*Math.cos(i));
    }
  });
  assemble(brush,add=>{
    add(round,pink,.86,-.12,0,1.04,.096,.104);
    add(round,cream,1.3,-.096,.064,.46,.043,.062);
    for(let i=-2;i<=2;i++)add(box,i%2?0x96faff:0xffffff,i*.072,0,0,.067,.185,.133);
    for(let i=0;i<6;i++)add(round,cream,.25*Math.cos(i),.066*Math.sin(i),.07,.051);
  });
  assemble(towel,add=>{
    add(egg,0xa45cfb,0,0,0,.94,.38,.23);
    for(const s of [-1,1]) {
      add(round,cream,s*.58,0,.157,.052,.29,.043);
      add(round,gold,s*.68,0,.131,.051,.24,.04);
    }
    add(kit.star,0xffea57,0,0,.229,.2);
  });
  const spray=new T.InstancedMesh(round,new T.MeshPhongMaterial({shininess:50}),42);
  spray.frustumCulled=false;
  root.add(spray);
  const sparkle=glint();
  const stars=Array.from({length:8},()=>part(root,sparkle,0xffe52d,0,0,0,1));
  const dot=new T.Object3D(),pos=new T.Vector3(),rotation=new T.Quaternion();
  const target=new T.Box3(new T.Vector3(x-3.67,y,z-3.4),new T.Vector3(x+3.67,y+5.6,z+2));
  const seat={x,d:z-trail(x),seated:true,seatHeight:y+.414*size,size:1.33*size,hop:0,time:0,look:1};
  let phase='',water,amount=0,age=0;
  function set(next,temperature) {
    phase=next;
    water=temperature;
    age=0;
  }
  function update(camera,dt,quiet,inside) {
    amount=quiet?Number(!!phase):clamp(amount+(phase?1:-1)*dt*1.6,0,1);
    root.visible=!inside && (amount>0 || Math.abs(camera.position.x-x)<(camera.position.z-z)*camera.aspect*.4+7);
    if(!root.visible)return false;
    const cold=water==='cold',hot=water==='hot',washing=phase==='shampoo';
    const running=phase==='shower' && (cold || hot) || washing;
    const brushing=phase==='brush',gargle=phase==='gargle',done=phase==='clean';
    if(!quiet)age+=dt;
    const t=quiet?0:age;
    dial.rotation.z=cold?1.18:hot?-1.18:0;
    cap.visible=brushing;
    brush.visible=brushing;
    brush.position.x=.18*Math.sin(t*14);
    brush.rotation.z=.07*Math.cos(t*7);
    towel.visible=phase==='dry' || done;
    towel.rotation.z=done?.16*Math.sin(11*t):-.15;
    towel.position.x=done?.18*Math.sin(11*t):1.18;
    towel.position.y=done?.88+.1*Math.cos(11*t):.88;
    stars.forEach((star,i)=>{
      star.visible=done;
      const a=i*2.4;
      star.position.set(1.36*Math.cos(a),1.82+1.02*Math.sin(a),.88);
      star.scale.setScalar(.135+.067*Math.sin(6*t+i));
    });
    spray.visible=running || gargle;
    if(spray.visible){
      spray.material.color.set(gargle?0xd6fcff:cold?0x2594ff:hot?0xff654d:0x19eddd);
      for(let i=0;i<spray.count;i++){
        const a=i*2.4,f=(i*.173+t*(gargle?1.1:1.58))%1;
        const r=gargle?.12+f*.77:(.22+.31*(i%3)/2)*(1+1.68*f);
        if(gargle){
          dot.position.set(r*Math.sin(a),1.43+.42*f+.21*r*Math.cos(a),1.09+.58*f);
          dot.scale.setScalar(.034+.043*(1-f));
        } else {
          dot.position.set(r*Math.sin(a),3.11-2.59*f*f,r*Math.cos(a));
          dot.scale.set(.034,.075+.047*f,.034);
        }
        dot.updateMatrix();
        spray.setMatrixAt(i,dot.matrix);
      }
      spray.instanceMatrix.needsUpdate=true;
    }
    if(!amount)return false;
    // Reserve the lower part of the frame for controls on short screens.
    const k=amount*amount*(3-2*amount);
    const span=Math.max(6.1,5.74/camera.aspect);
    const reach=span/(2*Math.tan(camera.fov*Math.PI/360));
    const pitch=.14;
    pos.set(x,y+size*(1.61-.107*span+reach*Math.sin(pitch)),z+size*reach*Math.cos(pitch));
    camera.position.lerp(pos,k);
    rotation.setFromAxisAngle(axis,-pitch);
    camera.quaternion.slerp(rotation,k);
    camera.updateMatrixWorld();
    seat.time=t;
    seat.action=gargle || brushing?'eating':'idle';
    seat.y=seat.seatHeight+(hot?.34*Math.abs(Math.sin(t*6)):0);
    seat.roll=cold?.073*Math.sin(37*t):hot?-.2:gargle?.098*Math.sin(t*18):0;
    seat.squash=cold?.12:brushing?.06*Math.sin(t*7):0;
    seat.yaw=hot?-.26:0;
    seat.blink=cold?.51:0;
    seat.delighted=washing || done?1:0;
    return k>.45;
  }
  return {set,update,seat,hit:ray=>ray.intersectsBox(target),get busy(){return !!phase || amount>0;}};
}
const axis=new T.Vector3(1,0,0);
