import { clamp, clubDepth, clubSites, pathFloor, trail } from './trail.js';
import { bonus, bonusOffset } from './clubs.js';
import { flightWings } from './club-stage.js';
import { routine } from './routines.js';

const tau=2*Math.PI;
const arc=t=>4*t*(1-t);
const ease=t=>t*t*(3-2*t);

// Props share the helper's visibility, but sit on the path independently
// of its feet. Build each set on first use and sample it from the pose clock.
export function tripAction(character,kit) {
  const sets=new Map();
  let current;
  return (task,p,quiet)=>{
    if(!task){
      if(current)current.stage.visible=false;
      current=null;
      return;
    }
    const {id,item,start}=task,key=item || id;
    if(!sets.has(key)){
      const stage=kit.group(character);
      stage.name='trip '+key;
      const draw=clubAction(id,stage,kit) || gather(id,item,stage,kit);
      sets.set(key,{stage,draw});
    }
    const next=sets.get(key);
    if(current && current!==next)current.stage.visible=false;
    current=next;
    const {stage,draw}=current;
    stage.visible=true;
    stage.position.set(p.x,p.y,trail(p.x)+p.d);
    // A single mid-action pose still identifies the task in reduced motion.
    return {weight:1,...draw(quiet?.69:p.time-start,stage.position)};
  };
}

function bubbles(parent,{group,part,round,ring}){
  const foam=group(parent);
  for(const [x,y,r,colour] of [[0,0,.31,0x32ceff],[.25,.34,.21,0x84f4ff],[.34,-.08,.15,0xc7a2ff]]){
    part(foam,round,colour,x,y,0,r,r,r,true);
    part(foam,ring,0x287bc2,x,y,0,r);
    part(foam,round,0xffffff,x-r*.36,y+r*.41,r*.8,r*.21);
  }
  return foam;
}

function supply(id,item,stage,kit){
  const {assemble,group,round,leaf,box}=kit;
  if(id==='bloom' && !item)return bubbles(stage,kit);
  const prop=group(stage);
  assemble(prop,add=>{
    if(item)return bonus(id,kit,add);
    if(id==='tree'){
      add(round,0xff203c,0,0,0,.36);
      add(leaf,0x7be432,.09,.37,0,.11,.24,.09,-.98);
      add(round,0xffecd4,-.14,.12,.31,.063);
    } else {
      for(const s of [-1,1]){
        add(round,0xff3779,s*.14,0,0,.21,.36,.17,-s*.62);
        add(box,0xffffff,0,.03,.18,.1,.38,.04,s>0?0:Math.PI/2);
      }
    }
  });
  return prop;
}

