import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { trail } from './trail.js';
import { pinna } from './plumage.js';
import { radialTexture } from './shapes.js';
import { furniture } from './bedroom-furniture.js';
import { ornaments } from './cottage-themes.js';

// A single reusable room above the trail. Keep the resident's actual plush
// model, including its colours and markings, throughout the visit.
const floor=60;
const gap=2.82;
const cream=0xffefce,gold=0xffc54a,pink=0xff77aa,plum=0x462362;

function furnish(scene,kit) {
  const room=kit.group(scene,0,floor);
  const {round,egg,box,star,stem,leaf}=kit;
  const cushion=new RoundedBoxGeometry(1,1,1,3,.3);
  const {decorate,crescent}=ornaments(kit);
  const lid=new T.TorusGeometry(.18,.033,6,16,2.32);
  const glow=new T.MeshBasicMaterial({map:radialTexture(),color:0xffac5a,transparent:true,
    opacity:.52,depthWrite:false,blending:T.AdditiveBlending});
  const plane=new T.PlaneGeometry();
  const shade=new T.MeshBasicMaterial({map:glow.map,color:0x48164d,transparent:true,
    opacity:.72,depthWrite:false});
  function shadow(parent,x,z,width,depth){
    const spot=new T.Mesh(plane,shade);
    spot.rotation.x=-Math.PI/2;
    spot.position.set(x,.07,z);
    spot.scale.set(width,depth,1);
    parent.add(spot);
  }
  function light(parent,x,y,z,size){
    const halo=new T.Mesh(plane,glow);
    halo.position.set(x,y,z);
    halo.scale.set(size,size,1);
    parent.add(halo);
  }
  // The same rolled ears as the friends on the trail, sewn into the bedheads.
  function ears(parent,x,y,z,size,look) {
    const {geometry,material}=pinna(look);
    for(const s of [-1,1]) {
      const ear=new T.Mesh(geometry,material);
      ear.position.set(x+s*.57*size,y,z);
      ear.rotation.z=-s*.84;
      ear.scale.set(s*size,size,size);
      parent.add(ear);
    }
  }

  // The shared floor and wall lights stay put when a family changes.
  kit.assemble(room,add=>{
    for(let i=-12;i<=12;i++)
      add(box,i%2?0xcd8662:0xdf9769,i*1.2,-.1,23,1.19,.2,52);
    light(room,0,3.32,-2.59,3.95);
    for(const s of [-1,1])light(room,s*2.77,3.35,-2.59,2.4);
  });

  function backdrop(add,set,theme,tableX){
    const {wall,drape,roof,trim}=theme;
    const stripe=new T.Color(wall).multiplyScalar(1.34);
    const pleat=new T.Color(drape).multiplyScalar(.64);
    add(box,wall,0,14,-2.85,60,30,.2);
    for(let i=-12;i<=12;i++)add(box,stripe,i*1.2,14,-2.73,.58,30,.05);
    add(box,plum,0,.62,-2.64,60,1.24,.16);
    add(cushion,trim,0,1.22,-2.51,60,.15,.17);

    // A sleeping face on the wall, with a star crest and a little orange beak.
    ears(set,0,3.5,-2.31,1.08,{coat:trim,accent:roof,trim:cream,style:1});
    add(egg,trim,0,3.235,-2.3,1.04,.91,.26);
    add(egg,cream,0,3.235,-2.17,.95,.83,.24);
    for(const s of [-1,1]){
      add(round,0xffcb92,s*.35,3.255,-1.99,.35,.33,.1);
      add(lid,plum,s*.35,3.355,-1.86,1,1,1,Math.PI*1.5-1.16);
      add(round,pink,s*.56,2.995,-1.93,.115,.063,.045);
      add(leaf,roof,s*.12,3.825,-2,.12,.26,.1,-s*.69);
    }
    add(star,gold,0,3.675,-1.87,.19,.19,.31);
    add(round,0xe96124,0,2.955,-1.86,.145,.085,.13);
    add(round,0xff9e17,0,3.055,-1.84,.19,.093,.17);
    for(const s of [-1,1]){
      decorate(add,theme,s,tableX);
      for(let i=0;i<24;i++){
        const x=s*(.21+(i*1.41)%5.1),y=2.8+(i*2.31)%6.7;
        if(x*s<1.58 && y<4.4)continue;
        add(round,i%2?0xffceec:cream,x,y,-2.64,i%4?.024:.044);
      }
      for(let i=0;i<7;i++)
        add(egg,roof,s*(.3+.76*i),1.36,-2.35,.77,.58+.32*Math.sin(i*2),.18);
      for(let j=0;j<6;j++)
        add(round,j%2?pleat:drape,s*(4.78+.32*j),14,-2,.29,15.2,.38);
      const x=s*tableX;
      shadow(set,x,-.58,2.1,2.2);
      light(set,x,1.53,.08,1.87);
      add(stem,pleat,x,.47,-.58,.56,.94,.56);
      add(stem,trim,x,.95,-.58,.65,.21,.65);
      add(round,gold,x,.59,-.09,.095);
      add(stem,cream,x,1.27,-.68,.13,.55,.13);
    }
    for(const [r,y,c] of [[1,.01,pleat],[.97,.025,trim],[.93,.04,theme.rug]])
      add(egg,c,0,y,1.6,(tableX+.58)*r,.022,3.57*r);
  }

  function makeBed(look) {
    const {coat,accent}=look;
    const root=kit.group(room),frame=kit.group(root),quilt=kit.group(root);
    const head=kit.group(root),finishing=kit.group(root);
    shadow(root,0,.37,3.88,5.36);
    kit.assemble(frame,add=>{
      add(cushion,plum,0,.36,0,2.49,.48,3.41);
      add(cushion,accent,0,.56,0,2.52,.22,3.42);
    });
    kit.assemble(head,add=>{
      add(egg,accent,0,1.32,-1.55,1.265,1.06,.27);
      add(egg,coat,0,1.33,-1.43,1.17,.97,.26);
    });
    kit.assemble(quilt,add=>{
      add(cushion,coat,0,.76,0,2.3,.36,3.18);
      add(cushion,new T.Color(coat).lerp(new T.Color(cream),.73),0,1.22,-1.02,1.99,1.12,.5,0,0,-.32);
      add(cushion,coat,0,.97,.79,2.38,.63,1.69);
      add(cushion,accent,0,1.24,.23,2.39,.28,.51);
      add(cushion,cream,0,1.27,.47,2.29,.066,.09);
      for(const s of [-1,1]){
        add(star,cream,.68*s,1.29,.96,.128,.128,.13,s*.25,0,-Math.PI/2);
        add(round,accent,.44*s,1.29,1.26,.06,.028,.06);
      }
      add(star,accent,0,1.29,1.07,.32,.32,.14,.15,0,-Math.PI/2);
      add(star,gold,0,1.33,1.07,.25,.25,.17,.15,0,-Math.PI/2);
    });
    ears(finishing,0,1.88,-1.49,1.04,look);
    kit.assemble(finishing,add=>{
      // Pairs of little three-toed feet peep out below the quilt.
      add(cushion,coat,0,.65,1.61,2.43,.53,.27);
      for(const s of [-1,1]){
        const foot=.65*s;
        add(round,accent,foot,.68,1.76,.43,.27,.23);
        for(const toe of [-1,0,1])
          add(round,accent,foot+.204*toe,.876-.049*toe*toe,1.82,.131,.14,.145);
      }
    });
    // Start with a sleeping bag on the rug. Lift both the bedding and
    // its occupant as the base rises, then fit the headboard and ears.
    function build(progress=1){
      const lift=T.MathUtils.smoothstep(progress,.15,.72);
      frame.visible=lift>0;
      frame.scale.y=lift;
      quilt.position.y=-.51*(1-lift);
      quilt.scale.x=.85+.15*lift;
      head.visible=progress>.56;
      head.scale.y=T.MathUtils.smoothstep(progress,.56,.98);
      finishing.visible=progress===1;
      return quilt.position.y;
    }
    return {root,build};
  }

  // Reuse each owner's quilt across room sizes and visits.
  const sets=new Map(),bedModels=new Map();
  function dress(home,slots) {
    const key=home.theme.motif+slots.length;
    if(!sets.has(key)){
      const set=kit.group(room);
      const tableX=4.87-(3-slots.length)*gap/2;
      kit.assemble(set,add=>backdrop(add,set,home.theme,tableX));
      const upgrade=furniture(set,kit,{cushion,shadow,light,crescent},home.theme,tableX);
      sets.set(key,{set,upgrade});
    }
    for(const [id,{set}] of sets)set.visible=id===key;
    for(const model of bedModels.values())model.root.visible=false;
    const models=slots.map((slot,i)=>{
      if(!bedModels.has(slot.kind))bedModels.set(slot.kind,makeBed(slot));
      const model=bedModels.get(slot.kind);
      model.root.visible=true;
      model.root.position.x=(i-(slots.length-1)/2)*gap;
      return model;
    });
    return {models,upgrade:sets.get(key).upgrade};
  }
  return {room,dress};
}

