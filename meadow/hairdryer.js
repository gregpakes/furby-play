import * as T from 'three';
import { clamp } from './trail.js';

const purple=0x9443eb,ink=0x47268d,aqua=0x24e7de,cream=0xfff9de;

// A toy-like blower with a visible impeller. The nozzle points left, so
// raising the grip aims down and lowering it lifts the friend's fringe.
export function hairdryer(parent,kit) {
  const {group,assemble,round,egg,stem,ring,star}=kit;
  const root=group(parent);
  const tool=group(root,1.58,1.24,1.22);
  const fan=group(tool,.06,.02,.395);
  assemble(tool,add=>{
    add(egg,purple,.075,0,0,.53,.415,.387);
    add(stem,purple,-.477,0,0,.29,.6,.29,Math.PI/2);
    add(stem,aqua,-.729,0,0,.237,.145,.237,Math.PI/2);
    add(stem,ink,-.811,0,0,.196,.044,.196,Math.PI/2);
    add(round,cream,-.382,.151,.183,.211,.03,.035,.13);
    add(round,purple,.144,-.517,0,.155,.527,.152,.23);
    add(round,ink,.228,-.933,0,.143,.114,.143);
    add(round,0xffbd22,.008,-.531,.1,.062,.116,.072,.23);
    add(round,aqua,.06,.02,.327,.349,.349,.063);
    add(round,ink,.06,.02,.361,.284,.284,.035);
    add(ring,cream,.06,.02,.38,.32);
  });
  assemble(fan,add=>{
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      add(round,aqua,.156*Math.cos(a),.156*Math.sin(a),0,.1,.044,.018,a+.73);
    }
    add(star,0xffc02e,0,0,.027,.118);
  });
  const wind=group(tool,-.82,0,0);
  // Tapering lanes of air and droplets swept off the opposite side.
  const gust=Array.from({length:3},(_,i)=>{
    const curve=new T.CatmullRomCurve3(Array.from({length:10},(_,j)=>{
      const t=j/9;
      return new T.Vector3(-t*.93,(i-1)*(.085+t*.15)+.038*Math.sin(7*t+i),0);
    }));
    return kit.part(wind,new T.TubeGeometry(curve,18,.018,6),i===1?0xa6ffff:0xffffff,0,0,0,1);
  });
  const drops=group(root);
  root.name='hairdryer';
  const spray=Array.from({length:12},(_,i)=>kit.part(drops,round,i%2?0x62e5ff:0xffffff,0,0,0,.068,.033,.033));
  function update(seat,phase,t,quiet,drag) {
    const ready=phase==='dry',done=phase==='clean';
    const amount=done && !quiet?clamp((1.48-t)*5,0,1):0;
    const lift=ready && !quiet && !drag?clamp(t/.32,0,1):1;
    const enter=1-(1-lift)**3;
    const power=ready && drag?1:amount;
    tool.visible=ready || amount>0;
    wind.visible=power>0;
    drops.visible=power>0 && !quiet;
    const aim=ready && drag?clamp(drag.dy,-.54,1.12):.29+.34*Math.sin(7*t);
    tool.position.x=ready?clamp(1.58+(drag?.dx||0),1.03,1.87):1.57+.13*Math.cos(9*t);
    tool.position.y=1.24+(ready && !drag?-.43*(1-enter):aim);
    tool.rotation.z=ready && !drag?-.19:(aim-.25)*.61;
    tool.scale.setScalar(ready?enter:amount);
    fan.rotation.z=power?t*25:0;
    gust.forEach((line,i)=>{
      const f=(t*3+i/3)%1;
      line.position.x=-.57*f;
      line.scale.x=.63-.4*f;
      line.scale.y=1+.37*f;
    });
    if(drops.visible)spray.forEach((drop,i)=>{
      const f=(t*1.8+i*.265)%1;
      drop.position.set(-.8-1.98*f,1.21+(i%4)*.27+f*(.55*Math.sin(i*2)-.39),.52);
      drop.scale.setScalar(.089*(1-f));
      drop.scale.x*=1.59;
      drop.rotation.z=.4*Math.cos(i*2);
    });
    // Dig in, lean away from the jet, then spring back and puff up.
    const blast=quiet?0:power*(.82+.18*Math.sin(27*t));
    const pop=done && !quiet?Math.sin(Math.PI*clamp((t-1.36)/.48,0,1)):0;
    seat.blink=Math.max(seat.blink,.71*blast);
    seat.wind=blast;
    seat.puff=pop;
    seat.x-=.37*blast;
    seat.roll+=.41*blast-.16*pop;
    seat.squash+=.13*blast-.075*pop;
    seat.y+=.31*pop;
    if(blast)seat.delighted=0;
  }
  return {tool,update,set visible(value){root.visible=value;}};
}
