import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const tau=2*Math.PI;

// Bow the shell at the edges like a vintage TV. The glass itself stays
// flat so the native movie and the pickable screen have the same corners.
function cabinet(w,h,d,r) {
  const shell=new RoundedBoxGeometry(w,h,d,3,r);
  const p=shell.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i);
    p.setXY(i,x*(1-.025*(2*y/h)**2),y*(1-.068*(2*x/w)**2));
  }
  shell.computeVertexNormals();
  return shell;
}

// A single sheet of fabric with curved pleats, a narrower waist at the
// tieback and gold braid across the hem. Bake velvet highlights into it.
function drape() {
  const cloth=new T.PlaneGeometry(1,1,64,48);
  const {position:p,uv}=cloth.attributes,colors=[];
  const c=new T.Color();
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    const waist=Math.exp(-((v-.32)**2)*21);
    const a=tau*(u*5+.21*Math.sin(v*5+u));
    const fold=Math.cos(a);
    const x=4.17+2.83*u+waist*(1.48-1.93*u)-.51*v*v;
    const h=-3.49+v*(7.89-.79*u)+.105*fold;
    p.setXYZ(i,x,h,-1.39+.23*fold+.31*Math.sin(v*7));
    const l=.52+.41*Math.sin(a)+.11*fold;
    c.set(v>.946 || (v>.041 && v<.084)?0xffbd36:0xff286b);
    colors.push(c.r*l,c.g*l,c.b*(l+.28));
  }
  cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  cloth.computeVertexNormals();
  return cloth;
}

function trim(stage,kit) {
  const {round,bud,stem,ring,box,star}=kit;
  const crest=kit.group(stage);
  const fabric=drape();
  const velvet=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:8,specular:0x52102a});
  for(const s of [-1,1]){
    const wing=new T.Mesh(fabric,velvet);
    wing.scale.x=s;
    stage.add(wing);
  }
  kit.assemble(stage,add=>{
    for(const s of [-1,1]){
      // Side runners, brass finials and a pair of film reels.
      add(stem,0x663362,s*6.79,.08,-1.88,.124,7.41,.124);
      add(round,0xffbf32,s*6.79,3.76,-1.88,.28);
      add(round,0xffb831,s*6.02,-.99,-1.13,.74,.19,.49);
      const x=s*4.24,y=2.83;
      add(round,0x54276f,x,y,-1.05,1.14,1.14,.477);
      add(round,0xef741e,x,y,-.78,1.084,1.084,.305);
      add(round,0xffc448,x,y,-.62,1.013,1.013,.263);
      add(ring,0xffeb8c,x,y,-.515,.98,.98,1.4);
      add(round,0xfff0a4,x,y,-.39,.193,.193,.103);
      for(let i=0;i<5;i++){
        const a=i*tau/5+.19,dx=.62*Math.sin(a),dy=.62*Math.cos(a);
        add(round,0xffe698,x+dx,y+dy-.033,-.385,.259,.259,.052);
        add(round,0x69265e,x+dx,y+dy,-.355,.221,.221,.057);
      }
      add(box,0x452268,s*5.69,-3.61,-.27,2.76,.47,2.58);
    }
  });
  kit.assemble(crest,add=>{
    for(const s of [-1,1]){
      // Enamel wings and gold-edged shooting star above the screen.
      for(let i=0;i<3;i++){
        const dx=1.31-.12*i,h=3.64-.235*i;
        add(round,0xf79020,s*dx,h,-.76,1.1-i*.157,.192,.169,s*(.21-i*.051));
        add(round,0xffe359,s*dx,h+.041,-.655,1.06-i*.157,.139,.124,s*(.21-i*.051));
      }
      add(star,0xffce35,s*2.84,3.56,-.68,.328,.328,.57,-s*.15);
      add(bud,0xfff59e,s*2.41,3.18,-.54,.099);
    }
    add(round,0x712673,0,3.246,-.711,1.11,1.13,.49);
    add(round,0xec287d,0,3.25,-.545,1,1,.44);
    add(star,0xf97416,0,3.42,-.276,1.12,1.12,1.09);
    add(star,0xffdc26,0,3.455,-.084,.994,.994,1.05);
    add(star,0xffef6e,0,3.516,.029,.765,.765,.884);
  });
  return crest;
}

