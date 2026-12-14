import * as T from 'three';
import { cannonX as x, clamp, terrain, trail } from './trail.js';
import { glint } from './shapes.js';
import { snackModels, snackEffects } from './snack-art.js';

// The counter, barrel and treats share the same space and camera on the trail
// and in close-up. The pet's serving spot is a pose, like a cinema seat.
export function foodCannon(scene,kit,served,leverPosition) {
  const {group,assemble,round,stem,bud,star,ring,leaf}=kit;
  const z=trail(x)-4.45, y=terrain(x,z);
  const root=group(scene,x,y,z);
  const teal=0x12bfcc,berry=0xd7356b,gold=0xffb622,cream=0xfff4ba,ink=0x3b286e;
  const pivot=group(root,0,2.52,0),scoop=group(pivot);
  const centre=new T.Vector3(x,y+2.8,z);
  const target=new T.Sphere(centre,2.49);
  assemble(root,add=>{
    add(round,0x61c53d,0,-.44,0,4.94,1.02,3.59);
    add(round,0xaadf37,0,-.21,0,4.66,.91,3.35);
    add(stem,berry,0,.33,0,3.78,.83,2.64);
    add(stem,gold,0,.68,0,3.38,.31,2.32);
    add(round,cream,0,.79,0,2.99,.16,1.99);
    add(round,ink,0,1.11,0,2,.42,1.31);
    add(round,teal,0,1.28,0,1.91,.36,1.27);
    for(const side of [-1,1]) {
      add(stem,0x663793,side*1.22,1.93,0,.43,1.63,.74,.14*side);
      add(round,gold,side*1.14,2.52,0,.56,.568,.53);
      add(round,berry,side*1.14,2.52,.34,.317,.32,.28);
      for(let j=0;j<5;j++) {
        const dx=side*(3.1+.39*j);
        add(leaf,j%2?0x149c77:0x6ed225,dx,.64,-.8,.44,.92+.31*Math.cos(j*5),.39,-side*j*.21);
        add(bud,j%2?0xff6d97:0xffad30,dx,.93+.38*Math.sin(j),-.48,.234);
      }
    }
    for(let j=-5;j<=5;j++) {
      const a=j*.26;
      add(bud,cream,3.24*Math.sin(a),.468,2.26*Math.cos(a),.102);
    }
  });
  assemble(scoop,add=>{
    add(round,ink,0,-.34,0,1.21,1.35,1.21);
    add(stem,0x504397,0,.52,0,1.41,2.54,1.41);
    add(stem,gold,0,-.39,0,1.43,.15,1.43);
    for(const s of [-1,1]){
      add(round,gold,s*.61,1.11,.96,.76,.28,.26,s*.29);
      add(round,0xff465f,s*.61,1.29,.96,.75,.26,.275,s*.29);
      for(let j=0;j<3;j++)add(round,gold,s*(1.17+.18*j),.52+j*.25,-.18,.51,.15,.4,s*.43);
    }
    add(round,berry,0,1.74,0,1.58,.45,1.58);
    add(round,gold,0,1.93,0,1.59,.337,1.59);
    add(round,ink,0,2.064,0,1.264,.29,1.264);
    add(round,0x1d1244,0,2.145,0,1.03,.237,1.03);
    add(ring,cream,0,2.197,0,1.27,1.27,1.1,0,0,Math.PI/2);
    add(round,teal,0,.37,1.33,.246,1.27,.16);
    add(round,0x201846,0,.37,1.39,.198,1.24,.16);
    for(const s of [-1,1])add(round,ink,s*.185,.37,1.4,.056,1.19,.093);
  });
  // The slider lives on the same rotating model players see from the path.
  const stemTop=1.34, range=1.87;
  const grip=group(scoop,0,stemTop,1.69),spring=group(scoop,0,stemTop-range,1.54);
  assemble(grip,add=>{
    add(round,ink,0,0,0,.51,.5,.21);
    add(round,cream,0,.026,.061,.492,.49,.22);
    add(round,gold,0,.026,.111,.45,.443,.25);
    add(round,0xf02b45,0,.026,.181,.393,.38,.3);
    add(round,0xff6b49,-.035,.093,.26,.334,.299,.22);
    add(round,0xfffada,-.132,.216,.441,.105,.063,.042,.53);
    add(star,0xffcd41,0,-.038,.472,.168,.168,.112);
  });
  assemble(spring,add=>{
    for(let i=0;i<12;i++)add(round,gold,0,.065+i*.153,0,.149,.046,.069,-.27);
  });
  const treats=snackModels(scoop,kit);
  const effects=snackEffects(root,kit,treats.melon);
  const sparks=new T.InstancedMesh(glint(),new T.MeshBasicMaterial({color:0xffed75}),26);
  sparks.visible=sparks.frustumCulled=false;
  root.add(sparks);
  const starPose=new T.Object3D(),pos=new T.Vector3(),orientation=new T.Quaternion();
  const seat={action:'idle',x:x-2.08,d:z+1.28-trail(x-2.08),hop:0,roll:0,look:0,blink:0,squash:0,
    seated:true,seatHeight:y+.932,size:1,delighted:0,time:0,yaw:.47};
  const axis=new T.Vector3(1,0,0),knob=new T.Vector3(),end=new T.Vector3();
  let amount=0,phase='',item,age=0,taste,step,drag=0,reach=0,tilt=0,close=0;
  function set(next,food,joy,action) {
    phase=next;
    item=food;
    taste=joy;
    step=action;
    age=0;
    drag=reach=0;
    sparks.visible=false;
  }
  function update(camera,dt,quiet,inside) {
    const open=!!phase;
    amount=quiet?Number(open):clamp(amount+(open?1:-1)*dt*1.53,0,1);
    root.visible=!inside && (amount>0 || Math.abs(camera.position.x-x)<camera.position.z*camera.aspect*.42+9);
    if(!root.visible)return false;
    const k=ease(amount);
    age=quiet?10:age+dt;
    const flight=phase==='flight',loaded=phase==='loaded';
    const t=flight?Math.min(1,age/1.35):0;
    // Let the snack fall in before looking up the long spring. The camera
    // then follows the launch, landing on the friend as they take a bite.
    const lever=loaded?clamp((age-.35)/.54,0,1):flight?1-clamp((t-.44)/.56,0,1):0;
    const eating=['ask','wipe','done','full'].includes(phase);
    const reaction=eating?1:flight?clamp((t-.44)/.56,0,1):0;
    const approach=(v,to,speed)=>quiet?to:v+clamp(to-v,-dt*speed,dt*speed);
    tilt=approach(tilt,lever,2.48);
    close=approach(close,reaction,2.08);
    const a=ease(tilt),b=ease(close);
    reach=loaded?approach(reach,drag,8):flight?Math.max(0,1-t*7):0;
    grip.position.y=stemTop-reach*range;
    spring.scale.y=Math.max(.018,1-reach);
    pivot.rotation.x=.13*(1-k)+1.222*k*(1-a-b*.9);
    grip.visible=spring.visible=pivot.rotation.x<.94;
    scoop.position.y=-.32*Math.sin(Math.PI*Math.min(1,t*4));
    for(const [id,treat] of Object.entries(treats)){
      treat.visible=id===item && (loaded || flight);
      if(!treat.visible)continue;
      const drop=quiet?.25:Math.min(.42,age);
      treat.position.y=loaded?(quiet?1.36:3.23-1.68*(drop/.42)**2):1.55+Math.max(0,t-.065)*14;
      treat.rotation.x=-pivot.rotation.x;
      treat.rotation.z=loaded?.18*Math.cos(age*11):t*10;
      treat.scale.setScalar(loaded?1-.74*(drop/.42)**3:Math.min(1,.2+t*8));
    }
    effects(item,phase,age,quiet);
    if(!k)return false;
    const wide=Math.max(1,.96/camera.aspect),near=Math.max(1,.72/camera.aspect);
    const arc=Math.sin(t*Math.PI)**4;
    const distance=(1-a-b)*10.64*wide+a*(1.6+6*near)+b*(1.28+5.71*near);
    const pitch=(1-a-b)*-.05+a*Math.atan2(2.09,6*near)-b*.099+arc*.225;
    pos.set(x-2.08*b,y+3.59*(1-a-b)+a*.94+b*(1.82+.57*near),z+distance);
    camera.position.lerp(pos,k);
    orientation.setFromAxisAngle(axis,pitch);
    camera.quaternion.slerp(orientation,k);
    camera.updateMatrixWorld();
    if(loaded && a>.98 && k>.98) {
      grip.getWorldPosition(knob);
      end.copy(knob);
      end.y-=range*(1-reach);
      // Project the travel as well as the grip to keep drag sensitivity
      // consistent on both phone orientations and when the view resizes.
      knob.project(camera);
      end.project(camera);
      leverPosition((1-knob.y)/2,Math.abs(end.y-knob.y)/2,reach);
    }
    const pop=quiet?0:clamp((t-.09)*2,0,1);
    sparks.visible=pop>0 && pop<1;
    if(sparks.visible) {
      for(let i=0;i<sparks.count;i++) {
        const angle=i*2.4,r=(1+i%5*.52)*pop;
        starPose.position.set(Math.cos(angle)*r,4.52+pop*3.3+r*Math.sin(angle),1.42+.27*i%2);
        starPose.scale.setScalar(.17*Math.sin(Math.PI*pop));
        starPose.updateMatrix();
        sparks.setMatrixAt(i,starPose.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
    seat.time=quiet?0:seat.time+dt;
    const motion=quiet?0:1,win=phase==='done',spicy=item==='chilli',cold=item==='iceCream';
    const recoil=motion*(win?Math.sin(Math.PI*Math.min(1,age/.72)):0);
    const squirm=motion*Number(phase==='ask'||phase==='wipe');
    const shiver=squirm*(cold?.083*Math.sin(age*31):.093*Math.sin(age*5));
    const touch=phase==='ask'?drag:0;
    seat.roll=shiver-recoil*(spicy?.33:.15)-touch*(step==='shake'?.4:.14);
    seat.squash=.055*squirm*Math.sin(age*10)+.14*motion*Math.max(0,Math.cos(age*12))*Number(win)*Math.max(0,1-age);
    seat.y=seat.seatHeight+.29*recoil+.036*squirm*Math.sin(age*7);
    seat.size=1-a;
    seat.showTail=step==='tail';
    seat.stretch=seat.showTail?touch:0;
    if(step==='tummy')seat.squash+=.09*Math.abs(touch);
    seat.yaw=(1-b)*(loaded && taste===0?-.68:.57)+b*(seat.showTail?1.1:win && taste===0?-.45:.08);
    seat.blink=motion*(cold && phase==='wipe'?.54:Math.max(0,Math.cos(4*seat.time))**32);
    seat.delighted=win && taste!==0?1:0;
    seat.look=win?1:0;
    seat.action=eating && !win?'eating':'idle';
    seat.offer=(loaded && taste!==0 || flight || step==='mouth')?{look:step==='mouth'?0:.68}:null;
    if(flight && t===1)served();
    return k>.46;
  }
  return {set,update,seat,drag(value){drag=value;},hit:ray=>ray.intersectsSphere(target),
    get busy(){return !!phase || amount>0;},
    get moving(){return phase==='flight' || amount!==Number(!!phase);}};
}

function ease(t){return t*t*(3-2*t);}
