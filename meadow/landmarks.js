import * as T from 'three';
import { clearOfPaths } from './ground.js';
import { arch, bands, radius } from './rainbow.js';
import { glint, radialTexture } from './shapes.js';
import { trail, terrain, clamp, caps, ridgeX, pianoX, millX, millZ, groveX } from './trail.js';

const turn=2*Math.PI;

// Build the mill around its axle. Only the vanes and their enamel boss
// turn, so the tower can share the static scenery batches and shadows.
function windmill(scene,kit,art) {
  const {plant,round,leaf,bud,stem,box,group}=kit;
  const x=millX,z=millZ,y=terrain(x,z);
  const place=(shape,color,dx,dy,dz,...size)=>plant(shape,color,x+dx,y+dy,z+dz,...size);
  place(stem,0xffedb5,0,1.81,0,1.72,4.15,1.72);
  for(const [h,r,c] of [[.17,1.84,0xd67b49],[.35,1.79,0xffb04d],[3.34,1.51,0xd46d3a],[3.53,1.7,0xffc554]]) {
    place(stem,c,0,h,0,r,.22,r);
  }
  place(round,0x993850,0,3.74,0,2.07,.32,2.07);
  for(let i=0;i<3;i++) {
    const r=2.08-i*.54;
    place(art.roof,[0xf24361,0xff5561,0xff8051][i],0,3.76+i*.64,0,r,1.31,r);
  }
  place(round,0xffb826,0,6.35,0,.236,.32,.236);
  for(let j=0;j<16;j++) {
    const a=j*turn/16;
    place(round,0xffd789,1.68*Math.sin(a),3.58,1.68*Math.cos(a),.36,.214,.28,0,a);
  }
  // Rounded door and porthole, chunky stone steps and window boxes.
  for (const [r,depth,c] of [[.68,1.58,0xb25336],[.54,1.69,0x0b909e],[.46,1.75,0x22cbb0]]) {
    place(box,c,0,.54,depth,2*r,1.16,.17);
    place(round,c,0,1.1,depth,r,r,.116);
  }
  place(round,0xffd05a,0,1.18,1.86,.267,.267,.066);
  place(round,0x266883,0,1.18,1.9,.195,.195,.056);
  place(bud,0xfffac9,-.067,1.252,1.956,.065);
  place(round,0xffb659,.31,.65,1.86,.086);
  for(let j=0;j<5;j++)place(round,j%2?0xffd79d:0xe8a26a,0,.12-j*.057,2+j*.345,.77-j*.037,.157,.345);
  for(const s of [-1,1]) {
    const dx=s*1.065;
    place(round,0x99462b,dx,2.01,1.08,.413,.47,.282);
    place(round,0x44cdf7,dx,2.01,1.17,.346,.406,.239);
    place(box,0xfff2ba,dx,2.01,1.415,.064,.782,.049);
    place(box,0xfff2ba,dx,2.01,1.415,.68,.064,.05);
    place(box,0xe06838,dx,1.47,1.29,.81,.269,.38);
    place(box,0xffb845,dx,1.58,1.29,.92,.106,.45);
    for(let i=0;i<5;i++){
      const u=dx+(i-2)*.174;
      place(leaf,0x5cb226,u,1.67,1.52,.11,.21,.103,(2-i)*.5);
      place(bud,i%2?0xff3c68:0xffdb33,u,1.7+.07*(i%2),1.58,.103);
    }
    // Stagger the flowers in depth so they open up as the camera passes.
    for(let j=0;j<10;j++){
      const u=x+s*(1.38+j*.46),v=trail(u)-2.72-(j%3)*.76;
      if(!clearOfPaths(u,v-trail(u),.38))continue;
      const base=terrain(u,v),size=.73+.26*Math.cos(j*2.5+s)+j*.047;
      const top=base+1.56*size;
      plant(stem,0x53a737,u,base+.76*size,v,.064,1.62*size,.064);
      for(const d of [-1,1]) plant(leaf,d===1?0x93d729:0x25b580,u+d*.196,base+size*(.73+d*.16),v,.17,.39,.1,-d*.95);
      for(let i=0;i<11;i++){
        const a=i*turn/11+j;
        plant(bud,i%2?0xffb115:0xffdd14,u+.32*size*Math.cos(a),top+.32*size*Math.sin(a),v,.236*size,.114*size,.11,a);
      }
      plant(round,0x983e24,u,top,v+.06,.25*size,.25*size,.142);
      plant(bud,0xf79821,u,top,v+.148,.184*size,.186*size,.076);
    }
  }
  const wheel=group(scene,x,y+3.91,z+2.14);
  wheel.name='Windmill sails';
  wheel.rotation.z=.68;
  kit.assemble(wheel,add=>{
    for(let i=0;i<4;i++) {
      const a=i*turn/4,c=Math.cos(a),s=Math.sin(a);
      const arm=(shape,tint,u,v,d,w,h,b,rz=0)=>add(shape,tint,c*u-s*v,s*u+c*v,d,w,h,b,a+rz);
      arm(box,0x9e422c,-.114,1.315,0,.162,2.68,.16);
      arm(box,0xffbf53,-.114,1.309,.09,.077,2.59,.055);
      arm(stem,0xfff8d9,.186,1.76,0,.369,1.695,.099,Math.PI-.087);
      for(const h of [1.132,2.24,2.51]){
        arm(box,0x17b5c0,.186+.087*(h-1.76),h,.098,.58+(h-1.13)*.114,h>2.4?.21:.114,.042,-.087);
      }
    }
    add(round,0xffb126,0,0,.106,.536,.536,.226);
    add(round,0xe5552f,0,0,.255,.422,.422,.169);
    add(kit.star,0xffef63,0,0,.424,.314,.314,.17);
  });
  return wheel;
}

