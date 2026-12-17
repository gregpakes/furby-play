import * as T from 'three';
import { shapes, glint } from './shapes.js';
import { friend, seatPose } from './friend.js';
import { scenery } from './scenery.js';
import { clubs } from './clubs.js';
import { trailSecrets } from './secrets.js';
import { clubStage } from './club-stage.js';
import { fishingSpot } from './fishing.js';
import { clubSites, level, trail, pathFloor, stops, clamp, bounds, caps, tree, pond, water, laneAt,
  ridgeX, pianoX, millX, libraryX, eggX, cannonX, toiletX, bathX, theatreX, gripHeight, treeDepth, cottages, doorstep, playground, orchardCap, pondSpring } from './trail.js';
import { cameraDepth, frameTrail, followAim, panScale, panDistance, pickTrail } from './framing.js';
import { rainbowPiano } from './piano.js';
import { theatre } from './theatre.js';
import { rainbow } from './rainbow.js';
import { company } from './company.js';
import { together } from './together.js';
import { snacks } from './snacks.js';
import { foodCannon } from './cannon.js';
import { library } from './library.js';
import { eggMachine } from './egg-machine.js';
import { bedroom } from './bedroom.js';
import { closeUp } from './close-up.js';
import { bathWalk } from './bath-walk.js';
import { cleaningStation } from './bath.js';
import { toilet } from './toilet.js';

