import {dock} from './lake.js';
import {clubModels} from './club-models.js';
import {starShower} from './star-shower.js';
import * as T from 'three';
import { trail, terrain, clubSites, clubDepth } from './trail.js';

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
export const bonusOffset=id=>id==='tree'?-1.41:1.91;
export function bonus(id,kit,add) {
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
  const sites={},buildClub=clubModels(kit),models=[];
  for(const [id,x] of Object.entries(clubSites)) {
    const z=trail(x)-clubDepth(id);
    // The hut's timber floor meets the pier over the water.
    const y=id==='fishing'?dock.y-.31:terrain(x,z);
    const root=kit.group(scene,x,y,z);
    root.name=id;
    const gift=kit.group(root,0,1.3,Object.hasOwn(levels,id)?2.8:2.4);
    gift.visible=false;
    kit.assemble(gift,add=>present(kit,add));
    sites[id]={root,gift};
    if(!Object.hasOwn(levels,id)) {
      kit.assemble(root,add=>supplies(id,kit,add));
      const extra=kit.group(root,bonusOffset(id),0,1.02);
      kit.assemble(extra,add=>bonus(id,kit,add));
      sites[id].extra=extra;
      continue;
    }
    const boards=kit.group(root);
    boards.name='Boards';
    kit.assemble(boards,add=>{
      for(const s of [-1,1]){
        add(kit.box,0x783729,0,1.65,2.32+s*.08,3.63,.51,.15,s*.61);
        add(kit.box,0xe69548,0,1.69,2.35+s*.08,3.51,.37,.14,s*.61);
        for(const t of [-1,1])add(kit.bud,0x543758,t*1.2,1.69+t*s*.84,2.44+s*.08,.08);
      }
    });
    const tiers=[1,2,3].map(n=>{
      const tier=kit.group(root);
      tier.name='Level '+n;
      return tier;
    });
    Object.assign(sites[id],{boards,tiers});
    models.push(buildClub(id,sites[id]));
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
  let time=0;
  function frame(dt,quiet) {
    if(!quiet)time+=dt;
    for(const animate of models)animate(quiet?0:time);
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
    const roof=levels[id]===3?{fishing:7.6,flying:6.9,diving:6.8,dance:7.2}[id]:5;
    return project(x,y+(id==='tree'?2.15:id==='gems'?3.8:roof),z);
  }
  const basket=sites.tree.root.position.clone();
  basket.y+=1.15;
  return {hit,frame,update,anchor,basket,ready(id,value){sites[id].gift.visible=value;}};
}