export function bedroom(scene,kit,project) {
  let room,dress,house,beds,models,upgrade,elapsed,clock;
  const eye=new T.Vector3(),straight=new T.Quaternion();
  function enter(home,slots,quiet) {
    if(!room)({room,dress}=furnish(scene,kit));
    ({models,upgrade}=dress(home,slots));
    room.visible=false;
    house=home;
    beds=slots;
    elapsed=quiet?1:0;
    clock=0;
  }
  function update(camera,actors,cast,dt,quiet) {
    if(!house)return;
    elapsed=quiet?1:Math.min(1,elapsed+dt*1.22);
    if(elapsed<1){
      const {x,y,z,size}=house;
      const k=elapsed*elapsed*(3-2*elapsed);
      eye.set(x,y+.73*size,z+1.54*size);
      camera.position.lerp(eye,k);
      camera.quaternion.slerp(straight,k);
      camera.updateMatrixWorld();
      return;
    }
    room.visible=true;
    if(!quiet)clock+=dt;
    const span=Math.max(7.6,(15.5-(3-beds.length)*gap)/camera.aspect);
    const distance=span/(2*Math.tan(camera.fov*Math.PI/360));
    scene.fog.near=distance+5;
    scene.fog.far=distance+55;
    camera.position.set(0,floor+1.84+distance*Math.sin(.29),distance*Math.cos(.29));
    camera.lookAt(0,floor+1.84,0);
    camera.updateMatrixWorld();
    actors.forEach(a=>a.visible=false);
    const screenWidth=2*project(0,floor,0).x;
    beds.forEach(({button,kind,inside,sleeping,progress},i)=>{
      const x=models[i].root.position.x;
      const base=floor+models[i].build(progress);
      const point=project(x,floor+.4,1.9);
      const width=project(x+gap,floor+.4,1.9).x-point.x;
      // On a narrow phone the scene fits more than just the beds. Let
      // their labels spread across the rug so the actions stay readable.
      const spacing=Math.max(width,Math.min(98,screenWidth/beds.length));
      const offset=(i-(beds.length-1)/2)*(spacing-width);
      button.style.left=(point.x+offset)+'px';
      // Keep the tappable quilt over the model even when its label moves.
      button.style.setProperty('--quilt-offset',-offset+'px');
      button.style.setProperty('--quilt-width',width*.96+'px');
      button.style.top=point.y+'px';
      button.style.width=spacing*.95+'px';
      const index=cast.findIndex(m=>m.pet?.kind===kind);
      if(index<0)return;
      if(!sleeping && !inside)return;
      const z=sleeping?-.18:.93;
      actors[index].visible=true;
      actors[index].pose({x,y:base+(sleeping?.83:1.28),d:z-trail(x),seated:true,
        seatHeight:base+(sleeping?.94:1.28),size:.91,action:sleeping?'sleeping':'idle',
        pitch:sleeping?-.32:0,yaw:0,roll:sleeping?-.13:0,hop:0,squash:0,look:1,
        blink:0,time:clock+i},quiet,0,false);
    });
  }
  return {enter,update,
    furnish(home,build,quiet){if(home===house)upgrade(build,quiet);},
    get busy(){return !!house;},get inside(){return !!room?.visible;},
    leave(){house=null;if(room)room.visible=false;}};
}
