import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { friend } from '../meadow/friend.js';
import { scenery } from '../meadow/scenery.js';
import { shapes } from '../meadow/shapes.js';
import { trail, pathFloor } from '../meadow/trail.js';
import { meadowAppearance } from '../public/art.js';

const white=0xfff9fa, gold=0xffb513, pink=0xff2969, plum=0x331253, violet=0x7842f6, blue=0x1391ed, mint=0x02dab5;
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;

function world(scene,portrait) {
  const kit=shapes();
  const {animate}=scenery(scene,kit);
  animate(1.6,0,0,0,true);
  for (const [kind,x,z,angle,roll] of [[1,-1.08,-.48,.42,.18],[2,1.1,-.48,-.47,-.13],[0,0,.25,-.06,.04]]) {
    const d=z-trail(x);
    const model=friend(scene,kit,meadowAppearance(kind));
    model.pose({x,d,y:pathFloor(x,d),yaw:angle,roll,action:'idle',squash:0,delighted:1},true,angle,false);
  }
  const camera=new T.PerspectiveCamera(portrait?44:31,portrait?1.1:2,.1,145);
  camera.position.set(.02,1.68,4.71);
  camera.lookAt(0,portrait?1.23:1.18,0);
  return camera;
}

function group(parent,x=0,y=0,z=0) {
  const g=new T.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}
function mesh(parent,geometry,color,x,y,z) {
  const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.31}));
  obj.castShadow=obj.receiveShadow=true;
  obj.position.set(x,y,z);
  parent.add(obj);
  return obj;
}
function box(g,c,x,y,z,w,h,d,r=.09) {
  return mesh(g,new RoundedBoxGeometry(w,h,d,5,r),c,x,y,z);
}
function orb(g,c,x,y,z,w,h=w,d=w) {
  const obj=mesh(g,new T.SphereGeometry(1,40,32),c,x,y,z);
  obj.scale.set(w,h,d);
  return obj;
}
function tube(g,c,r,...points) {
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  mesh(g,new T.TubeGeometry(curve,40,r,12),c,0,0,0);
  for (const point of [points[0],points.at(-1)]) orb(g,c,...point,r);
}
function star(g,c,x,y,z,size) {
  const shape=new T.Shape();
  for(let i=0;i<=10;i++){
    const a=Math.PI*i/5, r=i%2?.55:1;
    shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
  }
  const gem=mesh(g,new T.ExtrudeGeometry(shape,{depth:.16,bevelThickness:.12,bevelSize:.095,bevelSegments:5}),c,x,y,z);
  gem.scale.setScalar(size);
  gem.rotation.z=-.18;
}
function face(g,x,y,z,s) {
  const f=group(g,x,y,z);
  f.scale.setScalar(s);
  for(const side of [-1,1]) {
    orb(f,plum,side*.46,0,0,.12,.17,.09);
    orb(f,white,side*.46-.025,.06,.08,.033);
    orb(f,0xff6297,side*.63,-.18,0,.14,.07,.04);
  }
  tube(f,plum,.045,[-.17,-.12,0],[0,-.24,0],[.17,-.12,0]);
}

