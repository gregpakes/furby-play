import * as T from 'three';
import { seatPose } from './friend.js';
import { marquee } from './marquee.js';
import { music } from './showtime.js';
import { theatreX, theatreZ as z, theatreBase, trail } from './trail.js';

// The programme and video are HTML controls. A straight-on camera projects the
// physical 8 × 4.5 screen onto the exact rectangle used by the player.
const y=theatreBase+4.06;
export function theatreFrame(w,h) {
  // Keep space for the two exit controls above the picture when they
  // won't fit beside it. Use this rectangle for both WebGL and HTML.
  const wide=Math.min(.92*w,1.2*h);
  const top=w-wide<246?58:29;
  const width=Math.min(wide,Math.max(h*.77,(h-top)*8/6.12));
  const centre=Math.max(.42,(top+width*9/32)/h);
  const clearance=(centre*h-Math.max(93,h*.09+43))*8/width;
  const crown=T.MathUtils.clamp((clearance-2.72)/1.93,0,1);
  return {width,centre,height:8*h/width,crown};
}

// Project rows onto the floor, leaving the bottom of the movie clear.
// In portrait the back row sits closer to the camera and fills the stalls.
export function seating(frame,distance,count) {
  const {height,centre}=frame;
  const eye=(.5-centre)*height;
  const bottom=(1-centre)*height;
  const split=bottom>6.4 && count>3;
  const front=split?Math.ceil(count/2):count;
  return Array.from({length:count},(_,i)=>{
    const back=i>=front,n=back?count-front:front;
    const offset=(back?i-front:i)-(n-1)/2;
    const rowHeight=(bottom-2.45)*.425;
    const feet=split?2.45+rowHeight*(back?2:1):3.68+Math.max(0,bottom-3.91)*.708;
    const zoom=(feet-eye)/(3.5-eye);
    const across=Math.min(2.53,7.88/n);
    const size=Math.min(across*.524,(split?rowHeight:feet-2.33)*.444,1.33);
    const depth=distance*(1-1/zoom);
    return {dx:offset*across/zoom,depth,size:size/zoom};
  });
}

