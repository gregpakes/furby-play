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
        } else for(const s of [-1,1]){
          const x=s*1.89;
          if(n===2){
            add(kit.stem,0x1672b7,x,1.61,.98,.084,2.74,.084);
            add(kit.cone,0x13e6e1,x+s*.48,2.61,.98,.41,1,.18,-s*Math.PI/2);
            add(kit.bud,0xffce24,x,3.03,.98,.18);
          } else {
            add(kit.star,0xffd423,x,3.49,.98,.52,.52,.47,s*.19);
            add(kit.round,0xffb935,x,.54,.98,.42,.43,.44);
          }
        }
      });
      return tier;
    });
    Object.assign(sites[id],{boards,tiers});
  }
  let bounce,age=0;
  function update(id,animate=false) {
    const {boards,tiers,root}=sites[id];
    boards.visible=!levels[id];
    tiers.forEach((group,i)=>group.visible=levels[id]>i);
    if(animate){
      bounce?.scale.setScalar(1);
      bounce=root;
      age=0;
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
    if(!bounce)return;
    age=quiet?1:Math.min(1,age+dt*1.45);
    const k=age===1?0:Math.sin(age*Math.PI*3)*(1-age)*.22;
    bounce.scale.set(1-k*.5,1+k,1-k*.5);
    if(age===1)bounce=null;
  }
  function anchor(id,project) {
    const {x,y,z}=sites[id].root.position;
    return project(x,y+(id==='tree'?2.15:id==='gems'?3.8:4.56),z);
  }
  const basket=sites.tree.root.position.clone();
  basket.y+=1.15;
  return {hit,frame,update,anchor,basket,ready(id,value){sites[id].gift.visible=value;}};
}
