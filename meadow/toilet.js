import * as T from 'three';
import { seatPose } from './friend.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toiletX as x, toiletBase as y, toiletZ as z, terrain, trail, clamp } from './trail.js';

const cream=0xfff9ef, pink=0xff5587, gold=0xffba23;
const flavours={
  snack:[0xff9b3e,0xc354f3],iceCream:[0x65dcff,0x557bda],chilli:[0xff7041,0xffcc18],
  melon:[0x94db41,0xff6176],fizz:[0x986ad8,0x69efff],beans:[0xd89061,0xffa443],
  soup:[0xffc146,0xfff4c1],juice:[0xff728f,0x49d092]
};

// Each meal brings up a little floating prize. The face tilts towards
// the overhead camera, while the ripples stay flat against the water.
function surprise(root,kit) {
  const {group,part,assemble,round,bud,star}=kit;
  const face=group(root);
  const body=part(face,kit.egg,0xffbc35,0,0,0,1.31,1.07,1.16,true);
  const crest=part(face,star,0x82edff,0,1,.25,.52,.52,.33,true);
  // Colour changes belong to this face alone, not the shared palette.
  body.material=body.material.clone();
  crest.material=crest.material.clone();
  assemble(face,add=>{
    for(const s of [-1,1]) {
      add(round,cream,.45*s,.12,1,.36,.399,.178);
      add(round,0x292056,.45*s,.13,1.115,.248,.301,.113);
      add(round,0xffffff,.45*s-.068,.235,1.224,.092);
      add(bud,pink,.79*s,-.24,.896,.191,.105,.061);
      add(round,cream,s*1.22,.04,0,.32,.51,.35,-s*.78);
    }
    add(round,0x702854,0,-.337,1.067,.238,.208,.109);
    add(round,0xff85a8,0,-.411,1.151,.157,.071,.039);
  });
  return {face,paint(food){
    const [base,top]=flavours[food]??flavours.snack;
    body.material.color.setHex(base);
    crest.material.color.setHex(top);
  }};
}

