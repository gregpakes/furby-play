import {glint,radialTexture} from './shapes.js';
import * as T from 'three';

// The front faces +Z. Share moulds between the buildings, but assemble each
// addition in its own group so it can rise independently of the old walls.
const sides=[-1,1],pi=Math.PI;
const ivory=0xfff5cf,gold=0xffaf19,lemon=0xffdf49,ink=0x172346,sea=0x056589,
  mint=0x33e1ce,scarlet=0xf23343,walnut=0x76332b,cedar=0xc3622a;

function mould(draw,bevel=.04){
  const path=new T.Shape();
  draw(path);
  path.closePath();
  return new T.ExtrudeGeometry(path,{depth:1,curveSegments:6,bevelThickness:.06,bevelSize:bevel,bevelSegments:2})
    .translate(0,0,-.5);
}

function turned(points,segments=24){
  return new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),segments);
}

// Inset a highlight into the glass, from deep blue at the top to turquoise
// at the bottom. The rim, reflection and fasteners sit above the lens.
function lens(){
  const glass=new T.SphereGeometry(1,16,10);
  const p=glass.attributes.position,tint=[];
  const top=new T.Color(0x112569),bottom=new T.Color(0x3affef);
  for(let i=0;i<p.count;i++){
    const t=.5-.48*p.getY(i);
    tint.push(...top.clone().lerp(bottom,t*t).toArray());
  }
  glass.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  return glass;
}

function porthole(kit,add,x,y,z,r,frame=gold,bolts=false){
  const {round,bud,glass,rim}=kit;
  add(round,ink,x,y,z,r,r,r*.37);
  add(rim,frame,x,y,z+r*.24,r*.84);
  add(glass,0xffffff,x,y,z+r*.29,r*.71,r*.71,r*.36);
  add(round,0xffffff,x-r*.24,y+r*.28,z+r*.61,r*.215,r*.096,r*.045,.62);
  add(bud,ivory,x-r*.39,y+r*.04,z+r*.62,r*.066);
  if(bolts)for(let i=0;i<8;i++){
    const a=i*pi/4;
    add(bud,ink,x+r*.84*Math.cos(a),y+r*.84*Math.sin(a),z+r*.38,r*.055);
  }
}

function beam(add,shape,color,x1,y1,x2,y2,z,width){
  add(shape,color,(x1+x2)/2,(y1+y2)/2,z,width,Math.hypot(x2-x1,y2-y1),width,-Math.atan2(x2-x1,y2-y1));
}

