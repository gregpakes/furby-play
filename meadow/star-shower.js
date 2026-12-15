// Two fans of spinning stars. The same instanced mesh is reused on replay.
import * as T from 'three';
export function starShower(parent,kit){
  const stars=new T.InstancedMesh(kit.star,kit.material(0xffffff),32);
  const piece=new T.Object3D();
  stars.frustumCulled=false;
  stars.visible=false;
  parent.add(stars);
  for(let i=0;i<stars.count;i++){
    stars.setColorAt(i,new T.Color([0xffca19,0x36ffff,0xff55ac,0xfff6a4][(i>>1)%4]));
  }
  return (time,x=0,y=0,z=0)=>{
    stars.visible=time>0 && time<1.65;
    if(!stars.visible)return;
    stars.position.set(x,y,z);
    for(let i=0;i<stars.count;i++){
      const t=Math.max(0,time-(i%7)*.047);
      const side=i%2?1:-1;
      const up=5.6+(i*7%11)*.35;
      piece.position.set(side*(.66+t*(1.3+i%5)),up*t-6.8*t*t,Math.sin(i*31)*.75);
      piece.rotation.set(t*2,i+t*4,i+side*t*6);
      piece.scale.setScalar(Math.max(0,Math.min(1,10*t,3*(1.36-t)))*(.09+.035*(i%4)));
      piece.updateMatrix();
      stars.setMatrixAt(i,piece.matrix);
    }
    stars.instanceMatrix.needsUpdate=true;
  };
}
