import * as T from 'three';

// The scenery batches multiply these local colours by the tint of each
// instance. Paint light and shade onto the contours once at construction.
function paint(mesh,brush) {
  const p=mesh.attributes.position, rgb=[];
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const [r,g,b]=brush(x,y,z,Math.atan2(x,z),p,i);
    rgb.push(r,g,b);
  }
  mesh.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  mesh.computeVertexNormals();
  return mesh;
}
const profile=(points,segments=24)=>new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),segments);

export function landscape() {
  // Break the skyline into broad ridges with cool feet and warm, snow-lit
  // summits. Vary the bands around the peak so the snowline follows a crag.
  const peak=paint(profile([[1,0],[.96,.29],[.71,.53],[.52,.61],[.45,.78],[.31,.84],[.17,.96],[0,1]],12),
    (x,y,z,a,p,i)=>{
      const spur=.12*Math.sin(5*a+y*3)+.079*Math.sin(a*3);
      const band=y+.32*spur;
      p.setXYZ(i,x*(1+spur)+.27*y*y,y+spur*y*(1-y),z*(1+spur));
      const lit=.81+.19*Math.cos(6*a);
      return band>.88?[1.6,7.6,1.7]:[lit*(.02+1.3*y*y*y),.34+band*.29,1.84-y*.95];
    });
  const cap=paint(profile([[0,0],[1,0],[.92,.29],[.44,.84],[0,1]],9),
    (x,y,z,a,p,i)=>{
      p.setX(i,x+y*.21);
      return [.68+.38*y,.58+.45*y,.68+.38*y];
    });
  // Soft lobes around the skirt of each tree, with two undulating layers
  // of colour following the contour all the way around.
  const crown=paint(new T.SphereGeometry(1,28,15),(x,y,z,a,p,i)=>{
    const lobe=.5+.5*Math.cos(7*a);
    const r=1+.103*lobe*(1-y*y)-.21*y;
    p.setXYZ(i,x*r,y+(.108*Math.sin(a*4+y)-.18*lobe)*(1-y*y),z*r);
    const band=y+.082*Math.sin(4*a)+.041*Math.sin(7*a);
    const t=.54+.29*y+.08*lobe+(band>-.41?.21:0)+(band>.31?.14:0);
    return [t,t*.96+.046,.46+.56*t];
  });
  const wood=paint(profile([[1.55,0],[1.27,.1],[1,.23],[.89,.46],[.92,.66],[1.17,.93],[1,1]],24),
    (x,y,z,a,p,i)=>{
      const line=Math.cos(8*a+Math.sin(y*6));
      const r=1+.11*line;
      p.setXYZ(i,x*r+.4*Math.sin(5*y),y,z*r);
      const t=.76+.13*line+.13*Math.sin(y*4);
      return [t,t*.93,t*.9];
    });
  const roof=paint(new T.SphereGeometry(1,32,12,0,Math.PI*2,0,Math.PI/2),
    (x,y,z,a,p,i)=>{
      const panel=.5+.5*Math.cos(a*12);
      const r=1+.04*panel;
      p.setXYZ(i,x*r,y,z*r);
      const t=.61+.38*y+.17*panel;
      return [t,t,t*.89+.1];
    });
  const mushroom=paint(profile([[0,0],[.84,0],[.97,.07],[1,.19],[.96,.38],[.81,.7],[.61,.87],[.33,.97],[0,1]]),
    (x,y,z,a,p,i)=>{
      p.setY(i,y+.025*Math.sin(a*5)*(1-y));
      const t=.42+.68*y;
      return [t,t*.9,t*.64+.34];
    });
  const stalk=paint(profile([[1.28,0],[1.14,.12],[.85,.29],[.68,.58],[.76,.8],[1,1]]),
    (x,y,z,a,p,i)=>{
      p.setX(i,x+.38*Math.sin(5*y));
      const t=.8+.21*Math.sin(4*y)+.041*Math.sin(9*a+y*3);
      return [t,t*.91,t*.88];
    });
  const bluff=paint(profile([[.84,0],[.99,.32],[.94,.51],[1,.56],[.9,.78],[.99,.93],[.87,1],[0,1]],16),
    (x,y,z,a,p,i)=>{
      const seam=Math.sin(6*a+y);
      p.setXYZ(i,x*(1+.08*seam),y+.015*Math.sin(4*a),z*(1+.08*seam));
      const t=.69+.12*seam+.07*Math.cos(y*13);
      return [t,t,.26+.8*t];
    });
  return {peak,cap,crown,wood,roof,mushroom,stalk,bluff};
}

// Tileable short brush marks. Wrapping the tips keeps neighbouring strips
// of ground seamless even when the path bends towards the camera.
export function groundTexture() {
  const tile=document.createElement('canvas');
  tile.width=tile.height=512;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#ededed';
  ctx.fillRect(0,0,512,512);
  let seed=412;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<3500;i++) {
    const x=rand()*512,y=rand()*512;
    const size=i<450?22+rand()*55:4+rand()*18;
    const h=size*(.09+.26*rand());
    ctx.fillStyle=i%2?'#ffffff61':'#987f7820';
    for (const dx of x+size>512?[0,-512]:[0]) {
      const dy=y<size*.38?512:y+h>512?-512:0;
      for (const offset of dy?[0,dy]:[0]) {
        const u=x+dx,v=y+offset;
        ctx.beginPath();
        ctx.moveTo(u,v+h);
        ctx.lineTo(u+size*.32,v-h*.11);
        ctx.lineTo(u+size*.31,v+h*.24);
        ctx.lineTo(u+size,v-size*.32);
        ctx.lineTo(u+size*.76,v);
        ctx.fill();
      }
    }
  }
  const map=new T.CanvasTexture(tile);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(1,4.5);
  return map;
}
