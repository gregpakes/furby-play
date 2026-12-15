import * as T from 'three';
import { tailoring } from './costume.js';

// Shared smooth primitives. Scenery is batched by shape and stretch of trail.
export function shapes() {
  const egg=new T.SphereGeometry(1,18,12);
  const round=new T.SphereGeometry(1,14,10);
  // Smaller, shared meshes for repeated scenery at trail scale.
  const pebble=new T.SphereGeometry(1,6,4);
  const shrub=new T.SphereGeometry(1,10,7);
  const leaf=new T.SphereGeometry(1,8,5);
  const pos=leaf.attributes.position;
  for (let i=0;i<pos.count;i++) {
    const y=pos.getY(i);
    pos.setXYZ(i,pos.getX(i)*(1-y*.42),y,pos.getZ(i)+.27*y*y);
  }
  leaf.computeVertexNormals();
  const bud=new T.SphereGeometry(1,7,5);
  const stem=new T.CylinderGeometry(.78,1,1,12);
  const box=new T.BoxGeometry();
  const cone=new T.ConeGeometry(1,1,14);
  const badge=new T.Shape();
  badge.moveTo(0,1);
  for (let i=1;i<10;i++) {
    const a=i*Math.PI/5,r=i%2?.53:1;
    badge.lineTo(r*Math.sin(a),r*Math.cos(a));
  }
  badge.closePath();
  const star=new T.ExtrudeGeometry(badge,{depth:.17,bevelSegments:2,bevelThickness:.09,bevelSize:.076});
  const ring=new T.TorusGeometry(1,.06,6,48);
  // Tint the underside of the larger forms and warm their sunlit edges.
  for (const geometry of [round,leaf,egg,shrub]) {
    const heights=geometry.attributes.position, tints=[];
    for(let i=0;i<heights.count;i++) {
      const y=heights.getY(i);
      const light=geometry===leaf?.91-.3*y:.88+.34*y;
      tints.push(light,light,light*.76+.18);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  }
  const paint=new T.MeshPhongMaterial({shininess:19,specular:0x3e342c});
  const tinted=paint.clone();
  tinted.vertexColors=true;
  const gloss=new T.MeshPhongMaterial({shininess:42,specular:0x47413c});
  const palette=new Map();
  function material(color,shiny) {
    const key=color+':'+shiny;
    if (!palette.has(key)) {
      const m=(shiny?gloss:paint).clone();
      m.color.set(color);
      palette.set(key,m);
    }
    return palette.get(key);
  }
  function group(parent,x=0,y=0,z=0) {
    const obj=new T.Group();
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  function part(parent,shape,color,x,y,z,w,h=w,d=w,shiny=false) {
    const obj=new T.Mesh(shape,material(color,shiny));
    obj.position.set(x,y,z);
    obj.scale.set(w,h,d);
    parent.add(obj);
    return obj;
  }
  const squads=new Map();
  const temp=new T.Object3D();
  // Retain handles only for the instanced pieces that move on impact.
  let moving;
  function spring(x,y,z,build) {
    const handles=[];
    moving=handles;
    build();
    moving=null;
    const back=new T.Matrix4().makeTranslation(-x,-y,-z);
    const scale=new T.Matrix4(),matrix=new T.Matrix4();
    return amount=>{
      scale.makeScale(1+amount*.32,1-amount,1+amount*.32).setPosition(x,y,z).multiply(back);
      for (const item of handles) {
        if (!item.hidden) item.mesh.setMatrixAt(item.index,matrix.multiplyMatrices(scale,item.matrix));
        item.mesh.instanceMatrix.needsUpdate=true;
      }
    };
  }
  function add(batches,shape,color,x,y,z,w,h=w,d=w,rz=0,ry=0,rx=0) {
    // Tiny fittings on the buildings use the existing bud batch.
    if(shape===round && !moving && Math.max(w,h,d)<.16)shape=bud;
    let key=shape.id;
    if(batches===squads){
      if(shape===bud || (shape===round && !moving && Math.max(w,h,d)<.28))shape=pebble;
      else if(shape===round && !moving)shape=shrub;
      // Wide batches on the skyline, short ones along the playable path.
      const sky=z< -25,span=sky?36:12;
      key=shape.id+':'+Math.round(x/span)+':'+(sky?'sky':z< -6?'far':'near');
    }
    if (!batches.has(key)) batches.set(key,{shape,items:[]});
    temp.position.set(x,y,z);
    temp.rotation.set(rx,ry,rz,'YXZ');
    temp.scale.set(w,h,d);
    temp.updateMatrix();
    const item={matrix:temp.matrix.clone(),color:new T.Color(color),animated:!!moving};
    batches.get(key).items.push(item);
    moving?.push(item);
    return item;
  }
  function batch(scene,batches=squads) {
    for (const {shape,items} of batches.values()) {
      const mesh=new T.InstancedMesh(shape,shape.attributes.color?tinted:paint,items.length);
      // Local transforms live in the instance buffer. Only the parent
      // group moves, including during an upgrade or a visit.
      mesh.matrixAutoUpdate=false;
      mesh.castShadow=batches===squads;
      mesh.receiveShadow=true;
      items.forEach((item,index)=>{
        mesh.setMatrixAt(index,item.matrix);
        mesh.setColorAt(index,item.color);
        if (item.animated) Object.assign(item,{mesh,index});
      });
      scene.add(mesh);
    }
    batches.clear();
  }
  // Batch the pieces of a moving prop in local space. Keep it out of
  // the baked shadow map so it can't leave a shadow behind as it moves.
  function assemble(parent,build) {
    const pieces=new Map();
    build(add.bind(null,pieces));
    batch(parent,pieces);
  }
  const dress=tailoring({egg,round,leaf,cone,group,assemble});
  return {egg,round,leaf,bud,stem,box,cone,star,ring,part,group,material,dress,plant:add.bind(null,squads),batch,spring,assemble};
}

export function glint() {
  const star=new T.Shape();
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4,r=i%2?.28:1;
    if (!i) star.moveTo(1,0);
    else star.lineTo(r*Math.cos(a),r*Math.sin(a));
  }
  star.closePath();
  return new T.ShapeGeometry(star);
}

export function radialTexture() {
  const data=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++) {
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    data.set([255,255,255,Math.round(255*Math.max(0,1-r*r)**2)],i*4);
  }
  const map=new T.DataTexture(data,64,64);
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function shadow(parent) {
  const map=radialTexture();
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
    map,color:0x562234,transparent:true,depthWrite:false
  }));
  mesh.rotation.order='YXZ';
  parent.add(mesh);
  return mesh;
}