function harbour({base,open,wings,crown,kit,move}){
  const {box,round,bud,leaf,star,rim,drum,arch}=kit;
  const teal=0x08777d,lagoon=0x0cb5ae,red=0xfd4932;
  const gable=mould(p=>{
    p.moveTo(-2.1,0);
    p.bezierCurveTo(-1,.08,-.62,.98,0,1.22);
    p.bezierCurveTo(.62,.98,1,.08,2.1,0);
    p.lineTo(2.1,.21);
    p.bezierCurveTo(1.2,.41,.67,1.36,0,1.55);
    p.bezierCurveTo(-.67,1.36,-1.2,.41,-2.1,.21);
  });
  function pier(add,x,w){
    add(box,walnut,x,-.405,0,w,1.26,2.96);
    for(let i=0;i<6;i++)add(box,i%2?cedar:0xe68638,x,.22,-1.05+i*.52,w,.18,.5);
    add(box,walnut,x,.04,1.74,w,.21,.18);
    for(const s of sides)add(drum,cedar,x+s*(w/2-.21),-.36,1.61,.138,.96,.138);
  }
  function post(add,x){
    add(drum,walnut,x,.02,1.64,.135,1.38,.135);
    add(drum,ivory,x,.51,1.64,.165,.13,.165);
    add(round,0xffbb56,x,.7,1.64,.15,.07,.15);
  }
  base(add=>{
    pier(add,0,4.12);
    for(let i=0;i<9;i++){
      add(box,i%2?lagoon:0x13c4b4,0,.38+i*.232,0,3.44,.217,2.46);
    }
    add(box,teal,0,1.49,0,3.38,2.4,2.4);
    add(arch,ivory,0,.34,1.3,.75,1.08,.27);
    add(arch,walnut,0,.33,1.48,.625,1,.19);
    add(arch,cedar,0,.34,1.6,.53,.93,.13);
    for(const s of sides){
      add(box,ivory,s*1.6,1.32,1.22,.17,2.05,.23);
      post(add,s*1.88);
      porthole(kit,add,s*1.14,1.53,1.32,.39,ivory);
      add(box,walnut,s*1.15,1.08,1.42,.88,.11,.36);
      for(let j=-1;j<2;j++){
        add(leaf,0x44ae3e,s*1.16+.21*j,1.11,1.64,.14,.21,.11,-j*.7);
        add(bud,j?scarlet:lemon,s*1.16+.185*j,1.21+.06*(j===0),1.718,.095);
      }
    }
    for(let j=0;j<3;j++){
      add(box,0x984129,-.277+j*.277,.907,1.684,.024,1.115,.019);
    }
    for(let i=0;i<4;i++){
      add(box,walnut,0,-.01-i*.16,1.98+i*.27,1.56,.55,.37);
      add(box,0xf39845,0,.26-i*.16,2+i*.27,1.61,.09,.36);
    }
    // Double eaves, a cream bargeboard and a raised ridge over the gable.
    add(gable,walnut,0,2.11,.01,1.02,1,3.08);
    add(gable,red,0,2.3,.03,1.05,1,3.22);
    add(gable,ivory,0,2.19,1.85,1,.97,.13);
    add(gable,0xc32631,0,2.38,1.93,1.01,.99,.09);
    for(let i=0;i<5;i++)add(gable,i%2?0xff682b:red,0,2.44,1.46-i*.7,1.02,1,.17);
    for(const s of sides) add(round,gold,2.12*s,2.47,1.91,.13);
    add(mould(p=>{p.moveTo(-1.85,0);p.lineTo(0,1.33);p.lineTo(1.85,0);}),teal,0,2.16,0,1,1,2.42);
    // A carved fish over the door.
    add(round,ink,0,2.58,1.62,.94,.56,.18);
    add(round,0x12d5c5,.11,2.62,1.8,.59,.35,.15);
    for(const s of sides)add(leaf,mint,-.52,2.61+s*.105,1.8,.17,.29,.09,s*.66);
    add(leaf,gold,.07,2.56,1.94,.102,.18,.07,1.16);
    add(bud,ink,.43,2.69,1.955,.072);
    add(bud,ivory,.416,2.714,2.019,.022);
    add(round,0x8df9ef,.083,2.81,1.922,.134,.039,.034,.121);
  });
  open(add=>{
    porthole(kit,add,0,1.46,1.7,.324);
    add(round,gold,.34,.88,1.75,.09);
    // Red and white lifebuoy.
    add(rim,scarlet,-1.23,.7,1.88,.375);
    for(let i=0;i<4;i++)add(box,ivory,-1.23+.37*Math.cos(i*pi/2),.7+.37*Math.sin(i*pi/2),1.89,.145,.15,.14);
  });
  const canopy=turned([[0,0],[1,0],[1.01,.1],[.82,.18],[.54,.49],[.23,.88],[0,1]]);
  wings(add=>{
    for(const s of sides){
      const x=s*2.51;
      pier(add,s*2.72,1.36);
      post(add,s*3.26);
      add(drum,0x135481,x,1.21,0,.9,2.03,1.1);
      add(drum,lagoon,x,1.29,0,.92,1.75,1.13);
      porthole(kit,add,x,1.23,1.14,.55,gold,true);
      add(canopy,sea,x,2.06,0,1.08,1.14,1.28);
      add(canopy,0x1585c7,x,2.32,0,.86,.98,1);
      add(drum,gold,x,3.36,0,.045,.76,.045);
      add(bud,gold,x,3.78,0,.107);
      add(kit.cone,scarlet,x+s*.315,3.52,0,.204,.68,.055,-s*pi/2);
      for(let j=-3;j<=3;j++){
        const a=j*.42;
        add(round,j%2?ivory:red,x+Math.sin(a)*.99,2.06,1.2*Math.cos(a),.234,.227,.29);
      }
    }
  });
  crown(add=>{
    const tower=turned([[1,0],[.913,.52],[.898,1],[0,1]]);
    for(let i=0;i<4;i++) add(tower,i%2?ivory:scarlet,0,2.95+i*.55,-.31,1.21-i*.118,.565,1.21-i*.118);
    porthole(kit,add,0,4.39,.66,.29,ink);
    add(drum,ink,0,5.08,-.31,1.23,.24,1.23);
    add(drum,gold,0,5.18,-.31,1.25,.08,1.25);
    for(let j=0;j<12;j++){
      const a=j*pi/6;
      add(drum,ink,1.15*Math.cos(a),5.39,-.31+1.15*Math.sin(a),.032,.42,.032);
    }
    add(kit.ring,ink,0,5.61,-.31,1.16,1.16,.76,0,0,pi/2);
    add(drum,0xff8e1d,0,5.71,-.31,.74,1.01,.74);
    for(const s of sides)add(drum,ink,s*.61,5.74,.19,.064,1.04,.064);
    add(drum,ink,0,6.21,-.31,1,.16,1);
    add(canopy,red,0,6.24,-.31,1.08,.68,1.08);
    add(round,gold,0,6.97,-.31,.155);
  });
  const beacon=move(crown,'Rotating beacon',0,5.8,-.31,add=>{
    for(const s of sides){
      add(round,lemon,0,0,s*.74,.43,.43,.21);
      add(star,ivory,0,0,s*.96,.31,.31,.18);
    }
  },(obj,t)=>obj.rotation.y=t*1.9);
  kit.glow(beacon,[[0,0,1],[0,0,-1]],0xffba28,2.65);
}