// Popcorn sits at the edge of the trail, in front of each speaker.
function popcorn(stage,kit) {
  const stripe=new T.CylinderGeometry(.56,.389,1.09,32,1,true);
  const p=stripe.attributes.position,colors=[];
  const cups=kit.group(stage);
  for(let i=0;i<p.count;i++){
    const c=new T.Color(Math.cos(8*Math.atan2(p.getX(i),p.getZ(i)))<0?0xfd2257:0xfff1c9);
    colors.push(c.r,c.g,c.b);
  }
  stripe.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  kit.assemble(cups,add=>{
    for(const s of [-1,1]){
      const x=s*5.39,y=-2.997,z=1.34;
      add(stripe,0xffffff,x,y,z,1);
      add(kit.round,0xffdc5c,x,y+.532,z,.616,.096,.616);
      add(kit.round,0xffb52b,x,y,z+.457,.32,.315,.081);
      add(kit.star,0xfff6ac,x,y,z+.54,.238,.238,.235);
      for(let i=0;i<23;i++){
        const a=i*2.39996,r=.504*Math.sqrt(i/23);
        add(kit.bud,i%3===0?0xffd552:0xffedac,x+r*Math.cos(a),y+.916-.66*r+.06*Math.sin(3*i),
          z+r*Math.sin(a),.171,.179,.152,a);
      }
    }
  });
  return cups;
}

function speakers(stage,kit) {
  const cones=[];
  const casing=new RoundedBoxGeometry(2.29,4.54,1.62,3,.55);
  const grille=new RoundedBoxGeometry(2.11,4.35,.636,3,.314);
  for(const s of [-1,1]){
    const tower=kit.group(stage,s*5.622,-1.21,-.444);
    tower.rotation.z=-s*.073;
    tower.rotation.y=-s*.211;
    kit.assemble(tower,add=>{
      add(casing,0x482DA0,0,0,-.333,1);
      add(grille,0x261151,0,0,.28,1);
      for(const j of [-1,1]){
        const h=j*.988;
        add(kit.round,0x7c5cf0,0,h,.579,.998,.998,.143);
        add(kit.round,0x16113e,0,h,.623,.918,.918,.152);
        add(kit.ring,j>0?0x50ffff:0xfe3cbd,0,h,.723,.848,.848,1.17);
      }
      for(let i=-2;i<=2;i++)add(kit.bud,0xffce42,i*.176,1.99,.602,.041);
    });
    const bass=kit.group(tower);
    kit.assemble(bass,add=>{
      for(const j of [-1,1]){
        const h=j*.988;
        add(kit.round,0x472572,0,h,.743,.729,.729,.116);
        add(kit.ring,0xaf7be9,0,h,.844,.463,.463,.51);
        add(kit.round,0x121234,0,h,.883,.417,.417,.207);
        add(kit.star,j>0?0x48eaff:0xff67d4,0,h,1.092,.233,.233,.235);
      }
    });
    cones.push(bass);
  }
  return cones;
}

