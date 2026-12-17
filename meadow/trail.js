import {pond, water, dock, hut, dockTurns, onDock, shore, swimDepth} from './lake.js';
export {pond, water, shore};

// Metres along the meadow, vertical height and depth relative to the path.
// Rendering, picking and the fixed-step simulation share these surfaces.
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
// The trail turns into the valley and comes back over a series of brows.
// Compact, smooth hills let the pond, jetty and play areas keep their grade.
function fold(x,centre,radius) {
  const t=(x-centre)/radius;
  return Math.abs(t)>=1?0:(1-t*t)**2;
}
const extraTrail=30, extraLake=32;
const smooth=t=>t*t*(3-2*t);
// Absorb the extra length over the flat boardwalk. Keep each stop on the
// far shore on its own part of the hills and camera curve.
export const millX=-47-extraTrail, theatreX=-24-extraTrail, groveX=17.5, toiletX=49+extraLake;
export const routeX=x=>x-extraLake*smooth(clamp((x-dock.left)/(toiletX-dock.left),0,1));
function crossing(x){
  return smooth(clamp(Math.min((x-dock.left)/10.5+1,(dock.right-x)/8.4+1),0,1));
}
export const trail=x=>{
  if(x>=dock.left && x<=dock.right)return dock.z;
  const u=routeX(x);
  const bend=u+extraTrail*clamp((-x-6)/(12+extraTrail),0,1);
  const turns=-2.1*fold(x,-83,7)+2.8*fold(x,-68,9)-3.1*fold(x,-43,9)+3.7*fold(x,-24,10)
    -1.36*fold(x,12.5,7)+1.08*fold(x,22.5,9)-3.1*fold(x,65,10)
    +3.4*fold(u,65,10)-2.28*fold(u,80,8);
  const z=3.08*Math.sin(Math.PI*bend/20)+.82*Math.sin(.39*bend)+turns;
  return z+(dock.z-z)*crossing(x);
};
// Leave a gentle grade through the spring mushrooms. The bend towards
// the camera already lowers the middle of the clearing on screen.
const grade=x=>.36*Math.sin(x*.25)+.16*Math.cos(x*.53)
  +1.64*fold(x,-86,9)-.61*fold(x,-73,6)+1.4*fold(x,-62,10)-.63*fold(x,-47,7)+1.25*fold(x,-38,9)-.75*fold(x,-22,7)
  +.56*fold(x,-10.8,6)+.5*fold(x,14,7)-.1*fold(x,20,7)+.3*fold(x,28,7)
  +.42*fold(x,56,9)-.29*fold(x,66,8)+.81*fold(x,79,8.5);
export const level=x=>{
  if(x>=dock.left && x<=dock.right)return dock.y;
  const h=grade(routeX(x))+.83*fold(x,64,10)-.23*fold(x,74,7);
  return h+(dock.y-h)*crossing(x);
};
export const cannonX=toiletX+19, eggX=cannonX+8.5, bathX=cannonX+22, ridgeX=bathX+20;
export const millZ=trail(millX)-14.6, theatreZ=-6.46, theatreBase=.13;
export const cannonZ=trail(cannonX)-6.7, eggZ=trail(eggX)-15.4;
export const pianoX=ridgeX-9.05, pianoZ=trail(pianoX)-7.35, pianoYaw=.62;
export const ridgeZ=trail(ridgeX)-8.1;
export const bathZ=trail(bathX)-10.6, bathBase=1.24;
export const libraryX=theatreX/2-.95, libraryZ=-9.2, libraryBase=.31;
export const toiletZ=-16, toiletBase=1.65;
export const toiletPath=d=>toiletX+1.8*Math.sin(2*Math.PI*d/(toiletZ-trail(toiletX)));
export const tree=-3.45, treeDepth=-4.3;
// Keep the supplies in reach of a drag from the trail. The club platforms
// sit higher up, clear of the jetty and the neighbouring cottage gardens.
const sites={
  fishing:{x:hut.x,depth:dock.z-hut.z,front:hut.front},
  flying:{x:-38,depth:14.5,front:1.6,bend:-2.28},
  diving:{x:54.4,depth:7.55,front:2.1},
  dance:{x:toiletX+9.3,depth:8.4,front:2.1,bend:.89},
  tree:{x:tree-2,depth:5.7,front:.3},
  bloom:{x:8.95,depth:5.6,front:.3},
  gems:{x:-14.15,depth:4.4,front:.3}
};
export const clubDepth=id=>sites[id].depth;
export const clubSites=Object.fromEntries(Object.entries(sites).map(([id,{x}])=>[id,x]));
export const gripHeight=2.03;
// Nest family order. Stagger the houses on the hillside and bend each
// garden path around the trees, supply baskets and other buildings below.
const gardens=[
  {x:2.6,end:-8.5,bend:.79,height:.72}, {x:-11,end:-17.5,bend:1.51,height:4.56},
  {x:25.7,end:-8.8,bend:-.69,height:1.3}, {x:millX+8,end:-8.7,bend:.78,height:.78},
  {x:cannonX-5.9,end:-13.6,bend:1.28,height:2.47}, {x:bathX-6.5,end:-8.4,bend:.76,height:.83},
  {x:11.4,end:-14.7,bend:1.15,height:3.13}, {x:bathX+5.8,end:-14.8,bend:1.42,height:3.66}
];
export const cottages=gardens.map(g=>g.x);
const gardenAt=new Map(gardens.map(g=>[g.x,g]));
export const doorstep=x=>gardenAt.get(x).end;
export function spur(x,d) {
  const {bend,end}=gardenAt.get(x);
  return x+bend*Math.sin(2*Math.PI*clamp(d/end,0,1));
}

