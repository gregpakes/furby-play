import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { trail } from './trail.js';
import { pinna } from './plumage.js';
import { radialTexture } from './shapes.js';

// A single reusable room above the trail. Keep the resident's actual plush
// model, including its colours and markings, throughout the visit.
const floor=60;
const gap=2.82;
const cream=0xffefce,gold=0xffc54a,pink=0xff77aa,plum=0x462362;

function furnish(scene,kit) {
  const room=kit.group(scene,0,floor);
  const {round,egg,box,star,stem,leaf}=kit;
  const cushion=new RoundedBoxGeometry(1,1,1,3,.3);
  const moon=new T.Shape();
  moon.moveTo(.45,.9);
  moon.bezierCurveTo(-1.3,1.48,-1.42,-1.3,.29,-.96);
  moon.quadraticCurveTo(.87,-.83,1,-.24);
  moon.bezierCurveTo(.12,-.85,-.49,.46,.45,.9);
  const crescent=new T.ExtrudeGeometry(moon,{depth:.16,bevelThickness:.06,bevelSize:.04,bevelSegments:2});
  const glow=new T.MeshBasicMaterial({map:radialTexture(),color:0xffac5a,transparent:true,
    opacity:.52,depthWrite:false,blending:T.AdditiveBlending});
  const plane=new T.PlaneGeometry();
  const shade=new T.MeshBasicMaterial({map:glow.map,color:0x48164d,transparent:true,
    opacity:.72,depthWrite:false});
  function shadow(x,z,width,depth){
    const spot=new T.Mesh(plane,shade);
    spot.rotation.x=-Math.PI/2;
    spot.position.set(x,.07,z);
    spot.scale.set(width,depth,1);
    room.add(spot);
  }
  function light(x,y,z,size){
    const halo=new T.Mesh(plane,glow);
    halo.position.set(x,y,z);
    halo.scale.set(size,size,1);
    room.add(halo);
  }
  // The same rolled ears as the friends on the trail, sewn into the bedheads.
  function ears(parent,x,y,z,size,coat,lining,style) {
    const {geometry,material}=pinna(coat,lining,style);
    for(const s of [-1,1]) {
      const ear=new T.Mesh(geometry,material);
      ear.position.set(x+s*.57*size,y,z);
      ear.rotation.z=-s*.84;
      ear.scale.set(s*size,size,size);
      parent.add(ear);
    }
  }

  kit.assemble(room,add=>{
    add(box,0x493180,0,9,-2.85,60,20,.2);
    for(let i=-12;i<=12;i++) {
      add(box,0x543c91,i*1.2,7,-2.73,.58,16,.05);
      add(box,i%2?0xcd8662:0xdf9769,i*1.2,-.1,8,1.19,.2,22);
    }
    add(box,plum,0,.62,-2.64,60,1.24,.16);
    add(cushion,0xffaf66,0,1.22,-2.51,60,.15,.17);

    // A sleeping face on the wall, with a star crest and a little orange beak.
    light(0,3.32,-2.59,3.95);
    ears(room,0,3.5,-2.31,1.08,0xffc47c,0xe6538f,1);
    add(egg,gold,0,3.235,-2.3,1.04,.91,.26);
    add(egg,cream,0,3.235,-2.17,.95,.83,.24);
    const lid=new T.TorusGeometry(.18,.033,6,16,2.32);
    for(const s of [-1,1]){
      add(round,0xffcb92,s*.35,3.255,-1.99,.35,.33,.1);
      add(lid,plum,s*.35,3.355,-1.86,1,1,1,Math.PI*1.5-1.16);
      add(round,pink,s*.56,2.995,-1.93,.115,.063,.045);
      add(leaf,0xff7c73,s*.12,3.825,-2,.12,.26,.1,-s*.69);
    }
    add(star,gold,0,3.675,-1.87,.19,.19,.31);
    add(round,0xe96124,0,2.955,-1.86,.145,.085,.13);
    add(round,0xff9e17,0,3.055,-1.84,.19,.093,.17);
    for(const s of [-1,1]){
      // A garland of moons, stars and beads above the cloudy wainscot.
      for(let i=0;i<8;i++){
        const x=s*(1.83+.68*i),y=3.87-.54*Math.sin(i*1.43);
        add(box,0xe5a7cd,x,y+3,-2.44,.018,6,.018);
        add(round,i%2?pink:0x70eedf,x,y+.47,-2.4,.078);
        if(i===1){
          add(crescent,gold,x,y,-2.33,.38,.38,.38,.22*s);
          light(x,y,-2.49,1.46);
        }
        else add(star,i%2?0xffce62:0xffefb8,x,y,-2.33,.2,.2,.2,s*.3);
      }
      for(let i=0;i<24;i++){
        const x=s*(.21+(i*1.41)%5.1),y=2.8+(i*2.31)%6.7;
        if(x*s<1.58 && y<4.4)continue;
        add(round,i%2?0xffceec:cream,x,y,-2.64,i%4?.024:.044);
      }
      for(let i=0;i<7;i++)
        add(egg,0xa78de2,s*(.3+.76*i),1.36,-2.35,.77,.58+.32*Math.sin(i*2),.18);
      for(let j=0;j<6;j++)
        add(round,j%2?0xb73288:0xd44886,s*(4.78+.32*j),4.6,-2,.29,5.8,.38);
      // Spotted mushroom night-lights like the ones by the path.
      const x=s*4.87;
      shadow(x,-.58,2.1,2.2);
      add(stem,0x843454,x,.47,-.58,.56,.94,.56);
      add(stem,0xff9762,x,.95,-.58,.65,.21,.65);
      add(round,gold,x,.59,-.09,.095);
      add(round,cream,x,1.4,-.58,.25,.48,.25);
      add(round,0xff4868,x,1.78,-.58,.61,.42,.61);
      add(round,0xffe394,x,1.59,-.58,.59,.2,.59);
      for(const t of [-1,0,1])
        add(round,cream,x+.385*t,1.94+.055*t*t,-.044-.206*t*t,.094,.075,.084);
      light(x,1.53,.08,2.14);
    }
    for(const [r,y,c] of [[1,.01,0x75296e],[.97,.025,0xffbc7c],[.93,.04,0xb64288]])
      add(egg,c,0,y,1.6,5.45*r,.022,3.57*r);
    for(const i of [-1,0,1])shadow(i*gap,.37,3.88,5.36);
  });

  // Keep one backdrop and lazily dress each family's beds. The permanent
  // kind supplies the palette even before hatching or while the owner is out.
  const sets=new Map();
  function dress(home,slots) {
    if(!sets.has(home)) {
      const set=kit.group(room);
      kit.assemble(set,add=>{
        for(const [i,{coat,accent,style}] of slots.entries()){
          const x=(i-1)*gap;
          ears(set,x,1.88,-1.49,1.04,coat,accent,style);
          add(cushion,plum,x,.36,0,2.49,.48,3.41);
          add(cushion,accent,x,.56,0,2.52,.22,3.42);
          add(egg,accent,x,1.32,-1.55,1.265,1.06,.27);
          add(egg,coat,x,1.33,-1.43,1.17,.97,.26);
          add(cushion,coat,x,.76,0,2.3,.36,3.18);
          add(cushion,new T.Color(coat).lerp(new T.Color(cream),.73),x,1.22,-1.02,1.99,1.12,.5,0,0,-.32);
          add(cushion,coat,x,.97,.79,2.38,.63,1.69);
          add(cushion,accent,x,1.24,.23,2.39,.28,.51);
          add(cushion,cream,x,1.27,.47,2.29,.066,.09);
          for(const s of [-1,1]){
            add(star,cream,x+.68*s,1.29,.96,.128,.128,.13,s*.25,0,-Math.PI/2);
            add(round,accent,x+.44*s,1.29,1.26,.06,.028,.06);
          }
          add(star,accent,x,1.29,1.07,.32,.32,.14,.15,0,-Math.PI/2);
          add(star,gold,x,1.33,1.07,.25,.25,.17,.15,0,-Math.PI/2);
          // Pairs of little three-toed feet peep out below the quilt.
          add(cushion,coat,x,.65,1.61,2.43,.53,.27);
          for(const s of [-1,1]){
            const foot=x+.65*s;
            add(round,accent,foot,.68,1.76,.43,.27,.23);
            for(const toe of [-1,0,1])
              add(round,accent,foot+.204*toe,.876-.049*toe*toe,1.82,.131,.14,.145);
          }
        }
      });
      sets.set(home,set);
    }
    for(const [key,set] of sets)set.visible=key===home;
  }
  return {room,dress};
}