export function start(canvas,cast,{signs,updateCottage,placeThoughts,counts,openBedroom,wakeFriend,report,locationChanged,travelChanged,selectionChanged,view,ridgeCue,stopRidge,startAtPiano,atPiano,openPiano,fitKeys,startAtLibrary,reading,openLibrary,openMovies,fitMovies,cue,openCannon,served,leverPosition,openToilet,settled,openBath,bathReady,bathAction,openFriend,hatchery,village,visits,canFeedApple,secrets,discoveries,pip}) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
  if (!gl) return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  // Bake the static scenery's shadows once. The moving character uses a
  // separate contact shadow that follows the slope directly under its feet.
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  // Keep the far side of the sky sphere visible after a portrait dolly.
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(33,1,.1,220);
  const sparkles=flightTrail(scene,camera);
  const kit=shapes();
  const group=company(cast.length,event);
  const playPair=together(scene,kit);
  const {members,step,gather}=group;
  const ridge=rainbow(members,(kind,index)=>{
    if(kind==='landing') {
      const p=members[index].p;
      event('land',index);
      for(const m of members)if(m.p.action==='idle' && m.p!==p && Math.abs(m.p.x-p.x)<6)
        m.notice(p.x,trail(p.x)+p.d,true);
    } else ridgeCue(kind,index);
  });
  // Only build a plush model the first time this friend comes out.
  const models=new Map();
  const key=m=>m.slot ?? m.name;
  function model(m) {
    if (!models.has(key(m))) models.set(key(m),friend(scene,kit,m));
    return models.get(key(m));
  }
  const actors=cast.map(model);
  const piano=rainbowPiano(scene,kit,project,fitKeys);
  const stage=theatre(scene,kit,actors);
  const cannon=foodCannon(scene,kit,served,leverPosition);
  const loo=toilet(scene,kit,settled);
  const destinations=clubs(scene,kit,village.levels);
  const rod=fishingSpot(scene,kit,village.levels);
  const course=clubStage(scene,kit);
  const shelves=library(scene,kit);
  const machine=eggMachine(scene,kit,hatchery,project);
  machine.set('',hatchery.contents());
  const bath=cleaningStation(scene,kit,bathAction);
  const bather=bathWalk(members,bath.seat,bathReady);
  const profile=closeUp();
  const room=bedroom(scene,kit,project);
  const inRoom=()=>story.active || room.busy || atPiano || reading || profile.busy || stage.busy || cannon.busy || loo.busy || machine.busy || bather.busy;
  const {animate,impact,places,apples,homes,outdoors}=scenery(scene,kit);
  const story=trailSecrets(scene,kit,places,impact,destinations.basket,discoveries,()=>model({...pip,slot:0}));
  let departure;
  const food=snacks(scene,kit,apples,members,project,cue);
  let current=0, {p,walk,greet,hold,launch}=members[0];
  let visitor=0,pickedUp=false,wasTravelling=false;
  let reaction,tailPending=false;
  // Start at the door while reading, or on the path if the book already closed.
  if (startAtLibrary) members[visitor].journey(libraryX,!reading,true);
  if (startAtPiano) members[visitor].journey(pianoX,!atPiano,true);
  const travelling=()=>['approach','depart','bed'].includes(members[current].destination);
  function cancelReaction() {
    reaction=null;
    tailPending=false;
  }
  // A manual walk opens a room on arrival. Only automatic bedtime can
  // finish in the background while the player looks after someone else.
  function cancelNavigation() {
    if(!members[current].headingHome)members[current].cancelJourney();
  }
  function choose(index) {
    if (index===current && members[index].p===p) return;
    cancelReaction();
    cancelNavigation();
    current=index;
    ({p,walk,greet,hold,launch}=members[index]);
    selectionChanged(index);
  }
  const fx=new T.Group();
  scene.add(fx);
  const sparks=Array.from({length:14},()=>kit.part(fx,kit.bud,0xffec57,0,0,0,.06));
  const ripple=kit.part(fx,kit.ring,0xf1ffff,0,0,0,1);
  ripple.rotation.x=Math.PI/2;
  fx.visible=false;
  let burst=0,splash=false;
  function event(kind,index,target) {
    if (!reduced.matches && kind!=='splash' && target!==undefined) impact(target);
    const p=members[index].p;
    if (kind==='ripple' && index!==current) return;
    if (kind==='apple' && target===tree) food.fromTree(index);
    splash=kind==='ripple'||kind==='splash';
    burst=kind==='land'?.34:.78;
    fx.position.set(p.x,splash?water+.04:p.y+.06,trail(p.x)+p.d);
    fx.visible=!reduced.matches;
    ripple.visible=splash;
    for(const s of sparks){
      s.material=splash?waterDrop:glitter;
      s.visible=kind!=='ripple';
    }
    report(kind,index,kind==='splash' && target!==undefined);
  }
  const waterDrop=new T.MeshLambertMaterial({color:0xb5faff});
  const glitter=sparks[0].material;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let last=0,frame,paused=false,stopped=false,gesture,aim=startAtPiano?ridgeX:startAtLibrary?libraryX:0,cam=aim,follow=false,velocity=0;
  let w,h,ratio,depth,previousStop=-1,slow=0,period=0,look=0,lift=0;
  const projected=new T.Vector3(), cursor=new T.Vector2(), ray=new T.Raycaster();
  const controller=new AbortController();
  const {signal}=controller;
  let dirty=true, sizeDirty=true;
  reduced.addEventListener('change',()=>{dirty=true;},{signal});
  // Resizing a WebGL drawing buffer clears it. Always paint in the same
  // frame, even when a ResizeObserver fires between animation frames.
  function prepareFrame(elapsed) {
    if (sizeDirty) {
      const width=canvas.clientWidth, height=canvas.clientHeight;
      if (!width || !height) return false;
      sizeDirty=false;
      if (width!==w || height!==h) {
        const opening=!w;
        bath.cancel();
        profile.resize();
        piano.resize();
        w=width; h=height;
        ratio=Math.min(devicePixelRatio,1.8,Math.sqrt(2100000/(w*h)));
        camera.aspect=w/h;
        fitMovies(stage.resize(w,h,camera));
        depth=cameraDepth(camera.aspect,view);
        camera.updateProjectionMatrix();
        positionCamera();
        // On a narrow phone the basket can start beyond the left edge.
        // Frame it alongside the friends, keeping the chosen lens.
        if(opening && !startAtPiano && !startAtLibrary && !resumeHatch && !village.levels.fishing && !village.bag.fruit){
          const basket=destinations.anchor('tree',project);
          cam=aim=clamp((basket.x-w*.16)*1.55/scale(),-3.5,0);
          for(const friend of members.slice(0,3))if(!friend.sleep)friend.p.x+=cam;
          positionCamera();
        }
        period=slow=0;
      }
    }
    if (elapsed>0 && ++period>5 && elapsed>.026) slow++;
    if (period>=35) {
      if (slow>15 && ratio>.66) ratio=Math.max(.65,ratio*.78);
      period=slow=0;
    }
    const width=Math.round(w*ratio), height=Math.round(h*ratio);
    if (canvas.width!==width || canvas.height!==height) renderer.setSize(width,height,false);
    return true;
  }
  function positionCamera() {
    const distance=frameTrail(camera,cam,depth,lift);
    scene.fog.near=distance+2;
    scene.fog.far=distance+58;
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
    // Cancel pending Bluetooth writes as soon as navigation starts.
    if(x!==cam && Math.abs(x-ridgeX)>=4)stopRidge();
    dirty=true;
    follow=false;
    velocity=0;
    aim=bounds(x);
    if(reduced.matches)cam=aim;
  }
  function invite(x){
    if(members[current].sleep || travelling())return;
    if(x===pond && !village.levels.fishing)return;
    if(Object.values(village.trips).some(t=>t.helper===cast[current].slot))return;
    members[current].walk(x===pond?pond+2.95:x-2.65,.55,'errand');
  }
  function regroup(next,counts,{index,returning,hatch}) {
    cancelReaction();
    const door=cottages[index];
    const order=next.map(m=>cast.findIndex(old=>key(old)===key(m)));
    // Rides use cast indices. Finish them before a cottage visit or hatch
    // can put another Furbling in the same slot.
    ridge.stop();
    stopRidge();
    // A snack already in flight must never feed a replacement in the same slot.
    cancelNavigation();
    food.reset();
    if (departure) departure.actor.visible=false;
    departure=null;
    if (door!==undefined) {
      // Jump straight to the cottage even if it was chosen in the backpack.
      focus(door);
      cam=aim;
      if (returning && !reduced.matches) {
        const i=cast.findIndex((m,i)=>m.slot!==undefined && !order.includes(i));
        const from=members[i].p;
        // An off-screen friend arrives at the foot of the hill. This walk
        // is purely visual: the friend already rests in the saved world.
        const start=Math.abs(from.x-door)<5 ? from : {x:door,d:0};
        const sim=playground(()=>{},Math.random,start);
        sim.walk(door,doorstep(door),'rest');
        departure={actor:actors[i],sim};
      }
    }
    actors.forEach(actor=>actor.visible=false);
    actors.splice(0,actors.length,...next.map(model));
    const arrival=hatch?eggX:undefined;
    // Walk the original visitor back from the machine, unless that friend
    // went home or is the hatchling already standing on the trail.
    if (hatch && visitor>=0) {
      visitor=order.indexOf(visitor);
      if (visitor===0) visitor=-1;
    }
    group.regroup(order,returning?undefined:door,reduced.matches,arrival);
    cast=next;
    syncSleep(counts);
    current=0;
    ({p,walk,greet,hold,launch}=members[0]);
    if (door===undefined) focus(p.x);
  }
  function syncSleep(counts) {
    dirty=true;
    homes.forEach((home,i)=>home.light(counts[i]));
    members.forEach((m,i)=>{
      const sleep=cast[i].pet?.sleep;
      if(m.sleep===sleep)return;
      const previous=m.sleep;
      m.sleep=sleep;
      if(sleep) {
        if(i===current){follow=false;cancelReaction();}
        const x=sleep.x===undefined?cottages[cast[i].home]:bounds(sleep.x);
        const d=sleep.x===undefined?doorstep(x):laneAt(x,sleep.d);
        m.settle(x,d);
        m.p.action='sleeping';
        m.since=m.p.time;
      } else if(previous) {
        const {x,d}=m.p;
        const inBed=previous.x===undefined;
        m.settle(x,inBed && reduced.matches?0:d);
        if(inBed && !reduced.matches)m.walk(x,0,'arrive');
      }
    });
  }
  function rouse() {
    if(members[current].sleep)wakeFriend(current);
  }
  let nextBuildFrame=Infinity;
  function placeSigns() {
    nextBuildFrame=Infinity;
    homes.forEach(({x,y,z,size,upgrade},i)=>{
      const roof=project(x,y+4.35*size,z);
      const sign=signs[i];
      const hidden=inRoom() || roof.x<0 || roof.x>w;
      if (sign.hidden!==hidden) sign.hidden=hidden;
      const build=updateCottage(i);
      upgrade(build,reduced.matches);
      if(room.busy)room.furnish(homes[i],build,reduced.matches);
      if(hidden)return;
      if(build.builder?.buildUntil)nextBuildFrame=last+100;
      const left=clamp(roof.x,80,w-80);
      // The sign's bottom follows the roof, keeping its full height below the controls.
      sign.style.transform=`translate(${Math.round(left)}px,max(${Math.round(roof.y-6)}px,calc(var(--sign-clearance) + 100%)))`;
    });
  }
  function frameReaction() {
    // A long pan can outlast the entire pose. Cut to an off-screen friend
    // before the first frame, keeping any existing walk or flight in follow.
    if (!follow) focus(p.x);
    if (Math.abs(feet().x-w/2)>w*.4) cam=aim=p.x;
  }
  function browse(x) {
    cancelNavigation();
    focus(x);
  }
  function visit(door,open,earlyPickup=false) {
    const x=door===pianoX?ridgeX:door;
    // The Egg Machine can be used without waking a sleeping visitor.
    if(door!==eggX)rouse();
    // The player can touch the rainbow and enter the Cleaning Station without
    // moving the camera far enough to change the current place.
    if(door!==ridgeX)stopRidge();
    cancelReaction();
    pickedUp=earlyPickup;
    focus(x);
    // Shortcuts can start anywhere in World. Cut to the destination
    // for long trips so the friend walks into view on the correct trail.
    if ((x===ridgeX || x===theatreX || x===libraryX || x===eggX || caps.includes(x)) && Math.abs(cam-x)>10) cam=x;
    if(door===eggX && members[current].sleep){
      visitor=-1;
      return open();
    }
    visitor=current;
    members[current].journey(door,false,reduced.matches,()=>{
      focus(x);
      open(pickedUp);
    });
  }
  function leave(door,next) {
    // A brief lift on the walk out counts for the linked trip to the Toilet.
    pickedUp=false;
    // A hatch already framed the newcomer. On a still trail the returning
    // visitor can't sidestep friends left at the machine by earlier hatches.
    if(door!==eggX || visitor===current)focus(door===pianoX?ridgeX:door);
    if(door===eggX && reduced.matches){
      group.arrive(visitor,door);
      next?.(pickedUp);
      return;
    }
    members[visitor].journey(door,true,reduced.matches,next && (()=>next(pickedUp)));
  }
  function visitMachine(star=false) {
    visit(eggX,()=>hatchery.open(star));
  }
  function action(id) {
    if (gesture || stopped || paused || profile.busy) return;
    if (id==='cancel') return members[current].cancelJourney();
    // The trail buttons return while the camera is still pulling back.
    if (inRoom() && !['left','right','find','next','inspect','toilet','cannon','eggs','bath','movies','library','piano'].includes(id)) return;
    // Travel and selection don't interrupt the last part of a bite. The
    // snack keeps its original recipient even when switching quickly.
    if (food.busy && !['left','right','next','find'].includes(id)) return;
    cancelReaction();
    dirty=true;
    if(!['left','right','find','next','call','eggs'].includes(id))rouse();
    if (id==='left'||id==='right') {
      const i=clamp(nearest(aim)+(id==='left'?-1:1),0,stops.length-1);
      browse(stops[i][0]);
      if(aim===pond)invite(pond);
    } else if (id==='next') {
      choose((current+1)%members.length);
      focus(p.x);
    } else if (id==='inspect') openFriend();
    else if (id==='find') {focus(p.x);follow=travelling();}
    else if (id==='call') {focus(cam);gather(cam,current);cue('call');}
    else if (id==='piano') visit(pianoX,openPiano);
    else if (id==='library') visit(libraryX,openLibrary);
    else if (id==='bath') {
      if(Math.abs(cam-bathX)<2)openBath();
      else browse(bathX);
    }
    else if (id==='movies') visit(theatreX,openMovies);
    else if (id==='toilet') {
      if(Math.abs(cam-toiletX)<2)visit(toiletX,openToilet);
      else browse(toiletX);
    }
    else if (id==='eggs') {
      if(Math.abs(cam-eggX)<2)visitMachine();
      else browse(eggX);
    }
    else if (id==='cannon') {
      if(Math.abs(cam-cannonX)<2)visit(cannonX,openCannon);
      else browse(cannonX);
    }
    else if (id==='hug') {frameReaction();greet();}
    else if (id==='apple' && canFeedApple()) {walk(tree+.82,.12,'apple');follow=true;}
    else if (id==='pond') {walk(pond,.14,'swim');follow=true;}
    else if (id==='bounce') {
      const near=Math.abs(p.x)<4?orchardCap:caps.reduce((a,b)=>Math.abs(a-p.x)<Math.abs(b-p.x)?a:b);
      walk(near,-.35,'spring');follow=true;
    } else if (id==='toss') {launch(p.x>bounds(Infinity)-8?-8:8,10);follow=true;cue('throw',current);}
  }
  function point(e) {
    const box=canvas.getBoundingClientRect();
    return {x:e.clientX-box.left,y:e.clientY-box.top,t:e.timeStamp};
  }
  function hit(q,sleepers=false) {
    let distance=Infinity,index=-1;
    for (const [i,{p}] of members.entries()) {
      const centre=actors[i].centre;
      const {sleep}=members[i];
      if(!centre || (sleepers ? sleep?.x===undefined : sleep || p.action==='sliding'))continue;
      const {x,y,z}=centre;
      const a=project(x,y-.82,z), b=project(x,y+.96,z);
      const r=Math.max(26,(a.y-b.y)*.54);
      const gap=Math.hypot(q.x-b.x,q.y-(a.y+b.y)/2);
      if (gap<r && gap<distance) {index=i;distance=gap;}
    }
    return index;
  }
  // Wait for the completed click or its synthetic touch click can also
  // hit a poster or a care button that was just revealed.
  let entrance,friendTap=false,placeTap,storyTap;
  canvas.addEventListener('click',e=>{
    if(storyTap){
      const open=storyTap;
      storyTap=null;
      if(!paused && !inRoom())open();
      return;
    }
    if(story.active && !paused){
      const choice=story.hit(point(e),project);
      if(choice!==-1)secrets.act(String(choice));
      return;
    }
    if (placeTap && !inRoom() && !paused) visits.tap(placeTap);
    placeTap=null;
    if (entrance) action(entrance);
    if (friendTap && !inRoom() && !paused) openFriend();
    entrance=null;
    friendTap=false;
  },{signal});
  function pointRay(q) {
    cursor.set(q.x/w*2-1,1-q.y/h*2);
    ray.setFromCamera(cursor,camera);
    return ray.ray;
  }
  function capAt(q,unit,drop=false) {
    // A player can place the pointer on the cap or lower the Furbling's
    // feet onto it while holding an ear above the mushroom.
    for(const x of caps) {
      const y=pathFloor(x,-.35)+.7,z=trail(x)-.35;
      const top=project(x,y,z);
      const high=drop?project(x,y+gripHeight,z).y:top.y;
      if(Math.hypot(q.x-top.x,q.y-clamp(q.y,high,top.y))<Math.max(26,.83*unit))return x;
    }
  }
  function tap(q) {
    const sleeper=hit(q,true);
    if(sleeper>=0) {
      choose(sleeper);
      return wakeFriend(sleeper);
    }
    pointRay(q);
    const flower=story.hit(q,project);
    if(flower>=0){storyTap=()=>secrets.flower(flower);return;}
    if (piano.hit(ray)) {entrance='piano';return;}
    if (stage.hit(ray)) {entrance='movies';return;}
    if (shelves.hit(ray.ray)) {entrance='library';return;}
    if (bath.hit(ray.ray)) {rouse();return openBath();}
    if (loo.hit(ray.ray)) return visit(toiletX,openToilet);
    if (machine.hit(ray)) return visitMachine();
    if (cannon.hit(ray.ray)) return visit(cannonX,openCannon);
    for (const [i,{x,y,z,size}] of homes.entries()) {
      const centre=project(x,y+1.8*size,z);
      const radius=Math.max(22,centre.y-project(x,y+4.05*size,z).y);
      if (Math.hypot(q.x-centre.x,(q.y-centre.y)*.89)<radius) return openBedroom(i);
      const {level}=updateCottage(i);
      if(level>=2 && Math.abs(q.x-centre.x)<1.12*radius &&
        q.y<centre.y+.85*radius && q.y>centre.y-(level===3?radius:.07*radius))return openBedroom(i);
    }
    const unit=scale();
    const apple=project(tree,pathFloor(tree,treeDepth)+3.05,trail(tree)+treeDepth+1.15);
    if (Math.hypot((q.x-apple.x)*.84,q.y-apple.y)<unit*2.64) return action('apple');
    const cap=capAt(q,unit);
    if(cap!==undefined){rouse();walk(cap,-.35,'spring');follow=true;return;}
    const landmark=places.target(ray.ray);
    if(landmark===millX){storyTap=()=>secrets.start('wind');return;}
    if(landmark!==undefined) return visit(landmark,()=>{
      places.activate(landmark,reduced.matches);
      cue('shine');
    });
    const target=places.groveTarget(ray.ray);
    if(target!==undefined){rouse();walk(target,-.35,'spring');follow=true;return;}

    if (members[current].sleep || ray.ray.direction.y>-.06) return;
    const {x,d,kind}=pickTrail(ray.ray,projected);
    walk(x,d,kind);
  }
  function pickup(q,unit) {
    let index=hit(q),side=1,closest=Infinity;
    // Ears can extend beyond the body hit area. Give the visible tip a
    // small touch target without enlarging the target for a food drop.
    for(const [i,actor] of actors.entries()) {
      if(!actor.centre || members[i].sleep || members[i].p.action==='sliding')continue;
      if(Math.abs(members[i].p.x-cam)>depth*.38*camera.aspect+5)continue;
      for(const sign of [-1,1]) {
        const tip=actor.earPoint(sign,projected).project(camera);
        const distance=Math.hypot(q.x-(1+tip.x)*w*.5,q.y-(1-tip.y)*h*.5);
        if((i===index || distance<Math.max(12,.35*unit)) && distance<closest){
          index=i;
          side=sign;
          closest=distance;
        }
      }
    }
    return {index,side};
  }
  // Keep the timer and the ring tied to the same uninterrupted hover.
  // Switching targets, releasing or pausing cancels the pending action.
  const dwellMs=1500;
  function hover(g,place,q){
    g.point=q;
    if(g.over?.id===place?.id && g.over?.extra===place?.extra && g.over?.rod===place?.rod)return;
    clearTimeout(g.dwell);
    if(g.over)visits.hover(null);
    g.over=place;
    g.since=null;
    if(!place || !visits.hover(cast[current],place))return;
    g.since=performance.now();
    visits.progress(q,0);
    g.dwell=setTimeout(()=>{
      if(gesture!==g || paused || stopped || g.over!==place)return;
      g.committed=true;
      launch(0,0);
      visits.arrive(place,cast[current]);
    },dwellMs);
  }
  function stripeAt(q,drop) {
    pointRay(q);
    return places.stripeAt(ray,drop);
  }
  function playStripe(g,stripe) {
    if(!stripe) {g.note=null;return;}
    if(!reduced.matches)places.sparkle(stripe.point);
    if(stripe.index===g.note)return;
    g.note=stripe.index;
    dirty=true;
    places.pulse(g.note);
    ridgeCue('stripe',g.note);
  }
  const partyHold=600;
  function startParty(g) {
    g.party=true;
    focus(ridgeX);
    places.activate(ridgeX,reduced.matches);
    ridge.dance(reduced.matches);
  }
  function press(e) {
    if (!e.isPrimary || e.button!==0 || paused || course.active || gesture || food.busy) return;
    if (inRoom()) {
      if(atPiano){
        pointRay(point(e));
        if(piano.hit(ray))e.preventDefault();
      }
      if(bather.busy && bath.grab(e.pointerId,pointRay(point(e)))){
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        dirty=true;
      }
      return;
    }
    cancelReaction();
    storyTap=null;
    entrance=null;
    friendTap=false;
    placeTap=null;
    e.currentTarget.setPointerCapture(e.pointerId);
    const q=point(e);
    browse(cam);
    pointRay(q);
    // A friend standing in front of a wide club must still be draggable.
    // Keep the rod, loose supplies and wrapped gifts easy to tap.
    const spot=rod.hit(ray)?{rod:true}:destinations.hit(ray);
    const unit=scale();
    const foreground=spot && (spot.gift || !Object.hasOwn(village.levels,spot.id));
    const {index:target,side}=foreground?{index:-1}:pickup(q,unit);
    const place=target===-1?spot:null;
    if (!place) visits.dismiss();
    if (target!==-1) choose(target);
    const snack=!place && target<0?food.pick(q,unit):null;
    const g=gesture={id:e.pointerId,q,cam,place,pick:target!==-1,side,snack,unit,
      pan:panScale(w,unit),touchWidth:e.pointerType==='touch'?w:0,samples:[q]};
    if(place || g.pick || snack)return;
    const stripe=stripeAt(q);
    if(!stripe && !places.starAt(ray.ray))return;
    cue('rainbow');
    if(stripe) {
      g.playing=true;
      playStripe(g,stripe);
    } else {
      g.star=true;
      g.timer=setTimeout(()=>startParty(g),partyHold);
    }
  }
  function move(e) {
    const q=point(e),g=gesture;
    if (inRoom()) {
      if(bather.busy && bath.move(e.pointerId,pointRay(q)))dirty=true;
      return;
    }
    if (!g) {look=clamp((q.x-feet().x)/160,-1,1);return;}
    if (g.id!==e.pointerId || g.committed || g.party) return;
    if(g.playing) {
      // Sample between pointer events so even a quick sweep plays every stripe.
      const prev=g.samples[0];
      const steps=Math.min(96,Math.ceil(Math.hypot(q.x-prev.x,q.y-prev.y)/3));
      for(let i=1;i<=steps;i++)playStripe(g,stripeAt({
        x:prev.x+(q.x-prev.x)*i/steps,y:prev.y+(q.y-prev.y)*i/steps
      }));
      g.samples[0]=q;
      return;
    }
    const dx=q.x-g.q.x,dy=q.y-g.q.y;
    g.samples.push(q);
    while(g.samples.length>2 && q.t-g.samples[1].t>85)g.samples.shift();
    if (!g.drag && Math.hypot(dx,dy)<(g.star?14:7)) return;
    if(g.star) {clearTimeout(g.timer);g.star=false;}
    if(!g.drag)visits.dismiss();
    if(!g.drag && g.snack) food.begin(g.snack);
    if(!g.drag && g.pick)cue('lift',current);
    g.drag=true;
    if(g.snack) return food.aim(q,hit(q),pointRay(q),g.unit);
    if (g.pick) {
      // Intersect the finger ray with the bend of the path at the
      // friend's depth. The point on the ray is the ear, above the feet.
      const line=pointRay(q);
      hover(g,rod.near(ray)?{id:'fishing',rod:true}:destinations.hit(ray),q);
      let x=p.x;
      for(let i=0;i<5;i++){
        const z=trail(x)+p.d;
        line.at((z-line.origin.z)/line.direction.z,projected);
        x=bounds(projected.x);
      }
      // Average the last few samples by time, not by event count. Touch
      // sampling rates vary, and a pause must not dilute a new sweep.
      let from=g.samples.at(-2);
      for(let i=g.samples.length-3;i>=0 && q.t-g.samples[i].t<=55;i--)from=g.samples[i];
      const speed=(q.x-from.x)*1000/(g.unit*clamp(q.t-from.t,8,85));
      hold(x,projected.y-gripHeight,g.side,speed);
    } else cam=aim=bounds(g.cam-panDistance(dx,g.pan,g.touchWidth));
  }
  function release(e) {
    if(bather.busy && bath.release(e.pointerId,e.type==='pointerup'?pointRay(point(e)):null)){
      dirty=true;
      return;
    }
    const g=gesture;
    if (!g || g.id!==e.pointerId) return;
    clearTimeout(g.timer);
    if(g.playing && e.type==='pointerup')move(e);
    // Slow frames can queue the release ahead of the hold timer.
    if(g.star && !g.party && e.type==='pointerup' && e.timeStamp-g.q.t>=partyHold)startParty(g);
    gesture=null;
    dirty=true;
    if(g.committed || g.playing || g.party)return;
    if(g.over)hover(g,null);
    if (e.type!=='pointerup') {
      if (g.snack) food.reset();
      if (g.pick && g.drag) launch(0,0);
      return;
    }
    const q=point(e);
    if (!g.drag) {
      if(g.place){placeTap=g.place;return;}
      if(g.snack)return action('apple');
      if (g.pick) friendTap=true;
      else tap(q);
      return;
    }
    if(g.snack || g.pick) {
      pointRay(q);
      const drop=destinations.hit(ray);
      if(g.snack && drop?.id==='tree' && !drop.extra){
        food.reset();
        visits.tap(drop);
        return;
      }
      if(g.pick && drop){
        launch(0,0);
        visits.offerTrip(drop,cast[current]);
        return;
      }
    }
    if(g.snack) {
      const index=hit(q);
      if(index>=0 && !canFeedApple())return food.reset();
      food.aim(q,index,pointRay(q),g.unit);
      if(food.release())choose(index);
      return;
    }
    const a=q.t-g.samples.at(-1).t>108?q:g.samples[0];
    const interval=Math.max(45,q.t-a.t)*(g.pick?g.unit:g.pan)/1000;
    const vx=(q.x-a.x)/interval,vy=(a.y-q.y)/interval;
    if (g.pick) {
      const stripe=stripeAt(q,true);
      if(stripe) {
        focus(ridgeX);
        places.pulse(stripe.index);
        ridge.slide(current,stripe.side,reduced.matches);
        return;
      }
      const cap=places.groveTarget(ray.ray)??capAt(q,g.unit,true);
      if(cap!==undefined) {
        members[current].bounce(cap);
        follow=true;
        return;
      }
      if(Math.hypot(vx,vy)>=1)cue('throw',current);
      launch(vx,Math.hypot(vx,vy)<1?0:Math.max(3.7,vy+4));
      follow=true;
    } else if (!reduced.matches) velocity=clamp(-vx,-19,19);
  }
  window.addEventListener('blur',()=>{
    if(gesture)release({pointerId:gesture.id});
  },{signal});
  canvas.addEventListener('pointerdown',press,{signal});
  canvas.addEventListener('pointermove',move,{signal});
  for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,release,{signal});
  canvas.addEventListener('wheel',e=>{
    if (e.ctrlKey || gesture || inRoom() || course.active) return;
    e.preventDefault();
    visits.dismiss();
    browse(aim+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)/panScale(w,scale()));
  },{passive:false,signal});
  function drawEffects(dt) {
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
  const anchors=[];
  function render(now) {
    if(stopped || paused) return;
    const elapsed=last?(now-last)/1000:0;
    last=now;
    // The first animation timestamp can predate the synchronous opening
    // render. A negative step would start a camera zoom with no target.
    const dt=clamp(elapsed,0,.1);
    frame=requestAnimationFrame(render);
    // Indoor activities pause the trail, but a sibling can still get to bed.
    if(inRoom() || course.active) {
      for(const m of members) {
        if(!m.headingHome)continue;
        for(let left=dt;left>0 && m.headingHome;left-=1/120)m.step(Math.min(left,1/120),reduced.matches);
      }
    }
    if(story.active){
      if(reduced.matches && !dirty)return;
      if(!prepareFrame(elapsed))return;
      dirty=false;
      story.draw(camera,dt,reduced.matches,h);
      animate(reduced.matches?0:now/1000,camera.position.x,dt,0,reduced.matches);
      renderer.render(scene,camera);
      return;
    }
    if(course.active){
      if(!prepareFrame(elapsed))return;
      const state=visits.games.update(Math.min(elapsed,.15));
      course.draw(camera,depth,state,reduced.matches);
      renderer.render(scene,camera);
      return;
    }
    if(gesture?.since!=null && !gesture.committed){
      visits.progress(gesture.point,clamp((now-gesture.since)/dwellMs,0,1));
    }
    if (reading && !dirty) return;
    // Reduced motion leaves the audience still. Let the native video play
    // without repainting the entire theatre behind each frame.
    if (reduced.matches && now<nextBuildFrame && !dirty && !reaction && !places.glowing() && !ridge.party && !cannon.moving && !loo.moving && (inRoom() ||
        (!gesture && !follow && lift<.001 && !food.busy && members.every(({p})=>
          (p.action==='idle' || p.action==='sleeping') && !p.delighted && p.squash<.001)))) return;
    if (!prepareFrame(elapsed)) return;
    dirty=false;
    if (reaction && (reaction.age+=dt)>=reaction.duration) reaction=null;
    const atRidge=!inRoom() && Math.abs(aim-ridgeX)<4 &&
      (Math.abs(cam-ridgeX)<4 || ridge.party || ridge.riding);
    ridge.step(dt,atRidge,reduced.matches,gesture || reaction || food.busy || travelling());
    // Substeps keep collisions stable when a frame runs late.
    const busy=!!(reaction || gesture?.drag || food.busy || travelling() || visits.target || visits.fishing.active);
    for(let left=dt;left>0 && !inRoom();left-=1/120)step(Math.min(left,1/120),reduced.matches,busy,cast,village);
    if(inRoom() || reduced.matches || busy)group.separate();
    const shared=playPair(group.pair,members,cast);
    if (follow) {
      velocity=0;
      aim=followAim(aim,p.x,w/scale(),members[current].destination);
      if (p.action==='idle'||p.action==='eating') follow=false;
    } else if (Math.abs(velocity)>.01) {
      aim=bounds(aim+velocity*dt);
      velocity*=Math.exp(-dt*5.6);
    }
    // Guided travel has a fixed destination. Keep its pace in real time
    // even when the physics steps are capped on a slow device.
    const panTime=visits.target || visits.fishing.active?elapsed:dt;
    const max=panTime*24;
    cam+=reduced.matches?aim-cam:clamp((aim-cam)*(1-Math.exp(-panTime*11)),-max,max);
    const airborne=follow && p.action==='flying';
    const rise=airborne?clamp((p.y-level(p.x)-2)*.29,0,1.05):0;
    lift+=(rise-lift)*(1-Math.exp(-dt*8));
    const target=cameraDepth(camera.aspect,view);
    depth+=(target-depth)*(reduced.matches?1:1-Math.exp(-dt*8));
    positionCamera();
    const walking=travelling();
    if(walking!==wasTravelling){
      wasTravelling=walking;
      travelChanged(walking);
    }
    const stop=nearest(cam);
    if (stop!==previousStop) { previousStop=stop;locationChanged(stops[stop][1],stop,stops.length); }
    profile.update(camera,p,dt,reduced.matches,w,h);
    const night=stage.update(camera,dt,reading || reduced.matches);
    if (reading) {
      for (const actor of actors) actor.visible=false;
      placeThoughts([],w,h,cast);
      shelves.read(camera);
      renderer.render(scene,camera);
      return;
    }
    const counter=cannon.update(camera,dt,reduced.matches,night>.5);
    const zoom=bather.update(camera,dt,reduced.matches);
    bath.update(camera,dt,reduced.matches,night>.5 || counter>.46,zoom);
    loo.update(camera,dt,reduced.matches,night>.5 || counter>.46 || zoom>0);
    destinations.frame(dt,reduced.matches);
    rod.frame(elapsed,reduced.matches);
    if(visits.anchor)visits.position(destinations.anchor(visits.anchor,project),w,h);
    machine.update(camera,dt,reduced.matches);
    placeSigns();
    scene.fog.near+=night*48;
    scene.fog.far+=night*48;
    animate(reduced.matches?0:members[0].p.time,cam,reduced.matches?1:dt,night,reduced.matches);
    look*=Math.exp(-dt*1.25);
    food.draw(dt,reduced.matches);
    if (atPiano) {
      const zoom=piano.update(camera,dt,reduced.matches);
      actors.forEach((actor,i)=>{actor.visible=i===visitor;});
      actors[visitor].pose(seatPose(members[visitor].p,piano.seat,zoom,1.64),reduced.matches,0,false);
    }
    else if (night) stage.audience(reduced.matches,visitor,members[visitor].p,night);
    else if(machine.busy) {
      actors.forEach((actor,i)=>{actor.visible=i===current && machine.revealing;});
      if(machine.revealing)actors[current].pose(machine.seat,reduced.matches,0,false);
    }
    else if(counter) {
      actors.forEach((actor,i)=>{actor.visible=i===visitor;});
      actors[visitor].pose(seatPose(members[visitor].p,cannon.seat,counter,.86),reduced.matches,0,false);
    }
    else for (let i=0;i<members.length;i++) {
      if(members[i].sleep)continue;
      if(profile.visible && i===current){
        actors[i].visible=true;
        actors[i].pose(profile.pose,reduced.matches,0,false);
        continue;
      }
      if(i===bather.index){
        actors[i].visible=true;
        actors[i].pose(bather.pose,reduced.matches,0,false);
        continue;
      }
      const {p}=members[i];
      const visible=Math.abs(p.x-cam)<depth*.38*camera.aspect+5;
      actors[i].visible=visible;
      if (visible) {
        if (loo.busy && i===visitor) {
          actors[i].pose(loo.perch(p),reduced.matches,0,false);
          continue;
        }
        const interest=i===current && look?look:Math.sin(p.time*1.16)*.55;
        const pose=ridge.pose(p,i,reduced.matches);
        if(pose.action==='sliding' && !reduced.matches)
          places.sparkle(projected.set(pose.x,pose.y+.23,trail(pose.x)+pose.d));
        actors[i].pose(pose,reduced.matches,p.look || reduced.matches?0:interest,i===current,
          i===current?reaction:null,inRoom()?null:members[i],shared?.poses[i]);
      }
    }
    // A sleeping resident keeps their slot but never joins a group activity.
    members.forEach((m,i)=>{
      if(!m.sleep)return;
      const {p}=m;
      const outside=m.sleep.x!==undefined && !inRoom();
      actors[i].visible=outside;
      if(!outside)return;
      const t=reduced.matches?1:clamp((p.time-m.since)*2,0,1);
      const drop=t*t*(3-2*t);
      actors[i].pose({...p,roll:-1.26*drop,y:p.y-.17*drop,squash:.13*Math.sin(t*Math.PI)},reduced.matches,0,false);
    });
    if (departure) {
      const {actor,sim}=departure;
      for (let left=dt;left>0;left-=1/120) sim.step(Math.min(left,1/120),true);
      if (reduced.matches || inRoom() || !sim.destination) {
        actor.visible=false;
        departure=null;
      } else {
        actor.visible=true;
        actor.pose(sim.p,false,0,false);
      }
    }
    places.drawRidge(dt,ridge.party,gesture?.star && !gesture.party,reduced.matches);
    sparkles(p,dt,reduced.matches || inRoom());
    drawEffects(dt);
    if(room.busy) {
      room.update(camera,actors,cast,dt,reduced.matches);
      // The sky sphere tracks the outdoor camera and can cross distant bedrooms.
      if(room.inside)outdoors.visible=false;
      canvas.parentElement.classList.toggle('insideBedroom',room.inside);
    }
    const indoors=inRoom();
    if (indoors) fx.visible=false;
    // Anchor above the antenna in screen pixels, clear of ears and dragged fruit.
    anchors.length=members.length;
    for (const [i,{p,sleep}] of members.entries()) {
      const show=!indoors && !p.offer && (p.action==='idle' || p.action==='walking' || sleep?.x!==undefined);
      const centre=show && actors[i].centre;
      const point=centre && project(centre.x,sleep?p.y+1.5:centre.y+1.23,centre.z);
      anchors[i]=point && point.x>=0 && point.x<=w && point.y>=0 && point.y<=h ? point : null;
    }
    placeThoughts(anchors,w,h,cast,shared?.speech,group.pair);
    renderer.render(scene,camera);
  }
  const observer=new ResizeObserver(()=>{dirty=sizeDirty=true;});
  observer.observe(canvas);
  // Resume a hatch at the machine until the player starts construction.
  const until=cast[0].pet?.buildUntil;
  const resumeHatch=(until===0 || until>Date.now()) && !cast[0].pet.sleep;
  if(!startAtLibrary && !startAtPiano && resumeHatch){
    cam=aim=until===0?eggX:cottages[cast[0].home];
    members[0].settle(cam,.55);
  }
  syncSleep(counts);
  // Queue shader compilation for the whole trail while World is loading.
  // Otherwise the first pan past each new material can stall on WebGL linking.
  renderer.compile(scene,camera);
  // Paint immediately, then start timing on the first animation frame.
  // Its timestamp can precede performance.now() during a slow startup.
  render(0);
  return {action,regroup,
    story(next){
      dirty=true;
      const stop=story.set(next,reduced.matches);
      if(!next){
        positionCamera();
        return;
      }
      cancelReaction();
      visits.dismiss();
      browse(stop);
      cam=aim;
      group.separate();
      playPair(null);
      fx.visible=false;
      for(const actor of actors)actor.visible=false;
    },
    canJoin(i){return !members[i].sleep && !members[i].headingHome;},
    playTogether(kind,buddy){
      if(gesture || inRoom() || travelling() || food.busy || members[current].headingHome)return false;
      cancelReaction();
      focus(cam);
      group.play(kind,current,buddy,cam,reduced.matches);
      return true;
    },
    select(i){choose(i);focus(p.x);},
    syncSleep,
    repaint(){dirty=true;},
    asleep(i){return !!members[i].sleep;},
    get free(){return !gesture && !food.busy && !inRoom() && !travelling();},
    spot(i){
      if(members[i].headingHome)return;
      const {x,d,action,wet}=members[i].p;
      if(!wet && ['idle','walking'].includes(action))return {x,d};
    },
    bedroom(index,beds){
      dirty=true;
      if(!beds) {
        room.leave();
        canvas.parentElement.classList.remove('insideBedroom');
        return;
      }
      cancelReaction();
      browse(cottages[index]);
      room.enter(homes[index],beds,reduced.matches);
    },
    showCottage(i,bring){
      cancelReaction();
      browse(cottages[i]);
      cam=aim;
      if(bring && !members[current].sleep && !food.busy){
        group.separate();
        group.arrive(current,cam);
      }
    },
    walkToCottage(i,done,automatic=false){
      const x=cottages[i];
      cancelReaction();
      rouse();
      food.reset();
      focus(x);
      if(!done)walk(x,doorstep(x),'visit');
      else if(reduced.matches){members[current].settle(x,doorstep(x));done();}
      else {
        // Keep the climb visible even from the opposite end of World.
        if(Math.abs(p.x-x)>12)members[current].settle(x+Math.sign(p.x-x)*10,.4);
        focus(p.x);
        cam=aim;
        follow=true;
        const walker=members[current];
        walk(x,doorstep(x),'bed',()=>{
          if(walker===members[current] && follow && !inRoom())focus(x);
          done();
        },automatic);
      }
      cue('call');
    },
    leaveCottage(index,i){
      const member=members[i];
      if(!member.sleep) {
        const x=cottages[index];
        if(reduced.matches)member.settle(x,0);
        else member.walk(x,0,'arrive');
      }
    },
    visitClub(id){browse(clubSites[id]);},
    invite(id){invite(clubSites[id]);},
    player(){return cast[current];},
    game(id,player){
      cancelReaction();
      const i=cast.indexOf(player);
      focus(clubSites[id]);
      cam=aim;
      if(!Object.values(village.trips).some(t=>t.helper===player.slot)){
        members[i].walk(cam-2.65,.55,'errand');
      }
      for(const actor of actors)actor.visible=false;
      group.separate();
      playPair(null);
      course.start(id,actors[i]);
    },
    gamePoint(q){return course.point(q,w,h);},
    endGame(){course.stop();positionCamera();dirty=true;},
    cast(slot,guest){
      cancelReaction();
      focus(pond);
      const i=guest?cast.indexOf(guest):cast.findIndex(friend=>friend.slot===slot);
      if(i>=0)members[i].walk(pond+2.95,.33,'errand');
    },
    rod(...args){rod.set(...args);dirty=true;},
    dispatch(id,slot,restored=false){
      const i=cast.findIndex(friend=>friend.slot===slot);
      if(i<0 || members[i].sleep)return;
      members[i].help(id,village.trips[id].item,restored || reduced.matches);
      dirty=true;
    },
    pickFruit(){
      if(!reduced.matches){
        impact(tree);
        food.harvest(destinations.basket);
      }
    },
    ready(id,value){
      if(value)for(const m of members)m.finishTrip(id,reduced.matches);
      destinations.ready(id,value);
      dirty=true;
    },
    rebuild(id){
      destinations.update(id,!reduced.matches);
      if(id==='fishing')rod.set('');
      dirty=true;
    },
    // A brief expression overlays the selected friend's movement without
    // replacing a walk, cancelling a bite or changing the flight path.
    react(part) {
      // Bluetooth reports a hold later, even if the pull began in Help
      // or with another friend. Only extend a pull accepted on this trail.
      if (part==='heldTail' && !tailPending) return false;
      if (part==='tail' || part==='heldTail') tailPending=false;
      if (gesture || stopped || paused || inRoom() || travelling() || food.busy) return false;
      if (part==='tail') tailPending=true;
      frameReaction();
      members[current].stopRoutine();
      members[current].due=Math.max(2,members[current].due);
      reaction={part,age:0,duration:part==='rock'||part==='heldTail'?1.8:1.2};
      return true;
    },
    visit(place,index,earlyPickup) {
      if (gesture) release({pointerId:gesture.id});
      food.reset();
      choose(index);
      if(place==='bounce') {
        const cap=pondSpring(p.x);
        visit(cap,()=>{
          walk(cap,-.35,'spring');
          follow=true;
        });
      } else if(place==='bath'){focus(bathX);rouse();openBath();}
      else if(place==='machine' || place==='starEgg')visitMachine(place==='starEgg');
      else if(place==='cannon')visit(cannonX,openCannon);
      else if(place==='toilet')visit(toiletX,openToilet,earlyPickup);
    },
    // A pickup can be a short pulse on the way up the hill.
    pickupOnWalk(){pickedUp=true;},
    get travelling(){return travelling();},
    redraw(){dirty=true;},
    setView(next){view=next;dirty=true;},
    inspect(button){
      focus(cam);
      if(button)members[current].stopRoutine();
      profile.inspect(button,reduced.matches);
      if(!button && reduced.matches)positionCamera();
    },
    pet(kind){profile.react(kind);dirty=true;},
    nextBather(){choose((current+1)%members.length);rouse();},
    visitBath(open){
      // Keep even the last friend in a full group in shot on narrow screens.
      browse(open?bathX:bather.landingX);
      bath.set('');
      bather.select(open?current:-1);
    },
    bath(phase,water,setting){
      dirty=true;
      bath.set(phase,water,setting,cast[current].pet?.clean);
    },
    bathExtra(kind,level){dirty=true;bath.extra(kind,level);},
    eggs(phase,data,next){
      dirty=true;
      if(!phase && visitor>=0)leave(eggX,next);
      machine.set(phase,data);
      if(!phase && visitor<0)next?.();
    },
    turn(angle){machine.drag(angle);dirty=true;},
    toilet(phase,item,next){
      dirty=true;
      if(!phase)leave(toiletX,next);
      loo.set(phase,item);
    },
    cannon(phase,item,taste,action,next){
      dirty=true;
      if(!phase)leave(cannonX,next);
      cannon.set(phase,item,taste,action);
    },
    counterDrag(value){cannon.drag(value);dirty=true;},
    piano(value){
      atPiano=value;
      dirty=true;
      piano.reset();
      if (!value && !members[visitor].sleep) leave(pianoX);
    },
    pianoNote(i){piano.strike(i);dirty=true;},
    library(value){
      if (gesture) release({pointerId:gesture.id});
      reading=value;
      dirty=true;
      if (!value && !members[visitor].sleep) leave(libraryX);
      last=0;
    },
    movies(value){
      if (gesture) release({pointerId:gesture.id});
      food.reset();
      if(!value)leave(theatreX);
      stage.setOpen(value);
    },
    playing(value){stage.play(value);},
    pause(value){
      if (paused===value || stopped) return;
      paused=value;
      if (paused) {
        cancelReaction();
        bath.cancel();
        cancelAnimationFrame(frame);
        if (gesture) release({pointerId:gesture.id});
      } else { dirty=true; last=0; frame=requestAnimationFrame(render); }
    },
    stop(){
      stopped=true;
      clearTimeout(gesture?.dwell);
      clearTimeout(gesture?.timer);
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
