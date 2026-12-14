import * as T from 'three';
import { shapes } from './shapes.js';
import { friend } from './friend.js';
import { scenery } from './scenery.js';
import { level, trail, pathFloor, stops, clamp, bounds, caps, tree, pond, water } from './trail.js';
import { company } from './company.js';

export function start(canvas,cast,report,locationChanged,selectionChanged) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
  if (!gl) return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  // Bake the static scenery's shadows once. The moving character uses a
  // separate contact shadow that follows the slope directly under its feet.
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(33,1,.08,100);
  const kit=shapes();
  const {animate,impact}=scenery(scene,kit);
  const {members,step,gather}=company(cast.length,event);
  const actors=cast.map(({coat,accent,style})=>friend(scene,kit,coat,accent,style));
  let current=0, {p,walk,greet,hold,launch}=members[0];
  function choose(index) {
    if (index===current) return;
    current=index;
    ({p,walk,greet,hold,launch}=members[index]);
    selectionChanged(index);
  }
  const fx=new T.Group();
  scene.add(fx);
  const treat=kit.group(scene);
  kit.part(treat,kit.egg,0xff2944,0,0,0,.205,.21,.205,true);
  kit.part(treat,kit.round,0x5dbc37,.093,.215,0,.118,.053,.05).rotation.z=.43;
  treat.visible=false;
  const sparks=Array.from({length:14},()=>kit.part(fx,kit.bud,0xffec57,0,0,0,.06));
  const ripple=kit.part(fx,kit.ring,0xf1ffff,0,0,0,1);
  ripple.rotation.x=Math.PI/2;
  fx.visible=false;
  let burst=0,splash=false, snack=0,eater;
  function event(kind,index,target) {
    if (!reduced.matches && target!==undefined) impact(target);
    const p=members[index].p;
    if (kind==='ripple' && index!==current) return;
    if (kind==='apple') {snack=1;eater=p;}
    splash=kind==='ripple'||kind==='splash';
    burst=kind==='land'?.34:.78;
    fx.position.set(p.x,splash?water+.04:p.y+.06,trail(p.x)+p.d);
    fx.visible=!reduced.matches;
    ripple.visible=splash;
    for(const s of sparks){
      s.material=splash?waterDrop:glitter;
      s.visible=kind!=='ripple';
    }
    report(kind,index);
  }
  const waterDrop=new T.MeshLambertMaterial({color:0xb5faff});
  const glitter=sparks[0].material;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let last=0,frame,paused=false,stopped=false,gesture,aim=0,cam=0,follow=false,velocity=0;
  let w,h,ratio,previousStop=-1,slow=0,period=0,look=0,lift=0;
  const projected=new T.Vector3(), cursor=new T.Vector2(), ray=new T.Raycaster();
  const controller=new AbortController();
  const {signal}=controller;
  function resize() {
    w=canvas.clientWidth; h=canvas.clientHeight;
    if (!w || !h) return;
    ratio= Math.min(devicePixelRatio,1.8,Math.sqrt(2100000/(w*h)));
    renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    positionCamera();
  }
  function positionCamera() {
    const depth=clamp(11.5/camera.aspect,14,21.6)+lift*.78;
    const pan=2.1*Math.sin(cam*.29);
    camera.position.set(cam+pan,level(cam)+lift+.355*depth,trail(cam)+depth);
    camera.lookAt(cam,level(cam)+lift+2.12,trail(cam));
    camera.updateMatrixWorld();
  }
  function project(x,y,z) {
    projected.set(x,y,z).project(camera);
    return {x:(1+projected.x)*w*.5,y:(1-projected.y)*h*.5};
  }
  const feet=()=>project(p.x,p.y,trail(p.x)+p.d);
  function scale() {
    const a=project(cam,level(cam),trail(cam));
    return project(cam+1,level(cam),trail(cam)).x-a.x;
  }
  function nearest(x) {
    let closest=0;
    stops.forEach(([at],i)=>{if (Math.abs(at-x)<Math.abs(stops[closest][0]-x)) closest=i;});
    return closest;
  }
  function focus(x) {
    follow=false;
    velocity=0;
    aim=bounds(x);
    if(reduced.matches)cam=aim;
  }
  function action(id) {
    if (gesture || stopped || paused) return;
    if (id==='left'||id==='right') {
      const i=clamp(nearest(aim)+(id==='left'?-1:1),0,stops.length-1);
      focus(stops[i][0]);
    } else if (id==='next') {
      choose((current+1)%members.length);
      focus(p.x);
    } else if (id==='find') focus(p.x);
    else if (id==='call') {focus(cam);gather(cam,current);}
    else if (id==='hug') {focus(p.x);greet();}
    else if (id==='apple') {walk(tree+.82,.12,'apple');follow=true;}
    else if (id==='pond') {walk(pond,.14,'swim');follow=true;}
    else if (id==='bounce') {
      const near=Math.abs(p.x)<4?3.3:caps.reduce((a,b)=>Math.abs(a-p.x)<Math.abs(b-p.x)?a:b);
      walk(near,-.35,'spring');follow=true;
    } else if (id==='toss') {launch(p.x>25?-8:8,10);follow=true;}
  }
  function point(e) {
    const box=canvas.getBoundingClientRect();
    return {x:e.clientX-box.left,y:e.clientY-box.top,t:e.timeStamp};
  }
  function hit(q) {
    let distance=Infinity,index=-1;
    for (const [i,{p}] of members.entries()) {
      const z=trail(p.x)+p.d;
      const a=project(p.x,p.y,z), b=project(p.x,p.y+1.78,z);
      const r=Math.max(26,(a.y-b.y)*.54);
      const gap=Math.hypot(q.x-b.x,q.y-(a.y+b.y)/2);
      if (gap<r && gap<distance) {index=i;distance=gap;}
    }
    return index;
  }
  function tap(q) {
    const unit=scale();
    const apple=project(tree,level(tree)+3.05,trail(tree)-1.3);
    if (Math.hypot((q.x-apple.x)*.84,q.y-apple.y)<unit*2.64) return action('apple');
    for(const x of caps) {
      const top=project(x,pathFloor(x,-.35)+.7,trail(x)-.35);
      if (Math.hypot(q.x-top.x,q.y-top.y)<Math.max(26,.83*unit)){
        walk(x,-.35,'spring');follow=true;return;
      }
    }
    // Intersect the ray with the undulating path by refining its height.
    cursor.set(q.x/w*2-1,1-q.y/h*2);
    ray.setFromCamera(cursor,camera);
    if (ray.ray.direction.y>-.06) return;
    let x=cam,d=0;
    for(let i=0;i<4;i++) {
      const hit=ray.ray.at((pathFloor(x,d)-ray.ray.origin.y)/ray.ray.direction.y,projected);
      x=bounds(hit.x);
      d=clamp(hit.z-trail(x),-1.07,1.39);
    }
    walk(x,d);
  }
  canvas.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0 || paused) return;
    canvas.setPointerCapture(e.pointerId);
    const q=point(e);
    focus(cam);
    const target=hit(q);
    if (target!==-1) choose(target);
    gesture={id:e.pointerId,q,cam,pick:target!==-1,unit:scale(),x:p.x,y:p.y,samples:[q]};
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    const q=point(e),g=gesture;
    if (!g) {look=clamp((q.x-feet().x)/160,-1,1);return;}
    if (g.id!==e.pointerId) return;
    const dx=q.x-g.q.x,dy=q.y-g.q.y;
    g.samples.push(q);
    while(g.samples.length>2 && q.t-g.samples[1].t>85)g.samples.shift();
    if (!g.drag && Math.hypot(dx,dy)<7) return;
    g.drag=true;
    if (g.pick) hold(g.x+dx/g.unit,g.y-dy/g.unit);
    else cam=aim=bounds(g.cam-dx/g.unit);
  },{signal});
  function release(e) {
    const g=gesture;
    if (!g || g.id!==e.pointerId) return;
    gesture=null;
    if (e.type!=='pointerup') {
      if (g.pick && g.drag) launch(0,0);
      return;
    }
    const q=point(e);
    if (!g.drag) {
      if (g.pick) greet();
      else tap(q);
      return;
    }
    const a=q.t-g.samples.at(-1).t>108?q:g.samples[0];
    const interval=Math.max(45,q.t-a.t)*g.unit/1000;
    const vx=(q.x-a.x)/interval,vy=(a.y-q.y)/interval;
    if (g.pick) {
      launch(vx,Math.hypot(vx,vy)<1?0:Math.max(3.7,vy+4));
      follow=true;
    } else if (!reduced.matches) velocity=clamp(-vx,-19,19);
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,release,{signal});
  canvas.addEventListener('wheel',e=>{
    if (e.ctrlKey || gesture) return;
    e.preventDefault();
    focus(aim+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)/scale());
  },{passive:false,signal});
  function drawEffects(dt) {
    if (snack>0) {
      const p=eater;
      snack=Math.max(0,snack-dt);
      const t=1-snack;
      treat.visible=snack>0;
      treat.position.set(tree+1.27+(p.x-tree-1.27)*t,
        (level(tree)+2.74)*(1-t)+(p.y+.82)*t+.41*Math.sin(t*Math.PI),
        (trail(tree)-.55)*(1-t)+(trail(p.x)+p.d+.71)*t);
      treat.scale.setScalar(Math.min(1,snack*3));
    }
    if (burst<=0) return;
    burst-=dt;
    const t=1-burst/.78;
    const r=.28+t*1.02;
    ripple.scale.setScalar(r);
    sparks.forEach((s,i)=>{
      const a=i*2.4, height=.76+(i%4)*.31;
      s.scale.setScalar(Math.max(0,(1-t)*.104));
      s.position.set(r*Math.cos(a),height*4*t*(1-t),r*Math.sin(a));
    });
    if (burst<=0) fx.visible=false;
  }
  function render(now) {
    if(stopped || paused) return;
    const elapsed=last?(now-last)/1000:0;
    last=now;
    const dt=Math.min(elapsed,.1);
    // Substeps keep collisions stable when a frame runs late.
    for(let left=dt;left>0;left-=1/120)step(Math.min(left,1/120),reduced.matches);
    if (follow) {
      aim=p.x;
      if (p.action==='idle'||p.action==='eating') follow=false;
    } else if (Math.abs(velocity)>.01) {
      aim=bounds(aim+velocity*dt);
      velocity*=Math.exp(-dt*5.6);
    }
    const max=dt*19;
    cam+=reduced.matches?aim-cam:clamp((aim-cam)*(1-Math.exp(-dt*11)),-max,max);
    const airborne=follow && p.action==='flying';
    const rise=airborne?clamp((p.y-level(p.x))*.55,0,2.5):0;
    lift+=(rise-lift)*(1-Math.exp(-dt*8));
    positionCamera();
    const stop=nearest(cam);
    if (stop!==previousStop) { previousStop=stop;locationChanged(stops[stop][1],stop,stops.length); }
    animate(reduced.matches?0:members[0].p.time,cam,reduced.matches?1:dt);
    look*=Math.exp(-dt*1.25);
    for (let i=0;i<members.length;i++) {
      const {p}=members[i];
      const visible=Math.abs(p.x-cam)<Math.max(7,6*camera.aspect+4);
      actors[i].visible=visible;
      if (visible) {
        const interest=i===current && look?look:Math.sin(p.time*1.16)*.55;
        actors[i].pose(p,reduced.matches,p.look || reduced.matches?0:interest,i===current);
      }
    }
    drawEffects(dt);
    renderer.render(scene,camera);
    // Reduce pixel work on sustained slow frames, leaving CSS and picking intact.
    if (++period>5 && elapsed>.026) slow++;
    if (period>=35) {
      if (slow>15 && ratio>.66) {
        ratio=Math.max(.65,ratio*.78);
        renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      }
      period=slow=0;
    }
    frame=requestAnimationFrame(render);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  render(performance.now());
  return {action,
    pause(value){
      if (paused===value || stopped) return;
      paused=value;
      if (paused) {
        cancelAnimationFrame(frame);
        if (gesture) release({pointerId:gesture.id});
      } else { last=0; frame=requestAnimationFrame(render); }
    },
    stop(){
      stopped=true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controller.abort();
      const resources=new Set([waterDrop,glitter]);
      scene.traverse(o=>{
        if(o.shadow) o.shadow.dispose();
        if(o.isInstancedMesh) o.dispose();
        if(o.geometry) resources.add(o.geometry);
        if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map);}
      });
      for(const res of resources) res.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
