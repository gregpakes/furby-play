import * as T from 'three';
import { glint } from './shapes.js';

export function snackModels(scoop,kit) {
  const {group,assemble,round,stem,leaf,ring}=kit,cream=0xfff4ba,berry=0xd7356b;
  const treats={};
  for(const id of ['apple','iceCream','chilli','melon','soup','juice','fizz','beans'])treats[id]=group(scoop);
  assemble(treats.apple,add=>{
    add(round,0xff2e47,0,0,0,.62,.61,.61);
    add(stem,0x754629,0,.61,0,.063,.32,.063,-.35);
    add(leaf,0x85e63b,.28,.72,0,.326,.128,.12,.36);
    add(round,cream,-.2,.23,.535,.065,.093,.048);
  });
  assemble(treats.iceCream,add=>{
    add(kit.cone,0xf6ad51,0,-.31,0,.438,1.12,.438,Math.PI);
    add(round,0xff8bac,0,.28,0,.62,.48,.62);
    add(round,cream,0,.62,0,.39,.26,.37);
    add(round,berry,.12,.85,0,.183);
  });
  assemble(treats.chilli,add=>{
    for(let i=0;i<10;i++)add(round,0xff341a,.35-.091*i,.32-.144*i+.009*i*i,0,.345-.026*i);
    add(leaf,0x69d032,.41,.65,0,.16,.29,.15,-.43);
  });
  assemble(treats.melon,add=>{
    for(let i=-8;i<=8;i++) {
      const angle=i*.157,dx=Math.sin(angle),dy=-Math.cos(angle);
      add(round,0x4db935,.72*dx,.3+.72*dy,0,.139,.147,.24);
      add(round,0xc6f460,.62*dx,.3+.62*dy,.02,.12,.14,.251);
      add(round,0xff3759,.42*dx,.3+.42*dy,.034,.129,.44,.287,angle);
      if(i%3===0)add(round,0x3e2352,.41*dx,.36+.4*dy,.321,.043,.077,.032,angle);
    }
  });
  assemble(treats.soup,add=>{
    add(round,0xda304f,0,-.11,0,.765,.485,.72);
    add(round,0xffbf25,0,.12,0,.743,.105,.72);
    add(ring,cream,0,.148,0,.729,.72,1,0,0,Math.PI/2);
    for(let i=-1;i<=1;i++) {
      add(leaf,0x67b84a,i*.317,.209,.25*Math.sin(i*2),.111,.159,.089,i);
      add(round,cream,i*.31,-.14,.668-.06*Math.abs(i),.096);
    }
    add(stem,0xbfcceb,.56,.421,.02,.058,1,.055,-.45);
    add(round,0xf3fbff,.78,.874,.02,.087,.12,.067);
  });
  for(const [name,cup,lid] of [['juice',0xff8125,0x76d52a],['fizz',0x24bbdf,0xfb3d83]]) {
    assemble(treats[name],add=>{
      add(stem,cup,0,-.081,0,.483,1.12,.48,Math.PI);
      add(round,lid,0,.5,0,.552,.132,.55);
      add(kit.star,cream,0,-.085,.463,.254,.254,.15);
      add(stem,lid,.14,.737,0,.065,.57,.065,-.42);
      add(stem,cream,.359,.978,0,.072,.281,.068,-1.61);
      for(let i=-1;i<=1;i++)add(round,cream,-.32,.063+i*.255,.299,.057);
    });
  }
  assemble(treats.beans,add=>{
    add(stem,0x2eb1a6,0,0,0,.573,1.06,.567);
    for(const h of [-.51,.51])add(round,cream,0,h,0,.57+.12*h,.098,.57+.12*h);
    add(round,0xffc347,0,0,.509,.421,.351,.081);
    for(const i of [-1,1])add(round,0xaf4533,i*.142,i*.053,.571,.124,.213,.074,-.41);
    for(let j=0;j<9;j++)add(round,j%2?0xe26b32:0xb5442c,.31*Math.cos(j*4),.63+j*.013,.3*Math.sin(j*4),.146,.132,.206,j);
  });
  return treats;
}

