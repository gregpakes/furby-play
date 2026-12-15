import * as T from 'three';
import {groundTexture} from './landscape.js';
import {millX, bathX, ridgeX, toiletX, clubSites, clubDepth, cottages, doorstep, caps, tree, treeDepth,
  clamp, paths, plots, pathWidth, trail, level, terrain, shore} from './trail.js';

const {smoothstep}=T.MathUtils;
// Leave extra room at junctions and a little apron at the top of each climb.
// Negative distances are on the path. Use the same margin to clear the verge.
export function pathEdge(path,x,d) {
  if(d<path.end-2 || d>0)return Infinity;
  const mouth=clamp(4.6+d,0,2)*.28;
  const landing=clamp(path.end+1.6-d,0,1)*.27;
  return Math.hypot(x-path.centre(d),Math.min(0,d-path.end+.72))-path.width-mouth-landing;
}

export function clearOfPaths(x,d,margin) {
  return paths.every(path=>Math.abs(path.x-x)>6 || pathEdge(path,x,d)>margin);
}

// Keep the fine rows where footsteps and road edges need them. Following
// the bends in trail coordinates gives every approach the same resolution.
const columns=28;
const rows=[
  [-46,-37,-33,-31,-29,-27,-25,-23,-21,-20,-19,-18.5,-18,-17.5,-17,-16.5,-16,...Array.from({length:20},(_,i)=>-15.5+.5*i)],
  [...Array.from({length:37},(_,i)=>-6+11*i/36),5.5,6,6.5,7,7.5,8,9,10,12,15,21,32,64]
];

export function ground(scene,trunks,map=groundTexture()) {
  const grass=new T.Color(0x21bf60),sunny=new T.Color(0xcaf235),cool=new T.Color(0x008e9d);
  const wheat=new T.Color(0xf7bc35),mint=new T.Color(0x22cfb8);
  const sand=new T.Color(0xffc27e),bank=new T.Color(0xffe29d),peach=new T.Color(0xffaf91);
  const paint=new T.MeshLambertMaterial({vertexColors:true,map});
  const color=new T.Color();
  const sections=[];
  // Bake soft contact shadows for structures that have moving parts and
  // can't cast a permanent directional shadow. Keep work local to a strip.
  const shade=[
    ...plots.map(([x,z,,w,r])=>[x,z+.42,w+.64,r+.57,.7]),
    ...cottages.map(x=>[x,trail(x)+doorstep(x)-1.35,2.04,1.68,.62]),
    ...trunks.map(x=>[x,trail(x)+(x===tree?treeDepth:-10.64)+.3,2,1.7,.55]),
    ...caps.map(x=>[x,trail(x)-.35,.8,.73,.61]),
    ...['tree','gems','bloom'].map(id=>{
      const x=clubSites[id];
      return [x,trail(x)-clubDepth(id)+.48,2,1.56,.69];
    })
  ];
  for(let cx=Math.floor((millX-25)/8)*8;cx<=ridgeX+32;cx+=8){
    const nearby=paths.filter(path=>Math.abs(path.x-cx)<10);
    const shadows=shade.filter(([x,,w])=>Math.abs(x-cx)<4+w*2);
    for(const depths of rows) {
      const mesh=new T.PlaneGeometry(8,1,columns,depths.length-1);
      const {position,uv}=mesh.attributes,colors=new Float32Array(position.count*3);
      // Cache the width, trail and regional colour once per column.
      for(let col=0;col<=columns;col++){
        const x=cx+position.getX(col),centre=trail(x),elevation=level(x),width=pathWidth(x);
        const gold=smoothstep(-x,-millX-13,-millX)*.64;
        const blue=smoothstep(x,bathX-13,bathX)*.72;
        const approaches=nearby.filter(path=>Math.abs(path.x-x)<6);
        for(let row=0;row<depths.length;row++){
          const i=col+(columns+1)*row,d=depths[row],z=centre+d;
          position.setXYZ(i,x,terrain(x,z,d,elevation),z);
          uv.setY(i,(17.5-z)/36);
          const speckle=.5+.5*Math.sin(x*91+z*22);
          const light=.31+.23*Math.cos(x*.71-z*.53)+.115*Math.sin(z*1.72)+.11*Math.cos(x*.63+z*.73);
          color.copy(grass).lerp(sunny,Math.max(0,light)).lerp(wheat,gold).lerp(mint,blue);
          color.lerp(cool,.72*smoothstep(-d,11,24)+.46*smoothstep(d,4.4,10));

          const main=Math.abs(d)-width+.095*Math.cos(x*1.8);
          let branch=Infinity,blush=false;
          if(d<0)for(const path of approaches){
            const edge=pathEdge(path,x,d);
            if(edge<branch){branch=edge;blush=path.x===toiletX;}
          }
          const edge=Math.min(main,branch)+speckle*.075;
          const road=clamp(.62-edge*4,0,1);
          // Blend the two surfaces at the fork before outlining the union.
          const fork=clamp((main-branch)*.6,0,1);
          color.lerp(sunny,.48*clamp(1-Math.abs(edge-.31)*2.6,0,1));
          color.lerp(sand,road);
          color.lerp(blush?peach:bank,road*(.27*clamp(-edge*1.6,0,1)+.49*fork));
          color.g*=1-.17*road*clamp(1+edge*2.74,0,1);
          color.b*=1-.28*road*clamp(1+edge*1.51,0,1);
          const coast=shore(x,z);
          if(coast<1.6)color.lerp(bank,1-smoothstep(coast,1.1,1.42));
          const stripe=Math.floor(x*1.73+speckle*.12);
          let brightness=1-road*(.034+.035*Math.sin(stripe*32.1))-.16*clamp(1-Math.abs(edge)*4,0,1);
          for(const patch of shadows){
            const r=((x-patch[0])/patch[2])**2+((z-patch[1])/patch[3])**2;
            if(r<4)brightness*=1-patch[4]*Math.exp(-r);
          }
          color.multiplyScalar((1+speckle*.042)*brightness).toArray(colors,i*3);
        }
      }
      mesh.setAttribute('color',new T.BufferAttribute(colors,3));
      mesh.computeVertexNormals();
      mesh.computeBoundingBox();
      const section=new T.Mesh(mesh,paint);
      section.matrixAutoUpdate=false;
      section.receiveShadow=true;
      section.frustumCulled=false;
      sections.push(section);
      scene.add(section);
    }
  }
  return sections;
}