function remote(g) {
  g.rotation.set(-.18,-.22,-.11);
  g.position.y=-.22;
  box(g,violet,0,0,-.09,3.8,1.76,1.02,.49);
  box(g,white,0,.08,.23,3.73,1.69,.67,.315);
  for(const s of [-1,1]){
    const handle=group(g,s*1.45,-.49,0);
    handle.rotation.z=s*.25;
    box(handle,violet,0,0,-.06,.98,1.86,.96,.48);
    box(handle,white,0,.035,.15,.97,1.84,.73,.36);
    box(handle,0xff478d,0,-.68,.13,.94,.57,.76,.27);
    const ear=group(g,s*.98,.58,.01);
    ear.rotation.z=-s*.61;
    orb(ear,white,0,.42,0,.35,.75,.23);
    orb(ear,0xff67a2,0,.5,.121,.239,.51,.15);
    for(let i=0;i<3;i++)orb(g,0xc2a1e1,s*(.1+i*.14),-.5,.555,.045);
  }
  tube(g,plum,.071,[0,.6,0],[0,1.45,0]);
  orb(g,pink,0,1.5,0,.263);
  orb(g,0xffdfee,-.07,1.6,.205,.066);
  for(const s of [-1,1]) for(const r of [.49,.73]){
    tube(g,gold,.055,...[-.58,0,.58].map(a=>[r*s*Math.cos(a),1.5+r*Math.sin(a),0]));
  }
  box(g,0x542495,-1.07,.055,.61,1.03,.37,.24,.105);
  box(g,0x542495,-1.07,.055,.61,.37,1.03,.24,.105);
  orb(g,plum,-1.07,.055,.728,.114,.114,.022);
  for(const [x,y,c] of [[1.08,.41,pink],[1.08,-.31,blue],[.72,.05,mint],[1.44,.05,gold]]) {
    orb(g,0xd4bbf8,x,y,.56,.207,.207,.058);
    orb(g,c,x,y+.02,.594,.177,.177,.14);
  }
  orb(g,violet,0,.14,.56,.39,.39,.103);
  star(g,gold,0,.14,.692,.22);
}

