import * as T from 'three';

const cream=0xffefce,gold=0xffc54a,plum=0x462362,rose=0xff739b,mint=0x65eed6;
const sides=[-1,1];

// Each item has its own origin so it can grow into place without moving
// the beds. A family may reach all three levels during a single visit.
export function furniture(parent,kit,{cushion,shadow,light,crescent},theme,tableX) {
  const {round,star,leaf,box,group,assemble}=kit;
  const {trim,roof,drape}=theme;
  const shade=new T.Color(drape).multiplyScalar(.48);
  const seatX=tableX+.74,cabinetX=tableX+1.53;
  const stages=[];
  function piece(name,start,x,y,z,draw,size=1) {
    const part=group(parent,x,y,z);
    part.name=name;
    part.visible=false;
    stages.push({part,start,draw,size});
  }

  // Two low velvet seats with piping and a tufted star button.
  function stool(add,part) {
    shadow(part,0,0,2.1,1.7);
    for(const s of sides)for(const t of sides)
      add(round,plum,.41*s,.16,.32*t,.14,.19,.14);
    add(cushion,shade,0,.38,0,1.39,.45,1.14);
    add(cushion,trim,0,.52,0,1.45,.12,1.2);
    add(cushion,roof,0,.65,0,1.47,.28,1.22);
    add(star,gold,0,.41,.6,.15,.15,.15);
  }
  piece('Reading stool',.15,-seatX,0,.99,stool);
  piece('Dressing stool',.63,seatX,0,.99,stool);

  // The taller view on phones reveals the wall above the canopy and
  // the floor near the door. Carry the family colours into both spaces.
  piece('Moon window',.38,0,5.75+.76*tableX,-2.06,(add,part)=>{
    add(round,shade,0,0,0,2.04,2.04,.18);
    add(round,trim,0,0,.08,1.92,1.92,.18);
    add(round,0x26205a,0,0,.15,1.76,1.76,.17);
    add(crescent,gold,-.23,.12,.36,.93,.93,.6,.22);
    light(part,-.23,.12,.6,3);
    for(const [x,y,r] of [[.66,.58,.33],[-1.21,.56,.15],[1.18,-.28,.16],[.05,-1.25,.13]])
      add(star,cream,x,y,.34,r,r,r);
  },.43+.117*tableX);
  piece('Star rug',1.36,0,.04,7.4+1.45*tableX,add=>{
    for(const [r,y,c] of [[1,0,shade],[.96,.02,trim],[.91,.04,drape]])
      add(round,c,0,y,0,4.6*r,.035,3.55*r);
    for(const i of [-1,0,1]){
      const r=i?.52:1.56;
      add(star,i?cream:trim,i*2.61,.09,0,r,r,.1,i*.27,0,-Math.PI/2);
    }
  },.36+.13*tableX);

  function cabinet(add,part,height) {
    shadow(part,0,0,2.8,2.2);
    for(const s of sides){
      add(round,plum,s*.72,.15,.3,.17,.18,.17);
      add(cushion,drape,s*.9,height/2+.1,0,.19,height-.2,.93);
    }
    add(box,shade,0,height/2,-.37,1.74,height-.25,.15);
    add(cushion,roof,0,.25,0,2.02,.24,1.05);
    add(cushion,trim,0,height,0,2.09,.19,1.09);
  }
  piece('Storybook shelf',1.13,-cabinetX,0,-.84,(add,part)=>{
    cabinet(add,part,2.56);
    for(const y of [1.05,1.79])add(cushion,roof,0,y,0,1.8,.14,.94);
    const covers=[rose,0x7eb5ff,gold,mint,0xbd8aff];
    for(const row of [0,1,2]){
      const y=.37+.74*row;
      for(let i=0;i<6;i++){
        const x=-.67+i*.224,h=.45+((i+row*2)%3)*.064;
        add(cushion,covers[(i+row*2)%covers.length],x,y+h/2,.09,.21,h,.6);
        add(box,cream,x,y+.12,.396,.16,.033,.016);
      }
      add(cushion,cream,.62,y+.29,.09,.19,.56,.6,-.32);
    }
    // A little plant above the books.
    add(round,rose,0,2.82,0,.35,.29,.32);
    add(round,cream,0,3,0,.37,.08,.34);
    for(const s of [-1,0,1])
      add(leaf,s?0x65dc68:0xb6ed67,s*.23,3.26-.11*s*s,0,.14,.35,.11,-s*.9);
  });
  piece('Dresser and mirror',1.58,cabinetX,0,-.84,(add,part)=>{
    cabinet(add,part,1.6);
    for(const y of [.65,1.21]) {
      add(cushion,roof,0,y,.3,1.64,.52,.45);
      for(const s of sides)add(round,gold,s*.48,y,.58,.095);
    }
    add(round,drape,0,2.48,-.19,.89,1.06,.18);
    add(round,trim,0,2.48,-.1,.83,1,.15);
    add(round,0xa0e1fc,0,2.48,-.02,.72,.89,.14);
    for(const i of [0,1])add(cushion,cream,-.28+i*.19,2.69,.114,.081,.6-i*.2,.024,-.56);
    add(star,gold,0,3.45,.013,.23,.23,.22);
    for(const s of sides){
      add(round,s<0?rose:mint,s*.68,1.85,.25,.16,.19,.13);
      add(round,gold,s*.68,2.05,.25,.09,.08,.08);
    }
  });

  // Soft toys sit on the earlier stools. Keep the mirror and book
  // spines visible behind them.
  for(const s of sides)piece('Plush toy',s<0?2.11:2.35,s*seatX,.77,.99,add=>{
    const colour=s<0?trim:roof;
    for(const t of sides){
      add(leaf,colour,t*.35,.85,0,.2,.39,.13,-t*.72);
      add(leaf,rose,t*.35,.85,.06,.13,.29,.11,-t*.72);
    }
    add(round,colour,0,.48,0,.51,.56,.42);
    add(round,cream,0,.51,.25,.44,.37,.22);
    for(const t of sides){
      add(round,plum,t*.18,.58,.45,.072,.09,.05);
      add(round,cream,t*.18-.02,.618,.493,.023);
      add(round,rose,t*.28,.46,.426,.058,.032,.026);
      add(round,0xffae36,t*.23,.09,.23,.17,.105,.19);
    }
    add(round,0xff9129,0,.445,.49,.104,.067,.071);
    add(star,gold,0,.917,.266,.12,.12,.11);
  });

  piece('Star canopy',2.69,0,5.3,-1.73,(add,part)=>{
    add(cushion,gold,0,1.13,0,15.3,.14,.25);
    add(round,trim,0,.53,.25,.42,.46,.14);
    add(star,gold,0,.49,.42,.32,.32,.3);
    for(const s of sides){
      // Draped fabric with a gold hem and strings of star lanterns.
      for(let j=0;j<17;j++){
        const x=s*(.22+j*.44),bottom=.15-.68*Math.sin(Math.PI*j/16);
        add(cushion,trim,x,bottom/2+.51,0,.58,1.28-bottom,.33);
        add(cushion,j%2?drape:roof,x,bottom/2+.58,.03,.58,1.21-bottom,.37);
      }
      for(let i=0;i<16;i++){
        const x=.31+i*.414,y=-.19-.73*Math.sin(i*Math.PI/15);
        const next=-.19-.73*Math.sin((i+1)*Math.PI/15);
        if(i<15)add(box,gold,s*(x+.207),(y+next)/2,.22,.47,.032,.028,s*Math.atan2(next-y,.414));
        if(i%3===0){
          add(star,i%2?gold:cream,s*x,y-.12,.25,.17,.17,.15,s*.19);
          light(part,s*x,y-.12,.39,.97);
        }else add(round,i%2?trim:rose,s*x,y,.25,.067);
      }
    }
  });

  let previous;
  return ({level,progress},quiet)=>{
    if(previous===level && !progress)return;
    previous=progress?undefined:level;
    for(const stage of stages){
      const {part,start,draw,size}=stage;
      const amount=T.MathUtils.smoothstep(level+progress,start,start+.2);
      part.visible=amount>0;
      if(!part.visible)continue;
      if(!part.children.length)assemble(part,add=>draw(add,part));
      part.scale.setScalar(quiet?size:size*amount);
    }
  };
}