function balloon(scene,kit) {
  const flight=kit.group(scene,millX-4,6.8,-9);
  kit.assemble(flight,add=>{
    for(let i=0;i<10;i++){
      const a=i*turn/10;
      add(kit.round,i%2?0xff3473:0xffee86,.6*Math.sin(a),0,.6*Math.cos(a),.38,1.19,.513,0,a,.32);
    }
    add(kit.round,0xf93759,0,1.12,0,.33,.127,.33);
    add(kit.stem,0x8a3757,0,-1.11,0,.32,.26,.32);
    for(const s of [-1,1])add(kit.stem,0x77334b,s*.281,-1.419,0,.035,.51,.031,-s*.12);
    add(kit.stem,0x9b492a,0,-1.8,0,.426,.396,.426,Math.PI);
    add(kit.stem,0xffac49,0,-1.644,0,.458,.129,.458);
    add(kit.star,0xfff77b,0,0,1.11,.383,.383,.345);
  });
  return flight;
}

// The big caps shelter the two spring mushrooms. Their lanterns hang
// vertically even where the brim tilts up to reveal the gills underneath.
function grove(kit,art,lights) {
  const {plant,round,bud,leaf,stem}=kit;
  const targets=[];
  for(const [x,d,h,r,angle,tint] of [
    [groveX-.32,7.5,4.33,2.44,.126,0xff4663],
    [groveX+3.22,5.75,2.72,1.63,-.19,0xff9221],
    [groveX-3.18,5.11,1.83,1.29,.24,0x9d53ec]
  ]) {
    const z=trail(x)-d,base=terrain(x,z),y=base+h;
    const a=Math.cos(angle),b=Math.sin(angle);
    const target=caps.reduce((p,q)=>Math.abs(p-x)<Math.abs(q-x)?p:q);
    targets.push({center:new T.Vector3(x,y+r*.26,z),r,target});
    plant(art.stalk,0xffe9c6,x+r*.117,base-.18,z,r*.32,h+.28,r*.32);
    plant(round,0xffbc80,x,y,z,r*.99,r*.164,r*.99,angle);
    for(let i=0;i<22;i++) {
      const t=turn*i/22,dx=.745*r*Math.sin(t);
      plant(bud,0xffdba1,x+dx*a,y+dx*b-r*.07,z+.745*r*Math.cos(t),r*.104,r*.105,r*.25,angle,t);
    }
    plant(art.mushroom,tint,x,y,z,r,r*.684,r,angle);
    for(let j=0;j<15;j++) {
      const t=j*2.4,u=Math.sqrt((j+.5)/15)*.943;
      const v=.684*(1-.23*u*u-.482*u**4);
      const dx=r*u*Math.cos(t),dy=r*v,sz=r*(.131+.039*Math.sin(11*j));
      plant(round,0xfff1cf,x+dx*a-dy*b,y+dx*b+dy*a,z+r*u*Math.sin(t),
        sz,.41*sz,sz,angle-u*.825,-t);
    }
    for(const s of [-1,1]){
      const dx=s*r*.506,u=x+dx,v=z+r*.688;
      const length=r*(.408+s*.113),top=y+dx*b;
      plant(stem,0xa94c28,u,top-length*.5,v,.022,length,.022);
      plant(round,0xff9423,u,top-length,v,r*.121,r*.074,r*.121);
      plant(round,0xffe633,u,top-length-.12*r,v,.105*r,.183*r,.105*r);
      plant(bud,0xffffce,u,top-length-.12*r,v+.054*r,.076*r,.117*r,.076*r);
      lights.push(u,top-length-.12*r,v+.17*r);
      for(let j=0;j<5;j++){
        const px=x+s*(j+1)*r*.127,pz=z+r*.33+.18*Math.cos(j);
        plant(leaf,[0x04bab2,0x67cc37,0x1ad8aa][j%3],px,terrain(px,pz)+.284,pz,.236,.55+.25*Math.sin(j*2),.193,-s*(.13+.26*j));
      }
    }
  }
  const p=new T.Vector3();
  return ray=>{
    if(ray.direction.z>=0)return;
    for(const {center,r,target} of targets){
      ray.at((center.z-ray.origin.z)/ray.direction.z,p);
      if(Math.hypot((p.x-center.x)/r,(p.y-center.y)/(.58*r))<1)return target;
    }
  };
}