export function bedroom(scene,kit,project) {
  let room,dress,house,beds,elapsed,clock;
  const eye=new T.Vector3(),straight=new T.Quaternion();
  function enter(home,slots,quiet) {
    if(!room)({room,dress}=furnish(scene,kit));
    dress(home,slots);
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
    const span=Math.max(7.6,9.85/camera.aspect);
    const distance=span/(2*Math.tan(camera.fov*Math.PI/360));
    scene.fog.near=distance+5;
    scene.fog.far=distance+55;
    camera.position.set(0,floor+1.84+distance*Math.sin(.29),distance*Math.cos(.29));
    camera.lookAt(0,floor+1.84,0);
    camera.updateMatrixWorld();
    actors.forEach(a=>a.visible=false);
    beds.forEach(({button,kind,inside,sleeping},i)=>{
      const x=(i-1)*gap;
      const point=project(x,floor+.4,1.9);
      const width=project(x+gap,floor+.4,1.9).x-point.x;
      button.style.left=point.x+'px';
      button.style.top=point.y+'px';
      button.style.width=width*.95+'px';
      const index=cast.findIndex(m=>m.pet?.kind===kind);
      if(index<0)return;
      if(!sleeping && !inside)return;
      const z=sleeping?-.18:.93;
      actors[index].visible=true;
      actors[index].pose({x,y:floor+(sleeping?.83:1.28),d:z-trail(x),seated:true,
        seatHeight:floor+(sleeping?.94:1.28),size:.91,action:sleeping?'sleeping':'idle',
        pitch:sleeping?-.32:0,yaw:0,roll:sleeping?-.13:0,hop:0,squash:0,look:1,
        blink:0,time:clock+i},quiet,0,false);
    });
  }
  return {enter,update,get busy(){return !!house;},get inside(){return !!room?.visible;},
    leave(){house=null;if(room)room.visible=false;}};
}
