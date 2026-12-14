import * as T from 'three';
import { libraryX, libraryZ, libraryBase } from './trail.js';

// An open book forms the roof. Its curved pages and the cover share a
// profile so the edge stays visible from either end of the trail.
function pages(thickness) {
  const shape=new T.Shape();
  shape.moveTo(-4.36,.53);
  shape.quadraticCurveTo(-1.7,1.12,0,0);
  shape.quadraticCurveTo(1.7,1.12,4.36,.53);
  shape.lineTo(4.36,.53+thickness);
  shape.quadraticCurveTo(1.7,1.12+thickness,0,thickness);
  shape.quadraticCurveTo(-1.7,1.12+thickness,-4.36,.53+thickness);
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:5.4,bevelSize:.05,bevelThickness:.06,bevelSegments:2});
}

export function library(scene,{group,assemble,box,round,star,leaf}) {
  const hall=group(scene,libraryX,libraryBase,libraryZ);
  const oak=0xb95238,honey=0xffaa43,gold=0xffd344,teal=0x009eac;
  const colours=[0xfa4175,0xffb122,0x24d3bb,0x8a5fff,0x48bafa,0xff7655,0xb7db30];
  assemble(hall,add=>{
    add(box,0xffd884,0,1.87,-2.45,7.8,5.25,4.9);
    add(box,oak,0,.04,-2.4,8.1,.45,5.3);
    for(let i=0;i<3;i++)add(box,i%2?honey:0xffdc7d,0,.21-i*.14,.4+i*.44,3+i*.55,.2,.88);

    // The recessed shelves flank the door and frame the reading view.
    for(const side of [-1,1]) {
      const x=side*2.59;
      add(box,0x623050,x,2.35,.03,2.53,4.18,.15);
      for(const edge of [-1,1])add(box,oak,x+edge*1.24,2.35,.27,.16,4.25,.52);
      for(let row=0;row<=4;row++) {
        const y=.36+row;
        add(box,honey,x,y,.32,2.66,.13,.73);
        if(row===4)break;
        for(let i=0;i<7;i++) {
          const n=i+row*5+(side+1)*2;
          const h=.53+.11*(n%4),u=x+(i-3)*.32;
          add(box,colours[n%7],u,y+.07+h/2,.33,.29,h,.43);
          add(box,0xffedaf,u,y+.21,.55,.27,.066,.024);
          if(n%3===0)add(box,gold,u,y+h-.08,.55,.21,.086,.024);
        }
      }
      for(let i=0;i<3;i++) {
        const u=side*(3.54+i*.36);
        add(round,i===1?0x23bf81:0x93d728,u,.32,.84,.51,.54-i*.06,.51);
        add(leaf,0x65cc31,u,.85,1,.17,.5,.11,side*(i-1)*.64);
      }
    }
    // Rounded doorway, brass handles and a star inset.
    for(const [r,z,c] of [[1.31,.16,oak],[1.16,.28,0x672e88],[1.06,.39,0x9850db]]) {
      add(round,c,0,2.05,z,r,r,.11);
      add(box,c,0,1.15,z,2*r,1.81,.22);
    }
    add(box,0x63267a,0,1.26,.52,.05,1.98,.04);
    for(const s of [-1,1])add(round,gold,s*.21,1.31,.56,.13);
    add(star,gold,0,2.44,.54,.42,.42,.52);
    add(box,oak,0,4.52,-2.28,7.86,.54,5.1);
    add(pages(.23),teal,0,4.04,-4.95,1,1,1);
    add(pages(.56),0xffefbc,0,4.28,-4.88,.96,1,1);
    add(pages(.08),0xffce74,0,4.49,-4.89,.965,1,1.003);
    add(pages(.07),0xfffdf4,0,4.86,-4.9,.986,1,1.006);
    add(box,0xff336c,2.85,5.11,.69,.48,1.22,.12);
  });
  for(const mesh of hall.children)mesh.castShadow=true;

  const sign=document.createElement('canvas');
  sign.width=512; sign.height=160;
  const ctx=sign.getContext('2d');
  ctx.fillStyle='#04777f';
  ctx.strokeStyle='#ffdb57';
  ctx.lineWidth=16;
  ctx.beginPath();
  ctx.roundRect(10,10,492,140,70);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle='#fffbea';
  ctx.font='600 110px Fredoka, sans-serif';
  ctx.textAlign='center';
  ctx.fillText('Library',256,114,424);
  const map=new T.CanvasTexture(sign);
  map.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Mesh(new T.PlaneGeometry(3.84,1.2),new T.MeshBasicMaterial({map,transparent:true}));
  plaque.position.set(0,3.74,.83);
  hall.add(plaque);

  // Look straight at the shelves while reading. Keep the path below the
  // steps free for walking, even on the smallest phone.
  const facade=new T.Box3(new T.Vector3(-4,0,-5),new T.Vector3(4,5.75,.84)).translate(hall.position);
  return {
    hit:ray=>ray.intersectsBox(facade),
    read(camera){
      const distance=Math.min(3.94,3.85/camera.aspect)/Math.tan(camera.fov*Math.PI/360);
      camera.position.set(libraryX,libraryBase+2.35,libraryZ+.85+distance);
      camera.lookAt(libraryX,libraryBase+2.35,libraryZ);
    }
  };
}
