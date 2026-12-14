import * as T from 'three';
import { shapes, glint } from './shapes.js';
import { friend } from './friend.js';
import { scenery } from './scenery.js';
import { level, trail, pathFloor, stops, clamp, bounds, caps, tree, pond, water } from './trail.js';
import { cameraDepth, frameTrail, followAim, panScale } from './framing.js';
import { theatre } from './theatre.js';
import { company } from './company.js';

export function start(canvas,cast,report,locationChanged,selectionChanged,view,openMovies,fitMovies) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
  if (!gl) return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  // Bake the static scenery's shadows once. The moving character uses a
  // separate contact shadow that follows the slope directly under its feet.
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(33,1,.1,150);
  const sparkles=flightTrail(scene,camera);
  const kit=shapes();
  const {members,step,gather}=company(cast.length,event);
  const actors=cast.map(member=>friend(scene,kit,member));
  const stage=theatre(scene,kit,actors);
  const {animate,impact,places}=scenery(scene,kit);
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
  let w,h,ratio,depth,previousStop=-1,slow=0,period=0,look=0,lift=0;
  const projected=new T.Vector3(), cursor=new T.Vector2(), ray=new T.Raycaster();
  const controller=new AbortController();
  const {signal}=controller;
  let dirty=true;
  reduced.addEventListener('change',()=>{dirty=true;},{signal});
  function resize() {
    w=canvas.clientWidth; h=canvas.clientHeight;
    if (!w || !h) return;
    dirty=true;
    ratio= Math.min(devicePixelRatio,1.8,Math.sqrt(2100000/(w*h)));
    renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
    camera.aspect=w/h;
    fitMovies(stage.resize(w,h,camera));
    depth=cameraDepth(camera.aspect,view);
    camera.updateProjectionMatrix();
    positionCamera();
  }
  function positionCamera() {
    scene.fog.near=depth;
    scene.fog.far=depth+35;
    frameTrail(camera,cam,depth,lift);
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
    dirty=true;
    follow=false;
    velocity=0;
    aim=bounds(x);
    if(reduced.matches)cam=aim;
  }
  function action(id) {
    if (gesture || stopped || paused || stage.busy) return;
    dirty=true;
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
  // Wait for the completed click. Opening on pointerup can send that same
  // tap to a poster and start a movie without a separate choice.
  let screenTap=false;
  canvas.addEventListener('click',()=>{
    if (screenTap && !stage.busy && !paused) openMovies();
    screenTap=false;
  },{signal});
  function tap(q) {
    cursor.set(q.x/w*2-1,1-q.y/h*2);
    ray.setFromCamera(cursor,camera);
    if (stage.hit(ray)) {screenTap=true;return;}
    const unit=scale();
    const apple=project(tree,pathFloor(tree,-3.15)+3.05,trail(tree)-2);
    if (Math.hypot((q.x-apple.x)*.84,q.y-apple.y)<unit*2.64) return action('apple');
    for(const x of caps) {
      const top=project(x,pathFloor(x,-.35)+.7,trail(x)-.35);
      if (Math.hypot(q.x-top.x,q.y-top.y)<Math.max(26,.83*unit)){
        walk(x,-.35,'spring');follow=true;return;
      }
    }
    if(places.tap(ray.ray,reduced.matches))return;
    const target=places.groveTarget(ray.ray);
    if(target!==undefined){walk(target,-.35,'spring');follow=true;return;}
    // Intersect the ray with the undulating path by refining its height.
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
    if (!e.isPrimary || e.button!==0 || paused || stage.busy) return;
    screenTap=false;
    canvas.setPointerCapture(e.pointerId);
    const q=point(e);
    focus(cam);
    const target=hit(q);
    if (target!==-1) choose(target);
    const unit=scale();
    gesture={id:e.pointerId,q,cam,pick:target!==-1,unit,pan:panScale(w,unit),x:p.x,y:p.y,samples:[q]};
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    const q=point(e),g=gesture;
    if (stage.busy) return;
    if (!g) {look=clamp((q.x-feet().x)/160,-1,1);return;}
    if (g.id!==e.pointerId) return;
    const dx=q.x-g.q.x,dy=q.y-g.q.y;
    g.samples.push(q);
    while(g.samples.length>2 && q.t-g.samples[1].t>85)g.samples.shift();
    if (!g.drag && Math.hypot(dx,dy)<7) return;
    g.drag=true;
    if (g.pick) {
      // The trail curves towards and away from the camera. Correct for that
      // depth so a lifted friend stays under the finger across the screen.
      const start=project(g.x,g.y+.9,trail(g.x)+p.d);
      let x=bounds(g.x+dx/g.unit), y=g.y-dy/g.unit;
      for (let i=0;i<3;i++) {
        const centre=project(x,y+.9,trail(x)+p.d);
        x=bounds(x+(start.x+dx-centre.x)/g.unit);
        y-=(start.y+dy-centre.y)/g.unit;
      }
      hold(x,y);
    } else cam=aim=bounds(g.cam-dx/g.pan);
  },{signal});
  function release(e) {
    const g=gesture;
    if (!g || g.id!==e.pointerId) return;
    gesture=null;
    dirty=true;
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
    const interval=Math.max(45,q.t-a.t)*(g.pick?g.unit:g.pan)/1000;
    const vx=(q.x-a.x)/interval,vy=(a.y-q.y)/interval;
    if (g.pick) {
      launch(vx,Math.hypot(vx,vy)<1?0:Math.max(3.7,vy+4));
      follow=true;
    } else if (!reduced.matches) velocity=clamp(-vx,-19,19);
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,release,{signal});
  canvas.addEventListener('wheel',e=>{
    if (e.ctrlKey || gesture || stage.busy) return;
    e.preventDefault();
    focus(aim+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)/panScale(w,scale()));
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
    frame=requestAnimationFrame(render);
    // Reduced motion leaves the audience still. Let the native video play
    // without repainting the entire theatre behind each frame.
    if (reduced.matches && !dirty && (stage.busy ||
        (!gesture && !follow && lift<.001 && !snack && members.every(({p})=>
          p.action==='idle' && !p.delighted && p.squash<.001)))) return;
    dirty=false;
    // Substeps keep collisions stable when a frame runs late.
    for(let left=stage.busy?0:dt;left>0;left-=1/120)step(Math.min(left,1/120),reduced.matches);
    if (follow) {
      velocity=0;
      aim=followAim(aim,p.x,w/scale(),members[current].destination);
      if (p.action==='idle'||p.action==='eating') follow=false;
    } else if (Math.abs(velocity)>.01) {
      aim=bounds(aim+velocity*dt);
      velocity*=Math.exp(-dt*5.6);
    }
    const max=dt*19;
    cam+=reduced.matches?aim-cam:clamp((aim-cam)*(1-Math.exp(-dt*11)),-max,max);
    const airborne=follow && p.action==='flying';
    const rise=airborne?clamp((p.y-level(p.x)-2)*.29,0,1.05):0;
    lift+=(rise-lift)*(1-Math.exp(-dt*8));
    const target=cameraDepth(camera.aspect,view);
    depth+=(target-depth)*(reduced.matches?1:1-Math.exp(-dt*8));
    positionCamera();
    const stop=nearest(cam);
    if (stop!==previousStop) { previousStop=stop;locationChanged(stops[stop][1],stop,stops.length); }
    const night=stage.update(camera,dt,reduced.matches);
    scene.fog.near+=night*48;
    scene.fog.far+=night*48;
    animate(reduced.matches?0:members[0].p.time,cam,reduced.matches?1:dt,night,reduced.matches);
    look*=Math.exp(-dt*1.25);
    if (night>.5) stage.audience(reduced.matches);
    else for (let i=0;i<members.length;i++) {
      const {p}=members[i];
      const visible=Math.abs(p.x-cam)<depth*.38*camera.aspect+5;
      actors[i].visible=visible;
      if (visible) {
        const interest=i===current && look?look:Math.sin(p.time*1.16)*.55;
        actors[i].pose(p,reduced.matches,p.look || reduced.matches?0:interest,i===current);
      }
    }
    sparkles(p,dt,reduced.matches || stage.busy);
    drawEffects(dt);
    if (stage.busy) {fx.visible=false;treat.visible=false;}
    renderer.render(scene,camera);
    // Reduce pixel work on sustained slow frames, leaving CSS and picking intact.
    if (++period>5 && elapsed>.026) slow++;
    if (period>=35) {
      if (slow>15 && ratio>.66) {
        dirty=true;
        ratio=Math.max(.65,ratio*.78);
        renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      }
      period=slow=0;
    }
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  render(performance.now());
  return {action,
    setView(next){view=next;dirty=true;},
    movies(value){
      if (gesture) release({pointerId:gesture.id});
      focus(cam);
      stage.setOpen(value);
    },
    playing(value){stage.play(value);},
    pause(value){
      if (paused===value || stopped) return;
      paused=value;
      if (paused) {
        cancelAnimationFrame(frame);
        if (gesture) release({pointerId:gesture.id});
      } else { dirty=true; last=0; frame=requestAnimationFrame(render); }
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

// Stars left behind on a throw live in the world, so the trail still
// describes the arc when the camera catches up. One draw call per trail.
function flightTrail(scene,camera) {
  const stars=new T.InstancedMesh(glint(),new T.MeshBasicMaterial({color:0xfffbd1}),18);
  stars.frustumCulled=false;
  scene.add(stars);
  const temp=new T.Object3D();
  const samples=Array.from({length:stars.count},()=>({age:1,position:new T.Vector3()}));
  let index=0,untilNext=0;
  return (p,dt,quiet)=>{
    untilNext-=dt;
    if (!quiet && p.action==='flying' && untilNext<=0) {
      const point=samples[index];
      point.age=0;
      point.position.set(p.x,p.y+.8,trail(p.x)+p.d);
      index=(index+1)%samples.length;
      untilNext=.024;
    }
    stars.count=0;
    for (const point of samples) {
      point.age=quiet?1:point.age+dt;
      if (point.age>=.42) continue;
      temp.position.copy(point.position);
      temp.position.y-=point.age**2;
      temp.quaternion.copy(camera.quaternion);
      temp.rotateZ(point.age*4);
      temp.scale.setScalar(.145*Math.sin(Math.PI*point.age/.42));
      temp.updateMatrix();
      stars.setMatrixAt(stars.count++,temp.matrix);
    }
    stars.visible=stars.count>0;
    if (stars.visible) stars.instanceMatrix.needsUpdate=true;
  };
}
