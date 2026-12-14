import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ridgeX, trail } from './trail.js';

// A sloping keyboard below the star at Rainbow Ridge. The touch targets
// use the same two edges as the key tops, including perspective on phones.
export function rainbowPiano(scene,kit,project,fitKeys) {
  const {group,part,round,star}=kit;
  const x=ridgeX,z=trail(x)-3.95;
  const piano=group(scene,x,0,z);
  const casework=new RoundedBoxGeometry(1,1,1,2,.12);
  const deck=group(piano,0,1.28,0);
  const angle=.51;
  deck.rotation.x=angle;
  const shelf=group(piano,0,0,-.48);
  kit.assemble(shelf,add=>{
    add(casework,0x49317d,0,.48,.15,5.84,1.1,2.41);
    add(casework,0xfa8b44,0,.63,.16,5.99,.18,2.45);
    add(casework,0x923bce,0,1.19,-1,5.92,1.17,1.62);
    add(casework,0xffbe36,0,1.72,-1,6.06,.21,1.71);
    add(casework,0x522693,0,1.83,-1,6,.13,1.68);
    for(const s of [-1,1]){
      // Brass-rimmed speakers with a star on each cone.
      add(casework,0x46247c,s*2.23,2.06,-1,1.18,1.45,1.16,0,-s*.13);
      for(const [r,d,c] of [[.52,-.41,0xffc02b],[.439,-.32,0x2b1856],[.32,-.29,0x9646df]]){
        add(round,c,s*2.23,2.27,d,r,r,.115);
      }
      add(star,0xffef76,s*2.23,2.27,-.19,.223,.223,.28,-s*.2);
    }
  });
  kit.assemble(deck,add=>{
    add(casework,0xffb532,0,-.18,0,6.32,.36,2.12);
    add(casework,0x411e6a,0,-.06,0,6.15,.29,1.99);
    for(const s of [-1,1])add(casework,0xb365ed,s*2.985,.07,0,.29,.52,2.04);
  });
  const tones=[0xff4790,0xff4345,0xff8720,0xffd224,0x56dc58,0x10d9c6,0x3284ff,0x9952ff];
  const keys=tones.map((color,i)=>{
    const key=part(deck,casework,color,(i-3.5)*.7,.2,0,.674,.35,1.77,true);
    key.material.emissive.set(color);
    key.material.emissiveIntensity=0;
    return key;
  });
  const note=group(piano);
  part(note,round,0xffec48,-.09,0,0,.18,.13,.09,true).rotation.z=.35;
  part(note,casework,0xffec48,.052,.29,0,.081,.62,.08,true);
  part(note,round,0xffec48,.156,.521,0,.084,.18,.064,true).rotation.z=.92;
  note.visible=false;
  const seat={x,y:1.9,d:-5.35,seatHeight:1.91,seated:true,size:1.02,action:'idle',
    time:0,hop:0,yaw:0,roll:0,blink:0,squash:0};
  let active=-1,age=1,resize=true;
  function strike(i) {
    active=i;
    age=0;
    keys.forEach((key,index)=>{
      key.position.y=index===active?.07:.2;
      key.material.emissiveIntensity=index===active?.78:0;
    });
  }
  function update(camera,dt,quiet) {
    const depth=Math.max(8.6,11.15/camera.aspect);
    camera.position.set(x,1.6+depth*.296,z+depth);
    camera.lookAt(x,1.6+depth*.052,z);
    camera.updateMatrixWorld();
    if(resize) {
      // Include the short vertical lip so a tap on the front still plays.
      const edge=(d,h)=>project(x+2.8,deck.position.y+h*Math.cos(angle)-d*Math.sin(angle),
        z+h*Math.sin(angle)+d*Math.cos(angle));
      fitKeys(edge(-.885,.375),edge(.885,.025));
      resize=false;
    }
    const hit=active>=0;
    const lift=hit && !quiet?Math.sin(Math.PI*Math.min(1,age/.45)):0;
    seat.time+=dt;
    seat.delighted=Number(hit);
    seat.y=1.9+.22*lift;
    seat.roll=(active-3.5)*.05*lift;
    note.visible=hit && !quiet;
    note.position.set((active<4?-1:1)*(1.12+age),2.88+age*2.4,-.71);
    note.rotation.z=.23*Math.cos(9*age);
    note.scale.setScalar(1.32*lift);
    age+=dt;
  }
  return {seat,update,strike,
    hit:ray=>ray.intersectObject(piano).length>0,
    resize(){resize=true;},
    reset(){resize=true;strike(-1);note.visible=false;}
  };
}
