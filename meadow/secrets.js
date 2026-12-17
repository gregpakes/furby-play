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
  const {ring,leaf,round,stem,group}=kit;
  const apple=group(scene);
  kit.assemble(apple,add=>{
    for(const s of [-1,1]){
      add(round,0xff2c48,.24*s,0,0,.53,.67,.62);
      add(ring,0x2d2361,s*.35,.04,.62,.33,.33,.36);
      add(round,0xffffff,s*.35,.04,.6,.31,.31,.05);
      add(round,0x362056,s*.35,.04,.67,.128,.17,.05);
      add(round,0xffffff,s*.35-.04,.09,.72,.046);
    }
    add(stem,0x723433,0,.73,0,.065,.44,.064,-.28);
    add(leaf,0x75dc20,.27,.85,0,.14,.32,.11,-1);
  });
  const seed=group(scene);
  kit.assemble(seed,add=>{
    add(round,0xc06029,0,0,0,.148,.25,.146);
    add(stem,0xfff2bb,0,.35,0,.033,.62,.033);
    for(let i=0;i<15;i++){
      const a=i*2.4;
      add(leaf,0xfffdf2,Math.sin(a)*.27,.71+.16*Math.sin(3*a),.22*Math.cos(a),.09,.32,.1,-Math.sin(a)*1.16);
    }
  });
  const clues=[0,1].map(()=>kit.part(scene,kit.star,0xffdf23,0,0,0,.32));
  return {apple,seed,clues,stars:starShower(scene,kit)};
}

export function trailSecrets(scene,kit,places,impact,basket,discoveries,getPip){
  const z=trail(tree)+treeDepth;
  const spots={
    orchard:[new T.Vector3(tree+.65,terrain(tree,z)+3.39,z+2.6),basket.clone().add(new T.Vector3(-.15,.08,3.4))],
    grove:[15.6,19.9].map(x=>ground(x,trail(x)-.35).add(new T.Vector3(0,1.18,0)))
  };
  const hub=ground(millX,millZ).add(new T.Vector3(0,3.91,2.8));
  const beds=[ground(millX-2.54,millZ+4.3),ground(tree+2.78,z+1.78)];
  const flowers=[],target=new T.Vector3();
  let game,art,pip,time=0;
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
    if(pip)pip.visible=false;
    art??=props(scene,kit);
    art.apple.visible=art.seed.visible=false;
    art.clues.forEach(m=>m.visible=false);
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
    }else{
      if(!quiet){
        if(place==='orchard')impact(tree);
        else for(const cap of spots.grove)impact(cap.x);
      }
      if(effect==='found')pip=getPip();
    }
    return stops[place];
  }
  function draw(camera,dt,quiet,h){
    const {effect,place,side}=game;
    const {apple,seed,clues,stars}=art;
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
      return;
    }
    const choices=spots[place];
    clues.forEach((m,i)=>{
      m.visible=effect==='hint'?side===i:effect==='miss'?side!==i:effect!=='found';
      if(!m.visible)return;
      m.position.copy(choices[i]);
      m.position.y+=.88+(quiet?0:.12*Math.sin(t*4));
      m.rotation.z=quiet?0:.17*Math.sin(t*3);
      m.scale.setScalar(effect==='hint'?.55:.31);
    });
    if(effect!=='miss' && effect!=='found')return;
    const pos=choices[side],jump=1-(1-Math.min(t/.62,1))**2;
    const lift=Math.max(0,1-((t-.31)/.31)**2);
    if(effect==='miss'){
      apple.visible=true;
      apple.position.copy(pos);
      apple.position.y+=.63+lift*.96;
      apple.rotation.z=quiet?0:Math.sin(t*6)*.23;
      apple.scale.setScalar(jump);
    }else{
      pip.visible=true;
      pip.pose({x:pos.x,d:pos.z-trail(pos.x),y:pos.y+lift,time:t,action:'idle',yaw:0,
        roll:lift*.31,hop:0,squash:0,blink:0,delighted:1,seated:true,seatHeight:pos.y,size:jump},quiet,0,false);
      stars(quiet?0:t,pos.x,pos.y+.72,pos.z);
    }
  }
  function near(p,point,project,radius){
    const q=project(point.x,point.y,point.z);
    const r=Math.abs(project(point.x+radius,point.y,point.z).x-q.x);
    return Math.hypot(p.x-q.x,p.y-q.y)<Math.max(24,r);
  }
  function hit(q,project){
    const onFlower=f=>f?.scale.x && near(q,target.copy(f.position).setY(f.position.y+1.4),project,.84);
    if(game && spots[game.place]){
      if(game.place==='orchard' && onFlower(flowers[1]))return 'flower';
      const [a,b]=spots[game.place];
      if(near(q,target.copy(b).setY(b.y+.36),project,1.65))return 1;
      return near(q,target.copy(a).setY(a.y+.36),project,game.place==='orchard'?2.28:1.36)?0:-1;
    }
    return flowers.findIndex(onFlower);
  }
  return {draw,set,hit,get active(){return !!game;}};
}
