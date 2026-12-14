import {starShower} from './star-shower.js';
import * as T from 'three';
import { trail, terrain, clubSites } from './trail.js';

// Keep the same silhouettes as the club signs. Each tier is a separate
// batch so reopening a building never needs to rebuild the landscape.
function clubhouse(id,kit,add) {
  const {round,stem,box,leaf,bud}=kit;
  const gold=0xffb02a,cream=0xfff2be,wood=0x954735,blue=0x2371ad;
  add(stem,wood,0,-.22,0,2.28,1.18,2.13);
  add(stem,gold,0,.36,0,2.12,.2,1.97);
  function window(x,y,z) {
    add(round,blue,x,y,z,.42,.42,.15);
    add(round,0x55e8ff,x,y,z+.09,.32,.32,.14);
    add(bud,0xffffff,x-.09,y+.12,z+.214,.08);
  }
  if(id==='flying') {
    add(stem,wood,0,.88,0,1.1,.91,.78,Math.PI);
    add(stem,gold,0,1.28,0,1.12,.2,.82);
    for(const s of [-1,1]) {
      add(stem,wood,s*.98,1.95,0,.052,1.42,.052,-s*.27);
      add(leaf,0xe84356,-1.97,3.04+s*.38,0,.44,.8,.21,s*.88);
    }
    add(round,0xff4a55,0,3.04,0,2.04,1.19,1.14);
    for(const s of [-1,1])add(round,cream,s*.88,3.04,0,.32,1.12,1.08);
  } else if(id==='diving') {
    add(stem,blue,.04,3.1,0,.16,1.4,.16);
    add(stem,blue,.31,3.76,0,.19,.86,.19,Math.PI/2);
    add(round,0xff8024,0,2.64,0,.91,.72,.67);
    add(round,0xffd726,0,1.65,0,2.13,1.22,1.12);
    for(const s of [-1,1]) {
      add(leaf,0xff6043,-2.03,1.7+s*.35,0,.42,.79,.24,s*.72);
      window(.72*s,1.86,1.02);
    }
  } else {
    const dance=id==='dance',roof=dance?0xff4593:0xff682d;
    add(stem,cream,0,1.44,0,1.76,2.1,1.37);
    add(round,wood,0,1.04,1.28,.59,1,.16);
    for(const s of [-1,1])window(s*.97,1.65,1);
    add(round,roof,0,2.51,0,2.15,.94,1.86);
    for(let i=-5;i<=5;i++){
      const a=i*.295;
      add(round,i%2?gold:cream,1.88*Math.sin(a),2.27,1.66*Math.cos(a),.33,.25,.32);
    }
    if(dance) {
      for(const s of [-1,1]) {
        add(stem,0x712988,s*.38,3.96,0,.08,.88,.08);
        add(round,0x712988,s*.38-.17,3.56,.13,.28,.21,.13,.28);
      }
      add(box,0x712988,0,4.34,0,.86,.21,.13,.14);
    } else {
      add(round,0x14ccda,.1,3.67,0,.77,.44,.23);
      add(kit.cone,0x12a2bb,-.68,3.67,0,.42,.72,.23,-Math.PI/2);
      add(bud,0x432356,.51,3.74,.19,.082);
    }
  }
}