// Soft banks at either end of the arch meet the ground in outcrops of
// rock candy. Flat facets catch the light as the view swings past them.
function ridge(scene,kit) {
  const {plant,part,round,bud,stem,star}=kit;
  const {x,y,z}=arch;
  const stripes=bands.map((c,i)=>{
    const arc=new T.TorusGeometry(radius(i),.196,9,56,Math.PI);
    const stripe=part(scene,arc,c,x,y,z+i*.065,1);
    stripe.material=stripe.material.clone();
    stripe.material.emissive.set(c).lerp(new T.Color(0xffffff),.28);
    stripe.material.emissiveIntensity=0;
    stripe.updateMatrixWorld();
    return stripe;
  });
  const crystal=new T.LatheGeometry([[.58,0],[1,.79],[0,1]].map(([r,h])=>new T.Vector2(r,h)),6).toNonIndexed();
  crystal.computeVertexNormals();
  for (const s of [-1,1]) {
    const foot=x+s*4.74;
    for(let j=0;j<8;j++) {
      const u=foot+(j-3.5)*.61,v=z+.24+.53*Math.cos(j*2.4);
      const r=.56+.47*Math.sin(j*Math.PI/7);
      plant(round,0x9272e2,u,y+.37,v,r,.77*r,r);
      plant(round,j%3?0xcbb1ff:0xffbade,u,y+.852+.31*Math.sin(j*2+s),v+.29,r,r*.94,r);
      plant(round,0xffdeff,u-.18,y+.63+.14*Math.cos(j+s),v+r*.96,.681*r,.571*r,.63*r);
    }
    for(let j=0;j<4;j++){
      const u=foot+s*(j-1)*1.23,v=trail(u)-2.58-.384*(j%2);
      if(Math.abs(u-pianoX)<4)continue;
      for(let k=-1;k<=1;k++){
        const h=(j===2?2.68:1.35)*(.91-.27*Math.abs(k))+.19*Math.cos(j+s);
        const w=.093+h*.124;
        plant(crystal,[0x8a5cff,0x3ae6ff,0xff79d7][k+1],u+k*.183,terrain(u,v)-.124,v-.23*(k+1),w,h,w,-k*.48,s*j);
      }
    }
    // Two little pendants echo the central star.
    const dx=s*2.225;
    plant(stem,0xffcb56,x+dx,y+3.338,z+.47,.034,1.46,.034);
    for(let j=0;j<3;j++)plant(bud,0xfff19c,x+dx,y+2.92+.25*j,z+.47,.087);
    plant(star,0xffcb22,x+dx,y+2.56,z+.485,.398,.398,.51,-s*.145);
  }
  // A cushion of clouds and a gilded star that turns on its vertical axis.
  for(let i=-2;i<=2;i++){
    const r=1.02-.19*Math.abs(i);
    plant(round,i%2?0xffc4f2:0xd5b3ff,x+.749*i,y+.365+.414*r,z+.55+.3*Math.cos(i*4),r,r*.79,r);
    plant(round,0xffe8fe,x+.684*i,y+.271+.214*r,z+1.27,r*.71,r*.637,r*.662);
  }
  const pendant=kit.group(scene,x,y+2.78,z+.94);
  pendant.name='Rainbow star';
  part(pendant,star,0xff9723,0,0,-.091,1.08,1.08,1.11,true);
  for(const s of [-1,1]){
    const face=part(pendant,star,0xffea3f,0,0,s*.166,.894,.894,.66,true);
    face.rotation.y=s<0?Math.PI:0;
  }
  return {pendant,stripes};
}