// Depth is measured from the trail under each step, even on a bend.
// Painting, planting and walks all use the same centre line. Stop at
// the front edge of the steps or pad, leaving room for a turn.
function approach(x,z,width,bend=0,front=x) {
  const end=z-trail(front);
  return {x,end,width,centre(d){
    const t=clamp(d/end,0,1);
    // Let the longer paths swing back on themselves as they climb.
    const turn=end< -9?.47*Math.sin(2*Math.PI*t):0;
    return x+(front-x)*t+(Math.sin(Math.PI*t)+turn)*bend;
  }};
}
export const paths=[
  approach(millX,millZ+3.44,1.06,-1.97),
  approach(theatreX,theatreZ+3.18,1.61,1.24),
  approach(libraryX,libraryZ+1.7,1.18,2.33),
  approach(groveX,trail(groveX)-5.8,1,.46),
  {x:toiletX,end:-14,width:1.57,centre:toiletPath},
  approach(cannonX,cannonZ+3.05,1.18,-.45,cannonX-1.52),
  approach(eggX,eggZ+4.09,1.11,2.32),
  approach(bathX,bathZ+3.85,1.52),
  approach(pianoX,pianoZ+2.25*Math.cos(pianoYaw),1.25,.13,pianoX+2.25*Math.sin(pianoYaw)),
  approach(ridgeX,ridgeZ+1.92,1.23,.83),
  ...gardens.map(({x,end})=>({x,end,width:.78,centre:d=>spur(x,d)})),
  ...Object.values(sites).map(({x,depth,front,bend})=>approach(x,trail(x)-depth+front,.94,bend))
];

function entrance(x) {
  if (chain.has(x)) return [[x-1.5,.5]];
  const {centre,end}=paths.find(path=>path.x===x);
  const count=Math.ceil(-end/1.25);
  return Array.from({length:count},(_,i)=>{
    const d=end*(i+1)/count;
    return [centre(d),d];
  });
}