// Add a new storey or a pair of wings to the original building. The
// extensions share the club's local coordinates, hit tests and lighting.
function extension(id,tier,kit,add){
  const {stem,cone,star,box,round,bud,leaf,ring}=kit;
  const gold=0xffb019,ivory=0xfff5cc,navy=0x214784,aqua=0x1de7ef,pink=0xff3693;
  const sides=[-1,1];
  function glass(x,y,z,r){
    add(round,navy,x,y,z,r,r,.16);
    add(round,aqua,x,y,z+.08,r*.78,r*.78,.15);
    add(bud,0xffffff,x-r*.24,y+r*.26,z+.21,r*.18);
  }
  if(id==='fishing'){
    if(tier===2){
      // Two harbour huts with scalloped awnings and round windows.
      for(const side of sides){
        const x=side*2.09;
        add(stem,0x10b8c8,x,.92,0,1.02,2.48,1.09);
        add(stem,gold,x,.22,0,1.12,.31,1.18);
        add(cone,0x245bba,x,2.42,0,1.2,1.53,1.21);
        add(bud,gold,x,3.17,0,.18);
        for(let i=-2;i<=2;i++)add(round,i%2?aqua:ivory,x+.46*i,1.72,.99-.11*i*i,.29,.22,.25);
        glass(x,1.05,.98,.45);
      }
    } else {
      // Striped lighthouse above the fish sign, with a lantern gallery.
      for(let n=0;n<4;n++)add(stem,n%2?ivory:0xff462f,0,3.12+n*.52,-.56,1.05-.066*n,.56,.96-.065*n);
      add(stem,navy,0,5.04,-.56,1.13,.25,1.09);
      add(stem,0xffdf39,0,5.54,-.56,.81,.88,.79);
      for(const s of sides)add(stem,navy,s*.57,5.51,-.09,.085,.95,.085);
      add(star,0xfffdec,0,5.56,.26,.34);
      add(cone,0xff422a,0,6.21,-.56,1.14,.83,1.1);
      add(round,gold,0,6.66,-.56,.18);
    }
  } else if(id==='flying'){
    if(tier===2){
      // Wing-mounted engines and an enclosed cockpit below the envelope.
      add(round,0x148abf,0,1.14,.37,1.43,.78,.94);
      for(let i=-1;i<=1;i++)glass(i*.63,1.15,1.21-.08*i*i,.32);
      for(const s of sides){
        add(leaf,0xffbd21,s*2.02,1.18,0,.48,1.71,.78,-s*1.29);
        add(round,navy,s*2.29,1.44,.76,.53,.53,.86);
        add(round,gold,s*2.29,1.44,1.51,.37);
        for(let i=0;i<3;i++){
          const a=i*2*Math.PI/3+.32;
          add(leaf,aqua,s*2.29+.48*Math.sin(a),1.44+.48*Math.cos(a),1.73,.2,.53,.13,-a);
        }
        add(round,ivory,s*2.29,1.44,1.81,.21);
      }
    } else {
      for(const s of sides){
        const x=s*2.15;
        add(stem,navy,s*1.58,3.17,-.41,.076,3.84,.076,-s*.41);
        add(round,0x753cda,x,4.64,-.35,1.17,1.42,1.04);
        for(const t of sides)add(round,0xff66be,x+t*.53,4.64,-.35,.4,1.29,.94);
        add(round,gold,x,3.26,-.35,.44,.23,.41);
        add(star,0xffef65,x,4.61,.74,.6,.6,.26);
      }
      add(round,navy,0,3.08,1.09,.83,.83,.21);
      add(star,gold,0,3.08,1.32,.69,.69,.34);
    }
  } else if(id==='diving'){
    if(tier===2){
      // Pressure pods on articulated arms, with coral growing at the base.
      for(const s of sides){
        const x=s*2.34;
        add(box,navy,x*.74,1.25,0,1.7,.54,.6,s*.35);
        add(stem,0x107eae,x,1.28,.15,.93,2.99,.92);
        add(round,0x14ddcd,x,2.72,.15,.88,.62,.89);
        add(stem,gold,x,2.33,.15,.98,.26,1.01);
        glass(x,1.63,1.01,.63);
        for(let i=0;i<3;i++)add(leaf,i%2?pink:0xff614e,x+s*(.36+i*.29),.3,1.16,.18,.94-.13*i,.16,-s*(.11+.35*i));
      }
    } else {
      add(stem,navy,0,3.05,0,1.86,.54,1.69);
      add(stem,gold,0,3.38,0,1.97,.32,1.87);
      add(round,0x008cd1,0,3.72,0,1.7,1.88,1.46);
      add(round,0x40e4f9,0,4.16,.46,1.46,1.38,1.17);
      add(ring,ivory,0,4.17,1.16,1.18,1.2,1.1);
      add(round,0xffffff,-.64,4.86,1.42,.17,.34,.11,-.65);
      add(round,0xfff6dc,0,4.05,1.61,.6);
      for(let i=-2;i<=2;i++)add(leaf,i%2?0xaa54ef:pink,i*.3,3.65,1.96,.29,.56,.17,-i*.52);
      for(const s of sides)for(let j=0;j<3;j++)add(round,j===1?ivory:aqua,s*(2.12+.29*(j%2)),3.79+j*.64,0,.26-.046*j);
    }
  } else if(tier===2){
    // A raised dance floor between two stacks of loudspeakers.
    add(box,0x5c208e,0,.22,1.32,5.98,.58,1.18);
    for(let i=-5;i<=5;i++)add(box,[pink,gold,aqua][(i+6)%3],i*.52,.32,1.93,.44,.24,.14);
    for(const s of sides){
      const x=s*2.36;
      add(box,0x742bbb,x,1.69,.48,1.43,3.58,1.35);
      add(box,0x32185f,x,1.8,1.16,1.26,3.11,.16);
      for(const y of [1.11,2.49]){
        add(round,0x090d41,x,y,1.21,.59,.59,.21);
        add(ring,s<0?pink:aqua,x,y,1.39,.53);
        add(round,s<0?pink:aqua,x,y,1.44,.26,.26,.16);
      }
      add(round,gold,x,3.46,.51,.76,.29,.71);
    }
  } else {
    // Rainbow proscenium and a faceted mirror ball over the entrance.
    for(const [i,color] of [pink,gold,aqua].entries()){
      const arch=new T.TorusGeometry(2.74-i*.34,.19,8,36,Math.PI);
      add(arch,color,0,3.41,0,1);
    }
    add(round,0x5942bb,0,4.46,.53,1.03);
    for(let j=-3;j<=3;j++)for(let i=0;i<14;i++){
      const a=j*.39,b=i*Math.PI/7,r=Math.cos(a);
      add(box,[ivory,aqua,0xbf79ff,pink][(i+j+4)%4],r*Math.sin(b),Math.sin(a)+4.46,.53+r*Math.cos(b),
        .37*r,.34,.12,0,b,-a);
    }
    for(const s of sides)add(star,gold,s*2.64,3.74,1.17,.57,.57,.27,s*.18);
  }
}

