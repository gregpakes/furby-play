import * as T from 'three';
import { clamp, trail } from './trail.js';

// Move the lens to the chosen friend. Keep every trail position and goal
// intact so a visit can end where it began, even in the middle of a walk.
export function closeUp() {
  const pose={},eye=new T.Vector3(),rotation=new T.Quaternion();
  const across=new T.Vector3(1,0,0);
  let target,rect,zoom=0,move,age=0,clock=0;
  function update(camera,p,dt,quiet,w,h) {
    zoom=quiet?Number(!!target):clamp(zoom+(target?1:-1)*dt*2.6,0,1);
    if(!zoom)return;
    const k=zoom*zoom*(3-2*zoom);
    if(target && !rect)rect=target.getBoundingClientRect();
    const span=2.54*h/Math.max(1,rect.height);
    const distance=span/(2*Math.tan(camera.fov*Math.PI/360));
    const dx=(w/2-rect.x-rect.width/2)*span/h;
    const dy=(rect.y+rect.height/2-h/2)*span/h;
    // When the card pushes the touch target to the top of a phone, tilt
    // the lens down to keep the camera above the foreground hills.
    rotation.setFromAxisAngle(across,Math.min(0,Math.atan2(dy,distance))-.12);
    eye.set(dx,dy,distance).applyQuaternion(rotation);
    eye.x+=p.x;
    eye.y+=p.y+.95;
    eye.z+=trail(p.x)+p.d;
    camera.position.lerp(eye,k);
    camera.quaternion.slerp(rotation,k);
    camera.updateMatrixWorld();

    if(!quiet){clock+=dt;age+=dt;}
    Object.assign(pose,p,{action:'idle',time:p.time+clock,yaw:p.yaw*(1-k),roll:p.roll*(1-k),
      hop:0,squash:0,delighted:0,look:1,blink:0});
    if(!move || quiet)return;
    const duration={tap:.55,stroke:1.2,tickle:1,cuddle:1.35,feed:1,nap:2.1}[move];
    const t=clamp(age/duration,0,1);
    const pulse=Math.sin(t*Math.PI);
    if(move==='tickle'){
      pose.roll=.19*pulse*Math.sin(29*t);
      pose.y+=pulse*.18*Math.abs(Math.sin(13*t));
      pose.squash=.09*pulse*Math.cos(26*t);
      pose.delighted=pulse>.09?1:0;
    } else if(move==='stroke' || move==='cuddle'){
      pose.roll=(move==='stroke'?.19:-.09)*pulse;
      pose.squash=(move==='stroke'?.05:.15)*pulse;
      pose.delighted=pulse>.28?1:0;
    } else if(move==='feed'){
      pose.action='eating';
      pose.squash=.06*pulse*Math.sin(19*t);
    } else if(move==='nap'){
      pose.blink=Math.min(1,pulse*3);
      pose.roll=-.18*pulse;
      pose.squash=.14*pulse;
    } else {
      pose.roll=.14*pulse;
      pose.y+=.18*pulse;
    }
    if(t===1)move=null;
  }
  return {update,pose,
    get busy(){return !!target || zoom>0;},
    get visible(){return zoom>0;},
    inspect(button,quiet){
      target=button;
      if(!button && quiet)zoom=0;
      if(button){rect=button.getBoundingClientRect();clock=0;}
      move=null;
    },
    resize(){if(target)rect=null;},
    react(kind){move=kind;age=0;}
  };
}
