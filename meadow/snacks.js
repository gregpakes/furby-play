import * as T from 'three';
import { clamp, trail, pathFloor, tree, treeDepth } from './trail.js';

export function snacks(scene,kit,apples,members,project,cue) {
  const treat=kit.group(scene);
  kit.assemble(treat,add=>{
    add(kit.egg,0xfa1633,0,0,0,.31,.31,.31);
    add(kit.bud,0xfff3c5,-.113,.117,.259,.04,.064,.028,-.31);
    add(kit.stem,0x6a351c,0,.34,0,.028,.2,.027,-.28);
    add(kit.leaf,0x5dbc37,.133,.39,0,.174,.077,.072,.43);
  });
  treat.visible=false;
  const start=new T.Vector3(),end=new T.Vector3();
  let source,recipient,flight;
  const gap=(q,pos)=>Math.hypot(q.x-pos.x,q.y-pos.y);
  function pick(q,unit) {
    if(flight)return;
    let best, distance=Math.max(13,.43*unit);
    for(const fruit of apples) {
      const d=gap(q,project(fruit.x,fruit.y,fruit.z));
      if(d<distance){best=fruit;distance=d;}
    }
    return best;
  }
  function offer(index,look) {
    const m=members[index];
    const next=m && !['held','flying','eating'].includes(m.p.action)?m:null;
    if (recipient && next!==recipient) recipient.p.offer=null;
    if (next && next!==recipient) cue('hungry',index);
    recipient=next;
    if(next)next.p.offer={look};
  }
  function aim(q,index,ray,unit) {
    const p=members[index]?.p;
    const offset=p?q.x-project(p.x,p.y,trail(p.x)+p.d).x:0;
    offer(index,clamp(offset/unit,-.65,.65));
    // Keep the snack in front of the scenery and just above the finger.
    treat.visible=true;
    ray.at(10,treat.position);
    treat.position.y+=.42;
    treat.scale.setScalar(1.04);
  }
  function mouth(out,p) {
    return out.set(p.x+.65*Math.sin(p.yaw),p.y+.91,trail(p.x)+p.d+.65*Math.cos(p.yaw));
  }
  function arc(out,a,b,t,height) {
    out.lerpVectors(a,b,t);
    out.y+=4*t*(1-t)*height;
  }
  function begin(from) {
    source=from;
    source.show?.(false);
    cue('pick');
  }
  function reset() {
    source?.show?.(true);
    if(recipient)recipient.p.offer=null;
    recipient=source=flight=null;
    treat.visible=false;
  }
  function fly(duration,height,fromTree=false) {
    flight={duration,height,fromTree,time:0};
    treat.visible=true;
    treat.position.copy(start);
  }
  function release() {
    if(!recipient){reset();return false;}
    recipient.p.offer.look=0;
    start.copy(treat.position);
    fly(.2,.06);
    return true;
  }
  function fromTree(index) {
    if(flight || source)return;
    recipient=members[index];
    start.set(tree+1.27,pathFloor(tree,treeDepth)+2.74,trail(tree)+treeDepth+1.9);
    fly(.74,.41,true);
  }
  function harvest(basket) {
    if(flight || source)return;
    source=apples.reduce((a,b)=>a.x<b.x?a:b);
    source.show(false);
    start.set(source.x,source.y,source.z);
    fly(.52,.53,true);
    flight.basket=basket;
  }
  function draw(dt,quiet) {
    if(!flight)return;
    const {duration,height,fromTree}=flight;
    const t=quiet?1:Math.min(1,(flight.time+=dt)/duration);
    arc(treat.position,start,flight.basket || mouth(end,recipient.p),t,height);
    treat.scale.setScalar(Math.min(1,(1-t)*4));
    treat.rotation.z=Math.sin(t*Math.PI)*.58;
    if(t===1) {
      const eater=recipient;
      reset();
      if(!fromTree)eater.feed();
    }
  }
  return {pick,begin,aim,release,reset,fromTree,harvest,draw,get busy(){return !!flight;}};
}
