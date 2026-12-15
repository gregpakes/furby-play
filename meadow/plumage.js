import * as T from 'three';
import { mudMask } from './mud.js';
import { clamp } from './trail.js';

// Sample the unposed sphere once per tuft. Whole numbers of repeats
// around the longitude keep the pattern continuous at the back seam.
function markings(pattern,x,y,z) {
  const a=Math.atan2(x,z);
  switch (pattern) {
    case 'spots': return Math.cos(9*a+3*y)+Math.cos(13*y)>.78;
    case 'leaves': return Math.cos(8*a+4*y)+Math.cos(12*y-2*Math.abs(a))>.8;
    case 'diamonds': return Math.abs(Math.cos(5*a)*Math.sin(7*y))>.5;
    case 'waves': return Math.sin(12*y+1.5*Math.cos(6*a))>.24;
    case 'rays': return Math.cos(12*a)>.24;
    case 'bands': return Math.cos(12*y)>.28;
    case 'scallops': return y>.42+.16*Math.cos(8*a) || y<-.4+.16*Math.cos(8*a);
    case 'tiger': return Math.cos(14*y+3*Math.abs(x)+2*z)>.62+.44*Math.cos(4*a);
    case 'mask': return z>0 ? (Math.abs(x)-.54)**2+(y-.1)**2<.21 : y<-.21;
    case 'flames': return y<-.4+.83*Math.cos(5*a+1.1*Math.sin(4*y))**4;
  }
}

export function plush({coat,ink,pattern,style}) {
  const base=new T.Color(coat), detail=new T.Color(ink), light=new T.Color(0xfff7e3);
  const paint=new T.Color(), n=new T.Vector3(), centre=new T.Vector3();
  const across=new T.Vector3(), down=new T.Vector3();
  const position=[],normal=[],color=[];
  const mud=mudMask();
  function surface(x,y,z,count) {
    mud.sample(x,y,z,position.length/3,count);
    const r=1-.135*y;
    centre.set(.649*x*r,.676*y,.617*z*r);
    n.set(x,y+.14*(1-y*y),z).normalize();
    paint.copy(markings(pattern,x,y,z)?detail:base);
    // Warm light across the crown, a cool shadow beneath and a pale bib.
    const bib=clamp((z-.72-.41*y-Math.abs(x)*.41)*2.6,0,1);
    paint.lerp(light,.79*bib);
    const shade=clamp(.48-y*.65,0,1);
    paint.r*=1-.16*shade;
    paint.g*=1-.24*shade;
    paint.b*=1-.1*shade;
  }
  function vertex(x,y,z,value) {
    position.push(x,y,z);
    normal.push(n.x,n.y,n.z);
    color.push(paint.r*value,paint.g*value,paint.b*value);
  }
  const skin=new T.SphereGeometry(1,36,24);
  const pos=skin.attributes.position, index=Array.from(skin.index.array);
  for (let i=0;i<pos.count;i++) {
    surface(pos.getX(i),pos.getY(i),pos.getZ(i),1);
    vertex(centre.x,centre.y,centre.z,.95);
  }
  // Jitter the roots and comb the tips down and away from the face.
  // A single indexed mesh keeps the wispy edge at every viewing angle.
  let seed=style+1;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const count=5900;
  for (let i=0;i<count;i++) {
    const y=1-2*(i+random())/count, r=Math.sqrt(1-y*y);
    const a=i*2.39996+.046*random();
    const x=r*Math.sin(a),z=r*Math.cos(a);
    if (z>.66 && y>-.26 && y<.76) continue;
    surface(x,y,z,3);
    const length=(.049+.069*random())*(1-.58*Math.max(z,0));
    across.set(z,0,-x).normalize();
    down.crossVectors(across,n);
    const sweep=length*(.62+.72*random()),twist=.042*(random()-.5)+.036*x;
    const first=position.length/3;
    const width=.012+.018*random();
    const {x:cx,y:cy,z:cz}=centre;
    const value=.82+.24*random();
    vertex(cx-across.x*width,cy,cz-across.z*width,value);
    vertex(cx+across.x*width,cy,cz+across.z*width,value);
    centre.addScaledVector(n,length*.67).addScaledVector(down,sweep).addScaledVector(across,twist);
    vertex(centre.x,centre.y,centre.z,value+.42);
    index.push(first+1,first,first+2);
  }
  const geometry=new T.BufferGeometry();
  geometry.setIndex(index);
  for (const [name,values] of Object.entries({position,normal,color}))
    geometry.setAttribute(name,new T.Float32BufferAttribute(values,3));
  const fleece=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}));
  return {fleece,coatColour:mud.bind(geometry.attributes.color)};
}

// A folded pinna with a rolled edge, a darker inner cup and fine raised ribs.
// Both ears pivot at their narrow base rather than through the middle.
export function pinna({coat,accent,trim,style}) {
  const [angle,length,width,bend]=[
    [.88,.88,.232,.06],[1.24,.86,.236,.27],[.69,.85,.254,.16],
    [1.09,.79,.257,.11],[.83,.84,.251,.26],[.64,.87,.235,-.03]
  ][style];
  const geometry=new T.SphereGeometry(1,32,20);
  const pos=geometry.attributes.position,colors=[];
  const rim=new T.Color(coat),edge=new T.Color(accent),tip=new T.Color(0x301547);
  const lining=new T.Color(trim);
  const paint=new T.Color(),inner=new T.Color();
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),z=pos.getZ(i),t=(pos.getY(i)+1)/2;
    const w=width*(.49+.83*t);
    const front=clamp((z-.31)*4,0,1);
    const fold=.014*Math.cos(22*x)*z*front;
    const cup=.116*z-.181*front*z*z+fold;
    pos.setXYZ(i,x*w,length*t,cup-bend*t**3);
    paint.copy(rim).lerp(edge,t*.83);
    if (front>0) {
      const depth=clamp(.04+.85*t+.52*x+4.3*fold,0,1);
      inner.copy(lining).lerp(edge,depth**2).lerp(tip,depth**3*.75);
      paint.lerp(inner,front);
    }
    colors.push(paint.r,paint.g,paint.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  // A grip just below the folded tip is inside the ear on every style.
  const grip=new T.Vector3(0,length*.83,-bend*.83**3);
  return {angle,grip,geometry,material:new T.MeshPhongMaterial({vertexColors:true,shininess:23,specular:0x282039})};
}