// Round out each stitched panel between two seams. Split the colour at the
// seam itself so the stripes stay sharp even on a small distant balloon.
function envelope(colors){
  const panels=12,detail=6;
  const profile=[[.23,0],[.26,.1],[.42,.21],[.64,.32],[.87,.44],[.99,.56],
    [1,.67],[.94,.78],[.79,.87],[.58,.94],[.33,.98],[0,1]];
  const geo=turned(profile,panels*detail);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const bulge=1+.062*Math.sin(pi*(Math.floor(i/profile.length)%detail)/detail);
    p.setXYZ(i,p.getX(i)*bulge,p.getY(i),p.getZ(i)*bulge);
  }
  geo.computeVertexNormals();
  const stitched=geo.toNonIndexed(),rgb=[];
  const vertices=stitched.attributes.position.count/panels;
  for(let i=0;i<panels;i++){
    const tint=new T.Color(colors[i%colors.length]);
    for(let j=0;j<vertices;j++){
      const y=stitched.attributes.position.getY(i*vertices+j),light=.46+.67*y;
      rgb.push(tint.r*light,tint.g*light,tint.b*(.4+.6*light));
    }
  }
  stitched.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  return stitched;
}

function airfield({base,open,wings,crown,kit,move}){
  const {round,drum,box,leaf,bud,star,rim}=kit;
  const copper=0xe76b27,royal=0x23429e;
  const wing=mould(p=>{
    p.moveTo(0,.06);p.quadraticCurveTo(.7,0,1.28,.32);
    p.quadraticCurveTo(1.06,-.23,.1,-.17);
  });
  const striped=envelope([0xff4649,0xff8220,ivory,0xfe3d4d]);
  const indigo=envelope([0xb758ff,0x6541ee,0xf446b5]);
  function balloon(add,fabric,x,y,z,r,h){
    add(fabric,0xffffff,x,y,z,r,h,r,0,pi/12);
    add(drum,ink,x,y+.13*r,z,.32*r,.22*r,.32*r);
    add(drum,gold,x,y+.19*r,z,.37*r,.11*r,.37*r);
    add(round,lemon,x,y+h,z,.25*r,.1*r,.25*r);
    // A garland of gold braid across the gores.
    for(let i=-3;i<4;i++){
      const a=i*pi/6;
      add(round,gold,x+.79*r*Math.sin(a),y+h*.405,z+.79*r*Math.cos(a),.266*r,.096*r,.11*r,0,a);
      add(bud,ivory,x+.77*r*Math.sin(a),y+h*.367,z+.77*r*Math.cos(a),.063*r);
    }
  }
  base(add=>{
    add(drum,ink,0,-.235,0,2.09,.94,1.61);
    add(drum,royal,0,.174,0,2.11,.185,1.63);
    add(drum,gold,0,.286,0,2.087,.068,1.61);
    for(let i=-4;i<=4;i++)add(round,ivory,2.11*Math.sin(i*.32),.151,1.64*Math.cos(i*.32),.064);
    for(const s of sides){
      beam(add,box,walnut,s*.54,1.25,s*1.49,2.98,.26,.064);
      beam(add,box,walnut,s*.91,1.24,s*.61,2.53,.43,.064);
    }
    const basket=turned([[.78,0],[.91,.14],[1,.98],[.94,1],[0,1]]);
    add(basket,walnut,0,.26,0,1.17,1.16,.89);
    for(let j=0;j<4;j++){
      const r=.97+j*.059;
      add(drum,j%2?copper:0xff9b35,0,.56+j*.21,0,r,.175,r*.76);
    }
    add(drum,sea,0,1.37,0,1.28,.19,.98);
    add(drum,gold,0,1.48,0,1.26,.07,.98);
    balloon(add,striped,0,1.65,0,1.76,2.97);
    for(let i=0;i<4;i++)add(box,cedar,(i-1.5)*.51,.9,.88-Math.abs(i-1.5)*.13,.098,.91,.13);
  });
  open(add=>{
    porthole(kit,add,0,.9,.94,.37);
    for(const s of sides){
      // Braided moorings, two ballast sacks and finials on the landing pad.
      add(drum,royal,s*1.62,.48,.51,.133,.768,.133);
      add(round,lemon,s*1.62,.9,.51,.155);
      beam(add,box,walnut,s*1.62,.82,s*1.08,1.41,.51,.074);
      add(leaf,0xffcb76,s*.927,.855,.679,.21,.315,.19,s*.22);
      add(round,walnut,s*.876,1.125,.7,.139,.057,.153);
    }
    for(const s of sides){
      for(let i=0;i<3;i++)add(wing,i===1?lemon:ivory,s*.38,3.65-i*.17,1.79,.73-.1*i,.59,.17,0,s<0?pi:0);
    }
    add(round,ink,0,3.53,1.87,.57,.57,.14);
    add(rim,gold,0,3.53,2,.51);
    add(star,ivory,0,3.54,2.12,.404,.404,.26);
  });
  wings(add=>{
    // An enclosed passenger gondola with a row of skylights.
    add(round,royal,0,.98,.18,1.66,.79,1.14);
    add(drum,sea,0,1.5,.12,1.38,.24,.96);
    add(drum,gold,0,1.6,.12,1.41,.088,1);
    for(let i=-1;i<=1;i++)porthole(kit,add,i*.8,1,1.29-i*i*.13,.374,ivory);
    for(const s of sides){
      for(let i=0;i<3;i++)add(wing,[gold,scarlet,ivory][i],s*1.07,1.4-i*.33,0,2.16-i*.27,1.49,1.23,0,s<0?pi:0);
      const x=2.28*s;
      add(round,royal,x,1.25,.67,.71,.71,1.08);
      add(round,ink,x,1.25,1.37,.59,.6,.43);
      add(rim,gold,x,1.25,1.57,.565);
    }
  });
  for(const s of sides){
    move(wings,'Propeller',s*2.28,1.25,1.87,add=>{
      for(let i=0;i<3;i++){
        const a=i*2*pi/3+.55;
        add(leaf,mint,.51*Math.sin(a),.51*Math.cos(a),0,.174,.49,.13,-a);
        add(round,ivory,.81*Math.sin(a),.81*Math.cos(a),.02,.123,.11,.095,-a);
      }
      add(round,scarlet,0,0,.14,.235);
      add(bud,gold,0,0,.33,.11);
    },(obj,t)=>obj.rotation.z=s*t*3.6);
  }
  crown(add=>{
    for(const s of sides){
      const x=s*2.21;
      for(const dir of sides)beam(add,box,ink,s*(1.53+dir*.48),1.42,x+s*dir*.25,3.82,-.59,.055);
      balloon(add,indigo,x,3.38,-.57,1.22,2.94);
      add(star,gold,x,5.22,.76,.56,.56,.35,-s*.19);
      add(star,ivory,x,5.22,.85,.33,.33,.24,-s*.19);
      for(const dir of sides)add(star,ivory,x+dir*.61,5.33+dir*.29,.63,.137);
    }
  });
}