// Each shelf is level under the footprint, then eases into the hillside.
// The footprint also determines the patch of shade and planting around it.
export const plots=[
  // centre x, z, elevation, half-width, half-depth
  [millX,millZ,3.48,2.66,3.08],
  [theatreX,theatreZ,theatreBase,7.22,3.22],
  [libraryX,libraryZ-1.85,libraryBase,4.48,3.39],
  [toiletX,toiletZ,toiletBase,5.5,5.5],
  [cannonX,cannonZ,-.26,3.94,2.59],
  [eggX,eggZ+.82,3.15,3.32,2.99],
  [bathX,bathZ,bathBase,3.85,3.85],
  // Keep the playable arch at its original height from the neighbouring bath.
  [ridgeX,ridgeZ,1.34,5.5,1.53],
  [clubSites.flying,trail(clubSites.flying)-sites.flying.depth,3.41,2.55,1.82],
  [clubSites.dance,trail(clubSites.dance)-sites.dance.depth,1.78,2.42,2.13],
  [clubSites.diving,trail(clubSites.diving)-sites.diving.depth,.36,2.42,1.88]
];
// The mesh samples many depths at each x. The renderer can supply the
// same column values once, while picking and walks use the defaults.
export const terrain=(x,z,depth=z-trail(x),elevation=level(x))=>{
  let h=elevation+.027*depth;
  // Start the near bank beyond the walkable lane. Fade out the height
  // of the trail here so the foreground does not repeat every dip.
  if(depth>=-2) {
    if(depth>4.6){
      const rim=smooth(clamp((depth-4.6)/4.6,0,1));
      h+=rim*(.57+.42*Math.sin(x*.36+z*.37)+.23*Math.cos(x*.62)-.74*elevation);
    }
    return shoreline(x,z,h);
  }
  // An open valley behind the playable slopes leaves room for a more
  // distant ridge. Offset the crests so the two silhouettes cross.
  const bank=smooth(clamp((-depth-2)/12,0,1));
  const dip=smooth(clamp((-depth-13)/11,0,1));
  const u=routeX(x);
  const crest=2.13+1.54*Math.sin(u*.32+z*.22)+.78*Math.sin(u*.62-z*.24);
  h+=bank*(crest+.73)-dip*(crest+2.8);
  // A second range runs transversely across the valley. Its shoulders
  // rise out of the dip and fall away again below the mountains.
  if(depth< -15) {
    const line=z+28-2*Math.sin(x*.18);
    h+=smooth(clamp((-depth-15)/8,0,1))*fold(line,0,12)*(5.8+1.36*Math.sin(x*.32)+.9*Math.cos(x*.51));
  }
  for(const {x:centre,end,height} of gardens){
    const dx=Math.abs(x-centre);
    if(dx>=5.6)continue;
    const dz=z-trail(centre)-end+1;
    const reach=height>3?11:6;
    const garden=smooth(clamp((5.6-dx)/4,0,1))*smooth(clamp((reach-Math.abs(dz))/(reach-2),0,1));
    h+=(height-.18*dz-h)*garden;
  }
  for(const [cx,cz,base,w,r] of plots){
    const dx=Math.abs(x-cx)-w;
    const slope=base>3?8:3.6;
    if(dx>=slope)continue;
    const dz=Math.abs(z-cz)-r;
    if(dz>=slope)continue;
    const edge=Math.hypot(Math.max(0,dx),Math.max(0,dz));
    const weight=clamp(1-edge/slope,0,1)*clamp((-depth-2)/2,0,1);
    h+=(base-h)*smooth(weight);
  }
  // The Toilet path runs across two banks. Give it a continuous, gentle
  // grade so its flagstones sit level across the width of the climb.
  if(Math.abs(x-toiletX)<6.2 && depth> -16){
    const verge=clamp((4.4-Math.abs(x-toiletPath(depth)))/2.95,0,1);
    const grade=smooth(clamp((-z-.2)/10.3,0,1));
    h+=(toiletBase*grade-h)*smooth(verge)*smooth(clamp((-depth-2)/2,0,1));
  }
  // Level the hillside under the angled keyboard, clear of the trail.
  const piano=clamp(5.2-Math.hypot(x-pianoX,z-pianoZ),0,1)*clamp(-depth-2,0,1);
  h+=(.26-h)*piano;
  return shoreline(x,z,h);
};
function shoreline(x,z,h){
  const dist=shore(x,z);
  if(dist===Infinity)return h;
  if(dist<.86)return water-.82;
  // Keep the boardwalk flush with the path at both landings.
  const landing=smooth(clamp((4-Math.abs(z-dock.z))/2,0,1));
  const reach=clamp(1+Math.min(x-dock.left,dock.right-x)/1.9,0,1);
  h+=(dock.y-.055-h)*landing*smooth(reach);
  const beach=water-.82+1.4*smooth(clamp((dist-.86)/.28,0,1));
  const fade=.48+.43*smooth(clamp((-z-7)/4,0,1));
  return beach+(h-beach)*smooth(clamp((dist-1.14)/fade,0,1));
}
export const pathFloor=(x,d)=>onDock(x,d)?dock.y:terrain(x,trail(x)+d);
// The trail opens into clearings between the groves. Keep feet, picking
// and the painted edge on the same cross-section.
export const pathWidth=x=>2.19+1.01*Math.cos(x*.29)**4+.43*Math.cos(x*.18+.2)-.47*fold(x,21.5,4.5);
// Friends can leave the painted track on both sides. Bend the far edge
// around solid scenery so they can still be picked up in the clearings.
const obstacles=[...Object.values(clubSites).map(x=>[x,1.9]),[millX,4], [theatreX,7.6], [libraryX,4.3], [tree,2.3], [groveX,4.5], [pond,5.4], [cannonX,4], [eggX,3], [bathX,4.5], [pianoX,3.4], [ridgeX,6.7]];
export function laneAt(x,d) {
  if(x>=dock.left && x<=dock.right){
    if(Math.abs(x-hut.x)<=hut.half)return clamp(d,hut.z+hut.front-dock.z,dock.half-.28);
    if(x>hut.x+hut.half && x<dock.right-3.8)return clamp(d,-7,4.6);
    return clamp(d,-1.34,1.34);
  }
  let back=7.8;
  for(const [centre,radius] of obstacles) {
    back=Math.min(back,1.8+Math.max(0,Math.abs(x-centre)-radius)*1.7);
  }
  for(const {x:centre,end} of gardens) {
    back=Math.max(back,-end-3*Math.max(0,Math.abs(x-centre)-1.5));
  }
  return clamp(d,-back,4.6);
}
export const stops=[
  [millX,'Windmill Hill'],[theatreX,'Movie Theatre'],[libraryX,'Library'],[0,'Apple Orchard'],
  [groveX,'Mushroom Grove'],[pond,'Lily Pond'],[toiletX,'Toilet'],[cannonX,'Food Cannon'],
  [eggX,'Egg Machine'],[bathX,'Cleaning Station'],[ridgeX,'Rainbow Ridge']
];
export const orchardCap=5.2;
export const caps=[millX+12,theatreX+13,libraryX+13,orchardCap,15.6,19.9,27.6,65,toiletX+6,bathX-9,ridgeX-11,ridgeX-2];
// Three springs carry a friend across the longer valley. Calculate takeoff
// speed from the actual landing height, including the drop to the pond.
const chain=new Map([[orchardCap,15.6],[15.6,27.6],[27.6,pond]]);
export const pondSpring=x=>[...chain.keys()].reduce((a,b)=>Math.abs(x-a)<Math.abs(x-b)?a:b);
export const bounds=x=>clamp(x,millX-2,ridgeX+2);
export const inPond=(x,d)=>shore(x,trail(x)+d)<1.24 && pathFloor(x,d)<water;
const floor=(x,d)=>inPond(x,d)?water-.22:pathFloor(x,d);
const springAt=(x,d)=>caps.find(cx=>Math.hypot(cx-x,d+.35)<.76);