// Bulbs chase around the arched bezel. Their colours share a single
// instance buffer, including the footlights at the front of the stage.
function footlights(stage,kit) {
  const lamp=new T.InstancedMesh(kit.bud,new T.MeshBasicMaterial(),66);
  const temp=new T.Object3D(),gold=new T.Color(0xffbf28),lit=new T.Color(0xfffee7);
  const color=new T.Color();
  for(let i=0;i<lamp.count;i++) {
    if(i<44){
      const x=(i%22-10.5)*.396;
      temp.position.set(x,(i<22?1:-1)*(2.697-.009*x*x),.009);
      temp.scale.setScalar(.088);
    }else{
      const dx=i-54.5;
      temp.position.set(dx*.457+Math.sign(dx)*1.73,-3.595,1.749);
      temp.scale.setScalar(.089);
    }
    temp.updateMatrix();
    lamp.setMatrixAt(i,temp.matrix);
    lamp.setColorAt(i,lit);
  }
  lamp.instanceColor.setUsage(T.DynamicDrawUsage);
  stage.add(lamp);
  return (t,inside)=>{
    lamp.count=inside?44:66;
    for(let i=0;i<lamp.count;i++){
      const phase=(i>=22 && i<44?-1:1)*i*1.32;
      lamp.setColorAt(i,color.copy(gold).lerp(lit,.54+.46*Math.cos(t*5-phase)));
    }
    lamp.instanceColor.needsUpdate=true;
  };
}

export function marquee(stage,kit,poster){
  const {part,round,stem}=kit;
  const crest=trim(stage,kit);
  const cones=speakers(stage,kit);
  const cups=popcorn(stage,kit);
  const chase=footlights(stage,kit);

  part(stage,cabinet(9.62,6.11,1.58,.73),0x1f2577,0,0,-1.123,1);
  part(stage,cabinet(9.46,5.93,.96,.438),0x14bfbf,0,0,-.578,1);
  part(stage,cabinet(9.24,5.673,.46,.224),0x22dddf,0,0,-.27,1);
  part(stage,cabinet(8.677,5.168,.337,.167),0x152054,0,0,-.177,1);
  const screen=new T.Mesh(new T.PlaneGeometry(8,4.5),new T.MeshBasicMaterial({map:poster}));
  stage.add(screen);
  part(stage,stem,0x8275ba,0,-3.073,-.681,.637,.827,.583);
  part(stage,round,0x2c1568,0,-3.403,-.592,2.03,.257,1.052);
  part(stage,round,0x8c92fc,0,-3.343,-.575,1.961,.227,1.012);

  // The bank rises towards the windmill. Keep the leading edge and
  // carpet above it, and clear the entire apron when the hall opens.
  const apron=kit.group(stage,0,.14);
  cups.position.y=.14;
  kit.assemble(apron,add=>{
    add(new RoundedBoxGeometry(14.24,1.93,3.865,3,.314),0x3a2377,0,-4.51,-.287,1);
    add(new RoundedBoxGeometry(14.088,.167,3.82,2,.081),0x6952ca,0,-3.595,-.218,1);
    add(kit.box,0xffb334,0,-3.604,1.689,13.77,.093,.045);
    const tiles=[0x4bd3ff,0xaa68ff,0xff67b4,0xffb341];
    for(const s of [-1,1])for(let row=0;row<3;row++)for(let col=0;col<4;col++){
      add(kit.box,tiles[(row*3+col)%4],s*(2.026+.689*col),-3.502,.006+.644*row,.658,.023,.607);
    }
    add(new RoundedBoxGeometry(7.74,.49,1.44,2,.228),0x8249c5,0,-3.991,1.912,1);
    add(new RoundedBoxGeometry(6.61,.484,1.31,2,.217),0x3cd3f8,0,-4.199,2.494,1);
    for(let j=0;j<3;j++){
      const depth=[1.72,2.65,3.18][j],h=[-3.49,-3.73,-3.94][j];
      add(kit.box,0xff3263,0,h-.121,depth-.527,3.22,.26,1.069);
      for(const s of [-1,1])add(kit.box,0xffc22a,1.51*s,h-.115,depth-.516,.076,.28,1.055);
    }
  });
  return {
    screen,
    update(t,beat,inside,crown){
      const scale=inside?crown:1;
      crest.visible=scale>.48;
      crest.scale.setScalar(scale);
      crest.position.y=(1-scale)*2.72;
      cups.visible=apron.visible=!inside;
      for(const cone of cones)cone.position.z=.108*beat;
      chase(t,inside);
    }
  };
}
