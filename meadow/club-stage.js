import * as T from 'three';
import {starShower} from './star-shower.js';
import {clubSites,trail,level,pond,clamp} from './trail.js';

// The player is the same articulated Meadow actor. Put the course at the
// club, above the hills or below the pond, without changing the lens.
export function clubStage(scene,kit){
  const root=kit.group(scene);
  root.visible=false;
  const courses={};
  const stars=starShower(root,kit);
  let player,course;
  function start(id,actor){
    player=actor;
    course=courses[id]??=({flying:skyCourse,diving:reef,dance:stage})[id](root,kit);
    player.visible=true;
    root.visible=course.model.visible=true;
    root.add(player.model);
  }
  function stop(){
    scene.add(player.model);
    root.visible=course.model.visible=false;
    player=null;
  }
  function draw(camera,depth,s,quiet){
    const span=2*depth*Math.tan(camera.fov*Math.PI/360);
    const scale=span*Math.min(1/8.65,camera.aspect/10.4);
    const x=s.id==='diving'?pond:clubSites[s.id];
    const travel=s.id==='flying' && !quiet?s.time*1.7:0;
    root.scale.setScalar(scale);
    const dance=s.id==='dance';
    root.position.set(x+travel,s.id==='flying'?12:s.id==='diving'?-26:level(x)+scale*2.1+1.56,
      s.id==='diving'?0:trail(x)+(dance?5.25:2.8));
    root.rotation.x=dance?-.19:0;
    camera.position.copy(root.position);
    camera.rotation.copy(root.rotation);
    camera.translateZ(depth);
    camera.updateMatrixWorld();
    scene.fog.near=depth+4;
    scene.fog.far=depth+50;
    const age=s.ending?.time ?? 0;
    const time=quiet?0:s.time+age;
    // Ease from the last playable pose into a looping idle pose.
    const settle=s.ending?(quiet?1:T.MathUtils.smoothstep(age,0,1.12)):0;
    const pose=course.frame(s,quiet,time,settle);
    stars(s.ending?.won && !quiet?age:0,0,-.64,.14);
    player.pose({time,x:s.x,d:-trail(pose.x??s.x),y:s.y,action:'idle',yaw:0,roll:0,
      hop:0,squash:0,blink:Math.max(0,1-Math.abs(time%3.4-3)*12),
      delighted:s.ending?Number(s.ending.won):Number(s.hit && s.time<s.until),
      seated:true,seatHeight:-1.74,size:.68,look:1,...pose},quiet,0,false);
  }
  return {start,stop,draw,get active(){return !!player;},
    point(q,w,h){
      const pixels=Math.min(h/8.65,w/10.4);
      return [(q.x-w/2)/pixels,(h/2-q.y)/pixels];
    }};
}

export function flightWings(model,{group,part,leaf}){
  const wings=group(model);
  for(const side of [-1,1]){
    for(let n=0;n<3;n++){
      const feather=part(wings,leaf,[0x23bbde,0x8be9ff,0xfff2cd][n],
        side*(.5+n*.12),.1+n*.12,0,.16,.54,.13);
      feather.rotation.z=-side*(1.69-n*.35);
    }
  }
  return wings;
}

function skyCourse(root,kit){
  const {group,part,round,star}=kit;
  const model=group(root);
  const gates=Array.from({length:2},()=>{
    const gate=group(model);
    const rim=part(gate,new T.TorusGeometry(1,.112,9,48),0xffab18,0,0,0,1);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      part(gate,round,0xfff3b4,Math.cos(a),Math.sin(a),.06,.084);
    }
    part(gate,star,0xffee48,0,1.09,.1,.27,.27,.2);
    return {gate,rim};
  });
  const clouds=Array.from({length:9},(_,i)=>{
    const cloud=group(model,0,(i%2?1:-1)*(2.4+i*.25),-3-i);
    for(let j=-2;j<=2;j++)part(cloud,round,i%3?0xffffff:0xe6eeff,j*.67,.2*Math.cos(j),0,.91,.88-.23*Math.abs(j),.86);
    return cloud;
  });
  const wings=flightWings(model,kit);
  return {model,frame(s,quiet,t,settle){
    const age=s.ending?.time ?? 0;
    for(const [i,{x,y,result}] of s.gates.entries()){
      const {gate,rim}=gates[i];
      gate.visible=!s.ending || (!quiet && age<1.1);
      gate.position.set(x-3.8*age,y,-.08);
      gate.scale.setScalar(s.radius*(1-settle));
      gate.rotation.y=.44;
      rim.material=kit.material(result==='hit'?0x17e891:result==='miss'?0xe04966:0xffac16);
    }
    clouds.forEach((c,i)=>c.position.x=((i*7.3-t*.75)%30+30)%30-15);
    const won=s.ending?.won;
    const x=s.x*(1-settle);
    const y=T.MathUtils.lerp(s.y,(won?.38:-.35)+.24*Math.sin(t*3),settle);
    const size=.68+.38*settle;
    wings.position.set(x,y,-.16);
    wings.scale.setScalar(size/.68);
    wings.rotation.x=quiet?0:.54*Math.sin(t*17);
    return {action:'flying',x,size,y:y-.72*size,yaw:.55*(1-settle),
      roll:quiet?0:s.vy*.056*(1-settle)+(won?Math.PI*2*settle:0)+.09*Math.sin(t*3)*settle,
      seatHeight:-30};
  }};
}

