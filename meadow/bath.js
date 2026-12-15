import * as T from 'three';
import { bathX as x, bathZ as z, bathBase as y, trail, clamp } from './trail.js';
import { hairdryer } from './hairdryer.js';
import { glint } from './shapes.js';
import { dirtLevel } from '../public/cleanliness.js';
import { bathProps } from './bath-props.js';
import { bathWater } from './bath-water.js';

const size=1.48;
const ease=f=>f*f*(3-2*f);

// Only the friend's temporary pose is in trail coordinates.
export function cleaningStation(scene,kit,act) {
  const {group,part,round}=kit;
  const root=group(scene,x,y,z);
  root.scale.setScalar(size);
  const {pump,dial,brush,duck}=bathProps(root,kit);
  const waterEffects=bathWater(root,kit,duck);
  const dryer=hairdryer(root,kit);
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
  let clock=0,lather=0,offset=0,pumping=false;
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
    pumping=phase==='shampoo' && next==='brush' && lather<.1;
    if(next!=='brush' && next!=='gargle')lather=offset=0;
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
    if(!quiet){
      age+=dt;
      clock+=dt;
    }
    splashTime=quiet?1:Math.min(1,splashTime+dt/.82);
    const splash=splashTime<1;
    const t=quiet?0:age;
    // Warm water loosens the upper patches. The shampoo rinse carries
    // the rest down to the drain, even if the pump was tapped immediately.
    const wet=quiet?1:clamp(t/1.35,0,1);
    if(washing)seat.rinse=.44*wet;
    else if(brushing)seat.rinse=rinseStart+(1-rinseStart)*wet;
    else seat.rinse=gargle || phase==='dry' || done?1:0;
    const running=phase==='shower' && (cold || hot) || washing;
    const flow=running?1:brushing?ease(clamp((1-wet)*3,0,1)):0;
    runoff.visible=soil>0 && !quiet && (washing || brushing) && t<1.68;
    if(runoff.visible) {
      let count=0;
      for(let i=0;i<20;i++){
        const f=(t-.13-i*.055)/.5;
        if(f<0 || f>=1 || (i*7%20)/20>=soil)continue;
        const a=i*2.4;
        const side=i%2?1:-1;
        const h=(washing?2.14:1.4)-i*.025;
        const x=side*(washing?.59+.08*Math.cos(a):.37+.28*Math.cos(a));
        dot.position.set(x*(1+.44*f),h-(h-.43)*f*f,.82+.28*f+.12*Math.cos(a));
        dot.scale.set(.048,.06+.043*f,.043).multiplyScalar(1-f*f);
        dot.updateMatrix();
        runoff.setMatrixAt(count++,dot.matrix);
      }
      runoff.count=count;
      runoff.instanceMatrix.needsUpdate=true;
    }
    const selected=drag?.dial ?? setting;
    dial.rotation.z=phase && selected>=0?(2-selected)*.59:0;
    // Compress the pump, then let the foam catch up with the hand.
    const stroke=brushing && drag?clamp(drag.dx,-.55,.55):0;
    const scrub=brushing && drag?clamp(Math.abs(stroke)*2+drag.travel,0,1):0;
    const rub=washing && drag && !drag.bottle?clamp(.18+drag.travel*1.47,0,1):0;
    const follow=quiet?1:1-Math.exp(-dt*14);
    const soap=pumping && !quiet ? Math.min(1,t/.46) : 1;
    const head=brushing ? (.82+suds*.18)*ease(clamp((soap-.45)/.55,0,1)) : rub;
    lather+=(head-lather)*follow;
    if(lather<.005)lather=0;
    offset+=((rub?clamp(drag.dx*.37,-.275,.275):0)-offset)*follow;
    const press=drag?.bottle ? 1 : pumping && !quiet ? Math.max(0,1-t*4) : 0;
    pump.position.y=2.14-.128*press;
    brush.visible=brushing;
    brush.position.x=stroke*.58;
    brush.position.y=1.41+(brushing && !quiet && !drag ? .03*Math.sin(t*5):0);
    brush.rotation.z=brushing && drag?clamp(drag.dy*.46,-.21,.21):.045*Math.cos(t*4);
    const arrival=pumping ? .23 : 0;
    brush.scale.setScalar(quiet || drag ? 1 : ease(clamp((t-arrival)/.24,0,1)));
    const shine=done && (quiet || t>1.31);
    stars.forEach((star,i)=>{
      star.visible=shine;
      if(!shine)return;
      const a=i*2.4;
      const burst=quiet?1:ease(clamp((t-1.31-.027*i)/.42,0,1));
      star.position.set((.83+.54*burst)*Math.cos(a),1.82+(.58+.55*burst)*Math.sin(a),.88);
      star.scale.setScalar(burst*(.115+.086*Math.sin(6*t+i)));
      star.rotation.z=.42*Math.sin(t*3+i);
    });
    waterEffects(quiet?0:clock,{flow,water,splash:splashTime,soap,lather,offset,scrub,gargle,shine});
    dryer.visible=phase==='dry' || done;
    if(!k)return;
    // Reserve the lower part of the frame for controls on short screens.
    // On tall phones look a little further into the water and centre
    // the basin between the meter and the prompts.
    const portrait=clamp((.91-camera.aspect)*2.5,0,1);
    const span=Math.max(6.1,(5.74-.23*portrait)/camera.aspect);
    const reach=span/(2*Math.tan(camera.fov*Math.PI/360));
    const pitch=.14+.13*portrait;
    pos.set(x,y+size*(1.61-(.107-.046*portrait)*span+reach*Math.sin(pitch)),z+size*reach*Math.cos(pitch));
    camera.position.lerp(pos,k);
    rotation.setFromAxisAngle(axis,-pitch);
    camera.quaternion.slerp(rotation,k);
    camera.updateMatrixWorld();
    seat.time=quiet?0:clock;
    seat.action=gargle || brushing?'eating':'idle';
    seat.y=seat.seatHeight+(hot?.34*Math.abs(Math.sin(t*6)):0);
    seat.roll=cold?.073*Math.sin(37*t):hot?-.2:gargle?.098*Math.sin(t*18):0;
    seat.roll-=offset*.38+brush.position.x*.11;
    seat.squash=cold?.12:brushing?.03*Math.sin(t*7):.088*rub;
    seat.pitch=gargle?-.16-.052*Math.sin(t*18):rub*.092;
    seat.yaw=hot?-.26:0;
    seat.blink=cold?.51:gargle?.54:quiet?0:Math.max(0,Math.cos(clock*1.62))**94;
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