function titleCard() {
  const board=document.createElement('canvas');
  board.width=1024;
  board.height=576;
  const ctx=board.getContext('2d');
  const sky=ctx.createRadialGradient(512,366,0,512,366,580);
  sky.addColorStop(0,'#ff93f5');
  sky.addColorStop(.53,'#6f28d4');
  sky.addColorStop(1,'#171065');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,1024,576);
  ctx.translate(512,359);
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
  // A looping strip of film curls behind the play button.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-598,100);
  ctx.bezierCurveTo(-303,-127,294,140,598,-49);
  ctx.strokeStyle='#261459';
  ctx.lineWidth=130;
  ctx.stroke();
  ctx.strokeStyle='#b470ff';
  ctx.lineWidth=117;
  ctx.setLineDash([13,19]);
  ctx.stroke();
  ctx.strokeStyle='#2d1d79';
  ctx.lineWidth=84;
  ctx.setLineDash([]);
  ctx.stroke();
  ctx.strokeStyle='#5053c6';
  ctx.lineWidth=74;
  ctx.setLineDash([122,10]);
  ctx.stroke();
  ctx.restore();
  // Set the lettering on a shallow arch with a bevel and a cast shadow.
  const title='MOVIE THEATRE';
  ctx.font='700 117px Fredoka, sans-serif';
  ctx.textAlign='center';
  ctx.lineJoin='round';
  const widths=Array.from(title,letter=>ctx.measureText(letter).width+1);
  const length=widths.reduce((a,b)=>a+b);
  for(const [offset,ink,outline] of [[16,'#d63b69',23],[11,'#f7721e',6],[0,null,0]]){
    let start=-length/2;
    for(const [i,w] of widths.entries()){
      const dx=(start+w/2)*890/length;
      ctx.save();
      ctx.translate(dx,-193+offset+.000284*dx*dx);
      ctx.rotate(dx*.000568);
      ctx.scale(890/length,1.09);
      const enamel=ctx.createLinearGradient(0,-87,0,0);
      enamel.addColorStop(0,'#fffeeb');
      enamel.addColorStop(.47,'#fff18b');
      enamel.addColorStop(.49,'#ffcf37');
      enamel.addColorStop(1,'#ffdf4c');
      if(outline){
        ctx.lineWidth=outline;
        ctx.strokeStyle=offset===16?'#480d6c':ink;
        ctx.strokeText(title[i],0,0);
      }
      ctx.fillStyle=ink || enamel;
      ctx.fillText(title[i],0,0);
      ctx.restore();
      start+=w;
    }
  }
  ctx.shadowBlur=45;ctx.shadowColor='#fff785';
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,143,0,Math.PI*2);ctx.fill();
  ctx.shadowBlur=0;
  const disc=ctx.createLinearGradient(0,-112,0,112);
  disc.addColorStop(0,'#ff983e');disc.addColorStop(1,'#fc296a');
  ctx.fillStyle=disc;ctx.beginPath();ctx.arc(0,0,125,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=ctx.strokeStyle='white';ctx.lineWidth=20;
  ctx.beginPath();ctx.moveTo(-31,-57);ctx.lineTo(62,0);ctx.lineTo(-31,57);ctx.closePath();ctx.stroke();ctx.fill();
  const texture=new T.CanvasTexture(board);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

export function theatre(scene,kit,actors) {
  const {group}=kit;
  const stage=group(scene,theatreX,y,z);
  const hall=group(stage);
  const notes=music(hall,6);
  const light={value:0},pulse={value:0};
  const curtain=new T.Mesh(new T.PlaneGeometry(90,45),new T.ShaderMaterial({
    uniforms:{light,pulse},
    vertexShader:`varying vec2 p;void main(){
      p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 p;uniform float light,pulse;
      void main(){
        vec3 c=mix(vec3(.022,.013,.137),vec3(.42,.155,.71),exp(-.011*dot(p,p)));
        vec2 q=vec2(abs(p.x),p.y);
        float d=length(q-vec2(7.9,-.4));
        c+=vec3(.03,.37,.52)*exp(-.23*d*d);
        float a=atan(q.x-4.2,9.5-q.y)+.113*sin(light*.78);
        c+=vec3(.15,.52,.54)*(1.-smoothstep(.011,.159,abs(a-.46)))*(.59+pulse*.23);
        c+=vec3(.36,.085,.31)*(1.-smoothstep(.04,.13,abs(a+.43)));
        c+=vec3(.21,.26,.39)*(1.-smoothstep(.008,.112,abs(a+.25)));
        vec2 cell=floor(p*1.58);
        float n=fract(sin(dot(cell,vec2(51.2,78.1)))*29104.);
        vec2 uv=fract(p*1.58)-.15-vec2(fract(n*4.),fract(n*17.))*.7;
        float spark=smoothstep(.69,.99,n)*(.7+.3*sin(3.*light+cell.y));
        vec2 ray=abs(uv);
        c+=vec3(.86,.91,1.)*spark*(1.-smoothstep(.004,.05,length(uv))
          +.4*exp(-80.*min(ray.x,ray.y)-10.*max(ray.x,ray.y)));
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
        vec2 grid=p/1.49+vec2(.5,0.);
        vec2 v=abs(fract(grid)-.5);
        float n=fract(sin(dot(floor(grid),vec2(39.1,93.4)))*1567.);
        vec3 c=.55+.45*cos(6.28*(n*.39+vec3(.41,.13,-.24)+pulse*.045));
        c*=.79+.12*cos(light*2.+n*5.)+.19*pulse;
        float distanceToEdge=max(v.x,v.y);
        c+=vec3(.19,.33,.32)*smoothstep(.395,.484,distanceToEdge);
        c*=1.-.82*smoothstep(.47,.498,distanceToEdge);
        float glow=.43+.57*smoothstep(-15.,11.,p.y);
        vec3 ink=mix(vec3(.061,.024,.183),c,glow);
        ink+=vec3(.04,.22,.37)*exp(-.18*p.x*p.x);
        ink+=vec3(.26,.045,.141)*exp(-.79*pow(abs(abs(p.x)-5.4),2.));
        gl_FragColor=vec4(ink,1.);
      }`
  }));
  floor.rotation.x=-Math.PI/2;
  floor.position.set(0,-3.56,13.);
  hall.add(floor);
  const front=marquee(stage,kit,titleCard());
  let frame,distance,rows;
  let time=0,amount=0,active=false,playing=false;
  const target=new T.Vector3(),rotation=new T.Quaternion();
  const seats=Array.from({length:6},()=>({seated:true,action:'idle',hop:0,blink:0,look:0,squash:0,delighted:0}));
  return {

    get busy(){return active || amount>0;},
    resize(w,h,camera){
      frame=theatreFrame(w,h);
      distance=frame.height/(2*Math.tan(camera.fov*Math.PI/360));
      rows=seating(frame,distance,actors.length);
      return frame;
    },
    setOpen(value){
      if(value) rows=seating(frame,distance,actors.length);
      active=value;
    },
    play(value){playing=value;},
    hit(ray){return !!ray.intersectObject(front.screen,false).length;},
    update(camera,dt,quiet) {
      if(!frame)return 0;
      if (!quiet) time+=dt;
      amount=quiet?Number(active):T.MathUtils.clamp(amount+(active?1:-1)*dt*1.55,0,1);
      const k=amount*amount*(3-2*amount);
      const beat=playing && !quiet?Math.pow(Math.max(0,Math.sin(time*8.7)),4):0;
      hall.visible=k>=.95;
      stage.visible=k>0 || Math.abs(camera.position.x-theatreX)<(camera.position.z-z)*camera.aspect*.44+12;
      light.value=time;
      pulse.value=beat;
      if(stage.visible)front.update(time,beat,hall.visible,frame.crown);
      notes(rows,time,playing && !quiet && hall.visible);
      if (k===0) return 0;
      target.set(theatreX,y-(.5-frame.centre)*frame.height,z+distance);
      camera.position.lerp(target,k);
      camera.quaternion.slerp(rotation,k);
      camera.updateMatrixWorld();
      return k;
    },
    audience(quiet,visitor,from,k) {
      actors.forEach((actor,i)=>{
        const p=seats[i],seat=rows[i];
        const t=quiet?0:time+i*.325;
        p.size=seat.size;
        p.x=theatreX+seat.dx;
        p.d=z+seat.depth-trail(p.x);
        p.y=y-3.5+(playing?.153*p.size*Math.max(0,Math.sin(t*8.7)):0);
        p.time=t;
        p.yaw=Math.PI+Math.atan2(p.x-theatreX,5);
        p.roll=playing?.18*Math.sin(t*8.7):0;
        p.squash=playing && !quiet?.061*Math.max(0,-Math.sin(t*8.7)):0;
        actor.visible=i===visitor || k>.5;
        actor.pose(i===visitor?seatPose(from,p,k,.36):p,quiet,0,false);
      });
    }
  };
}