function reef(root,kit){
  const {group,part,round,stem,ring,leaf}=kit;
  const model=group(root);
  const wall=new T.Mesh(new T.PlaneGeometry(130,100),new T.ShaderMaterial({
    vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;
      void main(){
        float sun=smoothstep(-11.,12.,p.y);
        vec3 sea=mix(vec3(.018,.065,.26),vec3(.06,.72,.84),sun);
        float ray=sin(p.x*1.9-.57*p.y)+sin(p.x*2.58-.79*p.y);
        gl_FragColor=vec4(sea+vec3(.08,.16,.13)*sun*smoothstep(.35,2.,ray),1.);
      }`
  }));
  wall.position.z=-14;
  model.add(wall);
  kit.assemble(model,add=>{
    for(let i=-15;i<=15;i++){
      const x=i*1.38,y=-4.8+.5*Math.sin(i*3.4)+Math.min(2.7,.4*Math.abs(i));
      add(round,i%2?0x22578c:0x236d94,x,y-1,-3,1.72,1.66,1);
      add(round,0x1d4280,x,y-5,-4,2.4,5,1.1);
      for(let j=-1;j<=1;j++)add(leaf,j?0x00ba9b:0x6cdb72,x+j*.31,y+.65,-2.4,.17,.8,.18,-j*.38);
      if(i%2)continue;
      for(let j=-2;j<=2;j++){
        const height=.47+.28*Math.cos(j*3+i);
        add(stem,0xff5271,x+.22*j,y+.25,-1.8,.082,2*height,.082,-j*.16);
        add(round,0xff995d,x+.22*j+height*Math.sin(j*.16),y+.25+height,-1.8,.135);
      }
    }
  });
  const bubbles=Array.from({length:30},(_,i)=>part(model,ring,0x91f7ff,0,0,-1-i%5,.048+i%4*.037));
  const school=group(model,0,4,-4);
  kit.assemble(school,add=>{
    for(let i=0;i<7;i++){
      const x=i*.89-3,y=Math.sin(i*1.27)*.55;
      add(round,i%2?0xff9834:0xffd32e,x,y,0,.34,.19,.17);
      add(kit.cone,0xff8052,x-.37,y,0,.17,.28,.11,-Math.PI/2);
      add(round,0x431265,x+.16,y+.03,.15,.042);
    }
  });
  const pearl=group(model);
  part(pearl,round,0xfff6df,0,0,0,.38,.38,.38,true);
  part(pearl,round,0xffffff,-.12,.14,.31,.095);
  part(pearl,ring,0xfcce33,0,0,0,.51);
  for(let i=0;i<4;i++)part(pearl,kit.star,0xffe97a,.6*Math.cos(i*1.57),.6*Math.sin(i*1.57),0,.1,.1,.1);
  const jelly=s=>{const body=group(model);
    part(body,round,s?0xff4886:0xc93df3,0,.09,0,.54,.45,.43);
    for(const side of [-1,1])part(body,round,0x392361,side*.16,.08,.4,.052,.094,.06);
    for(let j=-2;j<=2;j++)part(body,round,0xff95ce,j*.17,-.32,0,.078,.31-.04*Math.abs(j),.09);
    return body;
  };
  const hazards=[jelly(0),jelly(1)];
  const mask=part(model,ring,0x8dfcff,0,0,.2,.73);
  const goal=part(model,ring,0x75f5e7,0,0,.15,.22);
  return {model,frame(s,quiet,t,settle){
    school.position.x=quiet?0:(t*.8+11)%22-11;
    pearl.visible=!s.ending;
    pearl.position.set(s.pearl.x,s.pearl.y,0);
    pearl.rotation.z=t*.88;
    bubbles.forEach((b,i)=>b.position.set(11*Math.sin(i*2.31)+.19*Math.cos(i+t),((i*3.34+t*.73)%24)-12,b.position.z));
    hazards.forEach((j,i)=>{
      // Drift out to the edges of the reef once collisions are over.
      j.position.set(s.jellies[i].x+(i?1:-1)*settle*2.65,
        T.MathUtils.lerp(s.jellies[i].y,1.6*Math.sin(t+i*2),settle),-settle);
      j.scale.y=1+.12*Math.sin(t*6+i);
    });
    goal.visible=!s.ending && Math.hypot(s.target.x-s.x,s.target.y-s.y)>.6;
    goal.position.set(s.target.x,s.target.y,0);
    const x=s.x*(1-settle),y=T.MathUtils.lerp(s.y,.23+.33*Math.sin(t*2.3),settle);
    const size=.58+.52*settle;
    mask.position.set(x,y,.13);
    mask.scale.setScalar(.73*size/.58);
    mask.material=kit.material(!s.ending && s.stung>s.time?0xff356d:0x99f1ff);
    return {x,size,y:y-.86*size,yaw:s.vx*.16*(1-settle),
      roll:quiet?0:-s.vx*.084*(1-settle)+.14*Math.sin(t*2)*settle,seatHeight:-30};
  }};
}

function stage(root,kit){
  const {group,part,round,stem,ring,star,box}=kit;
  const model=group(root);
  kit.assemble(model,add=>{
    add(box,0x371675,0,-2.76,-.24,10.1,1.98,2.84);
    add(box,0xee5dad,0,-2.23,1.2,10.16,.09,.15);
    add(box,0x4b2185,0,-3.28,1.66,10.52,1.33,1.48);
    add(box,0xaa62ff,0,-2.64,1.69,10.52,.08,1.5);
    add(box,0x422177,0,-7,2.52,24,8,1.7);
    for(let j=-12;j<=12;j++){
      add(box,0x6c38b6,j,-3.07,2.49,.98,.17,1.73);
      add(star,0xffb225,j*1.52,-3.77,3.41,.27,.27,.1);
    }
    add(box,0x45217e,0,3.56,-.56,8.59,.29,.32);
    for(let i=-8;i<=8;i++)add(round,i%2?0xffd858:0xff66ca,i*.5,3.55,-.31,.112);
    for(const side of [-1,1])add(stem,0x60299c,side*4.08,1.92,-.71,.105,3.34,.105);
  });
  const disco=part(model,new T.IcosahedronGeometry(.47,1),0x9ff3ff,0,2.23,-.45,1,1,1,true);
  part(model,stem,0xffdc7b,0,3.19,-.45,.03,1.4,.03);
  const lamps=[];
  const colors=[0xff3183,0x06c7ff];
  for(const side of [-1,1]){
    const color=colors[(side+1)/2];
    for(let j=0;j<6;j++)part(model,round,j%2?color:0xffcf2d,side*(.35+j*.78),-1.86,1.19,.105);
    part(model,box,0x482284,side*4.06,-.72,-.77,1.04,2.24,.84);
    for(const y of [-1.16,-.24]){
      part(model,round,0x230e4a,side*4.06,y,-.23,.45,.45,.15);
      part(model,ring,color,side*4.06,y,-.09,.37);
      part(model,round,color,side*4.06,y,0,.18);
    }
    const lane=group(model,side*2.33,-1.08,0);
    part(lane,box,0x3c1868,0,2.32,-.48,.17,4.65,.13);
    part(lane,round,0x38156e,0,0,-.18,.77,.77,.15);
    const pad=part(lane,new T.TorusGeometry(.7,.09,8,40),color,0,0,0,1);
    for(const n of [-1,1])part(lane,box,0xffffff,0,n*.14,0,.5,.12,.14).rotation.z=-n*side*.69;
    lamps.push({pad,side,color});
  }
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    part(disco,round,i%3?0xfff1b4:0xff51a9,.46*Math.sin(a),.15*Math.sin(a*3),.46*Math.cos(a),.07);
  }
  const notes=Array.from({length:12},()=>part(model,star,0xffffff,0,0,.19,.45,.45,.35));
  return {model,frame(s,quiet,t,settle){
    const since=.48-(s.until-t);
    const jump=quiet || !s.hit?0:Math.sin(Math.PI*clamp(since/.48,0,1));
    disco.rotation.y=t*3;
    const age=s.ending?.time ?? 0;
    const won=s.ending?.won;
    for(const {pad,side,color} of lamps){
      const lit=s.ending?won && !quiet && side*Math.sin(t*6)>0:s.beats.some(n=>n.side===side && !n.result && Math.abs(n.at-s.time)<=s.window);
      pad.material=kit.material(lit?0xffec3a:color);
      pad.scale.setScalar(lit?1.16:1);
    }
    notes.forEach((note,i)=>{
      // Reduced motion freezes the scenery, but the next beat still needs a cue.
      const beat=s.beats[i],left=beat.at-(s.time+age);
      note.visible=!beat.result && left<=1.34 && settle<1 && (!quiet || i===s.next);
      note.scale.setScalar(.45*(1-settle));
      note.position.set(beat.side*2.33,quiet?.35:-1.08+left*3.4,.19);
      note.material=kit.material(Math.abs(left)<=s.window?0xffea39:colors[(beat.side+1)/2]);
    });
    if(s.ending && age>=.48){
      const bow=quiet?0:Math.sin(Math.PI*clamp((age-.48)/.8,0,1));
      const sway=quiet?0:.12*Math.sin(t*4)*settle;
      return {x:sway,y:-1.73,size:1.14,pitch:bow*.7,yaw:sway,roll:-sway,
        action:'idle',seatHeight:-1.71};
    }
    return {x:s.side*jump*.88,y:-1.73+jump*.76,size:1.14,yaw:s.side*jump*.56,
      roll:-s.side*jump*.51,action:'walking',stride:t*9,seatHeight:-1.71};
  }};
}
