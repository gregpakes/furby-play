import * as T from 'three';
import { trail, terrain, level, shore, pond, water, tree, caps, clamp } from './trail.js';

export function scenery(scene,shapes) {
  const {plant,round,leaf,bud,stem,box,cap,cone,part,group,egg}=shapes;
  let seed=759;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=values=>values[Math.floor(rand()*values.length)];
  scene.fog=new T.Fog(0xbfeeff,12,47);
  const sky=new T.Mesh(new T.SphereGeometry(78,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying float h; void main(){h=position.y/78.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying float h;
      void main(){
        gl_FragColor=vec4(mix(vec3(.96,.98,.82),vec3(.15,.72,1.),smoothstep(-.08,.13,h)),1.);
      }`
  }));
  scene.add(sky);
  const key=new T.DirectionalLight(0xffefd2,2.7);
  key.position.set(-18,32,24);
  key.castShadow=true;
  key.shadow.mapSize.set(2048,1024);
  Object.assign(key.shadow.camera,{left:-36,right:36,top:22,bottom:-22,near:1,far:85});
  key.shadow.normalBias=.042;
  key.shadow.bias=-.00031;
  key.shadow.radius=2.7;
  key.shadow.camera.updateProjectionMatrix();
  const rim=new T.DirectionalLight(0xffefbb,1.58);
  rim.position.set(2,4,-6);
  scene.add(new T.HemisphereLight(0xeaf6ff,0xf5c8ec,1.33),key,rim);

  // The path, grassy banks and soft patches of shade are vertex colours on
  // the same curved surface. A finer grid along the walk keeps edges soft.
  const grass=new T.Color(0x57c547), sunny=new T.Color(0xc0f04a);
  const sand=new T.Color(0xffc88a), bank=new T.Color(0xffea9b);
  const trunks=[tree,-10,5.9,-19,-30,13.3,25.8,35];
  // A tile of fine and broad colour variation on the ground. Both ends of
  // each patch line up, with world-scale texture coordinates in metres.
  const pixels=new Uint8Array(256*256*4);
  for (let i=0;i<pixels.length;i+=4) {
    const x=(i/4%256)*Math.PI/128,z=Math.floor(i/1024)*Math.PI/128;
    const v=216+11*Math.sin(x*2+Math.cos(z*3))+7*Math.sin(x*8+z*6)
      +5*Math.cos(z*16-x*11)+17*Math.sin(i*234.17+Math.cos(i*.41)*54);
    pixels.set([v+5,v,v-5,255],i);
  }
  const grain=new T.DataTexture(pixels,256,256);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.repeat.set(2,6.75);
  grain.magFilter=T.LinearFilter;
  grain.minFilter=T.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;
  grain.needsUpdate=true;
  const meadowPaint=new T.MeshLambertMaterial({vertexColors:true,map:grain});
  function patch(cx){
    const ground=new T.PlaneGeometry(8,27,48,116);
    const pos=ground.attributes.position, colors=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)+cx, z=-pos.getY(i)-5, d=z-trail(x);
      const color=grass.clone().lerp(sunny,.27+.15*Math.cos(x*1.9-z)+.15*Math.sin(z*2));
      const speckle=.5+.5*Math.sin(x*91+z*22);
      const edge=Math.abs(d)-1.49+.09*Math.cos(x*1.8)+speckle*.075;
      color.lerp(sand,clamp(.92-edge*6,0,1));
      color.lerp(bank,clamp(1.6-Math.abs(shore(x,z)-1.2)*8,0,1));
      let shade=1;
      for (const tx of trunks) {
        const radius=((x-tx-.28)*.82)**2+(z-trail(tx)+1.9)**2;
        shade*=1-.58*Math.exp(-radius*.37);
      }
      for (const tx of caps) shade*=1-.61*Math.exp(-1.85*((x-tx)**2+(d+.35)**2));
      color.multiplyScalar((.98+speckle*.08)*shade);
      colors.push(color.r,color.g,color.b);
      pos.setXYZ(i,x,terrain(x,z),z);
    }
    ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    ground.computeVertexNormals();
    const section=new T.Mesh(ground,meadowPaint);
    section.receiveShadow=true;
    scene.add(section);
  }
  for(let x=-40;x<=40;x+=8)patch(x);

  for(let i=0;i<26;i++) {
    const x=-61+i*5, y=rand()*4.7;
    plant(round,pick([0x9784e6,0x6397e8,0xb48edc]),x,y-5,-19-rand()*7,6,4.6+y*.65,5);
    plant(round,pick([0x44bba3,0x85d56f,0x489c9c]),x,-2,-12-rand()*4,6,3.1+rand()*3,4.5);
    if(i%3===0)for(let j=0;j<4;j++)plant(round,0xffffff,x+j*1.4,4.6+y*.36+Math.sin(j),-24,2.4,1.05+j%2,2);
  }
  const pink=[0xff92ad,0xff669d,0xffb584], green=[0x61bb2e,0x27ae69,0x9cdb19,0xb4e834];
  for(let i=0;i<56;i++){
    const x=rand()*82-39,z=-6-rand()*9,h=terrain(x,z);
    const size=.41+rand()*.88;
    plant(stem,0x936040,x,h+.3,z,.17,2.5,.17);
    plant(round,pick(i%3===0?pink:green),x,h+1.27,z,size*.8,size*1.1,size*.8);
  }
  function branch(x,y,z,length,radius,rz) {
    plant(stem,0xa3532c,x,y,z,radius,length,radius,rz);
  }
  function apple(x,y,z) {
    plant(round,0xfa2340,x,y,z,.31,.316,.315);
    plant(bud,0xfff3c5,x-.075,y+.107,z+.273,.041,.057,.027,-.31);
    plant(stem,0x753c2a,x,y+.344,z,.023,.175,.024,-.28);
    plant(bud,0x378331,x+.12,y+.38,z,.158,.055,.055,.36);
  }
  // A fluted trunk, curling roots and overlapping rosettes make the fruit
  // tree readable even in profile as the camera rounds the bend.
  function orchard(x,y,z) {
    const trunk=new T.CylinderGeometry(.44,.79,3.68,32,14);
    const p=trunk.attributes.position;
    for(let i=0;i<p.count;i++) {
      const t=p.getY(i)/3.68+.5;
      const r=1+.08*Math.cos(8*Math.atan2(p.getZ(i),p.getX(i)))+.72*(1-t)**9;
      p.setXYZ(i,p.getX(i)*r+.38*Math.sin(t*5.5),p.getY(i),p.getZ(i)*r);
    }
    trunk.computeVertexNormals();
    plant(trunk,0xbc652f,x,y+1.74,z,1);
    for(const s of [-1,1]) {
      branch(x+.94*s,y+2.37,z,2.66,.32,-s*1.07);
      plant(leaf,0xc76c31,x+.85*s,y+.12,z+.2,.4,1.12,.38,-s*1.22);
      for(let j=0;j<6;j++) {
        const a=j*1.1;
        plant(leaf,pick(green),x+s*1.52+.43*Math.sin(a),y+.28,z+.66*Math.cos(a),.27,.61,.24,-.9*Math.sin(a));
      }
    }
    for(let i=0;i<11;i++) {
      const a=i*.3;
      const tx=x+2.02*Math.cos(a),tz=z+1.26*Math.sin(a);
      plant(round,i%2?0x8ccf12:0x549f1e,tx,terrain(tx,tz)+.084,tz,.44,.28,.49);
      flower(tx,tz,.55,i%2?0xfffbef:0xffcc32);
    }
    plant(round,0xf69843,x+.39,y+1.34,z+.69,.361,.485,.131,-.3);
    plant(round,0x633442,x+.39,y+1.34,z+.77,.254,.362,.087,-.3);
    for(const [dx,dy,dz,r] of [[-1.9,3.1,0,1.26],[1.83,3.23,0,1.38],[-.87,4.36,-.33,1.62],
      [1,4.65,-.3,1.23],[0,3.79,.87,1.26]]) {
      const cx=x+dx,cy=y+dy,cz=z+dz;
      plant(round,0x609a25,cx,cy,cz,r,r*.69,r);
      for(let j=0;j<23;j++) {
        const a=j*2.4, top=j%2, rr=r*(top?.64:.93);
        const tint=top?pick([0xd6ec2e,0xbcec24,0x99e32c]):pick([0x86cb27,0x60bf36,0x9ad71c]);
        plant(leaf,tint,cx+rr*Math.sin(a),cy+r*(top?.55:.1),cz+rr*Math.cos(a),
          .34*r,.61*r,.23*r,0,a,top?1.8:2.34);
      }
      if (dx!==0) apple(cx-r*.44,cy-r*.21,cz+r*1.19);
      apple(cx+r*.68,cy,cz+r*.97);
    }
  }

  // Tiny cottages behind the fence form a second, slower moving street.
  for (const [x,size,tint] of [[-27,1,0xff557f],[-17,1.2,0x16cace],[-7,1.13,0xff6869],
    [1.4,1.1,0xff576d],[3.7,.77,0x35b8e3],[10.2,.98,0xaf64ec],[24.3,1.25,0xffab29],[29,.81,0x43cbd9]]) {
    const z=trail(x)-6.5,y=terrain(x,z);
    const place=(shape,c,dx,dy,dz,w,h,d,rz=0)=>plant(shape,c,x+dx*size,y+dy*size,z+dz*size,w*size,h*size,d*size,rz);
    place(stem,0xffedba,0,1,0,1.18,2.28,1.18);
    place(round,0xffd38d,0,2,0,1.65,.21,1.65);
    place(cap,tint,0,2.08,0,1.68,1.54,1.68);
    place(leaf,0x99df35,0,3.75,0,.16,.48,.15,-.87);
    place(round,0x9e5333,0,.56,1.08,.41,.74,.125);
    place(round,0x904834,0,2.56,1.55,.426,.43,.12);
    place(round,0x92f8ff,0,2.56,1.62,.335,.333,.119);
    place(box,0xfff6cc,0,2.56,1.74,.061,.68,.051);
    place(box,0xfff6cc,0,2.56,1.74,.68,.061,.051);
    for(const s of [-1,1]) {
      place(round,0xfff5bb,.91*s,2.56,1.23,.21,.177,.182);
      place(round,0xfff5bb,.49*s,3.22,1.01,.154,.17,.19);
      place(round,0x2ab277,.94*s,.13,1.16,.54,.49,.52);
    }
  }
  const springs=new Map();
  function responsive(x,z,strength,build) {
    const deform=shapes.spring(x,terrain(x,z),z,build);
    springs.set(x,{deform,strength,age:1});
  }
  for(const tx of trunks){
    const z=trail(tx)-2.2, base=terrain(tx,z);
    if (tx===tree) {
      responsive(tx,z,.068,()=>orchard(tx,base,z));
      continue;
    }
    const leaves=tx===-10 || tx===25.8 || tx===13.3?pink:green;
    branch(tx,base+1.27,z,3.1,.46,-.14);
    for(const s of [-1,1]) {
      branch(tx+s*.57,base+2.25,z,1.95,.225,-s*.9);
      branch(tx+s*.51,base+.12,z,.98,.24,s*1.25);
    }
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      const y=base+3.31+.32*Math.sin(j*3.2);
      plant(round,pick(leaves),tx+Math.cos(a)*1.25,y,z+Math.sin(a)*.84,1.2,1.04,1.17);
    }
    plant(round,leaves===pink?0xff92bb:0x9ede24,tx-.09,base+4.2,z,1.66,1.19,1.6);
    for(let i=0;i<26;i++){
      const a=rand()*Math.PI,r=1+rand()*1.4;
      plant(leaf,pick(leaves),tx+Math.cos(a)*r*.8,base+3.2+rand()*1.27,z+Math.sin(a)*1.51,.36,.45,.32,rand()*2);
    }
  }

  function mushroom(x,d,s,color) {
    const z=trail(x)+d, h=terrain(x,z);
    plant(stem,0xffefd5,x,h+s*.28,z,.325*s,.77*s,.325*s);
    plant(round,0xffd9af,x,h+.645*s,z,s*.78,s*.155,s*.76);
    plant(cap,color,x,h+.655*s,z,s*.816,s*.555,s*.816);
    for(let j=0;j<10;j++) {
      const a=j*2.4, r=Math.sqrt((j+.5)/10);
      plant(round,0xfff7d7,x+Math.cos(a)*r*s*.777,h+s*(.65+.54*Math.sqrt(1-r*r)),z+Math.sin(a)*r*s*.776,
        .13*s,.061*s,.125*s,-r*1.06,-a);
    }
    for(const side of [-1,1])plant(bud,0x623339,x+side*.102*s,h+.39*s,z+.279*s,.027*s,.06*s,.03*s);
  }
  for(const x of caps) {
    responsive(x,trail(x)-.35,.32,()=>mushroom(x,-.35,1,0xfa3648));
    mushroom(x-.61,-.02,.4,0xff8040);
  }

  function flower(x,z,s,c) {
    const h=terrain(x,z);
    plant(stem,0x5caa31,x,h+s*.48,z,s*.049,s,s*.049);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      plant(bud,c,x+.25*s*Math.cos(a),h+s+.25*s*Math.sin(a),z,.23*s,.14*s,.105*s,a);
    }
    plant(bud,0xffb41d,x,h+s,z+.11*s,.175*s,.174*s,.113*s);
  }
  const petals=[0xffecfa,0xff64a2,0xffcf15,0xb580ff,0xff7457];
  for(let i=0;i<560;i++){
    const x=rand()*77-34;
    const d=(i%2?-1:1)*(1.95+rand()*2.4);
    const z=trail(x)+d;
    if (shore(x,z)<1.32) continue;
    const s=.135+rand()*.24;
    const h=terrain(x,z);
    if(i%4===0) flower(x,z,s*1.82,pick(petals));
    else if(i%5===0) plant(bud,pick([0xd5ba95,0xffeac2,0xc4c9bc]),x,h,z,s,s*.7,s*.83);
    else for (const j of [-1,0,1]) plant(bud,pick(green),x+j*.13,h+.1,z,s*.4,s*1.3,s*.43,-j*.69);
  }
  for(let i=0;i<400;i++){
    const x=rand()*74-32,d=rand()*2.66-1.33,z=trail(x)+d;
    if (inWater(x,z))continue;
    plant(bud,pick([0xffdfa0,0xe7a967,0xffedb2]),x,terrain(x,z)+.014,z,.04+rand()*.09,.018,.052);
  }
  function inWater(x,z){return shore(x,z)<1.24;}
  for(let i=0;i<33;i++){
    const x=-14+rand()*6;
    flower(x,trail(x)-2.9-rand()*1.7,1.32+rand()*1.72,pick(petals));
  }
  for(const start of [-27,-18,-5.8,1.2,7,28]){
    for(let i=0;i<7;i++) {
      const x=start+i*.67,z=trail(x)-3.32,h=terrain(x,z);
      plant(box,0xffeecb,x,h+.42,z,.217,.94,.17,.045*Math.sin(i));
      plant(cone,0xffeecb,x,h+.97,z,.15,.18,.14);
      if(i<6)for(const y of [.22,.62])
        plant(box,0xffd594,x+.33,h+y,z-.06,.76,.105,.104,Math.atan2(terrain(x+.67,trail(x+.67)-3.32)-h,.67),-Math.atan2(trail(x+.67)-trail(x),.67));
    }
  }

  // The trail edge catches the light on clumps of fine, curved grass.
  const grassTips=new T.BufferGeometry();
  const verts=[],hues=[];
  for(let i=0;i<1800;i++) {
    const x=-34+rand()*74,z=trail(x)+(i%2?-1:1)*(1.78+rand()*2.27);
    if (shore(x,z)<1.29) continue;
    for(let j=-1;j<=1;j++) {
      const base=x+j*.046, y=terrain(base,z)-.022;
      const h=.07+rand()*.131,bend=.078*j+rand()*.03;
      verts.push(base-.025,y,z,base+.025,y,z,base+bend,y+h,z+.027);
      hues.push(.09,.32,.04, .14,.38,.03, .75,.97,.11);
    }
  }
  grassTips.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  grassTips.setAttribute('color',new T.Float32BufferAttribute(hues,3));
  scene.add(new T.Mesh(grassTips,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));

  // Lilies, reeds and a swimming duck mark the shallow swimming hole.
  part(scene,egg,0x22cfec,pond,water-.14,-1,5.41,.14,3.51,true);
  const ripples=[];
  for(let i=0;i<25;i++) {
    const a=2*Math.PI*i/25,x=pond+Math.cos(a)*5,z=-1+Math.sin(a)*3.33;
    if (i%3===0) {
      plant(round,0x47aa5b,x-.24*Math.cos(a),water+.032,z-.25*Math.sin(a),.48,.064,.38);
      for(let j=0;j<5;j++)plant(bud,0xffabd6,x-.24*Math.cos(a)+.115*Math.sin(j*1.26),water+.169,z-.25*Math.sin(a)+.115*Math.cos(j*1.26),.11,.13,.13);
    } else if (i%2) {
      plant(stem,0x529239,x,water+.37,z,.025,1.08,.025);
      plant(round,0x9e5436,x,water+.91,z,.064,.19,.064);
    }
    plant(round,0xbab4aa,x+Math.cos(a)*.39,water-.08,z+.27*Math.sin(a),.28+rand()*.25,.22,.31);
  }
  for(let i=0;i<20;i++) {
    const x=pond+rand()*7.6-3.8,z=rand()*4-3;
    ripples.push(part(scene,bud,0xc1fbff,x,water+.015,z,.09+rand()*.26,.011,.043));
  }
  const duck=group(scene);
  part(duck,egg,0xffce22,0,0,0,.37,.214,.23);
  part(duck,egg,0xffe132,.19,.22,0,.205);
  part(duck,bud,0xff7722,.39,.198,.024,.133,.069,.13);
  part(duck,bud,0x462241,.25,.284,.183,.034);
  part(duck,bud,0xffe661,-.1,.034,.185,.197,.125,.072);

  const millX=-23.9,millZ=trail(millX)-3.7,millY=terrain(millX,millZ);
  plant(stem,0xffeab9,millX,millY+1.72,millZ,1.44,3.84,1.44);
  plant(cone,0xf54870,millX,millY+4.49,millZ,1.57,2.05,1.57);
  plant(box,0xb56745,millX,millY+.68,millZ+1.32,.9,1.43,.2);
  for(const side of [-1,1]) {
    plant(round,0x8b4847,millX+side*.85,millY+1.91,millZ+.94,.31,.36,.32);
    plant(round,0x83eff7,millX+side*.89,millY+1.91,millZ+.99,.26,.29,.296);
    plant(box,0xffefcf,millX+side*.89,millY+1.91,millZ+1.29,.059,.6,.058);
    plant(box,0xffefcf,millX+side*.89,millY+1.91,millZ+1.29,.51,.054,.055);
    for(let j=0;j<3;j++)flower(millX+side*(.9+.28*j),millZ+1.67,.6+j*.14,petals[j]);
  }
  plant(round,0xffbb22,millX+.29,millY+.73,millZ+1.45,.093,.093,.093);
  for(let j=0;j<6;j++)plant(round,0xebc38c,millX,millY+.095-j*.023,millZ+1.67+.31*j,.57,.12,.253);
  const blades=group(scene,millX,millY+3.27,millZ+1.39);
  for(let i=0;i<4;i++) {
    const arm=group(blades);
    arm.rotation.z=i*Math.PI/2;
    part(arm,box,0x954c3a,0,1.07,0,.107,2.33,.1);
    part(arm,box,0xfff7db,.21,1.53,0,.4,1.27,.086);
    part(arm,box,0xff7285,.21,2.04,.02,.43,.17,.11);
  }
  part(blades,round,0xffb83c,0,0,.145,.31);
  for(const [i,c] of [0xff6689,0xffa733,0xffef5c,0x59e298,0x57cafc,0x9571f5].entries()){
    const r=4.9-.268*i;
    const arc=new T.TorusGeometry(r,.16,8,48,Math.PI);
    part(scene,arc,c,31,0,trail(31)-4,1);
  }
  const butterfly=group(scene);
  const wings=[-1,1].map(s=>{
    const wing=group(butterfly);
    part(wing,round,0xc548f6,.16*s,.075,0,.156,.221,.045).rotation.z=-s*.65;
    part(wing,bud,0xff74e0,.131*s,-.105,0,.105,.103,.04);
    part(wing,bud,0xffef80,.202*s,.12,.039,.061);
    return wing;
  });
  part(butterfly,bud,0x452848,0,0,0,.041,.164,.045);
  // Fireflies move in local clusters, each at its own height and phase.
  const motes=new T.InstancedMesh(bud,new T.MeshBasicMaterial({color:0xfffbb7}),78);
  motes.frustumCulled=false;
  const temp=new T.Object3D();
  scene.add(motes);
  const glints=Array.from({length:motes.count},()=>{
    const x=rand()*64-26,z=trail(x)-rand()*3.3;
    return {x,y:terrain(x,z)+.32+rand()*2.13,z,phase:rand()*6.28};
  });
  shapes.batch(scene);
  function impact(target) {
    const spring=springs.get(target);
    if (spring) spring.age=0;
  }
  function animate(t,x,dt) {
    for(const spring of springs.values()) {
      if (spring.age>=1) continue;
      spring.age+=dt;
      const a=spring.age;
      spring.deform(a>=1?0:spring.strength*Math.exp(-5*a)*Math.cos(19*a));
    }
    sky.position.x=x;
    glints.forEach(({x,y,z,phase},i)=>{
      const wave=t*(.7+phase*.17)+phase;
      temp.position.set(x+.26*Math.sin(wave),y+.194*Math.cos(wave*1.5),z+.34*Math.sin(wave*.77));
      temp.scale.setScalar(.043*Math.max(0,Math.sin(wave*2))**2);
      temp.updateMatrix();
      motes.setMatrixAt(i,temp.matrix);
    });
    motes.instanceMatrix.needsUpdate=true;
    butterfly.position.set(1.6+Math.cos(t*.67)*1.35,2.04+.49*Math.sin(t*1.59),-.57+.7*Math.sin(t*.8));
    wings.forEach((wing,i)=>wing.rotation.y=(i?1:-1)*(.5+.64*Math.sin(16*t)));
    blades.rotation.z=t*.28;
    duck.position.set(pond+1.73*Math.cos(t*.41),water+.126+.04*Math.sin(t*3),-2.28+.5*Math.sin(t*.42));
    duck.rotation.y=.28+Math.PI*(1+Math.tanh(4*Math.sin(t*.41)))/2;
    ripples.forEach((r,i)=>r.scale.x=.18+.147*Math.sin(i+t*2));
  }
  return {animate,impact};
}