function supplies(id,kit,add) {
  const {stem,round,leaf,bud}=kit;
  if(id==='tree') {
    add(stem,0xbf622a,0,.39,0,.84,.92,.71,Math.PI);
    add(stem,0xffbd46,0,.82,0,.91,.18,.8);
    for(let i=-1;i<=1;i++){
      const y=1.03+(i?0:.29);
      add(round,0xff273f,i*.49,y,i?.17:0,.32);
      add(leaf,0x8ddd23,i*.49+.1,y+.33,.13,.09,.21,.08,-.94);
    }
  } else if(id==='bloom') {
    for(const i of [-1,0,1]){
      const x=i*1.08,y=i?1.49:2.81;
      add(stem,0x168e70,x,y/2,0,.11,y,.11);
      add(leaf,0x69de27,x+.33,.49,0,.25,.64,.18,-.82);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        add(round,0xffffff,x+.47*Math.sin(a),y+.47*Math.cos(a),0,.36,.53,.26,-a);
      }
      add(round,0x4deaff,x,y,.25,.48,.48,.31);
      add(bud,0xffffff,x-.16,y+.16,.52,.095);
    }
  } else {
    const gem=new T.OctahedronGeometry();
    for(const i of [-1,0,1]){
      add(gem,[0x35deff,0xb170ff,0xff65ca][i+1],i*.85,i?.95:1.48,0,.68,i?1.6:2.07,.65,-.49*i,.4);
    }
  }
}

// A small second object beside each source gathers the other supply.
function bonus(id,kit,add) {
  const {stem,round,box}=kit;
  if(id==='gems'){
    add(stem,0x16ba94,0,.31,0,.48,.69,.48);
    add(stem,0xffc438,0,.67,0,.54,.17,.54);
    for(const s of [-1,1])add(box,0xffffff,0,.34,.44,.11,.42,.08,s>0?0:Math.PI/2);
  } else {
    const juice=id==='tree';
    add(stem,juice?0xff912d:0x9656f2,0,.47,0,.37,1.04,.37);
    add(stem,juice?0xffe280:0xff9bee,0,1.02,0,.33,.17,.33);
    add(stem,0xffffff,0,1.24,0,.07,.47,.07,-.24);
    add(stem,0xffffff,.16,1.44,0,.07,.34,.07,Math.PI/2);
    add(round,juice?0xffec4c:0xffe9ff,0,.5,.31,.22,.24,.07);
  }
}