function spray(scene,shape,count,colors){
  const mesh=new T.InstancedMesh(shape,new T.MeshBasicMaterial(),count);
  mesh.frustumCulled=false;
  mesh.visible=false;
  for(let i=0;i<count;i++)mesh.setColorAt(i,new T.Color(colors[i%colors.length]));
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return mesh;
}

function lanterns(scene,lights) {
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(lights,3));
  const material=new T.PointsMaterial({
    color:0xffc343,size:4,map:radialTexture(),transparent:true,
    depthWrite:false,blending:T.AdditiveBlending
  });
  scene.add(new T.Points(geometry,material));
  return material;
}

export function landmarks(scene,kit,art) {
  const wheel=windmill(scene,kit,art),{pendant,stripes}=ridge(scene,kit);
  const lightsOnArch=ridgeLights(scene,kit,pendant,stripes);
  const flight=balloon(scene,kit);
  const lights=[];
  const groveTarget=grove(kit,art,lights);
  const glow=lanterns(scene,lights);
  const petals=spray(scene,kit.bud,36,[0xffd837,0xff8653,0xfff4cf]);
  const sparkle=glint();
  const glitter=spray(scene,sparkle,28,[0xfff4a1,0xffffff,0xffd428]);
  const shimmer=spray(scene,sparkle,42,[0xffffff,0xfff3a8,0xffefff]);
  shimmer.visible=true;
  shimmer.frustumCulled=true;
  const specks=Array.from({length:shimmer.count},(_,i)=>{
    const a=turn*i*.382;
    const r=i%2?4.7+.82*Math.sin(i):6.25+1.7*Math.cos(i*11);
    const p=pendant.position.clone();
    p.x+=r*Math.cos(a);
    p.y+=r*Math.abs(Math.sin(a))-1.97;
    return {p,a,size:.15+.079*Math.cos(i*5)};
  });
  shimmer.boundingSphere=new T.Sphere().setFromPoints(specks.map(({p})=>p));
  shimmer.boundingSphere.radius+=.4;
  const plane=new T.Plane(new T.Vector3(0,0,1)),point=new T.Vector3();
  const temp=new T.Object3D();
  let wind=0,shine=0;
  function target(ray) {
    plane.constant=-wheel.position.z;
    if(ray.intersectPlane(plane,point) && point.distanceTo(wheel.position)<2.94) {
      return millX;
    }
    plane.constant=-pendant.position.z;
    if(!ray.intersectPlane(plane,point))return;
    const dx=point.x-pendant.position.x,dy=point.y-pendant.position.y;
    const radius=Math.hypot(dx,dy+2.78);
    if(Math.hypot(dx,dy)<1.28 || (dy> -2.28 && radius>3.67 && radius<6.18)
        || Math.hypot(Math.abs(dx)-2.225,dy+.22)<.64) {
      return ridgeX;
    }
  }
  function activate(x,still,strength=1) {
    if(x===millX) {
      if(still)wheel.rotation.z+=Math.PI/4;
      else wind=strength;
    } else {
      if(still)pendant.rotation.z+=Math.PI/5;
      else shine=1;
    }
  }
  function animate(t,dt,still) {
    if(still)wind=shine=0;
    glow.opacity=.65+.16*Math.sin(t*2.42);
    flight.position.x=millX-6.53+1.04*Math.sin(t*.193);
    flight.position.y=7.13+.27*Math.sin(t*.51);
    flight.rotation.z=.079*Math.sin(t*.81)+.21*wind*Math.sin(wind*turn);
    wheel.rotation.z-=still?0:dt*(.31+wind*wind*6.4);
    wind=Math.max(0,wind-dt/2.65);
    shine=Math.max(0,shine-dt/2.86);
    pendant.rotation.y=Math.sin(t*1.6)*.24+turn*2*shine*shine*(3-2*shine);
    for(let i=0;i<specks.length;i++){
      const {p,a,size}=specks[i];
      const s=size*(.55+.45*Math.sin(i*2.39+t*2.92))**2;
      temp.position.copy(p);
      temp.scale.set(s,s*1.38,s);
      temp.rotation.set(0,0,.114*Math.cos(a+t));
      temp.updateMatrix();
      shimmer.setMatrixAt(i,temp.matrix);
    }
    shimmer.instanceMatrix.needsUpdate=true;
    petals.visible=wind>0;
    if(petals.visible){
      for(let i=0;i<petals.count;i++){
        const age=clamp((1-wind)*1.57-.52*(i%7)/6,0,1);
        const a=turn*i*.382,r=1.44+age*(3.84+.59*Math.cos(i));
        temp.position.copy(wheel.position);
        temp.position.x+=r*Math.cos(a)+age*3.21;
        temp.position.y+=r*.64*Math.sin(a)+age*(4-8*age);
        temp.position.z+=.61+age*(1.46+Math.cos(i));
        const s=.155*Math.sin(Math.PI*age)**.5;
        temp.scale.set(s,s*.53,s*.36);
        temp.rotation.set(i+age*7,age*4,a+age*11);
        temp.updateMatrix();
        petals.setMatrixAt(i,temp.matrix);
      }
      petals.instanceMatrix.needsUpdate=true;
    }
    glitter.visible=shine>0;
    if(glitter.visible){
      for(let i=0;i<glitter.count;i++) {
        const age=clamp((1-shine)*1.86-.82*(i%14)/13,0,1);
        const a=age*Math.PI*.58;
        const s=i%2?1:-1;
        const r=4.46+.48*Math.cos(i*4);
        temp.position.copy(pendant.position);
        temp.position.x+=s*Math.sin(a)*r;
        temp.position.y+=r*Math.cos(a)-2.78+2.27*(1-age)*age;
        temp.position.z+=.4+.5*Math.sin(i);
        temp.rotation.set(0,0,s*age*7);
        temp.scale.setScalar((.18+.095*Math.sin(i))*Math.sin(Math.PI*age)**.5);
        temp.updateMatrix();
        glitter.setMatrixAt(i,temp.matrix);
      }
      glitter.instanceMatrix.needsUpdate=true;
    }
  }
  return {animate,target,activate,groveTarget,...lightsOnArch};
}