function gather(id,item,stage,kit){
  const {group,assemble,stem,star}=kit;
  const side=id==='tree'?-1:1,x=clubSites[id],depth=-clubDepth(id);
  const sourceX=x+(item?bonusOffset(id):0);
  const sourceY=pathFloor(x,depth)+(item?.65:id==='bloom'?2.81:1.52);
  const sourceZ=trail(x)+depth+(item?1.02:.45);
  const prize=supply(id,item,stage,kit);
  const basket=group(stage);
  assemble(basket,add=>{
    add(stem,0xc3622a,0,.28,0,.56,.56,.47,Math.PI);
    add(stem,0xffb728,0,.31,0,.54,.13,.46,Math.PI);
    add(stem,0xffd348,0,.57,0,.62,.14,.52,Math.PI);
    add(stem,0x993e29,0,.64,0,.49,.02,.4);
    add(star,0xffffa6,0,.29,.48,.18,.18,.18);
  });
  const caught=prize.clone();
  basket.add(caught);
  caught.position.set(0,.66,0);
  caught.rotation.z=-.32*side;
  return (age,origin)=>{
    // Follow the supply from its landmark to the beak, then flick it
    // into the basket. The dip and spring land on the same two contacts.
    const t=age/1.9%1,reach=ease(clamp(t/.54,0,1)),toss=clamp((t-.54)/.37,0,1);
    const dip=Math.sin(Math.PI*clamp((t-.38)/.32,0,1));
    const pop=arc(toss);
    const bx=side*1.32,bz=.42,beak=side*.82;
    const floor=pathFloor(origin.x+bx,origin.z+bz-trail(origin.x+bx))-origin.y;
    basket.position.set(bx,floor,bz);
    basket.scale.y=1-.2*arc(clamp((t-.85)/.15,0,1));
    caught.scale.setScalar((item?.47:.73)*clamp((age-1.63)*6,0,1));
    prize.position.set((sourceX-origin.x)*(1-reach)+beak*reach-side*.35*arc(reach)+(bx-beak)*toss,
      (sourceY-origin.y)*(1-reach)+1.01*reach+.74*arc(reach)+.86*pop+(floor-.55)*toss,
      (sourceZ-origin.z)*(1-reach)+.65*reach+(bz-.65)*toss);
    prize.rotation.z=side*(.31*Math.sin(t*tau)-.62*pop);
    prize.scale.setScalar((item?.63:1.12)*clamp(Math.min(t,.94-t)*10,0,1));
    return {turn:side*(.68+.28*dip),lean:-side*(.14+.31*dip),pitch:-.36+.48*reach-.42*pop,
      gaze:side*.15,eyes:.16-.32*reach+.27*pop,mouth:.68*dip,ears:.44*dip-.31*pop,
      squish:.19*dip,bounce:.29*pop,glow:pop};
  };
}

function clubAction(id,stage,kit){
  const {part,group,round,stem,cone,ring}=kit;
  if(id==='dance'){
    const dance=routine(group(stage,0,.82,0),kit,'Plum');
    return t=>dance(t/2.2%1);
  }
  if(id==='flying'){
    const wings=flightWings(stage,kit);
    wings.scale.setScalar(1.48);
    return t=>{
      const flap=Math.sin(t*13),rise=.58+.47*Math.sin(t*3);
      wings.position.set(0,.82+rise,-.15);
      wings.rotation.x=.71*flap;
      return {bounce:rise,lean:.29*Math.cos(t*3),pitch:-.28,eyes:.16,ears:.33*flap,kick:flap};
    };
  }
  if(id==='diving'){
    const foam=bubbles(stage,kit);
    const ripple=part(stage,ring,0x60ebff,0,.06,0,1);
    ripple.rotation.x=Math.PI/2;
    return t=>{
      const u=t/2%1,dive=Math.sin(tau*u),lift=arc(u);
      ripple.scale.setScalar(.67+.85*lift);
      foam.position.set(.83+.22*dive,.24+1.94*u,.33);
      foam.scale.setScalar(lift);
      return {bounce:.64*lift,pitch:-.82*dive,eyes:.16*dive,kick:dive,ears:.48*dive,mouth:.6*lift};
    };
  }
  if(id==='fishing'){
    const pole=group(stage,.39,.6,.52);
    part(pole,stem,0x933925,0,.99,0,.055,2,.055);
    part(pole,round,0xffc922,0,.21,0,.17);
    const line=group(stage);
    part(line,stem,0x392355,0,-.49,0,.019,.98,.019);
    part(line,round,0xff862b,0,-1.28,0,.22,.38,.17);
    part(line,cone,0xff4259,0,-1.65,0,.22,.36,.14);
    part(line,round,0xffffff,-.07,-1.14,.15,.074);
    part(line,round,0x422553,-.08,-1.14,.21,.042);
    return t=>{
      const pull=.5-.5*Math.cos(3*t),angle=1.02-.65*pull;
      pole.rotation.z=-angle;
      line.position.set(.39+1.98*Math.sin(angle),.6+1.98*Math.cos(angle),.52);
      line.rotation.z=.27*Math.sin(t*12);
      return {lean:-.34+.6*pull,turn:.62,pitch:.42-.78*pull,gaze:.15,eyes:.32*pull-.16,ears:.45*pull};
    };
  }
}
