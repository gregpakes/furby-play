import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { theatreX, trail } from './trail.js';

// The programme and video are HTML controls. A straight-on camera projects the
// physical 8 × 4.5 screen onto the exact rectangle used by the player.
const z=-4.8, y=4.12;
export function theatreFrame(aspect) {
  const height=Math.max(7.75,8.94/aspect);
  return {height,centre:.43};
}

function marquee() {
  const board=document.createElement('canvas');
  board.width=1024;
  board.height=576;
  const ctx=board.getContext('2d');
  const sky=ctx.createRadialGradient(510,380,0,510,380,580);
  sky.addColorStop(0,'#ce5fff');
  sky.addColorStop(.65,'#4a32bb');
  sky.addColorStop(1,'#121259');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,1024,576);
  ctx.translate(512,354);
  for (let i=0;i<17;i++) {
    ctx.rotate(Math.PI*2/17);
    ctx.fillStyle='#ffb1ff1a';
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-60,700);ctx.lineTo(60,700);ctx.fill();
  }
  for(let i=0;i<58;i++) {
    const x=500*Math.sin(689*i),h=270*Math.cos(812*i)-68,r=4+i%13;
    ctx.fillStyle=i%3?'#fff5b8':'#ff94ed';
    ctx.beginPath();
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4, s=j%2?r*.27:r;
      ctx.lineTo(x+s*Math.cos(a),h+s*Math.sin(a));
    }
    ctx.fill();
  }
  ctx.font='700 108px Fredoka, sans-serif';
  ctx.textAlign='center';ctx.lineJoin='round';
  ctx.lineWidth=22;ctx.strokeStyle='#411464';
  ctx.strokeText('MOVIE THEATRE',0,-175,916);
  ctx.fillStyle='#ff814a';ctx.fillText('MOVIE THEATRE',0,-167,916);
  ctx.fillStyle='#ffef86';ctx.fillText('MOVIE THEATRE',0,-176,916);
  ctx.shadowBlur=45;ctx.shadowColor='#fff785';
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,131,0,Math.PI*2);ctx.fill();
  ctx.shadowBlur=0;
  const disc=ctx.createLinearGradient(0,-112,0,112);
  disc.addColorStop(0,'#ff983e');disc.addColorStop(1,'#fc296a');
  ctx.fillStyle=disc;ctx.beginPath();ctx.arc(0,0,112,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=ctx.strokeStyle='white';ctx.lineWidth=20;
  ctx.beginPath();ctx.moveTo(-31,-57);ctx.lineTo(62,0);ctx.lineTo(-31,57);ctx.closePath();ctx.stroke();ctx.fill();
  const texture=new T.CanvasTexture(board);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

export function theatre(scene,kit,actors) {
  const {group,part,round,bud,stem,plant}=kit;
  const stage=group(scene,theatreX,y,z);
  const hall=group(stage);
  const light={value:0},pulse={value:0};
  const curtain=new T.Mesh(new T.PlaneGeometry(90,45),new T.ShaderMaterial({
    uniforms:{light,pulse},
    vertexShader:`varying vec2 p;void main(){
      p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 p;uniform float light,pulse;
      void main(){
        vec3 c=mix(vec3(.036,.021,.17),vec3(.38,.18,.74),exp(-.012*dot(p,p)));
        vec2 q=vec2(abs(p.x),p.y);
        float d=length(q-vec2(5.6,-.8));
        c+=vec3(.03,.37,.52)*exp(-.15*d*d);
        float a=atan(q.x-4.7,10.-q.y)+.16*sin(light);
        c+=vec3(.18,.26,.31)*(1.-smoothstep(.005,.16,abs(a-.23)))*(.46+pulse*.3);
        c+=vec3(.25,.085,.19)*(1.-smoothstep(.04,.13,abs(a+.46)));
        vec2 cell=floor(p*1.58);
        float n=fract(sin(dot(cell,vec2(51.2,78.1)))*29104.);
        vec2 uv=fract(p*1.58)-.15-vec2(fract(n*4.),fract(n*17.))*.7;
        float spark=smoothstep(.69,.99,n)*(.7+.3*sin(3.*light+cell.y));
        c+=vec3(.86,.91,1.)*spark*(1.-smoothstep(0.,.056,length(uv)));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  curtain.position.z=-3.1;
  hall.add(curtain);
  const floor=new T.Mesh(new T.PlaneGeometry(90,42),new T.ShaderMaterial({
    uniforms:{light,pulse},
    vertexShader:`varying vec2 p;void main(){
      p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 p;uniform float light,pulse;
      void main(){
        vec2 grid=p/1.35;
        vec2 v=abs(fract(grid)-.5);
        float n=fract(sin(dot(floor(grid),vec2(39.1,93.4)))*1567.);
        vec3 c=.61+.39*cos(6.28*(n*.48+vec3(.49,.16,.01)+pulse*.12));
        c*=.77+.23*cos(light*2.+n*5.);
        c*=1.-.8*smoothstep(.47,.496,max(v.x,v.y));
        float glow=.15+.85*smoothstep(-16.,11.,p.y);
        gl_FragColor=vec4(mix(vec3(.075,.039,.195),c,glow),1.);
      }`
  }));
  floor.rotation.x=-Math.PI/2;
  floor.position.set(0,-3.56,13.);
  hall.add(floor);
  function slab(parent,w,h,d,r,color,x,v,b) {
    const shape=new RoundedBoxGeometry(w,h,d,3,r);
    return part(parent,shape,color,x,v,b,1,1,1,true);
  }
  slab(stage,9.44,5.88,1.65,.72,0x2240b5,0,0,-.95);
  slab(stage,9.28,5.7,.83,.4,0x0fbfff,0,0,-.49);
  slab(stage,8.48,4.96,.46,.23,0x082362,0,0,-.26);
  const screen=new T.Mesh(new T.PlaneGeometry(8,4.5),new T.MeshBasicMaterial({map:marquee()}));
  stage.add(screen);
  slab(stage,6.72,.55,2.1,.26,0x3754c8,0,-3.31,-.56);
  slab(stage,7.33,.36,2.37,.18,0x32f3fa,0,-3.59,-.58);
  const glow=new T.MeshBasicMaterial({color:0xfff197});
  const bulbs=new T.InstancedMesh(bud,glow,40);
  const temp=new T.Object3D();
  for(let i=0;i<40;i++) {
    temp.position.set((i%20-9.5)*.434,i<20?2.601:-2.601,-.078);
    temp.scale.setScalar(.096);
    temp.updateMatrix();
    bulbs.setMatrixAt(i,temp.matrix);
  }
  stage.add(bulbs);
  const woofers=[];
  const rim=new T.TorusGeometry(.87,.056,6,32);
  for(const s of [-1,1]) {
    part(stage,stem,0x324989,s*.88,3.33,-.83,.062,1.99,.062).rotation.z=-s*.73;
    part(stage,round,s===1?0xff5188:0xffce32,s*1.54,4.08,-.83,.272);
    const tower=group(stage,5.54*s,-1.36,-.64);
    tower.rotation.z=-.12*s;
    tower.rotation.y=-s*.2;
    slab(tower,2.37,4.91,1.87,.69,0x362377,0,0,-.39);
    slab(tower,2.24,4.73,.86,.42,0x5940c8,0,0,.17);
    for (const side of [-1,1]) {
      const cone=group(tower,0,side*1.05,.58);
      woofers.push(cone);
      part(cone,round,0x16194f,0,0,0,.96,.96,.21);
      part(cone,round,0x433275,0,0,.07,.78,.78,.212);
      part(cone,rim,side===1?0x48faff:0xff68d7,0,0,.137,1);
      part(cone,round,0x191840,0,0,.27,.41,.41,.16,true);
    }
    for(let i=0;i<3;i++) {
      const x=theatreX+s*(6.48+i*.45),h=[.88,1.63,1.1][i];
      plant(kit.cone,i===1?0xf581ef:0x855df9,x,h*.57,z+.5,.57,h*1.77,.56,-s*.19*i);
    }
  }
  slab(stage,14.1,1.66,3.7,.29,0x222561,0,-4.36,-.23);
  slab(stage,7.8,.55,1.6,.24,0x5949ad,0,-3.99,1.42);
  slab(stage,6.3,.51,1.2,.23,0x43cded,0,-4.19,1.92);
  const colors=[0x35efff,0xff62b6,0x9583ff,0xffca4a];
  const tiles=new T.InstancedMesh(kit.box,new T.MeshBasicMaterial(),44);
  for(let i=0;i<44;i++) {
    temp.position.set((i%11-5)*1.21,-3.525,Math.floor(i/11)*.77-1.34);
    temp.scale.set(1.17,.04,.726);
    temp.updateMatrix();
    tiles.setMatrixAt(i,temp.matrix);
    tiles.setColorAt(i,new T.Color(colors[(i+Math.floor(i/5))%4]));
  }
  stage.add(tiles);
  let time=0,amount=0,active=false,playing=false;
  const target=new T.Vector3(),rotation=new T.Quaternion();
  const seats=actors.map(()=>({seated:true,action:'idle',hop:0,blink:0,look:0,squash:0,delighted:0}));
  return {

    get busy(){return active || amount>0;},
    setOpen(value){active=value;},
    play(value){playing=value;},
    hit(ray){return !!ray.intersectObject(screen,false).length;},
    update(camera,dt,quiet) {
      if (!quiet) time+=dt;
      amount=quiet?Number(active):T.MathUtils.clamp(amount+(active?1:-1)*dt*1.55,0,1);
      const k=amount*amount*(3-2*amount);
      const beat=playing && !quiet?Math.pow(Math.max(0,Math.sin(time*8.7)),4):0;
      hall.visible=k>=.95;
      stage.visible=k>0 || Math.abs(camera.position.x-theatreX)<camera.position.z*camera.aspect*.44+12;
      light.value=time;
      pulse.value=beat;
      for (const cone of woofers) cone.scale.setScalar(1+.087*beat);
      bulbs.material.color.setHSL(.12+.04*Math.sin(time*3),1,.78+.14*beat);
      tiles.material.color.setScalar(.78+beat*.75);
      if (k===0) return 0;
      const frame=theatreFrame(camera.aspect);
      const distance=frame.height/(2*Math.tan(camera.fov*Math.PI/360));
      target.set(theatreX,y-(.5-frame.centre)*frame.height,z+distance);
      camera.position.lerp(target,k);
      camera.quaternion.slerp(rotation,k);
      camera.updateMatrixWorld();
      return k;
    },
    audience(quiet) {
      const gap=actors.length>4?1.29:2.06;
      actors.forEach((actor,i)=>{
        const p=seats[i],dx=(i-(actors.length-1)/2)*gap;
        const t=quiet?0:time+i*.325;
        p.x=theatreX+dx;
        p.d=z+1.19-trail(p.x);
        p.y=.61+(playing?.086*Math.max(0,Math.sin(t*8.7)):0);
        p.time=t;
        p.yaw=Math.PI+Math.atan2(dx,6);
        p.roll=playing?.14*Math.sin(t*8.7):0;
        actor.visible=true;
        actor.pose(p,quiet,0,false);
      });
    }
  };
}