// Pick the visible tube, including the slight depth offset between colours.
// Allow a little extra room at the edges for a fingertip or an ear drop.
function ridgeLights(scene,kit,star,stripes) {
  const plane=new T.Plane(new T.Vector3(0,0,1),-arch.z-.32),point=new T.Vector3();
  function stripeAt(ray,drop=false) {
    if(!ray.ray.intersectPlane(plane,point))return;
    const dx=point.x-arch.x,dy=point.y-arch.y,r=Math.hypot(dx,dy);
    const margin=drop?.7:.22;
    if(dy<.86 || r<radius(5)-margin || r>radius(0)+margin)return;
    const hit=ray.intersectObjects(stripes,false)[0];
    const index=hit?stripes.indexOf(hit.object):r>5?0:5;
    return {index,point:hit?.point??point.clone(),side:dx<0?-1:1};
  }
  const face=new T.Plane(new T.Vector3(0,0,1),-star.position.z);
  function starAt(ray) {
    return ray.intersectPlane(face,point) && point.distanceTo(star.position)<1.2;
  }
  const pulses=bands.map(()=>0);
  const trail=spray(scene,glint(),60,bands);
  const confetti=spray(scene,kit.box,108,bands);
  const sparks=Array.from({length:trail.count},()=>({age:1,position:new T.Vector3()}));
  const temp=new T.Object3D();
  let cursor=0;
  function sparkle(point) {
    for(let i=0;i<3;i++){
      const s=sparks[cursor];
      s.position.copy(point);
      s.age=0;
      cursor=(cursor+1)%sparks.length;
    }
  }
  function pulse(index) {pulses[index]=.48;}
  function drawRidge(dt,party,held,quiet) {
    const time=6.4-party;
    star.scale.setScalar(held?1.15:party&&!quiet?1.08+.1*Math.sin(time*Math.PI*5):1);
    stripes.forEach(({material},i)=>{
      const wave=party&&!quiet?.36*(1+Math.cos(time*Math.PI*2.5-i)):0;
      material.emissiveIntensity=wave+1.45*pulses[i];
      pulses[i]=Math.max(0,pulses[i]-dt);
    });
    trail.count=0;
    for(const [i,s] of sparks.entries()) {
      if(quiet)s.age=1;
      if(s.age>=.52)continue;
      const a=s.age/.52;
      temp.position.copy(s.position);
      temp.position.x+=Math.cos(i*2.4)*(.11+a*.59);
      temp.position.y+=Math.sin(i*2.4)*(.13+a*.54)+a*.48;
      temp.position.z+=.28;
      temp.rotation.set(0,0,i+a*3);
      temp.scale.setScalar(.175*(1-a));
      temp.updateMatrix();
      trail.setMatrixAt(trail.count++,temp.matrix);
      s.age+=dt;
    }
    trail.visible=trail.count>0;
    if(trail.visible)trail.instanceMatrix.needsUpdate=true;
    confetti.visible=party>0 && !quiet;
    if(!confetti.visible)return;
    for(let i=0;i<confetti.count;i++) {
      const a=(time*.54+i*.618)%1;
      temp.position.set(ridgeX+5.7*Math.sin(i*37)+.52*Math.sin(a*7+i),
        arch.y+6.6-7.1*a,arch.z+4.1+(i%9)*.83);
      temp.rotation.set(a*9+i,a*4,a*8+i);
      const size=.16*Math.sin(Math.PI*a)*Math.min(1,party*3,time*4);
      temp.scale.set(size,size*1.48,size*.19);
      temp.updateMatrix();
      confetti.setMatrixAt(i,temp.matrix);
    }
    confetti.instanceMatrix.needsUpdate=true;
  }
  return {stripeAt,starAt,pulse,sparkle,drawRidge,glowing(){return pulses.some(p=>p>0);}};
}
