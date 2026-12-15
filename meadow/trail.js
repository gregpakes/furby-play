// Metres along the meadow, vertical height and depth relative to the path.
// Rendering, picking and the fixed-step simulation share these surfaces.
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
// Stretch the orchard bend to give the Library its own clearing. The path
// still passes the theatre and mill at their original depths.
const extraTrail=30;
export const trail=x=>{
  const bend=x+extraTrail*clamp((-x-6)/(12+extraTrail),0,1);
  return 3.08*Math.sin(Math.PI*bend/20)+.82*Math.sin(.39*bend);
};
export const level=x=>.36*Math.sin(x*.25)+.16*Math.cos(x*.53);
export const millX=-47-extraTrail, theatreX=-24-extraTrail, groveX=17.5, pond=38.5, toiletX=49, cannonX=68, eggX=76.5, bathX=90, ridgeX=110;
export const millZ=trail(millX)-11.7, theatreZ=-8.9, theatreBase=.68;
export const cannonZ=trail(cannonX)-7.8, eggZ=trail(eggX)-12.6;
export const pianoX=ridgeX-9.05, pianoZ=trail(pianoX)-7.35, pianoYaw=.62;
export const ridgeZ=trail(ridgeX)-8.1;
export const bathZ=trail(bathX)-10.6, bathBase=1.24;
export const libraryX=theatreX/2-.95, libraryZ=-10.35, libraryBase=1.06;
export const toiletZ=-16, toiletBase=1.65;
export const toiletPath=d=>toiletX+1.8*Math.sin(2*Math.PI*d/(toiletZ-trail(toiletX)));
export const tree=-3.45, treeDepth=-4.3;
// Keep the supplies in reach of a drag from the trail. The club platforms
// sit higher up, clear of the jetty and the neighbouring cottage gardens.
const sites={
  fishing:{x:31.7,depth:4.79,front:2.78},
  flying:{x:-38,depth:12.5,front:1.6,bend:-1.6},
  diving:{x:pond+6,depth:7.1,front:2.1},
  dance:{x:55.3,depth:8.4,front:2.1,bend:.89},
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
  {x:2.6,end:-12.6,bend:1.08}, {x:-11,end:-16,bend:1.32},
  {x:25,end:-10.7,bend:-.84}, {x:millX+8,end:-14.3,bend:1.2},
  {x:61,end:-16.5,bend:.88}, {x:83.5,end:-11,bend:1.03},
  {x:11.4,end:-15.4,bend:1.26}, {x:95.8,end:-12.8,bend:.97}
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
    return x+(front-x)*t+Math.sin(Math.PI*t)*bend;
  }};
}
export const paths=[
  approach(millX,millZ+3.44,1.02,-1.16),
  approach(theatreX,theatreZ+3.18,1.61,1.24),
  approach(libraryX,libraryZ+1.7,1.27,-1.05),
  approach(groveX,trail(groveX)-5.8,1,.46),
  {x:toiletX,end:-14,width:1.57,centre:toiletPath},
  approach(cannonX,cannonZ+3.05,1.18,-.45,cannonX-1.52),
  approach(eggX,eggZ+4.09,1.27,1.28),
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
export const water=-.35;
export const shore=(x,z)=>Math.hypot((x-pond)/4.35,(z+1)/2.85);
// Each shelf is level under the footprint, then eases into the hillside.
// The footprint also determines the patch of shade and planting around it.
export const plots=[
  // centre x, z, elevation, half-width, half-depth
  [millX,millZ,1.81,2,2.2],
  [theatreX,theatreZ,theatreBase,7.22,3.22],
  [libraryX,libraryZ-1.85,libraryBase,4.48,3.39],
  [toiletX,toiletZ,toiletBase,5.5,5.5],
  [cannonX,cannonZ,.46,3.94,2.59],
  [eggX,eggZ+.82,1.85,3.32,2.99],
  [bathX,bathZ,bathBase,3.85,3.85],
  // Keep the playable arch at its original height from the neighbouring bath.
  [ridgeX,ridgeZ,1.34,5.5,1.53],
  [clubSites.flying,trail(clubSites.flying)-sites.flying.depth,2.29,2.55,1.82],
  [clubSites.dance,trail(clubSites.dance)-sites.dance.depth,1.21,2.42,2.13],
  [clubSites.diving,trail(clubSites.diving)-sites.diving.depth,.36,2.42,1.88]
];
const smooth=t=>t*t*(3-2*t);
export const terrain=(x,z)=>{
  const depth=z-trail(x);
  const hill=clamp(-depth-2,0,24);
  const bank=smooth(clamp((hill-3)/12,0,1));
  let h=level(x)+.027*depth+hill*(.154+.081*bank)*
    (1+.32*Math.sin(x*.29+z*.24)+.24*Math.cos(x*.43-z*.19));
  // Roll the near verge towards the lens, clear of the playable lanes.
  h+=smooth(clamp((depth-4.6)/5,0,1))*(.62+.39*Math.sin(x*.79+z*.56));
  if(depth>=-2)return shoreline(x,z,h);
  for(const {x:centre,end} of gardens){
    const dx=Math.abs(x-centre);
    if(dx>=4)continue;
    const dz=z-trail(centre)-end+1;
    const garden=clamp((4-dx)/2.4,0,1)*clamp((7-Math.abs(dz))/5,0,1);
    h+=(level(centre)-.147*end+.28*Math.sin(centre*.47)-.21*dz-h)*smooth(garden);
    break;
  }
  for(const [cx,cz,base,w,r] of plots){
    const dx=Math.abs(x-cx)-w;
    if(dx>=3.6)continue;
    const dz=Math.abs(z-cz)-r;
    if(dz>=3.6)continue;
    const edge=Math.hypot(Math.max(0,dx),Math.max(0,dz));
    const weight=clamp(1-edge/3.6,0,1)*clamp((-depth-2)/2,0,1);
    h+=(base-h)*smooth(weight);
  }
  // Level the hillside under the angled keyboard, clear of the trail.
  const piano=clamp(5.2-Math.hypot(x-pianoX,z-pianoZ),0,1)*clamp(-depth-2,0,1);
  h+=(.26-h)*piano;
  return shoreline(x,z,h);
};
function shoreline(x,z,h){
  return Math.abs(x-pond)>6?h:h+(-.94-h)*clamp((1.32-shore(x,z))/.53,0,1);
}
export const jetty=[pond+1.7,pond+6.8];
export function deck(x) {
  const t=(x-jetty[0])/(jetty[1]-jetty[0]);
  return -.14-.09*t+.57*Math.sin(Math.PI*t);
}
export const pathFloor=(x,d)=>x>=jetty[0] && x<=jetty[1] && Math.abs(d)<=2.16?
  deck(x):terrain(x,trail(x)+d);
// The trail opens into clearings between the groves. Keep feet, picking
// and the painted edge on the same cross-section.
export const pathWidth=x=>2.42+1.18*Math.cos(x*.31)**4;
// Friends can leave the painted track on both sides. Bend the far edge
// around solid scenery so they can still be picked up in the clearings.
const obstacles=[...Object.values(clubSites).map(x=>[x,1.9]),[millX,4], [theatreX,7.6], [libraryX,4.3], [tree,2.3], [groveX,4.5], [pond,5.4], [cannonX,4], [eggX,3], [bathX,4.5], [pianoX,3.4], [ridgeX,6.7]];
export function laneAt(x,d) {
  if(x>=jetty[0] && x<=jetty[1])return clamp(d,-1.75,1.77);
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
export const caps=[millX+12,theatreX+13,libraryX+13,orchardCap,15.6,19.9,27.6,54,81,99,108];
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
  let returnTo=null, wandering=false, lastCap, leftCap=false, waterTime=0;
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
    return !remaining && !pairing && p.action==='idle' && returnTo===null && !p.offer &&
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
    returnTo=null;
    goal={x:bounds(x),d:laneAt(x,d),kind,done,automatic};
    if (kind!=='wander' && kind!=='aside') home=goal.x;
    wandering=kind==='bed' || kind==='wander' || kind==='aside' || kind==='join' || kind==='errand' || kind==='dance' || kind==='slide';
    if(p.action!=='walking')p.walkWeight=0;
    p.action='walking';
    p.look=0;
    p.roll=0;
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
    leftCap=false;
    goal=null;
    if (cap!==undefined) {
      if (vx>0 && chain.has(cap)) {
        const to=chain.get(cap);
        const rise=floor(to,p.d)+(to===pond?0:1.02)-p.y;
        const duration=(p.vy+Math.sqrt(p.vy**2-50*rise))/25;
        p.vx=(to-p.x)/duration;
      }
      p.delighted=1;
      p.squash=.28;
      event('bounce',cap);
    }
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
        const approach=visit && Math.abs(p.x-goal.x)>2.5;
        let lane=goal.path?goal.d:laneAt(p.x,approach?0:goal.d);
        for (const cap of caps) {
          if (lane< -1.85 || (goal.kind==='spring' && goal.x===cap)) continue;
          const proximity=clamp(2.2-Math.abs(p.x-cap),0,1);
          if (proximity>0) lane=Math.max(lane,-1.8+2.86*proximity);
        }
        // Aim a short stride ahead so the walker follows each bend of the
        // painted path instead of cutting straight across the hillside.
        const hillside=arriving || (visit && !approach) || (goal.kind==='return' && gardenAt.has(goal.x));
        const dz=hillside?clamp(lane-p.d,-.45,.45):lane-p.d;
        const dx=(hillside?spur(goal.x,p.d+dz):goal.x)-p.x;
        const length=Math.hypot(dx,dz);
        // Cover distant stretches briskly, then take readable steps at
        // the landmark. Keep the gait legible even on a long crossing.
        let speed=Math.abs(dx)>10?7:3.35;
        if (goal.kind==='wander') speed=wanderSpeed;
        if (arriving || goal.kind==='rest' || goal.kind==='call' || goal.kind==='join') speed=8;
        if (goal.kind==='bed') speed=Math.max(7.6,Math.abs(dx)*3.6);
        if (goal.kind==='errand') speed=Math.max(5,Math.abs(dx)*1.25);
        if (goal.kind==='dance'||goal.kind==='slide')speed=Math.max(6,Math.abs(dx)*3.8);
        if (goal.path) speed=Math.max(goal.place===toiletX?6.4:4.85,Math.abs(dx)*3.6);
        const move=Math.min(length,dt*speed);
        if (length>.02) {
          facing=Math.atan2(dx,dz+dx*(trail(p.x+.1)-trail(p.x-.1))*5);
          p.x+=dx*move/length;
          p.d+=dz*move/length;
          advanceStride(p,move,dt,goal.path?.length?Infinity:length-move);
        } else if (goal.path?.length) {
          [goal.x,goal.d]=goal.path.shift();
        } else {
          const {kind,place,done,x}=goal;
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
          if (kind==='spring') {
            p.y=floor(p.x,p.d)+1;
            launch(4.8,12.1,springAt(p.x,p.d));
          }
          if (kind==='errand') {p.look=2; facing=.15; p.hop=.46; wait=31;}
          if (kind==='visit' || kind==='arrive') {p.look=2; facing=.1; p.hop=.46; wait=4;}
          // The final stride may stop just shy of the exact garden key.
          if (kind==='visit') returnTo=x;
          if (kind==='apple' || kind==='swim') returnTo=p.x;
          done?.();
          if (kind==='call' || kind==='join') {p.look=1.2; facing=0;}
        }
      } else if ((wait-=dt)<=0 && !quiet && !pairing) {
        if (returnTo===millX || returnTo===ridgeX) journey(returnTo,true,false);
        else if (returnTo!==null) walk(returnTo,p.wet?3.35:1.52,'return');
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
  return {p,step,greet,feed,walk,settle,poseAtRidge,finishPose,journey,cancelJourney,hold,launch,notice,perform,stopRoutine,available,join,
    get paired(){return !!pairing && !pairing.done;},
    get routine(){return remaining?1-remaining/routineDuration:0;},
    get destination(){return goal?.kind;},
    get headingHome(){return goal?.kind==='bed' && goal.automatic;}};
}