// A bathysphere with an enamel shell, brass fittings and a seabed of
// branching coral. The outer diving bells flank the original airlock.
function reef({base,open,wings,crown,kit,move}){
  const {box,drum,round,bud,leaf,star,rim,glass}=kit;
  const deep=0x17346f,orange=0xff6920,coral=0xff4e66;
  const fin=mould(p=>{
    p.moveTo(0,0);p.quadraticCurveTo(-.4,.55,-1,.61);
    p.quadraticCurveTo(-.76,0,-1,-.61);
    p.quadraticCurveTo(-.4,-.55,0,0);
  });
  function garden(add,x,y,z,s){
    for(let j=-1;j<=1;j++){
      const dx=x+j*.23;
      add(leaf,j?0x04d0a6:0x62e05d,dx,y+.29,z,.151,.49-.09*j,.136,-j*.51);
      add(round,j?0x2361aa:0x19538c,dx,y+.04,z+.1,.24,.24,.19);
    }
    // The branches are short pipes with rounded ends.
    for(const [a,b,c,d] of [[0,0,.1,1.04],[.06,.43,-.17,.6],[-.17,.6,-.17,.79],[.08,.62,.3,.78],[.3,.78,.3,.94]]){
      beam(add,box,coral,x+a*s,y+b,x+c*s,y+d,z+.26,.14);
      add(bud,coral,x+c*s,y+d,z+.26,.092);
    }
    add(star,0xff9323,x-.29*s,y+.25,z+.4,.213,.213,.19,-s*.38);
  }
  base(add=>{
    // A little tide pool beds the hull into the hillside.
    add(drum,deep,0,-.272,0,2.22,.829,1.91);
    add(drum,0x23cde8,0,.137,0,2.209,.123,1.908);
    add(kit.ring,ivory,0,.17,0,2.17,1.91,1.5,0,0,pi/2);
    add(drum,mint,0,.19,0,2.02,.15,1.48);
    add(round,sea,0,.44,0,1.88,.53,1.31);
    add(fin,orange,-1.44,1.7,-.18,.86,1.16,.4);
    add(round,orange,0,2.67,0,1.03,.71,.82);
    add(round,gold,0,1.64,0,2.04,1.27,1.34);
    add(round,0xffdd32,0,1.8,0,2,1.18,1.35);
    add(drum,deep,0,2.94,0,.96,.21,.73);
    for(let i=-1;i<=1;i++)porthole(kit,add,i*.43,3.12,.66-i*i*.06,.186,ivory);
    // The snorkel bends at the elbow and ends in a glass eyepiece.
    add(drum,deep,0,3.64,0,.146,.83,.146);
    add(round,deep,0,4,0,.153);
    add(drum,deep,.34,4,0,.15,.69,.15,pi/2);
    add(drum,orange,.65,4,0,.27,.29,.27,pi/2);
    add(round,mint,.805,4,0,.09,.212,.212);
    for(const s of sides){
      porthole(kit,add,s*1.29,1.78,1,.38,deep);
      add(leaf,orange,s*1.42,1.05,.87,.26,.71,.37,-s*1.27);
      garden(add,s*1.48,.06,1.38,s);
    }
    porthole(kit,add,0,1.6,1.32,.975,deep,true);
    add(rim,lemon,0,1.6,1.65,.695,.695,.46);
  });
  move(open,'Clownfish',0,1.54,2,add=>{
    add(round,orange,0,0,0,.365,.232,.117);
    add(round,ivory,-.059,0,.014,.085,.234,.12);
    add(fin,orange,-.226,0,0,.342,.312,.127);
    add(bud,ink,.193,.05,.115,.049);
  },(obj,t)=>{
    obj.position.x=.07*Math.sin(1.56*t);
    obj.position.y=1.54+.05*Math.sin(3.12*t);
    obj.rotation.z=.13*Math.cos(3.12*t);
  });
  open(add=>{
    for(let i=0;i<3;i++)add(rim,ivory,.384+.077*(i%2),1.67+.14*i,2.01,.071-.012*i);
  });
  wings(add=>{
    for(const s of sides){
      const x=s*2.36;
      add(drum,deep,x,1.24,0,.842,3.17,.93);
      add(drum,sea,x,1.51,0,.868,2.18,.94);
      add(round,0x00c4ca,x,2.76,0,.846,.84,.917);
      for(const y of [.36,2.64]){
        add(drum,gold,x,y,0,.915,.16,1);
        add(drum,orange,x,y-.106,0,.885,.083,.944);
      }
      porthole(kit,add,x,1.86,.93,.645,lemon,true);
      for(let j=-1;j<=1;j++)add(box,ink,x+j*.228,.843,.934,.116,.352,.075);
      add(drum,deep,x,3.55,0,.271,.239,.265);
      add(round,coral,x,3.78,0,.203,.249,.203);
      garden(add,x+s*.43,.026,1.16,s);
    }
  });
  crown(add=>{
    // Bell-shaped observation window and a scallop shell holding a pearl.
    add(round,deep,0,4.23,-.21,1.852,1.81,1.3);
    add(glass,0xffffff,0,4.35,.68,1.622,1.642,1.085);
    add(kit.ring,mint,0,4.33,.84,1.631,1.667,1.42);
    add(kit.ring,lemon,0,4.325,1.434,1.49,1.514,.99);
    // The brass saddle covers the old periscope where it meets the dome.
    add(drum,deep,0,3.056,-.17,1.59,.336,1.311);
    add(drum,gold,0,3.233,-.17,1.638,.102,1.356);
    add(drum,mint,0,2.882,-.17,1.435,.086,1.588);
    for(let i=-3;i<=3;i++){
      const a=.368*i;
      add(round,i%2?0xfa4b99:0xff92d6,.67*Math.sin(a),4+.67*Math.cos(a),1.66,.306,.732,.155,-a);
    }
    add(round,0xfff8ee,0,4.35,1.98,.557);
    add(kit.spark,0xffffff,-.196,4.59,2.528,.082,.092,.05);
    add(kit.spark,0xffffff,.34,4.695,2.46,.221,.297,.2);
    add(kit.spark,ivory,-.391,4.173,2.407,.136,.169,.2);
    for(let j=-3;j<=3;j++)add(leaf,j%2?0x9328ca:0xc065ed,j*.252,3.83+.028*j*j,2.262,.24,.446,.173,-j*.434);
    add(star,lemon,0,3.78,2.443,.24);
    add(round,ivory,-.813,5.45,1.35,.337,.086,.061,.674);
    add(bud,ivory,-1.17,5.149,1.378,.102);
    for(const s of sides){
      for(let j=0;j<3;j++){
        const a=.54+j*.24;
        add(bud,gold,s*1.79*Math.sin(a),4.29+1.79*Math.cos(a),.29,.081);
      }
    }
  });
  kit.glow(crown.group,[[0,4.34,2.586]],0xffc6fc,1.45);
  for(const s of sides)move(crown,'Bubbles',2.52*s,4.26,0,add=>{
    for(let i=0;i<3;i++){
      const r=.257-.04*i;
      add(round,0x59eafa,i%2?s*.356:0,.572*i,0,r);
      add(bud,ivory,(i%2?s*.356:0)-r*.27,.572*i+r*.38,r*.85,r*.257);
    }
  },(obj,t)=>obj.position.y=4.31+.132*Math.sin(t*2+s));
}