export function toilet(scene,kit,settled) {
  const {part,group,assemble,round,stem,star}=kit;
  const root=group(scene,x,y,z);
  const porcelain=new T.LatheGeometry([
    [.02,0],[2.08,0],[2.26,.11],[2.3,.33],[2.14,.54],[2.03,.61],[1.97,.85],
    [2.08,1.15],[2.55,1.55],[3.18,2.04],[3.64,2.67],[3.9,3.34],
    [4,3.98],[4,4.35],[3.92,4.5],[3.8,4.58],[3.4,4.58],[3.26,4.43],
    [3.22,3.97],[3.13,3.46],[2.91,3.06],[2.31,2.48],[1.46,2.04],[.86,1.42],[0,1.37]
  ].map(([r,h])=>new T.Vector2(r,h)),56);
  part(root,porcelain,0xfff7ef,0,0,0,1,1,1.045,true);
  const tank=new RoundedBoxGeometry(6.44,6.51,2.64,4,.69);
  const tankTop=new RoundedBoxGeometry(6.87,.79,2.89,4,.38);
  part(root,tank,cream,0,5.42,-4.89,1);
  part(root,tankTop,0xfffaff,0,8.47,-4.89,1);
  part(root,tankTop,0x34cec5,0,8.12,-4.89,1);
  part(root,new T.TorusGeometry(3.69,.456,12,64),pink,0,4.73,0,1,1.045,.67,true).rotation.x=Math.PI/2;
  part(root,new T.TorusGeometry(3.96,.086,6,56),0x60dbd4,0,4.09,0,1,1.045,1).rotation.x=Math.PI/2;
  const lid=group(root,0,5.14,-3.81);
  assemble(lid,add=>{
    add(round,0xef386d,0,.045,3.81,4.15,.428,4.33);
    add(round,0xff80a6,0,.208,3.81,4.05,.41,4.22);
    add(star,0xffdf7b,0,.63,3.81,1.21,1.21,.62,0,0,-Math.PI/2);
    add(star,0xffc246,0,-.398,3.81,1.25,1.25,.53,0,0,Math.PI/2);
  });
  assemble(root,add=>{
    add(round,0xfeae97,0,-.17,.03,6.6,.37,6.69);
    add(round,0xffe69a,0,.035,0,3,.32,3.12);
    add(round,0x19b7ce,0,6.96,-3.61,1.03,.975,.222);
    add(star,gold,0,6.98,-3.37,.664,.664,.572);
    for(const side of [-1,1]) {
      add(round,0xffcc55,side*1.71,5.06,-3.49,.55,.314,.375);
      add(round,0x33c9c4,side*2.68,8.2,-3.73,.218);
      const tx=side*7.81,ground=terrain(x+tx,z-4)-y;
      add(stem,0x935032,tx,ground+.53,-4,.48,3.7,.48,-side*.08);
      for(let j=0;j<3;j++){
        const r=2.31-.46*j;
        add(kit.leaf,[0xb9499c,0xee619c,0xff91b2][j],tx,ground+2.96+1.14*j,-4,r,2.14,r);
        for(let i=0;i<5;i++){
          const a=i*1.24+j*.73;
          add(round,gold,tx+r*Math.cos(a),ground+2.78+1.14*j,-4+r*Math.sin(a),.186);
        }
      }
      for(let i=0;i<7;i++) {
        const bx=side*(5.8+.61*i),bz=-.56-i*.67;
        add(round,i%2?0x37bf94:0x86d637,bx,terrain(x+bx,z+bz)-y+.11,bz,1,1+.41*Math.sin(i),1);
      }
    }
  });
  // Curved bands wind towards the drain when the player flushes.
  const pool=new T.Mesh(new T.CircleGeometry(3.27,56),new T.ShaderMaterial({
    uniforms:{time:{value:0},whirl:{value:0}},
    vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p; uniform float time,whirl;
      void main(){
        float r=length(p),a=atan(p.y,p.x);
        float ripple=sin(36.*r+.53*sin(5.*a+time*1.9)-time*2.);
        float curl=cos(4.*a-18.*r+time*1.37+whirl*28.);
        float glint=pow(.5+.5*curl,6.)*(.14+.63*sin(whirl*3.14159));
        vec3 c=mix(vec3(.09,.52,.87),vec3(.49,.95,1.),smoothstep(.04,.95,r));
        gl_FragColor=vec4(c+glint+.037*ripple+.25*smoothstep(.88,1.,r),1.);
      }`
  }));
  root.add(pool);
  pool.rotation.x=-Math.PI/2;
  pool.scale.y=1.045;
  pool.position.y=3.34;
  const prize=surprise(root,kit);
  const bubbles=new T.InstancedMesh(kit.round,new T.MeshPhongMaterial({color:0xe0ffff,shininess:60}),33);
  bubbles.frustumCulled=false;
  root.add(bubbles);
  const ball=new T.Object3D(),destination=new T.Vector3(),aim=new T.Vector3();
  const target=new T.Sphere(new T.Vector3(x,y+4.6,z),4.66);
  let active=false,amount=0,phase='',age=0,time=0;
  // Face the overhead camera from the near rim, clear of the prize.
  const seat={seated:true,size:1.2,seatHeight:y+5.03,
    x:x-3.3,d:z+1.72-trail(x-3.3),y:y+5.02,yaw:.09,pitch:-.91,
    action:'idle',hop:0,roll:0,blink:0,squash:0,look:1};
  function perch(p) {
    seat.time=time;
    seat.delighted=phase==='clean'?1:0;
    return seatPose(p,seat,amount*amount*(3-2*amount),1.73);
  }
  function set(next,meal) {
    active=!!next;
    phase=next;
    age=0;
    if(meal)prize.paint(meal);
  }
  function update(camera,dt,quiet,inside) {
    amount=quiet?Number(active):clamp(amount+(active?1:-1)*dt*1.13,0,1);
    root.visible=!inside && (amount>0 || Math.abs(camera.position.x-x)<(camera.position.z-z)*.39*camera.aspect+13);
    if(!root.visible)return;
    const k=amount*amount*(3-2*amount);
    const swing=clamp(k*1.6,0,1);
    lid.rotation.x=-1.47*swing;
    lid.position.z=-3.81+1.08*swing;
    prize.face.visible=bubbles.visible=pool.visible=false;
    if(!k)return;
    time+=quiet?0:dt;
    age=quiet?2:age+dt;
    const flushing=phase==='swirl',revealing=phase==='reveal';
    const t=flushing?clamp(age/1.27,0,1):0;
    const pop=revealing?clamp(age/.68,0,1):1;
    const visible=flushing || revealing || phase==='prize';
    const arc=Math.sin(Math.PI*t);
    const tilt=1.17+.158*arc;
    const reach=18.7*Math.max(1,.97/camera.aspect);
    // Sweep over the rim rather than moving through the porcelain.
    // Track a point near the bowl throughout the sweep. Blending the
    // two camera angles directly would look down at the path mid-hop.
    camera.getWorldDirection(aim);
    aim.multiplyScalar((z-camera.position.z)/aim.z).add(camera.position);
    aim.lerp(destination.set(x-1.71*arc,y+3.74,z),k);
    destination.y+=Math.sin(tilt)*reach;
    destination.z+=Math.cos(tilt)*reach;
    camera.position.lerp(destination,k);
    camera.position.z+=Math.sin(Math.PI*k)*6;
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    pool.visible=true;
    pool.material.uniforms.time.value=time;
    pool.material.uniforms.whirl.value=t;
    const face=prize.face;
    face.visible=visible;
    if(visible) {
      face.scale.setScalar((1-t)*(pop+.27*Math.sin(pop*Math.PI)));
      face.position.set(.14*Math.cos(time*2),3.58+pop*.87+.13*Math.sin(3*time)+1.06*Math.sin(pop*Math.PI)-1.08*t,.21);
      face.rotation.set(-1.1,0,.15*Math.sin(time*2)-t*t*14);
    }
    bubbles.visible=true;
    const foam=Math.sin(Math.PI*(flushing?t:pop));
    for(let i=0;i<bubbles.count;i++) {
      const a=i*2.39+time*.46+t*14, r=(1.76+.94*Math.sin(i*1.8))*(1-t);
      const wave=.5+.5*Math.sin(time*3+i*1.7);
      ball.position.set(r*Math.sin(a),3.42+wave*(.24+1.8*foam),r*Math.cos(a));
      ball.scale.setScalar((.07+.12*wave+.23*foam)*(1-t));
      ball.updateMatrix();
      bubbles.setMatrixAt(i,ball.matrix);
    }
    bubbles.instanceMatrix.needsUpdate=true;
    if(revealing && pop===1 || flushing && t===1) {
      phase=flushing?'clean':'prize';
      settled(phase);
    }
  }
  return {set,update,perch,hit:ray=>ray.intersectsSphere(target),get busy(){return active || amount>0;},
    get moving(){return amount!==Number(active) || phase==='swirl' || phase==='reveal';}};
}
