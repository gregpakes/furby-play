import * as T from 'three';
import { millX, millZ, groveX, tree, treeDepth, trail, terrain, clamp } from './trail.js';
import { starShower } from './star-shower.js';

const stops={orchard:0,grove:groveX,wind:millX};
const flowerId=['whistle','toot'];
const pink=0xff4186,green=0x27dec1;
const ground=(x,z)=>new T.Vector3(x,terrain(x,z),z);

function flower(kit,parent,position,colour){
  const {stem,round,leaf,group}=kit;
  const root=group(parent);
  root.position.copy(position);
  kit.assemble(root,add=>{
    add(stem,0x3db34e,0,.65,0,.083,1.4,.083);
    for(const s of [-1,1])add(leaf,0x71db37,.31*s,.53,0,.19,.44,.12,-s*.89);
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9;
      add(round,colour,.47*Math.sin(a),1.42+.47*Math.cos(a),0,.22,.36,.16,-a);
    }
    add(round,0xffd242,0,1.42,.12,.46,.46,.21);
    for(const s of [-1,1])add(round,0x42245e,s*.15,1.49,.32,.048,.08,.04);
    add(round,0x76255e,0,1.32,.327,.092,.091,.03);
  });
  return root;
}

function props(scene,kit){
  const {leaf,round,stem,group}=kit;
  const seed=group(scene);
  kit.assemble(seed,add=>{
    add(round,0xc06029,0,0,0,.148,.25,.146);
    add(stem,0xfff2bb,0,.35,0,.033,.62,.033);
    for(let i=0;i<15;i++){
      const a=i*2.4;
      add(leaf,0xfffdf2,Math.sin(a)*.27,.71+.16*Math.sin(3*a),.22*Math.cos(a),.09,.32,.1,-Math.sin(a)*1.16);
    }
  });
  return {seed,stars:starShower(scene,kit)};
}

export function trailSecrets(scene,kit,places,discoveries){
  const z=trail(tree)+treeDepth;
  const hub=ground(millX,millZ).add(new T.Vector3(0,3.91,2.8));
  const beds=[ground(millX-2.54,millZ+4.3),ground(tree+2.78,z+1.78)];
  const flowers=[],target=new T.Vector3();
  let game,art,time=0;
  function refresh(){
    for(const [i,id] of flowerId.entries()){
      if(!flowers[i] && discoveries.includes(id))flowers[i]=flower(kit,scene,beds[i],i?pink:green);
      if(flowers[i]){
        flowers[i].position.copy(beds[i]);
        flowers[i].scale.setScalar(1);
        flowers[i].rotation.z=0;
      }
    }
  }
  refresh();
  function set(next,quiet){
    art??=props(scene,kit);
    art.seed.visible=false;
    art.stars(0);
    refresh();
    game=next;
    time=0;
    if(!game)return;
    const {effect,place,side}=game;
    if(place==='wind'){
      if(effect==='plant' || effect==='finale' || effect==='ready')
        places.activate(millX,quiet,effect==='plant' && !side ? .66 : 1);
      if(effect==='echo' || effect==='finale' || effect==='miss')
        flowers[1].position.copy(beds[0]).setX(millX+2.54);
    }
    return stops[place];
  }
  function draw(camera,dt,quiet,h){
    const {effect,place,side}=game;
    const {seed,stars}=art;
    time+=dt;
    const t=quiet?3:time;
    const landing=effect==='plant' && side===1 && t>=1;
    const orchard=place==='orchard' || landing;
    const grove=place==='grove';
    // Leave room above the play surface for controls, and below for answers.
    const depth=Math.max(orchard?15:grove?12:20,(grove?13:orchard?14:17)/camera.aspect);
    if(orchard)target.set(tree-.46,2.52,z+1.1);
    else if(grove)target.set(17.75,1.55,1);
    else target.set(millX,hub.y-.78,hub.z);
    camera.position.copy(target);
    camera.position.z+=depth;
    camera.position.y+=depth*.17;
    camera.lookAt(target);
    camera.rotateX(-Math.min(orchard?.061:.107,36/h));
    camera.updateMatrixWorld();
    scene.fog.near=depth+3;
    scene.fog.far=depth+58;
    if(place==='wind'){
      seed.visible=effect==='ready' || (effect==='plant' && t<1.7);
      if(seed.visible){
        const a=effect==='ready'?0:Math.min(t,1);
        seed.position.copy(hub);
        if(side===1){
          if(landing)seed.position.copy(beds[1]).add(new T.Vector3(-3*(1.7-t),11*(1.7-t),0));
          else seed.position.add(new T.Vector3(8*a,6*a,2*a));
        }else{
          seed.position.lerp(beds[0],a).y+=Math.sin(a*Math.PI)*2.7;
        }
        seed.rotation.z=.32*Math.sin(t*6);
      }
      for(const [i,f] of flowers.entries()){
        if(!f)continue;
        if(effect==='plant' && side===i){
          const progress=clamp((t-(i?1.62:.86))*2.3,0,1);
          f.scale.setScalar(progress*(1+.2*Math.sin(progress*Math.PI)));
          stars(quiet?0:t-(i?1.66:1),f.position.x,f.position.y+1.1,f.position.z);
        }
        if(effect==='finale' || effect==='echo' && side===i){
          f.rotation.z=quiet?0:.25*Math.sin(t*7);
          f.scale.setScalar(1.3+(quiet?0:.14*Math.cos(t*7)));
        }
      }
      if(effect==='finale')stars(quiet?0:t,hub.x,hub.y,hub.z);
    }else if(effect==='found' || effect==='dance'){
      stars(quiet?0:t,target.x,target.y+1,target.z+2);
    }
  }
  function near(p,point,project,radius){
    const q=project(point.x,point.y,point.z);
    const r=Math.abs(project(point.x+radius,point.y,point.z).x-q.x);
    return Math.hypot(p.x-q.x,p.y-q.y)<Math.max(24,r);
  }
  function hit(q,project){
    const onFlower=f=>f?.scale.x && near(q,target.copy(f.position).setY(f.position.y+1.4),project,.84);
    if(game && game.place!=='wind')return game.place==='orchard' && onFlower(flowers[1])?'flower':-1;
    return flowers.findIndex(onFlower);
  }
  return {draw,set,hit,get active(){return !!game;}};
}
