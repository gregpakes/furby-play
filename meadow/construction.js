import { clamp } from './trail.js';

const wood=0xb86435,cream=0xfff1c6,gold=0xffc54a;

// Build the moving pieces in cottage coordinates. They share the scenery's
// geometry but don't cast a permanent shadow in the baked meadow lighting.
export function extensions(parent,kit,theme,plaster,garden) {
  const {assemble,group,round,star,stem,box,cone}=kit;
  const {roof,trim,wall}=theme;
  function section(build) {
    const part=group(parent);
    assemble(part,build);
    return part;
  }
  const porch=section(add=>{
    garden(add);
    add(round,wall,0,.04,1.29,.85,.117,.43);
    for(const s of [-1,1]){
      add(stem,trim,s*.56,.75,1.37,.072,1.53,.072);
      add(round,gold,s*.56,.19,1.37,.13,.15,.13);
    }
  });
  const awning=section(add=>{
    for(let j=-3;j<=3;j++)
      add(round,j%2?trim:cream,j*.198,1.61-.012*j*j,1.35,.14,.16,.43,0,0,.31);
    add(star,gold,0,1.7,1.8,.2,.2,.23);
  });
  const wings=section(add=>{
    for(const s of [-1,1]){
      const x=s*1.58;
      add(stem,plaster,x,.48,-.08,.8,1.52,.8);
      add(round,wall,x,.08,-.08,.86,.16,.86);
      add(round,wall,x,.77,.54,.35,.39,.14);
      add(round,0x75e8ff,x,.77,.61,.263,.3,.11);
      add(box,cream,x,.77,.72,.044,.56,.03);
      add(box,cream,x,.77,.72,.51,.044,.03);
    }
  });
  const caps=section(add=>{
    for(const s of [-1,1]){
      const x=s*1.58;
      add(round,trim,x,1.24,-.08,.89,.14,.89);
      add(round,roof,x,1.3,-.08,.86,.62,.86);
      add(round,gold,x,1.92,-.08,.141);
    }
  });
  const towers=section(add=>{
    for(const s of [-1,1]){
      const x=s*1.58;
      add(stem,plaster,x,.45,-.08,.69,1,.69);
      add(round,trim,x,0,-.08,.78,.115,.78);
      add(star,gold,s*1.77,.46,.53,.235,.235,.3,-s*.18);
    }
  });
  const spires=section(add=>{
    for(const s of [-1,1]){
      const x=s*1.58;
      add(cone,roof,x,.67,-.08,.84,1.45,.84);
      add(stem,gold,x,1.64,-.08,.047,.73,.047);
      add(cone,trim,x+.32*s,1.72,-.08,.27,.64,.12,-s*Math.PI/2);
      add(star,gold,x,2,-.08,.17,.17,.22);
    }
  });
  let previous,site;
  // Raise the walls first, then add the roof. With reduced motion the
  // same milestones appear in still steps.
  return function upgrade({level,builder,progress,elapsed,remaining},quiet) {
    if(!builder && previous===level)return;
    previous=builder?undefined:level;
    const phase=(n,a,b)=>{
      if(level>=n)return 1;
      if(!builder || level+1!==n)return 0;
      const t=clamp((progress-a)/(b-a),0,1);
      return quiet?Number(t>=.5):t*t*(3-2*t);
    };
    function raise(obj,t,base=0){
      obj.visible=t>0;
      obj.scale.y=t;
      obj.position.y=base*(1-t);
    }
    raise(porch,phase(1,.13,.51));
    raise(awning,phase(1,.53,.83),1.51);
    const height=phase(2,.12,.54),lift=phase(3,.13,.58);
    raise(wings,height);
    raise(caps,phase(2,.54,.85),1.24);
    caps.position.y+=.92*lift;
    raise(towers,lift);
    towers.position.y=1.23;
    raise(spires,phase(3,.56,.88));
    spires.position.y=2.15;
    if(builder?.buildUntil)site??=worksite(parent,kit);
    if(site)site(builder?.buildUntil,level+1,quiet,elapsed,remaining);
  };
}

function worksite(parent,{group,assemble,part,box,round,star}) {
  const site=group(parent);
  const frame=group(site);
  assemble(frame,add=>{
    for(const s of [-1,1]){
      const x=s*1.98;
      for(const k of [-1,1])add(box,wood,x+k*.44,1,1.86,.095,2.4,.105);
      for(let j=0;j<3;j++){
        add(box,0xffb453,x,.26+j*.84,1.92,1.15,.13,.15);
        if(j<2)add(box,wood,x,.68+j*.84,1.88,.08,1.2,.09,(j?1:-1)*s*.8);
        for(const k of [-1,1])add(round,cream,x+k*.44,.26+j*.84,2,.047);
      }
    }
  });
  const hammer=group(site);
  assemble(hammer,add=>{
    add(box,wood,0,.38,0,.14,.88,.15);
    add(box,0x65508d,0,.81,0,.67,.32,.32);
    add(box,0xcab8ff,.33,.81,0,.14,.4,.4);
    add(round,gold,0,.81,.17,.084);
  });
  const sparks=Array.from({length:7},(_,j)=>part(site,star,j%2?gold:cream,0,0,0,.1));
  return (active,level,quiet,elapsed,remaining)=>{
    site.visible=!!active;
    if(!site.visible)return;
    const h=level===3?1.35:1;
    // Keep tool strokes and the final star burst at real speed, even
    // when a later project takes several minutes to complete.
    const up=quiet?1:clamp(Math.min(elapsed,remaining)/800,0,1);
    frame.scale.y=h;
    frame.position.y=2.25*h*(up-1);
    const swing=elapsed/800,side=Math.floor(swing/2)%2?1:-1;
    const beat=swing%1;
    hammer.visible=!quiet && elapsed>640 && remaining>800;
    hammer.position.set(side*1.51,h*1.94+.15,2.19);
    hammer.scale.x=side;
    hammer.rotation.z=side*(.36-1.55*(1-beat)**3);
    sparks.forEach((spark,j)=>{
      spark.visible=!quiet && elapsed>640;
      if(!spark.visible)return;
      const finish=remaining<800,k=finish?1-remaining/800:beat;
      const a=j*2.4;
      spark.position.set((finish?0:side*2.36)+(finish?2.24:.54)*Math.cos(a)*k,
        (finish?2:1.94*h)+k*(Math.sin(a)+2.4-2.6*k),2.3);
      spark.rotation.z=a+3*k;
      spark.scale.setScalar((finish?.29:.14)*Math.sin(k*Math.PI));
    });
  };
}