// A jukebox surrounds a little stage. The proscenium, loudspeakers and
// upper truss are separate tiers, each with its own line of footlights.
function theatre({base,open,wings,crown,kit,move}){
  const {arch,box,round,bud,drum,star,rim}=kit;
  const violet=0x5b21ac,pink=0xff2885,aqua=0x18ecff,plum=0x30134f;
  const arc=new T.TorusGeometry(1,.061,8,36,pi);
  const cabinet=mould(p=>{
    p.moveTo(-.75,0);p.lineTo(.75,0);p.lineTo(.75,2.98);
    p.quadraticCurveTo(.75,3.5,.26,3.5);p.lineTo(-.26,3.5);p.quadraticCurveTo(-.75,3.5,-.75,2.98);
  });
  // Fold the velvet in depth. The fabric gathers at the tieback and
  // spreads over the floor, with the creases kept dark between pleats.
  function velvet(s){
    const cloth=new T.PlaneGeometry(1,1,32,12);
    const p=cloth.attributes.position,rgb=[];
    for(let i=0;i<p.count;i++){
      const u=.5+s*p.getX(i),v=p.getY(i)+.5;
      const a=u*8*pi,pleat=Math.cos(a);
      const spread=v<.333?.365*(1-3*v)**2:.876*(v-.333)*1.547;
      const x=1.15-spread+u*(.43+spread);
      const light=.664+.32*pleat-.23*Math.exp(-((v-.333)**2)*101);
      p.setXYZ(i,s*x,.42+v*2.16+.169*v*u-.065*pleat*v,1.74+.091*pleat+.09*(1-v));
      rgb.push(light,.53*light,.39+.54*light);
    }
    cloth.computeVertexNormals();
    cloth.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    return cloth;
  }
  base(add=>{
    add(arch,plum,0,.12,0,1.858,2.12,2.33);
    add(arch,pink,0,.18,1.22,1.8,2.06,.27);
    add(arch,plum,0,.22,1.39,1.44,1.86,.136);
    // Parallel tubes follow the crest all the way to the stepped stage.
    for(const [r,c] of [[1.83,violet],[1.653,aqua],[1.486,gold]]){
      add(arc,c,0,2.35,1.43,r,r,1.65);
      for(const s of sides)add(drum,c,s*r,1.29,1.43,.061*r,2.13,.095);
    }
    for(let i=-7;i<=7;i++){
      const a=i*pi/15;
      add(bud,ivory,1.319*Math.sin(a),2.35+1.319*Math.cos(a),1.61,.069);
    }
    for(const s of sides){
      add(velvet(s),0xfe2968,0,0,0,1);
      add(round,gold,s*1.351,1.13,1.889,.307,.089,.122,s*.17);
      add(kit.cone,lemon,s*1.132,.962,1.956,.085,.31,.085,-s*.22);
      add(bud,gold,s*1.105,1.098,1.993,.096);
      for(let i=0;i<3;i++)add(box,ivory,s*1.67,.72+i*.168,1.6,.5,.078,.14);
    }
    for(let i=0;i<3;i++){
      add(drum,[plum,violet,pink][i],0,-.379+i*.286,.38,2.24-i*.123,i?.36:.812,2.01-i*.176);
    }
    for(let i=-7;i<=7;i++){
      const a=i*.185;
      add(bud,i%2?ivory:lemon,1.98*Math.sin(a),.224,.38+1.649*Math.cos(a),.082);
    }
  });
  open(add=>{
    // A neon eighth-note emblem above the stage.
    add(round,plum,0,2.962,1.69,.897,.897,.145);
    add(rim,pink,0,2.962,1.818,.777,.777,.61);
    for(const s of sides){
      add(box,aqua,.14+s*.275,3.02+s*.077,1.97,.124,.694,.134);
      add(round,aqua,s*.275,2.716+s*.077,1.987,.226,.153,.09,.349);
    }
    add(box,aqua,.14,3.348,1.97,.693,.16,.14,.276);
    for(const s of sides)add(star,ivory,s*.426,1.83,1.746,.163,.163,.13,s*.28);
  });
  kit.glow(open.group,[[0,3,2.13]],0xfe3abb,3.34);
  for(const parity of [0,1])move(open,'Equaliser',0,.515,1.61,add=>{
    for(let i=-4+parity;i<=4;i+=2){
      const h=.46+.47*(.5+.5*Math.sin(3*i+1));
      add(box,[aqua,pink,lemon][(i+4)%3],i*.167,.5*h,0,.105,h,.088);
    }
  },(obj,t)=>obj.scale.y=.87+.205*Math.sin(6*t+parity*pi));
  wings(add=>{
    for(const s of sides){
      const x=2.54*s,edge=s>0?aqua:pink;
      add(cabinet,violet,x,0,.05,1.069,1.058,1.84);
      add(cabinet,edge,x,.02,1.038,1,1.014,.275);
      add(cabinet,plum,x,.14,1.197,.902,.944,.16);
      for(const [y,r] of [[1.366,.59],[2.641,.451]]){
        add(round,ink,x,y,1.32,r,r,.18);
        add(rim,edge,x,y,1.42,r*.906,r*.906,.46);
        add(rim,violet,x,y,1.49,r*.646,r*.646,.327);
        add(round,edge,x,y,1.537,r*.386,r*.386,.141);
        add(bud,ivory,x-r*.1,y+r*.1,1.664,.06);
      }
      for(let i=-1;i<=1;i++)add(bud,lemon,x+i*.239,3.285,1.323,.078);
    }
    add(box,plum,0,-.29,1.038,6.83,1.346,2.088);
    add(box,0x851bec,0,.043,1.873,6.744,.088,.56);
    add(box,violet,0,.248,1.717,6.93,.374,1.037);
    for(let i=-8;i<=8;i++){
      const color=[aqua,0xc08ffc,pink,lemon][(i+8)%4];
      add(box,color,i*.402,.254,2.244,.347,.216,.107);
      add(box,i%2?0xffddf7:plum,i*.402,.431,1.974,.4,.051,.5);
    }
  });
  crown(add=>{
    for(const [i,color] of [plum,pink,gold,aqua,violet].entries()){
      const r=3.014-i*.238;
      add(arc,color,0,3.555,0,r,r,3.36);
    }
    for(let i=-9;i<=9;i++){
      const a=i*pi/20;
      add(bud,ivory,3.046*Math.sin(a),3.555+3.046*Math.cos(a),.237,.082);
    }
    add(drum,lemon,0,6.06,1.24,.058,1.09,.058);
    for(const s of sides){
      add(star,plum,s*2.54,3.926,1.115,.712,.712,.35,s*.19);
      add(star,lemon,s*2.54,3.926,1.277,.579,.579,.326,s*.19);
      add(star,ivory,s*2.54,3.926,1.393,.286,.286,.276,s*.19);
      add(star,ivory,s*1.37,4.675,.87,.209,.209,.158,-s*.18);
    }
  });
  kit.glow(crown.group,[[-.46,5.4,2.087],[.56,4.91,2.087]],0x9cefff,2.25);
  crown(add=>{
    add(kit.spark,0xffffff,-.46,5.4,2.187,.239,.316,.2);
    add(kit.spark,ivory,.56,4.91,2.187,.154,.198,.2);
  });
  move(crown,'Mirror ball',0,4.993,1.24,add=>{
    add(kit.egg,plum,0,0,0,.886);
    const tiles=[0x57edff,0x4c7ce0,0xb446fa,0xff8ce3,ivory];
    for(let j=-4;j<=4;j++)for(let i=0;i<18;i++){
      const a=j*.335,b=i*pi/9,r=Math.cos(a);
      const tint=tiles[(i+2*j+10)%5];
      add(box,tint,.884*r*Math.sin(b),.884*Math.sin(a),.884*r*Math.cos(b),
        .282*r,.267,.096,0,b,-a);
    }
  },(obj,t)=>obj.rotation.y=t*.91);
}