export const routineDuration=2.65;

// A half turn is one footfall. A stroll takes two steps a second,
// a brisk walk just under four. Cap the cadence on fast trips.
export const stepLength=pace=>.525+.355*pace;
export function advanceStride(p,distance,dt,remaining=Infinity) {
  if(!dt)return;
  p.pace=clamp((distance/dt-1.05)/(3.35-1.05),0,1);
  const length=stepLength(p.pace);
  p.stride+=Math.PI*Math.min(distance/length,dt*4);
  p.walkWeight=Math.min(1,p.walkWeight+dt*9,remaining/(length/2));
}

// Decisions and physics never depend on rendering speed or camera position.
export function playground(event,random=Math.random,{x=0,d=.55,yaw=-.42,phase=0,wanderSpeed=1.05}={}) {
  const p={x,d,y:floor(x,d),vx:0,vy:0,yaw,roll:0,
    action:'idle',stride:0,time:phase,look:0,squash:0,blink:0,wet:inPond(x,d),delighted:0,hop:0};
  let goal, wait=3+Math.sin(phase)*1.3, home=x, facing=p.yaw, spin=0, nextBlink=1.3+Math.sin(phase), hops=0;
  let returnTo=null, wandering=false, lastCap, leftCap=false, waterTime=0, dive=0;
  // A routine can borrow a little more idle time, never a pending return
  // trip or an action requested by the player. Animation time stays local.
  let remaining=0;
  let pairing;
  // A walk, pickup, snack or sensor response cancels both halves of a
  // shared action. Leave the other friend's independent trick intact.
  function stopRoutine() {
    remaining=0;
    if(pairing)pairing.done=true;
  }
  function available() {
    return !remaining && !pairing && !p.task && p.action==='idle' && returnTo===null && !p.offer &&
      !p.wet && !p.look && !p.hop && !p.delighted && p.squash<=.02;
  }
  function join(pair,other) {
    pairing=pair;
    if(other) {
      const dz=trail(other.x)+other.d-trail(p.x)-p.d;
      facing=Math.atan2(other.x-p.x,Math.max(1.05,dz));
    }
  }
  function perform() {
    if(!available())return false;
    facing=0;
    remaining=routineDuration;
    wait=Math.max(wait,routineDuration+.25);
    return true;
  }
  function rest() {
    stopRoutine();
    p.task=null;
    returnTo=null;
    p.action='idle';
    p.vx=p.vy=0;
    wait=2.2+random()*2.8;
    goal=null;
  }
  // A visit ends here, including when the friend had been walking
  // somewhere else. Future idle walks stay close to the station.
  function settle(x,d) {
    rest();
    home=x;
    facing=0;
    wait=5;
    Object.assign(p,{x,d,y:floor(x,d),yaw:0,roll:0,wet:false,look:1.2,hop:0,squash:0,delighted:0});
  }
  function walk(x,d=0,kind='walk',done,automatic=false) {
    stopRoutine();
    p.task=null;
    returnTo=null;
    if(kind==='swim' && onDock(x,d))d=swimDepth;
    goal={x:bounds(x),d:laneAt(x,d),kind,done,automatic};
    if(Math.abs(goal.d)>dock.half || Math.abs(p.d)>dock.half){
      goal.via=dockTurns(p,goal,p.wet || inPond(goal.x,goal.d));
    }
    if (kind!=='wander' && kind!=='aside') home=goal.x;
    wandering=kind==='bed' || kind==='wander' || kind==='aside' || kind==='join' || kind==='errand' || kind==='dance' || kind==='slide';
    if(p.action!=='walking')p.walkWeight=0;
    p.action='walking';
    p.look=0;
    p.roll=0;
  }
  // Only a helper trip reserves the idle pose. A manual walk, pickup or
  // meal can take it over without cancelling the saved trip.
  function help(id,item,immediate) {
    const x=clubSites[id]+(id==='tree'?1.4:-1.55),d=-.85;
    if(immediate){
      settle(x,d);
      p.task={id,item,start:p.time};
    } else {
      // Show the last few steps even when starting at the far end of World.
      if(Math.abs(p.x-x)>6)settle(x+Math.sign(p.x-x)*4,0);
      walk(x,d,'errand');
      goal.task={id,item};
    }
  }
  function finishTrip(id,quiet) {
    // The gift can be ready before the helper reaches the landmark.
    if(goal?.task?.id===id)goal.task=null;
    if(p.task?.id!==id)return;
    rest();
    // A timed expression would keep the reduced-motion trail repainting.
    if(quiet)return;
    p.delighted=1;
    p.hop=.46;
    p.look=1;
  }
  function poseAtRidge(x,d,action) {
    rest();
    home=p.x=x;
    p.d=d;
    p.y=floor(x,d);
    p.wet=false;
    p.yaw=facing=p.hop=p.roll=p.squash=p.look=0;
    p.action=action;
  }
  function finishPose() {
    if(p.action==='sliding' || p.action==='dancing' || p.action==='ready') {
      rest();
      p.delighted=.82;
      p.hop=.46;
      p.squash=.21;
    } else if(goal?.kind==='dance'||goal?.kind==='slide') {
      home=p.x;
      rest();
    }
  }
  function journey(x,leaving,quiet,done) {
    const path=entrance(x);
    const start=[x,.45];
    if (leaving) {
      path.reverse();
      path.shift();
      path.push(start);
    } else if (Math.abs(p.x-x)>2.8 || p.d< -2) path.unshift(start);
    walk(x,0,leaving?'depart':'approach');
    wandering=true; // Crossing the pond on the way earns no care.
    if (quiet) {
      [p.x,p.d]=path.at(-1);
      p.y=floor(p.x,p.d);
      p.wet=inPond(p.x,p.d);
      p.yaw=facing=leaving?0:Math.PI;
      rest();
      done?.();
      return;
    }
    [goal.x,goal.d]=path.shift();
    goal.path=path;
    goal.done=done;
    goal.place=x;
  }
  function cancelJourney() {
    if (goal?.kind==='approach' || goal?.kind==='bed') {
      home=p.x;
      rest();
    } else if (goal?.kind==='depart') goal.done=null;
  }
  function greet() {
    if (p.action==='held' || p.action==='flying') return;
    rest();
    p.look=1.7;
    p.delighted=1.1;
    p.squash=.22;
    facing=0;
    event('hug');
  }
  function feed() {
    rest();
    home=p.x;
    wait=1.15;
    p.action='eating';
    facing=.1;
    p.delighted=1.25;
    p.squash=.16;
    event('apple');
  }
  function notice(x,z,excited) {
    stopRoutine();
    facing=Math.atan2(x-p.x,z-trail(p.x)-p.d);
    if (excited) {
      p.delighted=.78;
      p.hop=.46;
      wait=Math.max(wait,.72);
    }
  }
  let swing=0,angularSpeed=0,dragAngle=0,still=0;
  function hold(x,y,ear=1,speed=0) {
    stopRoutine();
    p.task=null;
    if(p.action!=='held'){
      p.ear=ear;
      p.yaw=clamp(p.yaw,-.6,.6);
      swing=angularSpeed=0;
      p.roll=ear*.34;
    }
    // Speed is measured in projected metres per second. Limit the angle
    // smoothly so a fast flick can lift the feet almost level with the ear.
    dragAngle=-1.18*Math.tanh(speed/12);
    still=0;
    goal=null;
    wandering=false;
    returnTo=null;
    p.action='held';
    p.wet=false;
    p.look=p.squash=p.hop=0;
    p.x=bounds(x);
    const ground=floor(p.x,p.d);
    p.y=clamp(y,ground,ground+12);
    p.vx=p.vy=0;
  }
  function launch(vx,vy,cap) {
    stopRoutine();
    p.task=null;
    wandering=false;
    returnTo=null;
    p.action='flying';
    p.ear=0;
    p.vx=clamp(vx,-17,17);
    p.vy=clamp(vy,-6,13);
    p.look=0;
    spin=p.vx*.64;
    hops=0;
    lastCap=cap;
    dive=0;
    leftCap=false;
    goal=null;
    if (cap!==undefined) {
      if (vx>0 && chain.has(cap)) {
        const to=chain.get(cap);
        const rise=floor(to,to===pond?swimDepth:p.d)+(to===pond?0:1.02)-p.y;
        const duration=(p.vy+Math.sqrt(p.vy**2-50*rise))/25;
        p.vx=(to-p.x)/duration;
        // The last spring carries the rider over the planks into open water.
        if(to===pond)dive=(swimDepth-p.d)/duration;
      }
      p.delighted=1;
      p.squash=.28;
      event('bounce',cap);
    }
  }
  // A deliberate drop or walk starts at the centre of the chosen spring,
  // regardless of which lane the friend came from.
  function bounce(cap) {
    p.x=cap;
    p.d=-.35;
    p.y=floor(p.x,p.d)+1.02;
    launch(4.8,12.1,cap);
  }
  function step(dt,quiet=false) {
    p.time+=dt;
    if(quiet || p.offer)stopRoutine();
    if(pairing?.done)pairing=null;
    remaining=Math.max(0,remaining-dt);
    if(p.action==='sleeping')return;
    p.hop=p.action==='idle'?Math.max(0,p.hop-dt):0;
    p.squash*=Math.exp(-11*dt);
    p.delighted=Math.max(0,p.delighted-dt);
    p.look=Math.max(0,p.look-dt);
    nextBlink-=dt;
    if (nextBlink<-.16) nextBlink=2+random()*3;
    p.blink=nextBlink>0?0:Math.sin(-nextBlink*Math.PI/.16);
    if (p.offer) {
      // Pause the current walk while a snack is nearby. Looking away or
      // cancelling resumes it without consuming the snack.
      const angle=p.offer.look-p.yaw;
      p.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(quiet?1:1-Math.exp(-dt*13));
      return;
    }
    if (p.action==='sliding' || p.action==='dancing' || p.action==='ready')return;
    if (p.action==='held') {
      // A quick response under drag and a looser pendulum once the
      // pointer stops. Retain angular velocity through direction changes.
      still+=dt;
      const moving=still<=.055 && Math.abs(dragAngle)>.02;
      const torque=moving?215*(dragAngle-swing)-16*angularSpeed:-83*swing-5.6*angularSpeed;
      angularSpeed+=dt*torque;
      swing=clamp(swing+dt*angularSpeed,-1.23,1.23);
      if(quiet)swing=angularSpeed=dragAngle=0;
      p.roll=.34*p.ear+swing;
      return;
    }
    // Landing can end the flight before the water check below.
    const spring=p.action==='flying'?lastCap:undefined;
    if (p.action==='flying') {
      p.vy-=25*dt;
      p.y+=p.vy*dt;
      p.x+=p.vx*dt;
      p.d+=dive*dt;
      if (bounds(p.x)!==p.x) { p.x=bounds(p.x); p.vx*=-.58; spin*=-.65; }
      p.roll-=spin*dt;
      const cap=springAt(p.x,p.d);
      if (cap===undefined) leftCap=true;
      const ground=floor(p.x,p.d);
      if (cap!==undefined && (lastCap!==cap || leftCap) && p.vy<0 && p.y<ground+1.02) {
        p.y=ground+1.02;
        launch((Math.sign(p.vx)||1)*4.8,12.1,cap);
      } else if (p.y<=ground && p.vy<0) {
        p.y=ground;
        p.squash=.25;
        p.vy*=-.46;
        p.vx*=.68;
        spin*=.57;
        if (++hops>=3 || p.vy<1.25 || inPond(p.x,p.d)) {
          rest();
          home=p.x;
          if (inPond(p.x,p.d)) returnTo=p.x;
          facing=p.roll>0?.8:-.8;
        } else event('land');
      }
    } else {
      p.roll-=Math.atan2(Math.sin(p.roll),Math.cos(p.roll))*Math.min(1,dt*15);
      if (goal) {
        // Pass in front of mushrooms on the way to a different destination.
        const arriving=goal.kind==='arrive';
        const visit=goal.kind==='visit' || goal.kind==='rest' || goal.kind==='bed';
        const waypoint=goal.via?.[0];
        const target=waypoint||goal;
        const approach=visit && Math.abs(p.x-goal.x)>2.5;
        // Stay on the planned line through the last stretch of beach.
        // The free-walking limits at the current x can pull us off it.
        const crossing=waypoint || (goal.via && goal.x>=dock.left && goal.x<=dock.right);
        let lane=goal.path || crossing?target.d:laneAt(p.x,approach?0:target.d);
        if(!crossing && p.x>=dock.left && p.x<=dock.right && Math.abs(p.x-target.x)>2 &&
            !onDock(target.x,target.d))lane=clamp(lane,-1.34,1.34);
        for (const cap of caps) {
          if (lane< -1.85 || (goal.kind==='spring' && goal.x===cap)) continue;
          const proximity=clamp(2.2-Math.abs(p.x-cap),0,1);
          if (proximity>0) lane=Math.max(lane,-1.8+2.86*proximity);
        }
        // Aim a short stride ahead so the walker follows each bend of the
        // painted path instead of cutting straight across the hillside.
        const hillside=!waypoint && (arriving || (visit && !approach) || (goal.kind==='return' && gardenAt.has(goal.x)));
        const dz=hillside?clamp(lane-p.d,-.45,.45):lane-p.d;
        const dx=(hillside?spur(goal.x,p.d+dz):target.x)-p.x;
        const length=Math.hypot(dx,dz);
        // Cover distant stretches briskly, then take readable steps at
        // the landmark. Keep the gait legible even on a long crossing.
        // Intermediate turns should not slow a long trip at every bank.
        const distance=waypoint?Math.abs(goal.x-p.x):Math.abs(dx);
        let speed=distance>10?7:3.35;
        if (goal.kind==='wander') speed=wanderSpeed;
        if (arriving || goal.kind==='rest') speed=8;
        // Hurry across World on a call, easing back to the usual last few steps.
        if (goal.kind==='call' || goal.kind==='join') speed=Math.max(8,5*distance,5*length);
        if (goal.kind==='bed') speed=Math.max(7.6,distance*3.6);
        if (goal.kind==='errand') speed=Math.max(5,distance*1.25);
        if (goal.kind==='dance'||goal.kind==='slide')speed=Math.max(6,distance*3.8);
        if (goal.path) speed=Math.max(goal.place===toiletX?6.4:4.85,distance*3.6);
        const move=Math.min(length,dt*speed);
        if (length>.02) {
          facing=Math.atan2(dx,dz+dx*(trail(p.x+.1)-trail(p.x-.1))*5);
          p.x+=dx*move/length;
          p.d+=dz*move/length;
          advanceStride(p,move,dt,waypoint || goal.path?.length?Infinity:length-move);
        } else if (waypoint) {
          goal.via.shift();
        } else if (goal.path?.length) {
          [goal.x,goal.d]=goal.path.shift();
        } else {
          const {kind,place,done,x,task}=goal;
          rest();
          if (kind==='dance')poseAtRidge(p.x,p.d,'dancing');
          if (kind==='slide')poseAtRidge(p.x,p.d,'ready');
          if (kind==='approach') {
            facing=Math.PI;
            if (place===millX || place===ridgeX) {
              p.hop=.46;
              wait=1.85;
              returnTo=place;
            }
          }
          if (kind==='depart' || kind==='return') {facing=0;p.look=1.2;}
          if (kind==='apple') { p.action='eating'; wait=1.15; facing=.1; p.delighted=1.25; event('apple',tree); }
          if (kind==='spring') bounce(x);
          if (task) {p.task={...task,start:p.time}; facing=0;}
          else if (kind==='errand') {p.look=2; facing=.15; p.hop=.46; wait=31;}
          if (kind==='visit' || kind==='arrive') {p.look=2; facing=.1; p.hop=.46; wait=4;}
          // The final stride may stop just shy of the exact garden key.
          if (kind==='visit') returnTo=x;
          if (kind==='apple' || kind==='swim') returnTo=p.x;
          done?.();
          if (kind==='call' || kind==='join') {p.look=1.2; facing=0;}
        }
      } else if (!p.task && (wait-=dt)<=0 && !quiet && !pairing) {
        if (returnTo===millX || returnTo===ridgeX) journey(returnTo,true,false);
        else if (returnTo!==null) walk(returnTo,p.wet?1.22:1.52,'return');
        else walk(bounds(home+(random()-.5)*3.6),-3.9+random()*6.52,'wander');
      } else if (p.action==='eating' && wait<.1 && (quiet || returnTo===null)) rest();
      if (p.action!=='flying') {
        p.y=floor(p.x,p.d);
        // Hop up onto the cap during the final stride.
        if (goal?.kind==='spring') {
          const approach=clamp(1-Math.hypot(goal.x-p.x,goal.d-p.d)/1.6,0,1);
          p.y+=approach*1.02+.77*Math.sin(approach*Math.PI);
        }
      }
    }
    const wet=inPond(p.x,p.d) && p.y<=water+.03;
    if (wet && !p.wet) {waterTime=0;event(wandering?'ripple':'splash',spring);}
    if (wet && (waterTime+=dt)>.76) {waterTime=0;event('ripple');}
    p.wet=wet;
    const turn=facing-p.yaw;
    p.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*7.5));
  }
  return {p,step,greet,feed,walk,settle,help,finishTrip,poseAtRidge,finishPose,journey,cancelJourney,hold,launch,bounce,notice,perform,stopRoutine,available,join,
    get paired(){return !!pairing && !pairing.done;},
    get routine(){return remaining?1-remaining/routineDuration:0;},
    get destination(){return goal?.kind;},
    get headingHome(){return goal?.kind==='bed' && goal.automatic;}};
}