const colours={
  apple:[0xb1fa51,0xff6b40],fizz:[0x3bdffb,0xf8ffff],melon:[0xeb154d,0xff8091],
  beans:[0xacd93e,0xe5ee81],chilli:[0xff4411,0xffda17],iceCream:[0x84dcff,0xedffff],
  juice:[0xff7e12,0xffcf22],soup:[0xfbebca,0xfffbff]
};

// Keep a single particle pool. Move the emission point from the beak to
// the tail for beans and to the crown for frost and hot soup.
export function snackEffects(root,kit,melon) {
  const stuck=melon.clone();
  stuck.scale.setScalar(.22);
  root.add(stuck);
  const particle=new T.Object3D(),colour=new T.Color();
  const dots=new T.InstancedMesh(kit.round,new T.MeshPhongMaterial({shininess:62}),36);
  const stars=new T.InstancedMesh(glint(),new T.MeshBasicMaterial(),36);
  root.add(dots,stars);
  dots.frustumCulled=stars.frustumCulled=false;
  return (food,phase,age,quiet)=>{
    stuck.visible=food==='melon' && phase==='ask';
    if(stuck.visible)stuck.position.set(-2.02,1.84+(quiet?0:.037*Math.sin(age*7)),2.136);
    const won=phase==='done';
    const sky=food==='iceCream'||food==='soup'||food==='apple';
    const spark=won && sky || food==='iceCream';
    const parts=spark?stars:dots;
    dots.visible=stars.visible=false;
    if(stuck.visible || !food || (!won && phase!=='ask' && phase!=='wipe') || (won && age>1.65))return;
    parts.visible=true;
    const gas=food==='beans',fire=food==='chilli',spray=food==='juice'||food==='melon';
    const time=quiet?.31:age;
    parts.count=!won && (gas || food==='juice')?7:36;
    for(let i=0;i<parts.count;i++){
      const t=(i*.38197+time*(won?1.23:.54))%1;
      const envelope=Math.sin(t*Math.PI)*(won?Math.min(1,(1.65-age)*3):1);
      const a=i*2.182+time*.6;
      const r=won?1:.53;
      let size=.085;
      if(sky){
        particle.position.set(-2.08+(1.1+.46*t)*Math.sin(a),1.87+.96*t+.34*Math.cos(i*1.7),1.85+Math.cos(a)*.32);
        size=food==='soup' && !won?.217:.095;
      } else if(gas) {
        particle.position.set((won?-2.54:-3.16)-r*t*1.47,1.25+.87*t+.21*Math.sin(a),1.58+.25*Math.cos(a));
        size=won?.12+.19*t:.06+.065*t;
      } else if(food==='juice' && !won) {
        particle.position.set(-1.967+.075*Math.cos(a),1.79-.59*t,2.12+.22*t);
        size=.069;
      } else if(fire || spray) {
        const distance=t*r;
        const scatter=Math.sin(i*1.87+time*3);
        const origin=fire && !won?-1.48:-1.86;
        particle.position.set(origin+1.8*distance,1.79+distance*(.42+.74*scatter+(fire?.7*t:-1.6*t)),2.06+.44*distance);
        size=fire?.132*(1-.41*t):.093;
      } else {
        particle.position.set(-1.91+t*.77+.29*Math.sin(a),1.87+1.31*t,2.17+.23*Math.cos(a));
        size=.03+.115*t;
      }
      particle.rotation.z=a;
      particle.scale.setScalar(size*envelope);
      particle.updateMatrix();
      parts.setMatrixAt(i,particle.matrix);
      parts.setColorAt(i,colour.setHex(colours[food][i%2]));
    }
    parts.instanceMatrix.needsUpdate=parts.instanceColor.needsUpdate=true;
  };
}
