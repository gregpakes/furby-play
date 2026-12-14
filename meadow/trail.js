// Metres along the meadow, vertical height and depth relative to the path.
// Rendering, picking and the fixed-step simulation share these surfaces.
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
export const trail=x=>1.65*Math.sin(.235*x)+.6*Math.sin(.43*x);
export const level=x=>.37*Math.sin(x*.34)+.16*Math.cos(x*.69);
export const pond=20;
export const water=-.35;
export const shore=(x,z)=>Math.hypot((x-pond)/4.35,(z+1)/2.85);
export const terrain=(x,z)=>{
  const depth=z-trail(x);
  const hill=Math.max(0,-depth-1.8);
  const h=level(x)+.035*depth+.14*hill*(1+.55*Math.sin(x*.84+z*.5));
  return h+(-.94-h)*clamp((1.32-shore(x,z))/.53,0,1);
};
export const pathFloor=(x,d)=>terrain(x,trail(x)+d);
export const theatreX=-10.5;
export const stops=[
  [-23,'Windmill Hill'],[theatreX,'Movie Theatre'],[0,'Apple Orchard'],
  [9,'Mushroom Grove'],[20,'Lily Pond'],[31,'Rainbow Ridge']
];
export const caps=[-16,-6,3.3,8.1,10.6,14,27];
export const tree=-2.95;
export const bounds=x=>clamp(x,-25,33);
export const inPond=(x,d)=>shore(x,trail(x)+d)<1.24 && pathFloor(x,d)<water;
const floor=(x,d)=>inPond(x,d)?water-.22:pathFloor(x,d);
const springAt=(x,d)=>caps.find(cx=>Math.hypot(cx-x,d+.35)<.76);

// Decisions and physics never depend on rendering speed or camera position.
export function playground(event,random=Math.random,{x=0,d=.55,yaw=-.42,phase=0}={}) {
  const p={x,d,y:floor(x,d),vx:0,vy:0,yaw,roll:0,
    action:'idle',stride:0,time:phase,look:0,squash:0,blink:0,wet:inPond(x,d),delighted:0,hop:0};
  let goal, wait=3+Math.sin(phase)*1.3, home=x, facing=p.yaw, spin=0, nextBlink=1.3+Math.sin(phase), hops=0;
  let wandering=false, lastCap, leftCap=false, waterTime=0;
  function rest() {
    p.action='idle';
    p.vx=p.vy=0;
    wait=2.2+random()*2.8;
    goal=null;
  }
  function walk(x,d=0,kind='walk') {
    goal={x:bounds(x),d:clamp(d,-1.1,1.45),kind};
    if (kind!=='wander' && kind!=='aside') home=goal.x;
    wandering=kind==='wander' || kind==='aside' || kind==='join';
    p.action='walking';
    p.look=0;
    p.roll=0;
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
  function notice(x,z,excited) {
    facing=Math.atan2(x-p.x,z-trail(p.x)-p.d);
    if (excited) {
      p.delighted=.78;
      p.hop=.46;
      wait=Math.max(wait,.72);
    }
  }
  function hold(x,y) {
    goal=null;
    wandering=false;
    p.action='held';
    p.wet=false;
    p.look=0;
    p.roll=0;
    p.x=bounds(x);
    p.y=clamp(y,floor(p.x,p.d),floor(p.x,p.d)+5.4);
    p.vx=p.vy=0;
  }
  function launch(vx,vy,cap) {
    wandering=false;
    p.action='flying';
    p.vx=clamp(vx,-17,17);
    p.vy=clamp(vy,-6,13);
    p.look=0;
    spin=p.vx*.64;
    hops=0;
    lastCap=cap;
    leftCap=false;
    goal=null;
    if (cap!==undefined) {
      p.delighted=1;
      p.squash=.28;
      event('bounce',cap);
    }
  }
  function step(dt,quiet=false) {
    p.time+=dt;
    p.hop=p.action==='idle'?Math.max(0,p.hop-dt):0;
    p.squash*=Math.exp(-11*dt);
    p.delighted=Math.max(0,p.delighted-dt);
    p.look=Math.max(0,p.look-dt);
    nextBlink-=dt;
    if (nextBlink<-.16) nextBlink=2+random()*3;
    p.blink=nextBlink>0?0:Math.sin(-nextBlink*Math.PI/.16);
    if (p.action==='held') return;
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
          facing=p.roll>0?.8:-.8;
        } else event('land');
      }
    } else {
      p.roll-=Math.atan2(Math.sin(p.roll),Math.cos(p.roll))*Math.min(1,dt*15);
      if (goal) {
        // Pass in front of mushrooms on the way to a different destination.
        let lane=goal.d;
        for (const cap of caps) {
          if (goal.kind==='spring' && goal.x===cap) continue;
          const proximity=clamp(2.2-Math.abs(p.x-cap),0,1);
          lane=Math.max(lane,-1.1+2.16*proximity);
        }
        const dx=goal.x-p.x, dz=lane-p.d;
        const length=Math.hypot(dx,dz);
        const move=Math.min(length,dt*(goal.kind==='wander'?1.05:(goal.kind==='call'||goal.kind==='join')?5.6:3.35));
        if (length>.02) {
          facing=Math.atan2(dx,dz+dx*(trail(p.x+.1)-trail(p.x-.1))*5);
          p.x+=dx*move/length;
          p.d+=dz*move/length;
          p.stride+=move*6.3;
        } else {
          const {kind}=goal;
          rest();
          if (kind==='apple') { p.action='eating'; wait=1.15; facing=.1; p.delighted=1.25; event('apple',tree); }
          if (kind==='spring') {
            p.y=floor(p.x,p.d)+1;
            launch(4.8,12.1,springAt(p.x,p.d));
          }
          if (kind==='call' || kind==='join') {p.look=1.2; facing=0;}
        }
      } else if ((wait-=dt)<=0 && !quiet) {
        const x=bounds(home+(random()-.5)*3.6);
        walk(x,.2+random()*.72,'wander');
      } else if (p.action==='eating' && wait<.1) rest();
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
    if (wet && !p.wet) {waterTime=0;event(wandering?'ripple':'splash');}
    if (wet && (waterTime+=dt)>.76) {waterTime=0;event('ripple');}
    p.wet=wet;
    const turn=facing-p.yaw;
    p.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*7.5));
  }
  return {p,step,greet,walk,hold,launch,notice,get destination(){return goal?.kind;}};
}
