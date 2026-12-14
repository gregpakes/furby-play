import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { trail } from './trail.js';

// A single reusable room above the trail. Keep the resident's actual plush
// model, including its colours and markings, throughout the visit.
const floor=60;
const gap=2.82;
function furnish(scene,kit) {
  const room=kit.group(scene,0,floor);
  const {round,box,star,stem}=kit;
  const cushion=new RoundedBoxGeometry(1,1,1,3,.22);
  const wood=0xa95144,honey=0xfca659,cream=0xffedc2,gold=0xffce55;
  kit.assemble(room,add=>{
    add(box,0x6552a0,0,9,-2.85,60,20,.2);
    for(let i=-12;i<=12;i++) {
      add(box,0x7761b3,i*1.2,7,-2.73,.58,16,.05);
      add(box,i%2?0xcd8662:0xdf9769,i*1.2,-.1,8,1.19,.2,22);
    }
    add(box,0x513667,0,.62,-2.64,60,1.24,.16);
    add(cushion,honey,0,1.22,-2.51,60,.15,.17);
    // Round moon window, a crescent and a garland of hanging stars.
    for(const [r,z,c] of [[1.23,-2.54,wood],[1.14,-2.47,cream],[1.01,-2.38,0x27235c]])
      add(round,c,0,3.42,z,r,r,.14);
    add(round,gold,-.14,3.44,-2.19,.62,.62,.07);
    add(round,0x27235c,.1,3.61,-2.11,.54,.54,.06);
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        const x=side*(1.51+.81*j),y=3.85-.53*Math.sin(j*1.4);
        add(box,cream,x,y+3,-2.44,.016,6,.016);
        add(star,j%2?0xffce62:0xffefb8,x,y,-2.33,.17,.17,.2,side*.3);
      }
      for(let j=0;j<4;j++){
        const x=side*(4.72+.31*j);
        add(round,j%2?0x97356b:0xbc4476,x,3.5,-2, .28,3.7,.38);
      }
      // Warm bedside lamps.
      const x=side*4.87;
      add(cushion,wood,x,.48,-.58,1.12,.96,1.1);
      add(cushion,honey,x,.96,-.58,1.23,.17,1.21);
      add(stem,cream,x,1.34,-.58,.1,.63,.1);
      add(stem,gold,x,1.78,-.58,.5,.66,.5);
      add(round,cream,x,1.49,-.58,.48,.1,.48);
    }
    for(const [r,y,c] of [[1,.01,0x69295e],[.96,.025,0xf2a86b],[.9,.04,0xb94772]])
      add(round,c,0,y,1.4,5*r,.022,2.7*r);
    for(let i=0;i<3;i++){
      const x=(i-1)*gap,quilt=[0x179fae,0xd74877,0x7455c8][i],trim=[0x71ebd2,0xff98ae,0xc49bff][i];
      add(cushion,wood,x,.38,0,2.49,.4,3.41);
      add(cushion,honey,x,.55,0,2.52,.21,3.42);
      add(cushion,wood,x,1.08,-1.54,2.46,1.93,.24);
      add(cushion,honey,x,1.17,-1.4,2.24,1.48,.14);
      for(const s of [-1,1]) for(const end of [-1,1]){
        const top=end<0?2:.77;
        add(stem,wood,x+s*1.13,top/2,end*1.52,.12,top,.12);
        add(round,gold,x+s*1.13,top,end*1.52,.17,.17,.17);
      }
      add(cushion,cream,x,.76,0,2.3,.36,3.18);
      add(cushion,0xfff9ea,x,1.14,-.96,1.92,.91,.53,0,0,-.32);
      add(cushion,quilt,x,.97,.79,2.35,.58,1.64);
      add(cushion,trim,x,1.24,.23,2.39,.28,.51);
      for(const s of [-1,0,1])add(star,cream,x+.63*s,1.27,1,.14,.14,.13,s*.25,0,-Math.PI/2);
      add(cushion,wood,x,.55,1.66,2.43,.53,.21);
      add(star,gold,x,.57,1.79,.19,.19,.16);
    }
  });
  return room;
}

export function bedroom(scene,kit,project) {
  let room,house,beds,elapsed,clock;
  const eye=new T.Vector3(),straight=new T.Quaternion();
  function enter(home,slots,quiet) {
    room??=furnish(scene,kit);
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
    const span=Math.max(7.2,9.85/camera.aspect);
    const distance=span/(2*Math.tan(camera.fov*Math.PI/360));
    scene.fog.near=distance+5;
    scene.fog.far=distance+55;
    camera.position.set(0,floor+1.54+distance*Math.sin(.29),distance*Math.cos(.29));
    camera.lookAt(0,floor+1.54,0);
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
      const z=sleeping?-.47:.93;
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
