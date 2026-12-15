import {starShower} from './star-shower.js';
import * as T from 'three';
import { pond, water, dock } from './lake.js';

// The rod stays on the jetty between casts. The line follows the float,
// then lifts the fish through the same patch of water during a catch.
export function fishingSpot(scene,kit,levels){
  const {group,part,round,stem,ring,cone,bud}=kit;
  const spot=group(scene),pole=group(spot);
  const x=pond+1.94,z=dock.z-dock.half+.24;
  const castZ=dock.z-dock.half-2.25;
  const grip=new T.Vector3(x,dock.y+.44,z);
  const tip=grip.clone().add(new T.Vector3(-1.77,2.94,-.36));
  const axis=tip.clone().sub(grip);
  const shaft=part(pole,stem,0xad5727,0,0,0,.085,axis.length(),.085);
  shaft.position.lerpVectors(grip,tip,.5);
  shaft.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  const reel=part(pole,round,0x3d2778,x,grip.y,z,.31,.31,.18);
  part(pole,ring,0xffca19,x,grip.y,z+.26,.21,.21,.21);
  part(pole,bud,0xffefac,x+.11,grip.y,z+.3,.08);
  part(pole,bud,0xffdb55,tip.x,tip.y,tip.z,.1);
  const line=new T.Line(new T.BufferGeometry().setFromPoints([tip,tip]),
    new T.LineBasicMaterial({color:0x402051}));
  line.frustumCulled=false;
  spot.add(line);

  const bob=group(spot);
  const cap=part(bob,round,0xff324e,0,0,0,.36,.47,.36);
  part(bob,round,0xffffff,0,-.06,0,.372,.16,.372);
  part(bob,stem,0xffdf3f,0,.54,0,.055,.43,.055);
  part(bob,bud,0xff4555,0,.8,0,.12);
  const ripple=part(spot,ring,0xfffdbb,0,water+.04,0,1);
  ripple.rotation.x=-Math.PI/2;
  const target=group(spot,pond-.94,water+1.63,castZ);
  const rim=part(target,new T.TorusGeometry(1.09,.104,10,48),0xffbf14,0,0,0,1);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    part(target,bud,0xffffde,1.09*Math.cos(a),1.09*Math.sin(a),.063,.079);
  }

  const stars=starShower(spot,kit);
  const hooked=new T.Vector3();
  let facing;
  const fish=group(spot);
  const body=part(fish,round,0xff762f,0,0,0,.74,.46,.38);
  part(fish,round,0xffed94,0,-.19,.02,.61,.28,.36);
  const tail=part(fish,cone,0xfc426a,-.83,0,0,.46,.65,.24);
  tail.rotation.z=-Math.PI/2;
  part(fish,round,0xff496c,-.14,.35,0,.29,.24,.11);
  for(const s of [-1,1]){
    part(fish,round,0xff9e16,-.18,0,s*.36,.26,.15,.09).rotation.z=.4;
    part(fish,round,0xffffff,.38,.1,s*.295,.17);
    part(fish,bud,0x332044,.43,.12,s*.43,.098);
    part(fish,bud,0xffffff,.46,.16,s*.51,.036);
  }
  const colors=[0xad5727,0x00a9c7,0xffbe08];
  let phase='',age=0,duration,side,returning;
  function set(next,ms,direction,passes){
    if(next==='caught' || next==='won'){
      hooked.copy(fish.position);
      facing=fish.rotation.y;
    }
    phase=next;
    age=0;
    duration=ms/1000;
    side=direction;
    returning=passes>0;
    const level=levels.fishing;
    spot.visible=level>0;
    shaft.material=kit.material(colors[level-1] || colors[0]);
    reel.scale.set(.24+level*.06,.24+level*.06,.19);
    body.material=kit.material([0xff7522,0x1cdbd0,0xffbb13][level-1] || colors[0]);
    cap.material=kit.material(phase==='bite'?0x3bfb58:0xff324e);
    target.visible=phase==='swim' || phase==='land';
    rim.material=kit.material(phase==='land'?0x28f173:0xffbf14);
    fish.visible=target.visible || phase==='caught' || phase==='won';
    bob.visible=!fish.visible;
  }
  function frame(dt,quiet){
    if(!spot.visible)return;
    age+=dt;
    const t=quiet?0:age, bite=phase==='bite';
    const cx=pond-.94,cz=castZ;
    const win=phase==='won';
    const lift=quiet?1:Math.min(1,t/(win?.95:.6));
    stars(win && !quiet?t:0,cx+.9,water+1.26,cz+.2);
    const cast=phase==='waiting' && !quiet?Math.min(1,t/.64):1;
    const surface=water+(bite?.05:.33)+Math.sin(t*(bite?16:3))*.08;
    bob.position.set(tip.x+(cx-tip.x)*cast,
      tip.y-1+(surface-tip.y+1)*cast+5*cast*(1-cast),tip.z+(cz-tip.z)*cast);
    bob.rotation.z=bite?-.38+.2*Math.sin(t*11):.09*Math.cos(t*2);
    ripple.position.set(cx,water+.05,cz);
    ripple.visible=cast===1 && !target.visible;
    ripple.scale.setScalar(bite?1.21+.24*Math.sin(t*10):.58);
    if(target.visible){
      const progress=quiet?(phase==='land'?.5:0):Math.min(age/duration,1);
      const run=returning?Math.sin(progress*Math.PI):1-progress;
      const offset=phase==='land'?.68*(1-2*progress):.68+1.63*(quiet?1:run);
      fish.position.copy(target.position);
      fish.position.x+=side*offset;
      fish.position.z+=.5;
      fish.rotation.y=side*(returning && phase==='swim' && progress<.5?-1:1)>0?Math.PI:0;
      fish.rotation.z=.13*Math.sin(t*9);
      fish.scale.setScalar(.85);
    } else if(fish.visible){
      // Lift from the actual hook point, then let the prize bob on the line.
      const ease=lift*(2-lift);
      fish.position.set(T.MathUtils.lerp(hooked.x,cx+.67,ease),
        T.MathUtils.lerp(hooked.y,water+2.16+.13*Math.sin(t*3),ease)
          +(win?1.46:.78)*Math.sin(lift*Math.PI),
        T.MathUtils.lerp(hooked.z,cz,ease));
      fish.rotation.set(0,facing*(1-ease),ease*(1.02+.15*Math.sin(t*12)));
      fish.scale.setScalar(.85+ease*(.08+.13*levels.fishing));
    }
    const end=fish.visible?fish.position:bob.position;
    const points=line.geometry.attributes.position;
    points.setXYZ(1,end.x,end.y+(fish.visible?.6:.51),end.z);
    points.needsUpdate=true;
  }
  function hit(ray){
    if(!spot.visible)return false;
    if(ray.intersectObject(pole).length)return true;
    if(target.visible && ray.ray.distanceToPoint(target.position)<1.65)return true;
    return ray.ray.distanceToPoint((fish.visible?fish:bob).position)<(phase?1.55:1.08);
  }
  set('');
  return {set,frame,hit,near(ray){
    return spot.visible && (ray.ray.distanceSqToSegment(grip,tip)<.9 || hit(ray));
  }};
}
