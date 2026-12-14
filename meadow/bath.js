import * as T from 'three';
import { bathX as x, bathZ as z, bathBase as y, trail, clamp } from './trail.js';
import { hairdryer } from './hairdryer.js';
import { glint } from './shapes.js';
import { dirtLevel } from '../public/cleanliness.js';

const aqua=0x31deed, blue=0x1460ca, gold=0xffac17, cream=0xfff6dc, pink=0xff4683;
const size=1.48;

// A tiled splash pad and a flower shower. All prop positions are local to
// the pad. Only the friend's temporary pose is in trail coordinates.
export function cleaningStation(scene,kit,act) {
  const {group,part,round,egg,box,stem,ring,assemble}=kit;
  const root=group(scene,x,y,z);
  const pump=group(root,1.83,2.14,-.6);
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
    add(round,blue,-1.83,.94,-.29,.435,.435,.089);
    add(round,cream,-1.83,.94,-.23,.39,.39,.062);
    for(let i=-2;i<=2;i++){
      const a=i*.59;
      add(round,[blue,aqua,0x4acf75,gold,pink][i+2],-1.83+.28*Math.sin(a),.94+.28*Math.cos(a),-.168,.067);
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
  });
  assemble(pump,add=>{
    add(stem,blue,0,0,0,.076,.23,.076);
    add(round,pink,-.16,.11,0,.37,.088,.12,.12);
  });
  const dial=group(root,-1.83,.94,-.114);
  part(dial,round,0x60276d,0,.094,0,.031,.196,.024);
  part(dial,round,pink,0,0,.03,.063);
  const cap=group(root,0,2.17,.27),brush=group(root,0,1.41,1.13);
  const dryer=hairdryer(root,kit);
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
  const spray=new T.InstancedMesh(round,new T.MeshPhongMaterial({shininess:50}),42);
  spray.frustumCulled=false;
  root.add(spray);
  const runoff=new T.InstancedMesh(round,new T.MeshPhongMaterial({color:0xb06d3f,shininess:35}),20);
  runoff.frustumCulled=false;
  root.add(runoff);
  const sparkle=glint();
  const stars=Array.from({length:8},()=>part(root,sparkle,0xffe52d,0,0,0,1));
  const dot=new T.Object3D(),pos=new T.Vector3(),rotation=new T.Quaternion();
  const target=new T.Box3(new T.Vector3(x-3.67,y,z-3.4),new T.Vector3(x+3.67,y+5.6,z+2));
  const seat={x,d:z-trail(x),bathing:true,seated:true,seatHeight:y+.414*size,size:1.33*size,hop:0,time:0,look:1};
  // Intersect the pointer with the prop's own plane. Distances below use
  // pad units, so dragging works at any zoom, aspect ratio and pixel ratio.
  const point=new T.Vector3();
  let phase='',water,age=0,setting,drag,soil=0,rinseStart=0,suds=1,splashTime=1;
  function extra(kind,level) {
    if(kind==='foam')suds=level;
    if(kind==='splash')splashTime=0;
  }
  function local(ray,plane) {
    ray.at((z+plane*size-ray.origin.z)/ray.direction.z,point);
    return root.worldToLocal(point);
  }
  function grab(id,ray) {
    if(drag)return false;
    const plane={shower:dial.position.z,shampoo:.5,brush:brush.position.z,dry:dryer.tool.position.z}[phase];
    if(plane===undefined)return false;
    const {x,y}=local(ray,plane);
    const near=(cx,cy,w,h)=>Math.hypot((x-cx)/w,(y-cy)/h)<=1;
    const bottle=phase==='shampoo' && near(1.74,1.96,.63,.83);
    if(phase==='shower' && !near(-1.83,.94,.65,.65) ||
       phase==='shampoo' && !bottle && !near(0,2.08,1.12,.69) ||
       phase==='brush' && (x<-.45 || x>2.15 || Math.abs(y-1.34)>.42) ||
       phase==='dry' && !near(1.53,1.07,.91,.89))return false;
    let mark=setting;
    if(phase==='shower'){
      const centre=y<=1.04 && Math.abs(x+1.83)<=.13;
      const angle=Math.atan2(x+1.83,Math.max(0,y-.94));
      mark=centre?(setting<0?2:setting):clamp(Math.round(angle/.59)+2,0,4);
    }
    drag={id,plane,x,y,bottle,mark,dial:mark,dx:0,dy:0,travel:0};
    return true;
  }
  function move(id,ray) {
    if(drag?.id!==id)return false;
    const p=local(ray,drag.plane);
    const dx=p.x-drag.x,dy=p.y-drag.y;
    if(phase==='shower')drag.dial=clamp(drag.mark+Math.round(dx/.37),0,4);
    if(phase==='shampoo' && !drag.bottle && Math.abs(p.x)<1.22 && Math.abs(p.y-2.08)<.8)
      drag.travel+=Math.min(.55,Math.hypot(dx-drag.dx,dy-drag.dy));
    if(phase==='brush'){
      // Bristles stay against the beak. Scrub in both directions, even
      // when a fast stroke sends just one pointer report on each side.
      const travel=clamp(dx,-.55,.55)-clamp(drag.dx,-.55,.55);
      drag.left=(drag.left||0)+Math.max(0,-travel);
      drag.right=(drag.right||0)+Math.max(0,travel);
      drag.travel=Math.min(drag.left,drag.right)*3;
    }
    drag.dx=dx;
    drag.dy=dy;
    return true;
  }
  function release(id,ray) {
    if(drag?.id!==id)return false;
    if(ray)move(id,ray);
    const g=drag;
    drag=null;
    if(!ray)return true;
    const finish=phase==='shower' || phase==='shampoo' && (g.bottle?Math.hypot(g.dx,g.dy)<.55:g.travel>=.48)
      || phase==='brush' && g.travel>=1 || phase==='dry' && (g.dx<-.42 || g.dy>.46 || Math.hypot(g.dx,g.dy)<.18);
    if(finish)act(phase,g.dial);
    return true;
  }
  function set(next,temperature,drop,clean=100) {
    suds=1;
    splashTime=1;
    soil=dirtLevel(clean);
    rinseStart=next==='brush' && phase==='shampoo'?seat.rinse??0:0;
    drag=null;
    setting=drop;
    phase=next;
    water=temperature;
    age=0;
  }
  function update(camera,dt,quiet,inside,k) {
    root.visible=!inside && (k>0 || Math.abs(camera.position.x-x)<(camera.position.z-z)*camera.aspect*.4+7);
    if(!root.visible)return false;
    const cold=water==='cold',hot=water==='hot',washing=phase==='shampoo';
    const brushing=phase==='brush',gargle=phase==='gargle',done=phase==='clean';
    if(!quiet)age+=dt;
    splashTime=quiet?1:Math.min(1,splashTime+dt/.82);
    const splash=splashTime<1;
    const t=quiet?0:age;
    // Warm water loosens the upper patches. The shampoo rinse carries
    // the rest down to the drain, even if the pump was tapped immediately.
    const wet=quiet?1:clamp(t/1.35,0,1);
    if(washing)seat.rinse=.44*wet;
    else if(brushing)seat.rinse=rinseStart+(1-rinseStart)*wet;
    else seat.rinse=gargle || phase==='dry' || done?1:0;
    const running=phase==='shower' && (cold || hot) || washing || brushing && wet<1;
    runoff.visible=soil>0 && !quiet && (washing || brushing) && t<1.68;
    if(runoff.visible) {
      let count=0;
      for(let i=0;i<20;i++){
        const f=(t-.13-i*.055)/.5;
        if(f<0 || f>=1 || (i*7%20)/20>=soil)continue;
        const a=i*2.4;
        const side=i%2?1:-1;
        const h=(washing?2.14:1.4)-i*.025;
        const x=side*(washing?.68+.09*Math.cos(a):.37+.28*Math.cos(a));
        dot.position.set(x*(1+.58*f),h-(h-.43)*f*f,.82+.28*f+.12*Math.cos(a));
        dot.scale.set(.048,.06+.043*f,.043).multiplyScalar(1-f*f);
        dot.updateMatrix();
        runoff.setMatrixAt(count++,dot.matrix);
      }
      runoff.count=count;
      runoff.instanceMatrix.needsUpdate=true;
    }
    const selected=drag?.dial ?? setting;
    dial.rotation.z=phase && selected>=0?(2-selected)*.59:0;
    pump.position.y=drag?.bottle?2.02:2.14;
    cap.visible=brushing || washing && !!drag;
    cap.scale.setScalar(brushing?.76+suds*.21:clamp(.2+(drag?.travel||0)*1.7,.2,1));
    brush.visible=brushing;
    brush.position.x=brushing && drag?clamp(drag.dx,-.55,.55):0;
    brush.rotation.z=brushing && drag?clamp(drag.dy*.46,-.21,.21):.045*Math.cos(t*4);
    stars.forEach((star,i)=>{
      star.visible=done && (quiet || t>1.31);
      const a=i*2.4;
      star.position.set(1.36*Math.cos(a),1.82+1.02*Math.sin(a),.88);
      star.scale.setScalar(.135+.067*Math.sin(6*t+i));
    });
    const scrubbing=brushing && drag && drag.travel>0;
    spray.visible=running || gargle || !!scrubbing || splash;
    if(spray.visible){
      spray.material.color.set(gargle || scrubbing?0xd6fcff:cold?0x2594ff:hot?0xff654d:0x19eddd);
      for(let i=0;i<spray.count;i++){
        const a=i*2.4,f=(i*.173+t*(gargle?1.1:1.58))%1;
        const r=gargle?.12+f*.77:(.22+.31*(i%3)/2)*(1+1.68*f);
        if(splash){
          const u=splashTime;
          const speed=1.5+.35*(i%5);
          dot.position.set((i%2?1:-1)*(.45+u*speed*.68),.6+u*(3.8+speed)-6.8*u*u,.55+u*Math.cos(a));
          dot.scale.setScalar((.046+.024*Math.sin(a))*(1-u*u));
        } else if(scrubbing){
          const width=.12+.27*Math.min(1,drag.travel);
          dot.position.set(width*Math.sin(a),1.41+width*.39*Math.cos(a),1.18);
          dot.scale.setScalar(.022+.027*f);
        } else if(gargle){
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
    if(!k)return;
    // Reserve the lower part of the frame for controls on short screens.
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
    seat.squash=cold?.12:(washing && drag?.travel) ? .085 : brushing?.04*Math.sin(t*7):0;
    seat.yaw=hot?-.26:0;
    seat.blink=cold?.51:0;
    seat.delighted=washing || done || splash?1:0;
    if(splash){
      seat.roll+=.17*Math.sin(splashTime*26)*(1-splashTime);
      seat.y+=.18*Math.abs(Math.sin(splashTime*Math.PI*3))*(1-splashTime);
    }
    seat.x=x;
    dryer.update(seat,phase,t,quiet,drag);
  }
  return {set,extra,update,seat,grab,move,release,cancel(){drag=null;},hit:ray=>ray.intersectsBox(target)};
}
const axis=new T.Vector3(1,0,0);