export function clubModels(shapes){
  const glowMap=radialTexture();
  function glow(group,points,color,size){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    const material=new T.PointsMaterial({color,size,map:glowMap,blending:T.AdditiveBlending,
      transparent:true,depthWrite:false,opacity:.66});
    group.add(new T.Points(geometry,material));
  }
  const kit={...shapes,glow,spark:glint(),drum:new T.CylinderGeometry(1,1,1,24),glass:lens(),
    rim:new T.TorusGeometry(1,.177,8,24),
    arch:mould(p=>{p.moveTo(-1,0);p.lineTo(-1,1);p.bezierCurveTo(-1,2.27,1,2.27,1,1);p.lineTo(1,0);})};
  function section(group){
    const build=draw=>kit.assemble(group,draw);
    build.group=group;
    return build;
  }
  return function buildClub(id,site){
    const motions=[];
    function move(section,name,x,y,z,draw,animate){
      const group=kit.group(section.group,x,y,z);
      group.name=name;
      kit.assemble(group,draw);
      motions.push(t=>{if(section.group.visible)animate(group,t);});
      return group;
    }
    const [open,wings,crown]=site.tiers.map(section);
    const model={fishing:harbour,flying:airfield,diving:reef,dance:theatre}[id];
    model({base:section(site.root),open,wings,crown,kit,move});
    return t=>{for(const animate of motions)animate(t);};
  };
}
