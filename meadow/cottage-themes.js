import * as T from 'three';

// Match the order of the family footpaths. The roof is the colour players
// see from the trail, repeated in the furnishings inside.
export const cottageThemes=[
  {motif:'sprout',roof:0x39ba75,wall:0x17685e,drape:0x459848,rug:0x429968,trim:0xc6f26d},
  {motif:'cloud',roof:0x16cace,wall:0x397cc2,drape:0x6976d4,rug:0x459cca,trim:0x9cfaff},
  {motif:'paw',roof:0xffab29,wall:0xad543a,drape:0x9f372a,rug:0xbd5a38,trim:0xffd262},
  {motif:'crown',roof:0xff557f,wall:0x5f206a,drape:0xbf235d,rug:0xac2160,trim:0xffcf59},
  {motif:'moth',roof:0xb676ef,wall:0x332664,drape:0x7240a0,rug:0x7547a3,trim:0xd3afff},
  {motif:'flame',roof:0xff5730,wall:0x802946,drape:0xd13832,rug:0xc22e42,trim:0xffad45},
  {motif:'planet',roof:0x7084ff,wall:0x192e6d,drape:0x3759be,rug:0x3554a5,trim:0x77f1ea},
  {motif:'sun',roof:0xffbc32,wall:0xd65565,drape:0xeb6539,rug:0xdc5d46,trim:0xffdf64}
];

const cream=0xfff3d5,gold=0xffc54a,rose=0xff7099,mint=0x66efd7;
const sides=[-1,1];

// Shared ornament shapes for the rooflines and the bedrooms.
export function cottageShapes(round) {
  const bow=new T.TorusGeometry(1,.108,8,32,Math.PI);
  const jewel=new T.OctahedronGeometry();
  const flame=new T.Shape();
  flame.moveTo(-.12,1);
  flame.bezierCurveTo(.45,.72,.47,.23,.36,.03);
  flame.quadraticCurveTo(.63,.16,.56,.47);
  flame.bezierCurveTo(1.26,-.44,.45,-1,0,-1);
  flame.bezierCurveTo(-.81,-1,-1.01,-.04,-.56,.29);
  flame.quadraticCurveTo(-.62,.01,-.4,-.11);
  flame.bezierCurveTo(-.48,.39,.05,.48,-.12,1);
  const ember=new T.ExtrudeGeometry(flame,{depth:.14,bevelSize:.035,bevelThickness:.06,bevelSegments:2});
  const moon=new T.Shape();
  moon.moveTo(.45,.9);
  moon.bezierCurveTo(-1.3,1.48,-1.42,-1.3,.29,-.96);
  moon.quadraticCurveTo(.87,-.83,1,-.24);
  moon.bezierCurveTo(.12,-.85,-.49,.46,.45,.9);
  const crescent=new T.ExtrudeGeometry(moon,{depth:.16,bevelThickness:.06,bevelSize:.04,bevelSegments:2});

  function flameCharm(add,u,v,w,r,colour) {
    add(ember,colour,u,v,w,r,r,r);
    add(ember,gold,u,v-r*.22,w+.2*r,r*.72,r*.7,r*.72);
    add(ember,cream,u,v-r*.47,w+.41*r,r*.37,r*.42,r*.37);
  }
  function cloud(add,u,v,w,r) {
    add(round,cream,u,v,w,r,r*.45,r*.48);
    add(round,cream,u-.2*r,v+.26*r,w,.51*r,.54*r,.46*r);
    add(round,cream,u+.42*r,v+.16*r,w,.4*r,.47*r,.44*r);
  }
  function rainbow(add,u,v,w,r,spacing) {
    for(const [i,c] of [rose,gold,mint,0xbfa1ff].entries())
      add(bow,c,u,v,w,r-spacing*i);
  }
  return {rainbow,jewel,flameCharm,crescent,cloud};
}