function music(g) {
  g.rotation.set(-.24,.19,-.14);
  box(g,0x7925b2,0,-.46,0,3.57,1.86,.77,.35);
  box(g,pink,0,-.38,.16,3.5,1.7,.66,.3);
  box(g,plum,0,-.57,.46,3.17,1.32,.31,.14);
  for(let i=0;i<7;i++) {
    const x=(i-3)*.43;
    box(g,white,x,-.56,.59,.415,1.15,.28,.065);
    if(![2,6].includes(i))box(g,plum,x+.216,-.33,.79,.246,.68,.21,.06);
    orb(g,[gold,mint,blue,white,gold,mint,white][i],x,.23,.49,.084);
  }
  for (const [x,y,c,r] of [[-1.13,.84,mint,.2],[.18,1.11,gold,-.16],[1.33,.69,0xaa68ff,.29]]){
    const n=group(g,x,y,.45);
    n.rotation.z=r;
    orb(n,c,-.14,-.33,0,.324,.233,.18).rotation.z=.35;
    tube(n,c,.107,[.075,-.31,0],[.075,.46,0],[.26,.41,0],[.44,.27,0]);
  }
}
function movies(g) {
  g.rotation.set(-.12,-.21,.065);
  g.position.y=-.22;
  for(const s of [-1,1]) {
    box(g,plum,s*1.03,-1.19,0,.5,.5,.66,.16);
    tube(g,plum,.064,[0,1,0],[s*.9,1.91,0]);
    orb(g,gold,s*.9,1.91,0,.149);
  }
  box(g,0xf3496e,0,0,-.2,3.59,2.54,1.04,.48);
  box(g,gold,0,.03,.22,3.64,2.49,.9,.436);
  box(g,plum,-.28,.04,.58,2.54,1.93,.56,.28);
  box(g,0x602ac5,-.28,.04,.69,2.3,1.71,.49,.245);
  for(const y of [.62,.06]){
    orb(g,plum,1.27,y,.664,.241,.241,.103);
    orb(g,y>.5?white:pink,1.27,y,.75,.182,.182,.099);
    box(g,violet,1.27,y,.84,.046,.23,.04).rotation.z=y;
  }
  for(let i=0;i<3;i++)box(g,plum,1.26,-.43-i*.16,.66,.49,.079,.071);
  const triangle=new T.Shape();
  triangle.moveTo(-.28,-.44);triangle.lineTo(.44,0);triangle.lineTo(-.28,.44);triangle.closePath();
  mesh(g,new T.ExtrudeGeometry(triangle,{depth:.06,bevelSize:.072,bevelThickness:.092,bevelSegments:5}),white,-.28,.04,.99);
}
function games(g) {
  g.rotation.set(-.12,.29,.15);
  orb(g,0xff5411,.91,0,0,.78,.3,.25);
  for(const s of [-1,1])orb(g,0xff3c47,1.27,s*.33,0,.396,.755,.238).rotation.z=-s*.72;
  orb(g,0xff444a,-.27,.78,0,.61,.51,.23).rotation.z=-.25;
  orb(g,0xff8806,-.32,0,.025,1.254,.965,.71);
  orb(g,0xffdc50,-.6,-.32,.14,.94,.635,.56);
  orb(g,pink,.4,-.31,.57,.48,.249,.16).rotation.z=-.56;
  orb(g,white,-.886,.188,.53,.39,.43,.24);
  orb(g,plum,-.97,.2,.72,.273,.32,.12);
  orb(g,white,-1.05,.32,.823,.085);
  orb(g,0xff5863,-.7,-.26,.719,.178,.079,.04);
  tube(g,plum,.044,[-1.42,-.23,.424],[-1.24,-.35,.514],[-1.07,-.24,.62]);
  for(const [x,y,r] of [[-1.45,.95,.17],[-1.07,1.37,.22],[1.11,1.35,.16]]) {
    orb(g,0x74f7ff,x,y,0,r);
    orb(g,white,x-r*.25,y+r*.42,r*.8,r*.24);
  }
  star(g,gold,.83,1.01,.45,.44);
  for(let i=-2;i<=2;i++)orb(g,i%2?0x1493fc:0x49ebfc,i*.57,-1.12+Math.abs(i)*.1,.48,.44,.261,.26);
}
function furbish(g) {
  g.rotation.set(-.14,-.14,-.08);
  for(const s of [-1,1]){
    const cover=group(g,s*.814,-.62,0);
    cover.rotation.set(-.31,-s*.21,s*.157);
    box(cover,0x692ac9,0,0,0,1.79,1.64,.39,.135);
    box(cover,0xffd68a,0,.01,.22,1.58,1.49,.296,.134);
    box(cover,0xfff7cc,0,.02,.324,1.58,1.48,.205);
    for(let i=0;i<3;i++)box(cover,0xba7fdb,0,.276-i*.261,.43,1.06,.076,.056);
  }
  box(g,pink,.942,-1.25,.863,.229,.64,.05);
  const speech=group(g,-.23,.85,.58);
  speech.rotation.z=.18;
  box(speech,mint,0,0,0,2.33,1.43,.656,.32);
  box(speech,mint,-.49,-.62,0,.45,.45,.36,.06).rotation.z=.63;
  face(speech,0,.078,.334,1.13);
  star(g,gold,1.26,1.2,.46,.39);
}

export const pictures={world,orchard:scene=>world(scene,true),remote,music,movies,games,furbish};
export function render(key) {
  const scene=new T.Scene();
  const width=key==='world'?1152:key==='orchard'?660:key==='remote'?784:468;
  const height=key==='world'?576:key==='remote'||key==='orchard'?600:420;
  let camera;
  if (key==='world'||key==='orchard') camera=pictures[key](scene);
  else {
    const h=key==='remote'?4.01:4.18;
    const w=h*width/height;
    camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,50);
    camera.position.z=10;
    scene.add(new T.HemisphereLight(0xfffaff,0xf7c4ff,1.76));
    for(const [x,y,z,c,intensity] of [[-3,6,6,0xfffaf0,2.02],[4,4,-3,0xd2faff,2.9]]){
      const light=new T.DirectionalLight(c,intensity);
      light.position.set(x,y,z);
      light.castShadow=z>0;
      light.shadow.mapSize.set(1024,1024);
      light.shadow.normalBias=.029;
      scene.add(light);
    }
    pictures[key](group(scene));
  }
  renderer.setSize(width,height);
  renderer.render(scene,camera);
  return renderer.domElement.toDataURL('image/webp',.94);
}
