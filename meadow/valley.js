import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { terrain } from './trail.js';

// Beyond the next fold, the only cues to scale are the little roofs and
// trees. Cluster them on the shoulders of hills and let the gaps show sky.
export function valley(scene,art,{leaf,bud},random) {
  // One mesh per stretch of skyline. No tiny, distant props in the shadow
  // map and no extra draw call for each combination of shape and colour.
  const sections=new Map();
  const material=new T.MeshLambertMaterial({vertexColors:true});
  const stem=new T.CylinderGeometry(.78,1,1,6),round=new T.SphereGeometry(1,10,6);
  const tint=new T.Color();
  function plant(shape,colour,x,y,z,w,h=w,d=w,tilt=0,yaw=0){
    const piece=shape.clone();
    piece.deleteAttribute('uv');
    piece.scale(w,h,d).rotateZ(tilt).rotateY(yaw).translate(x,y,z);
    const {position,color}=piece.attributes;
    const rgb=color||new T.BufferAttribute(new Float32Array(position.count*3).fill(1),3);
    tint.set(colour);
    for(let i=0;i<position.count;i++){
      rgb.setXYZ(i,tint.r*rgb.getX(i),tint.g*rgb.getY(i),tint.b*rgb.getZ(i));
    }
    piece.setAttribute('color',rgb);
    const section=Math.floor(x/22);
    if(!sections.has(section))sections.set(section,[]);
    sections.get(section).push(piece);
  }
  const pick=values=>values[Math.floor(random()*values.length)];
  const stone=[0xff448e,0xae42ec,0x6440e6,0xff4973];
  for(let i=0;i<15;i++){
    const x=-125+21*i+random()*9;
    const height=12+random()*10;
    const rock=pick(stone);
    // Each massif has a high summit, a spur and a much lower saddle.
    for(const [dx,scale,width] of [[0,1,8],[5,.74,6],[-6,.55,5.3]]){
      plant(art.peak,rock,x+dx,-4,-40+random()*4,width,height*scale,6,.14-.3*random(),i);
    }
    const h=6+random()*7;
    const scale=.69+.34*Math.cos(i*3.8);
    for(let j=0;j<5;j++){
      const r=[1.28,2.1,2.83,1.93,1.14][j]*scale;
      plant(round,0xfffafa,x+6+j*2.17*scale,h+r*.38,-31,1.43*r,.78*r,2.45);
    }
  }
  const canopy=[0x12c59a,0x00ac8d,0x47bd77,0x76ce29];
  const roofs=[0xff6976,0xffab41,0xe83e89,0xff8641];
  for(let i=0;i<37;i++){
    const cx=-98+i*7.6+random()*4;
    if(i%3===1){
      // Distance cottages use only the silhouette, eaves and a round door.
      for(let j=0;j<3;j++){
        const x=cx+j*1.66,z=-27.4+Math.sin(x*.42)*1.46;
        const y=terrain(x,z),s=.81-.12*j+random()*.35;
        plant(stem,0xffad7e,x,y+.45*s,z,.62*s,1.46*s,.62*s);
        plant(art.cap,pick(roofs),x,y+1.03*s,z,.89*s,1.03*s,.89*s,.13*Math.sin(x));
        plant(leaf,0x493777,x,y+.33*s,z+.55*s,.292*s,.55*s,.15*s);
        plant(bud,0xffe671,x,y+2.04*s,z,.13*s);
      }
    }
    const depth=-22-random()*9;
    for(let j=0;j<4;j++){
      const x=cx-j*1.16,z=depth+1.17*Math.sin(x),y=terrain(x,z);
      const s=(j?.73:1.09)*(.79+random()*.84),tilt=.11*Math.sin(x*.78);
      plant(stem,0x744746,x,y+.43*s,z,.091*s,1.24*s,.091*s,tilt);
      const colour=pick(canopy);
      if(i%3===2)plant(round,colour,x-tilt*s,y+1.45*s,z,.95*s,.84*s,.81*s,tilt);
      else plant(leaf,colour,x-tilt*s,y+1.56*s,z,.65*s,1.24*s,.65*s,tilt);
    }
  }
  for(const pieces of sections.values()){
    const ridge=new T.Mesh(mergeGeometries(pieces),material);
    ridge.matrixAutoUpdate=false;
    scene.add(ridge);
  }
}