export function ornaments({round,leaf,star,box,ring}) {
  const {rainbow,jewel,flameCharm,crescent,cloud}=cottageShapes(round);
  function decorate(add,{motif,roof,trim},side,tableX) {
    const x=side*2.77,y=3.35,z=-2.22;
    // The central ornament hangs between two smaller charms.
    for(const j of [-1,0,1]) {
      const u=x+side*j*1.06,v=y+(j<0?.25:j>0?.43:0);
      add(box,trim,u,v+10,-2.53,.021,20,.02);
      add(round,trim,u,v+.49,-2.44,.065);
      if(motif==='sprout'){
        for(let k=0;k<9;k++) {
          const d=k%2?1:-1;
          add(leaf,k%2?0x95e848:0x54c552,u+d*.14,v+.62+k*.48,-2.48,.12,.25,.06,-d*.86);
        }
      }
      // The upper beads and charms are visible on taller screens.
      if(motif!=='sprout'){
        add(round,roof,u,v+1.39,z,.09);
        add(star,trim,u,v+2.22+.43*j,z,.18,.18,.18,-side*.24);
        add(round,cream,u,v+2.67+.43*j,z,.06);
      }
      if(!j)continue;
      if(motif==='moth')add(crescent,gold,u,v,z,.24,.24,.24,.22*side);
      else if(motif==='cloud')add(leaf,mint,u,v,z,.15,.28,.12);
      else if(motif==='crown')add(jewel,j===1?rose:mint,u,v,z,.17,.31,.17);
      else add(star,j===1?trim:cream,u,v,z,.19,.19,.19,side*.28);
    }
    // A smaller companion sits on each bedside table.
    const lamp=side*tableX;
    switch(motif){
      case 'sprout':
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          add(round,side<0?0xff8db4:cream,x+.41*Math.sin(a),y+.41*Math.cos(a),z,.21,.31,.12,-a);
        }
        add(round,gold,x,y,z+.1,.33,.33,.15);
        add(round,0xff4868,lamp,1.78,-.58,.61,.42,.61);
        add(round,0xffe394,lamp,1.59,-.58,.59,.2,.59);
        for(const t of [-1,0,1])
          add(round,cream,lamp+.385*t,1.94+.055*t*t,-.044-.206*t*t,.094,.075,.084);
        break;
      case 'cloud':
        rainbow(add,x,y-.24,z,.82,.145);
        for(const s of sides)cloud(add,x+.66*s,y-.29,z+.1,.38);
        cloud(add,lamp,1.72,-.58,.63);
        break;
      case 'paw':
        for(const [u,v,w,r] of [[x,y,z,.75],[lamp,1.75,-.58,.56]]){
          add(round,cream,u,v-.23*r,w,.72*r,.55*r,.3*r);
          add(round,rose,u,v-.23*r,w+.24*r,.52*r,.39*r,.12*r);
          for(const t of [-1.5,-.5,.5,1.5]){
            const h=v+(.65-.14*t*t)*r;
            add(round,cream,u+t*.5*r,h,w,.23*r,.32*r,.2*r,-t*.22);
          }
        }
        break;
      case 'crown':
        for(const s of sides) {
          add(leaf,gold,x+s*.5,y,z,.27,.56,.14,-s*.53);
          add(round,cream,x+s*.77,y+.46,z,.115);
        }
        add(leaf,gold,x,y+.1,z,.37,.64,.15);
        add(round,gold,x,y-.32,z,.72,.21,.18);
        add(round,cream,x,y+.69,z,.12);
        add(jewel,roof,x,y-.1,z+.17,.2,.27,.13);
        add(jewel,side<0?mint:rose,lamp,1.77,-.58,.68,.64,.68,0,.38);
        add(ring,gold,lamp,1.77,-.58,.56,.56,.56,0,0,Math.PI/2);
        break;
      case 'moth':
        for(const s of sides){
          add(leaf,roof,x+s*.45,y+.24,z,.35,.69,.1,-s*.85);
          add(round,0xff9fcc,x+s*.36,y-.34,z,.25,.39,.09,s*.56);
          add(round,mint,x+s*.55,y+.32,z+.1,.17,.17,.06);
          add(round,cream,x+s*.16,y+.47,z,.04,.32,.04,-s*.48);
        }
        add(round,gold,x,y,z+.11,.135,.47,.12);
        add(crescent,gold,lamp,1.76,-.57,.59,.59,.9,.22);
        add(star,cream,lamp+.2,1.94,-.49,.17,.17,.17);
        break;
      case 'flame':
        flameCharm(add,x,y,z,.83,roof);
        flameCharm(add,lamp,1.78,-.66,.64,roof);
        break;
      case 'planet':
        add(round,side<0?0x9d81ff:0xff76a9,x,y,z+.2,.62,.62,.48);
        add(ring,trim,x,y,z+.2,1.02,.86,.86,0,.49*side,1.17);
        add(round,gold,x+.57*side,y+.61,z,.13);
        add(star,gold,lamp,1.77,-.61,.58,.58,.91,-side*.17);
        break;
      case 'sun':
        for(const [u,v,w,r] of [[x,y,z,.8],[lamp,1.77,-.58,.6]]){
          for(let i=0;i<12;i++){
            const a=Math.PI*i/6;
            add(leaf,gold,u+.72*r*Math.sin(a),v+.72*r*Math.cos(a),w,.13*r,.28*r,.09*r,-a);
          }
          add(round,0xffdd4a,u,v,w,.61*r,.61*r,.25*r);
          add(round,cream,u,v,w+.18*r,.41*r,.41*r,.12*r);
        }
    }
  }
  return {decorate,crescent};
}
