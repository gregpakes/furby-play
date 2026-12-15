import * as T from 'three';
import { trail, terrain, clubDepth, clubSites, level, shore, pond, water, tree, caps, clamp, libraryX, libraryZ, theatreX, pathWidth,
  jetty, deck, millX, cannonX, bathX, ridgeX, treeDepth, cottages, doorstep, spur, toiletPath, toiletX, toiletZ } from './trail.js';
import { pool } from './water.js';
import { landscape, groundTexture } from './landscape.js';
import { landmarks } from './landmarks.js';

export function scenery(world,shapes) {
  const {plant,round,leaf,bud,stem,box,cone,part,group,egg}=shapes;
  const scene=group(world);
  const art=landscape();
  let seed=759;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=values=>values[Math.floor(rand()*values.length)];
  world.fog=new T.Fog(0xbfeeff,12,47);
  const dusk={value:0},dawn={value:0},violet={value:0};
  const sky=new T.Mesh(new T.SphereGeometry(112,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{dusk,dawn,violet},
    vertexShader:'varying float h; void main(){h=position.y/112.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying float h; uniform float dusk,dawn,violet;
      void main(){
        vec3 day=mix(vec3(1.,.94,.84),vec3(.16,.7,1.),smoothstep(-.068,.207,h));
        vec3 peach=mix(vec3(1.,.89,.47),vec3(1.,.48,.56),smoothstep(-.02,.2,h));
        vec3 lilac=mix(vec3(1.,.68,.84),vec3(.36,.23,.86),smoothstep(-.04,.22,h));
        day=mix(mix(day,peach,dawn),lilac,violet);
        vec3 night=mix(vec3(.48,.21,.75),vec3(.055,.035,.24),smoothstep(-.18,.24,h));
        gl_FragColor=vec4(mix(day,night,dusk),1.);
      }`
  }));
  scene.add(sky);
  const key=new T.DirectionalLight(0xfff3da,2.52);
  key.position.set(-42,75,56);
  key.castShadow=true;
  key.shadow.mapSize.set(2048,1024);
  Object.assign(key.shadow.camera,{left:millX-7,right:106,top:58,bottom:-43,near:1,far:166});
  key.shadow.normalBias=.042;
  key.shadow.bias=-.00031;
  key.shadow.radius=2.7;
  key.shadow.camera.updateProjectionMatrix();
  const rim=new T.DirectionalLight(0xffefbb,1.58);
  rim.position.set(2,4,-6);
  world.add(new T.HemisphereLight(0xeefaff,0xffdaed,1.57),key,rim);

  // The path, grassy banks and soft patches of shade are vertex colours on
  // the same curved surface. A finer grid along the walk keeps edges soft.
  const grass=new T.Color(0x34bf69), sunny=new T.Color(0xc0f635);
  const wheat=new T.Color(0xf7bc35),mint=new T.Color(0x22cfb8);
  const sand=new T.Color(0xffc27e), bank=new T.Color(0xffea9b), peach=new T.Color(0xffaf91);
  // Keep the foreground canopies clear of the cottage windows and paths.
  const lilacTree=millX-10,peachTree=millX+12;
  // Keep soft contact shadows under the foundations even when the
  // animated extensions move outside the baked directional shadow map.
  const foundations=['fishing','flying','diving','dance'].map(id=>{
    const x=clubSites[id];
    return [x,trail(x)-clubDepth(id)];
  });
  const pinkTree=52.4;
  const trunks=[tree,lilacTree,peachTree,9.7,29,pinkTree,79.5,103.2];
  const left=millX-11, width=ridgeX-millX+22;
  const randomX=()=>left+width*rand();
  function sideRoad(x,d) {
    if(d>0 || d<doorstep-1.45)return 0;
    if(Math.abs(x-libraryX)<2 && trail(x)+d>libraryZ) return clamp((1.38-Math.abs(x-libraryX))*4,0,1);
    for(const centre of cottages) {
      if(Math.abs(x-centre)>2.8)continue;
      const edge=Math.abs(x-spur(centre,d))-(1.14+.038*d);
      return clamp(.55-edge*3,0,1);
    }
    return 0;
  }
  const meadowPaint=new T.MeshLambertMaterial({vertexColors:true,map:groundTexture()});
  function patch(cx){
    // Keep the central grid fine for feet and shadows. Stretch the last
    // rows over the distant slopes and the foreground revealed by Far.
    const ground=new T.PlaneGeometry(8,20,36,80);
    const pos=ground.attributes.position, colors=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)+cx, row=-pos.getY(i);
      const z=row-.5+2*Math.max(0,row-6)+1.5*Math.min(0,row+5)
        +16*Math.min(0,row+9)+36*Math.max(0,row-9);
      const d=z-trail(x);
      ground.attributes.uv.setY(i,(17.5-z)/36);
      const color=grass.clone().lerp(sunny,.27+.15*Math.cos(x*1.9-z)+.15*Math.sin(z*2));
      color.lerp(wheat,T.MathUtils.smoothstep(-x,-millX-11,-millX)*.62);
      color.lerp(mint,T.MathUtils.smoothstep(x,77,90)*.78);
      const speckle=.5+.5*Math.sin(x*91+z*22);
      const edge=Math.abs(d)-pathWidth(x)+.095*Math.cos(x*1.8)+speckle*.075;
      // Sunlit centre, a warm worn strip and the lip of turf at each edge.
      const road=clamp(.7-edge*7,0,1);
      color.lerp(sunny,.54*clamp(1-Math.abs(edge-.29)*3,0,1));
      color.lerp(sand,road);
      color.lerp(bank,road*.28*clamp(-edge*1.6,0,1));
      color.g*=1-.17*road*clamp(1+edge*2.74,0,1);
      color.b*=1-.28*road*clamp(1+edge*1.51,0,1);
      color.lerp(bank,.82*(1-road)*sideRoad(x,d));
      color.lerp(bank,clamp(1.6-Math.abs(shore(x,z)-1.2)*8,0,1));
      if(x>toiletX-6 && x<toiletX+6 && d<0 && z>toiletZ) {
        const bend=toiletPath(d);
        color.lerp(peach,clamp((1.83-Math.abs(x-bend))*3,0,1)*(1-road));
      }
      const stripe=Math.floor(x*1.73+speckle*.12);
      let shade=1-road*(.034+.035*Math.sin(stripe*32.1))-.163*clamp(1-Math.abs(edge)*4,0,1);
      for (const tx of trunks) {
        const radius=((x-tx-.28)*.82)**2+(z-trail(tx)+(tx===tree?3.7:9.8))**2;
        shade*=1-.58*Math.exp(-radius*.37);
      }
      for(const [cx,cz] of foundations){
        if(Math.abs(x-cx)<5)shade*=1-.8*Math.exp(-.147*(x-cx)**2-.26*(z-cz-.93)**2);
      }
      for (const tx of caps) shade*=1-.61*Math.exp(-1.85*((x-tx)**2+(d+.35)**2));
      color.multiplyScalar((1+speckle*.042)*shade);
      colors.push(color.r,color.g,color.b);
      pos.setXYZ(i,x,terrain(x,z),z);
    }
    ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    ground.computeVertexNormals();
    const section=new T.Mesh(ground,meadowPaint);
    section.receiveShadow=true;
    scene.add(section);
  }
  for(let x=Math.floor((millX-25)/8)*8;x<=ridgeX+32;x+=8)patch(x);

  // Two rows of tapered peaks overlap at different depths. Keep the valleys
  // between them open so the horizon changes as the trail bends.
  for(let i=0;i<36;i++) {
    const x=-96+i*7, y=rand()*5.35;
    plant(art.peak,pick([0xaa79db,0x448dee,0x77bef2]),x,-3,-37-rand()*6,9+Math.sin(i),10+y*1.7,8,.18*Math.sin(i*1.9));
    plant(art.peak,pick([0x2fd6bc,0x7bd878,0x28c9be]),x,-2,-27-rand()*5,8,7.8+rand()*4.9,6.5,.13*Math.cos(i));
    if (i%3===0) for(let j=0;j<4;j++)
      plant(round,0xffffff,x+j*2.26,9.48+y*.79+.65*Math.sin(j),-38,3.36,1.41+j%2,3);
  }
  const pink=[0xff92ad,0xff669d,0xffb584], green=[0x61bb2e,0x27ae69,0x9cdb19,0xb4e834];
  for(let i=0;i<37;i++){
    const x=randomX(),z=-12-rand()*13,h=terrain(x,z);
    const size=.41+rand()*.88;
    if (Math.abs(x-toiletX)<7 || Math.abs(x-pond)<3 || (Math.abs(x-2.4)<2.8 && z> -11) || Math.abs(x-cannonX)<3.5 || Math.abs(x-bathX)<4) continue;
    const tint=pick(i%3===0?pink:green);
    if ((Math.abs(x-millX+3)<1.84 || Math.abs(x-theatreX)<6.9) && z> -11)continue;
    plant(stem,0x936040,x,h+.52,z,.17,2.56,.17);
    plant(i%2?leaf:round,tint,x,h+1.05+size*.89,z,size*.8,size*1.1,size*.8);
  }
  function branch(x,y,z,length,radius,rz) {
    plant(stem,0xa3532c,x,y,z,radius,length,radius,rz);
  }
  const apples=[],hidden=new T.Matrix4().makeScale(0,0,0);
  function apple(x,y,z) {
    const pieces=[
      plant(round,0xfa2340,x,y,z,.31,.316,.315),
      plant(bud,0xfff3c5,x-.075,y+.107,z+.273,.041,.057,.027,-.31),
      plant(stem,0x753c2a,x,y+.344,z,.023,.175,.024,-.28),
      plant(bud,0x378331,x+.12,y+.38,z,.158,.055,.055,.36)
    ];
    apples.push({x,y,z,show(visible){
      for(const item of pieces){
        item.hidden=!visible;
        item.mesh.setMatrixAt(item.index,visible?item.matrix:hidden);
        item.mesh.instanceMatrix.needsUpdate=true;
      }
    }});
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
    for(const [dx,dy,dz,r] of [[-1.47,3.56,0,1.04],[1.83,3.23,0,1.38],[-.76,4.36,-.33,1.51],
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

  // Each cottage has a winding footpath and room for a visitor at the door.
  const roofs=[0x39ba75,0x16cace,0xffab29,0xff557f,0xb676ef,0xff5730];
  const homes=[];
  for (const [i,x] of cottages.entries()) {
    const size=.92+.09*Math.sin(x),tint=roofs[i];
    const z=trail(x)+doorstep-2.17,y=terrain(x,z)-.17;
    const place=(shape,c,dx,dy,dz,w,h,d,rz=0)=>plant(shape,c,x+dx*size,y+dy*size,z+dz*size,w*size,h*size,d*size,rz);
    place(stem,0xffedba,0,1,0,1.18,2.28,1.18);
    place(round,0xffd38d,0,2,0,1.65,.21,1.65);
    place(art.roof,tint,0,2.08,0,1.68,1.54,1.68);
    for(const side of [-1,1]) {
      place(leaf,side===1?0x99df35:0x2bc28b,.22*side,3.68,0,.18,.49,.17,-side*.97);
    }
    place(stem,0xffb166,-.84,3.03,-.39,.21,1.23,.21);
    place(stem,0xfff4cd,-.84,3.67,-.39,.28,.17,.28);
    place(round,0xd77642,0,.65,1.115,.53,.87,.139);
    place(round,0xffbd41,-.235,.62,1.315,.084,.084,.085);
    place(round,0xffe48d,0,2.59,1.72,.493,.5,.235);
    place(round,0x9e5333,0,.56,1.186,.41,.74,.125);
    for(let step=0;step<3;step++){
      const front=z+1.41+step*.46;
      plant(round,step%2?0xffcb83:0xf3b367,x,terrain(x,front)+.025,front,.59,.085,.29);
    }
    place(round,0x904834,0,2.59,1.81,.426,.43,.19);
    const pane=part(scene,round,0x52cfff,x,y+2.59*size,z+1.928*size,.335*size,.333*size,.119*size);
    pane.material=pane.material.clone();
    homes.push({x,y,z,size,light(on) {
      pane.material.color.set(on?0xffeb75:0x52cfff);
      pane.material.emissive.set(on?0xffb631:0x000000);
    }});
    place(box,0xfff6cc,0,2.59,2.043,.061,.68,.051);
    place(box,0xfff6cc,0,2.59,2.043,.68,.061,.051);
    for(const s of [-1,1]) {
      place(round,0xfff5bb,.91*s,2.56,1.23,.21,.177,.182);
      place(round,0xfff5bb,.49*s,3.22,1.01,.154,.17,.19);
      place(round,0x39c989,.94*s,.13,1.16,.54,.49,.52);
      place(round,0x883b36,.86*s,1.21,.79,.29,.325,.177);
      place(round,0x72e3ff,.863*s,1.21,.825,.245,.276,.171);
    }
  }
  const springs=new Map();
  function responsive(x,z,strength,build) {
    const deform=shapes.spring(x,terrain(x,z),z,build);
    springs.set(x,{deform,strength,age:1});
  }
  for(const tx of trunks){
    const z=trail(tx)+(tx===tree?treeDepth:-10.64), base=terrain(tx,z);
    if (tx===tree) {
      responsive(tx,z,.068,()=>orchard(tx,base,z));
      continue;
    }
    const colors=tx===peachTree || tx===pinkTree ? [0xff639b,0xff94ab,0xffc869] :
      tx===29 || tx===lilacTree ? [0xb36ce1,0xff8ecb,0xffadcd] : [0x10be9a,0x82dd3b,0xd3ef49];
    const height=3.1+.46*Math.cos(tx*2.7);
    plant(art.wood,0xd28352,tx,base-.08,z,.46,height,.46,-.047);
    for(const side of [-1,1]) {
      branch(tx+side*.53,base+height*.71,z,1.73,.176,-side*.97);
      for (let j=0;j<3;j++) {
        const x=tx+side*(.53+.33*j),depth=z+.46+.5*Math.cos(j);
        plant(leaf,j%2?0x37c596:0x91de29,x,terrain(x,depth)+.23,depth,.29,.55,.25,-side*(.44+j*.17));
      }
    }
    const top=base+height;
    // Layered crowns with a small, tilted tuft. Keep each silhouette different.
    const lean=.18*Math.sin(tx*.94);
    for(let j=0;j<3;j++){
      const r=1.88-.399*j;
      const h=top+j*.79;
      plant(art.crown,colors[j],tx+j*lean,h,z,r,.88,r*.85,lean,j);
      for (let k=0;k<9;k++) {
        const a=(k+j*.31)*Math.PI*2/9;
        plant(leaf,colors[j],tx+j*lean+Math.sin(a)*r*.97,h-.13,z+Math.cos(a)*r*.84,
          .38,.59,.18,0,a,2.6);
      }
    }
    for(const side of [-1,1])
      plant(leaf,side===-1?0x00b58d:0x97dc21,tx+lean*2+side*.23,top+2.41,z,.21,.47,.18,-side*.91);
    for(let i=0;i<7;i++) {
      const a=i*1.81;
      const x=tx+Math.cos(a)*1.91;
      plant(round,0xffda7a,x,top-.38+.11*Math.sin(a*3),z+1.65*Math.sin(a),.158,.194,.153);
    }
  }

  function mushroom(x,d,s,color) {
    const z=trail(x)+d, h=terrain(x,z);
    plant(stem,0xaff457,x,h+s*.28,z,.325*s,.77*s,.325*s);
    plant(round,0xffda8c,x,h+.645*s,z,s*.78,s*.155,s*.76);
    plant(art.mushroom,color,x,h+.655*s,z,s*.816,s*.555,s*.816);
    for(let j=0;j<10;j++) {
      const a=j*2.4, r=Math.sqrt((j+.5)/10)*.9;
      const top=1.21-.27*r*r-.153*r**4;
      plant(bud,0xfff8da,x+Math.cos(a)*r*s*.816,h+s*top,z+Math.sin(a)*r*s*.816,
        .124*s,.057*s,.119*s,-r*.96,-a);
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
  // Taller flowers on the near bank pass the camera first during a swipe.
  // Leave sightlines down the middle of each stop to the path.
  for(const x of [millX-1,millX+8,theatreX-5,theatreX+7,libraryX-6,libraryX+6,-7,8,21,28,36,48,55,65,74,85]){
    const z=trail(x)+8.45+Math.sin(x);
    for(let j=-2;j<=2;j++) {
      const u=x+j*.33,v=z+.27*Math.sin(j*3.7+x);
      plant(leaf,j%2?0x24bb85:0x8ad624,u,terrain(u,v)+.19,v,.223,.555,.167,-.46*j);
      if(j%2)flower(u,v,.84+.19*Math.cos(x+j),x<-17?0xffbc0e:x>25?0xe387ff:0xff5993);
    }
  }
  for(const start of [left,ridgeX+9]){
    for(let i=0;i<12;i++){
      const x=start+.53*i,z=trail(x)-3.68+.56*Math.sin(i);
      plant(round,i%2?0x35bb89:0x94d329,x,terrain(x,z)+.22,z,.895,.84+.36*Math.cos(i*1.5),.688);
      flower(x,trail(x)-2.82,1.33+.44*Math.cos(i*1.5),start<0?0xffbb15:0xef76fa);
    }
  }
  for(let i=0;i<308;i++){
    const x=randomX();
    const d=(i%2?-1:1)*(pathWidth(x)+.47+rand()*2.8);
    const z=trail(x)+d;
    if ((d<0 && Math.abs(x-toiletX)<3.8) || sideRoad(x,d) || shore(x,z)<1.32 || (Math.abs(x-theatreX)<6.8 && z< -2.6)) continue;
    const s=.105+rand()*.21;
    const h=terrain(x,z);
    if(i%4===0) flower(x,z,s*1.82,pick(petals));
    else if(i%5===0) plant(bud,pick([0xd5ba95,0xffeac2,0xc4c9bc]),x,h,z,s,s*.7,s*.83);
    else for (const j of [-1,0,1]) plant(bud,pick(green),x+j*.13,h+.1,z,s*.4,s*1.3,s*.43,-j*.69);
  }
  for(let i=0;i<270;i++){
    const x=randomX(),d=(rand()*2-1)*(pathWidth(x)-.2),z=trail(x)+d;
    if (inWater(x,z))continue;
    const s=(.04+rand()*.093)*(Math.abs(d)>1.5?2.1:1);
    plant(bud,pick([0xffda98,0xf7a767,0xffedb2]),x,terrain(x,z)+.004,z,s,.027,s*.71);
  }
  function inWater(x,z){return shore(x,z)<1.24;}
  for(const start of [millX+5,5.5]){
    for(let i=0;i<7;i++) {
      const x=start+i*.67,z=trail(x)-8.96,h=terrain(x,z);
      plant(box,0xffeecb,x,h+.42,z,.217,.94,.17,.045*Math.sin(i));
      plant(cone,0xffeecb,x,h+.97,z,.15,.18,.14);
      if(i<6)for(const y of [.22,.62])
        plant(box,0xffd594,x+.33,h+y,z-.06,.76,.105,.104,Math.atan2(terrain(x+.67,trail(x+.67)-8.96)-h,.67),-Math.atan2(trail(x+.67)-trail(x),.67));
    }
  }

  // The trail edge catches the light on clumps of fine, curved grass.
  const grassTips=new T.BufferGeometry();
  const verts=[],hues=[];
  for(let i=0;i<1080;i++) {
    const x=randomX(),z=trail(x)+(i%2?-1:1)*(pathWidth(x)+.34+rand()*2.75);
    if ((z<trail(x) && Math.abs(x-toiletX)<3.8) || sideRoad(x,z-trail(x)) || shore(x,z)<1.29 || (Math.abs(x-theatreX)<6.8 && z< -2.6)) continue;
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
  // Water runs from the shelf above the pond, over a rounded lip. Short
  // white streaks accelerate down the face before disappearing into foam.
  const fallsX=pond-.16;
  for(const side of [-1,1]) {
    for(let j=0;j<3;j++) {
      // Leave space on the west bank for the pier and the harbour stalls.
      const x=fallsX+side*(1.88+j*(side<0?.28:.81));
      const y=3.55-j*1.29,z=-7.58+(side<0?-.36:.6)*j;
      plant(art.bluff,0xcc88bb,x,-1.3,z,1.62,y+1.76,1.87);
      plant(art.crown,0x82dc36,x,y+.43,z,1.62,.61,1.9);
      for (const dir of [-1,0,1]) {
        plant(leaf,dir?0x37c594:0xaedb24,x+.37*dir,y+1.18,z,.313,.66,.326,-.63*dir);
      }
      for(let k=0;k<6;k++) {
        const a=(k-2.5)*.44;
        const u=x+1.56*Math.sin(a),v=z+1.88*Math.cos(a);
        plant(leaf,0x91df34,u,y+.13,v,.31,.46+.17*Math.sin(2*k),.226,0,a,2.89);
        if (k%2===0) plant(bud,0xff91ae,u,y+.48,v+.08,.13,.17,.15);
      }
    }
  }
  plant(round,0x42d6ea,fallsX,3.99,-8.34,1.39,.32,1.54);
  const flow=pool(scene,fallsX);
  for(let i=0;i<13;i++){
    plant(round,0xb3f9fd,fallsX-1.32+i*.22,water+.08,-3.25+.16*Math.cos(i*3),.32,.21+.09*Math.sin(i),.38);
  }
  for(let i=0;i<25;i++) {
    const a=2*Math.PI*i/25,x=pond+Math.cos(a)*5,z=-1+Math.sin(a)*3.33;
    if (i%3===0) {
      plant(round,0x47aa5b,x-.24*Math.cos(a),water+.032,z-.25*Math.sin(a),.48,.064,.38);
      for(let j=0;j<5;j++)plant(bud,0xffabd6,x-.24*Math.cos(a)+.115*Math.sin(j*1.26),water+.169,z-.25*Math.sin(a)+.115*Math.cos(j*1.26),.11,.13,.13);
    } else if (i%2) {
      plant(stem,0x529239,x,water+.37,z,.025,1.08,.025);
      plant(round,0x9e5436,x,water+.91,z,.064,.19,.064);
    }
    plant(round,0xddb198,x+Math.cos(a)*.09,water+.02,z+.09*Math.sin(a),.28+rand()*.25,.22,.31);
  }
  // A walkable jetty climbs out of the water onto the bank by the cannon.
  // Align each plank to the same profile used by the feet and tap ray.
  const cream=0xfff2c2,lifebelt=new T.TorusGeometry(1,.29,7,24);
  const span=(jetty[1]-jetty[0])/14;
  for(let i=0;i<14;i++) {
    const x=jetty[0]+(i+.5)*span, z=trail(x), y=deck(x);
    const turn=Math.atan2(deck(x+span/2)-deck(x-span/2),span);
    plant(box,i%3?0xe77b39:0xffa956,x,y-.097,z,span-.006,.19,4.44,turn);
    for(const side of [-1,1]) {
      plant(bud,0x854439,x,y+.006,z+side*1.96,.043,.018,.043);
      if(i%4!==1)continue;
      const depth=z+side*2.13;
      plant(stem,0x95432d,x,y-.43,depth,.138,1.35,.138);
      plant(stem,0xffc672,x,y+.23,depth,.144,.135,.144);
      if(side===1)continue;
      plant(stem,cream,x,y+.52,depth,.064,1,.064);
      plant(lifebelt,0xff664b,x,y+1,depth,.371,.371,.371);
      for(let j=0;j<4;j++) {
        const angle=Math.PI*(.25+j*.5);
        plant(round,cream,x+.371*Math.cos(angle),y+1+.371*Math.sin(angle),depth,.131,.095,.127,angle);
      }
    }
  }
  const duck=group(scene);
  part(duck,egg,0xffce22,0,0,0,.37,.214,.23);
  part(duck,egg,0xffe132,.19,.22,0,.205);
  part(duck,bud,0xff7722,.39,.198,.024,.133,.069,.13);
  for(const side of [-1,1]) part(duck,bud,0x462241,.25,.284,.183*side,.034);
  part(duck,bud,0xffe661,-.1,.034,.185,.197,.125,.072);

  const places=landmarks(scene,shapes,art);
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
    const x=randomX(),z=trail(x)-rand()*3.3;
    return {x,y:terrain(x,z)+.32+rand()*2.13,z,phase:rand()*6.28};
  });
  shapes.batch(scene);
  function impact(target) {
    const spring=springs.get(target);
    if (spring) spring.age=0;
  }
  const daylight=new T.Color(0xfff5f4),twilight=new T.Color(0x281964);
  const morning=new T.Color(0xffc482),evening=new T.Color(0xd38aff);
  function animate(t,x,dt,night,still) {
    scene.visible=night<.95;
    dusk.value=night;
    dawn.value=T.MathUtils.smoothstep(-x,-millX-13,-millX);
    violet.value=T.MathUtils.smoothstep(x,bathX+4,ridgeX);
    key.intensity=2.52-1.78*night;
    rim.intensity=1.58+night*1.15;
    world.fog.color.copy(daylight).lerp(morning,dawn.value).lerp(evening,violet.value).lerp(twilight,night);
    if (!scene.visible) return;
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
    places.animate(t,dt,still);
    duck.position.set(pond+1.73*Math.cos(t*.41),water+.126+.04*Math.sin(t*3),-2.28+.5*Math.sin(t*.42));
    duck.rotation.y=Math.atan2(-.21*Math.cos(t*.42),-.7093*Math.sin(t*.41));
    flow(t,duck.position);
  }
  return {animate,impact,places,apples,homes};
}