function present(kit,add){
  const {box,round}=kit;
  add(box,0xf62767,0,0,0,1.16,.96,.96);
  add(box,0xff6e94,0,.43,0,1.29,.28,1.1);
  add(box,0xffdb29,0,.07,0,.24,1.06,1.13);
  add(box,0xffdb29,0,0,0,1.2,.19,1);
  for(const s of [-1,1])add(round,0xffca14,s*.26,.74,0,.35,.16,.19,s*.48);
}

export function clubs(scene,kit,levels) {
  const sites={};
  for(const [id,x] of Object.entries(clubSites)) {
    const z=trail(x)-5.7,root=kit.group(scene,x,terrain(x,z),z);
    root.name=id;
    const gift=kit.group(root,0,1.3,2.4);
    gift.visible=false;
    kit.assemble(gift,add=>present(kit,add));
    sites[id]={root,gift};
    if(!Object.hasOwn(levels,id)) {
      kit.assemble(root,add=>supplies(id,kit,add));
      const extra=kit.group(root,id==='tree'?-1.41:1.91,0,1.02);
      kit.assemble(extra,add=>bonus(id,kit,add));
      sites[id].extra=extra;
      continue;
    }
    kit.assemble(root,add=>clubhouse(id,kit,add));
    const boards=kit.group(root);
    boards.name='Boards';
    kit.assemble(boards,add=>{
      for(const s of [-1,1]){
        add(kit.box,0x783729,0,1.65,1.69+s*.08,3.63,.51,.15,s*.61);
        add(kit.box,0xe69548,0,1.69,1.72+s*.08,3.51,.37,.14,s*.61);
        for(const t of [-1,1])add(kit.bud,0x543758,t*1.2,1.69+t*s*.84,1.81+s*.08,.08);
      }
    });
    const tiers=[1,2,3].map(n=>{
      const tier=kit.group(root);
      tier.name='Level '+n;
      kit.assemble(tier,add=>{
        if(n===1) {
          add(kit.round,0x13ad97,0,.61,1.82,.68,.46,.16);
          add(kit.star,0xffde35,0,.64,1.98,.34,.34,.28);
        } else extension(id,n,kit,add);
      });
      return tier;
    });
    Object.assign(sites[id],{boards,tiers});
  }
  const stars=starShower(scene,kit);
  let building,extensionGroup,age=0;
  function update(id,animate=false) {
    const {boards,tiers,root}=sites[id];
    boards.visible=!levels[id];
    tiers.forEach((group,i)=>group.visible=levels[id]>i);
    if(animate){
      extensionGroup?.scale.setScalar(1);
      building=root;
      extensionGroup=levels[id]>1?tiers[levels[id]-1]:root;
      age=0;
      frame(0,false);
    }
  }
  for(const id of Object.keys(levels))update(id);

  // Only the destination meshes take part in this pick. Foliage and
  // passing friends can't intercept a tap intended for the building.
  function hit(ray) {
    for(const [id,{root,extra,gift}] of Object.entries(sites)){
      if(gift.visible && ray.intersectObject(gift).length)return {id,gift:true};
      if(extra && ray.intersectObject(extra).length)return {id,extra:true};
      let found=false;
      root.traverseVisible(mesh=>{
        if(!found && mesh.isMesh && ray.intersectObject(mesh,false).length)found=true;
      });
      if(found)return {id};
    }
  }
  function frame(dt,quiet) {
    if(!building)return;
    age=quiet?1.7:age+dt;
    const {x,y,z}=building.position;
    stars(age,x,y+1.82,z+1.99);
    // Leave the existing walls in place as the new section springs up.
    const t=Math.min(1,age/.84);
    const rise=1-(1-t)**3*Math.cos(6*t);
    extensionGroup.scale.set(.5+.5*rise,.01+.99*rise,.5+.5*rise);
    if(age>=1.65)building=null;
  }
  function anchor(id,project) {
    const {x,y,z}=sites[id].root.position;
    const roof=levels[id]===3?{fishing:7.3,flying:6.6,diving:6.1,dance:6.9}[id]:4.56;
    return project(x,y+(id==='tree'?2.15:id==='gems'?3.8:roof),z);
  }
  const basket=sites.tree.root.position.clone();
  basket.y+=1.15;
  return {hit,frame,update,anchor,basket,ready(id,value){sites[id].gift.visible=value;}};
}
