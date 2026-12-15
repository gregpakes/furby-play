import * as T from 'three';
import { pond,water,dock,hut,landing,bank,shore,falls } from './lake.js';

// One surface for the entire pool. Use metres relative to the centre of
// the pond so the ripples stay with the duck and waterfall as we pan.
export function pool(scene) {
  // Stretch a single sheet between the banks. Bake distance to the beach
  // and shadow under the wood here, leaving only the waves to animate.
  const surface=new T.PlaneGeometry(1,37,32,74).rotateX(-Math.PI/2);
  const points=surface.attributes.position;
  const coast=new Float32Array(points.count*2);
  for(let i=0;i<points.count;i++){
    const z=points.getZ(i)-6.5;
    const x=T.MathUtils.lerp(bank(z,-1)-1,bank(z,1)+1,points.getX(i)+.5);
    const pier=Math.max(Math.abs(x-hut.x)-hut.half-.09,hut.z-1.6-z,z-dock.z);
    const side=Math.max(landing.left-x,x-landing.left-landing.width,landing.back-z,z-landing.back-landing.depth);
    const shadow=Math.min(pier,side,Math.abs(z-dock.z)-dock.half);
    points.setXYZ(i,x-pond,0,z);
    coast[2*i]=shore(x,z);
    coast[2*i+1]=T.MathUtils.smoothstep(shadow,-.42,.66);
  }
  surface.setAttribute('coast',new T.BufferAttribute(coast,2));
  const time={value:0},duck={value:new T.Vector2()};
  const material=new T.ShaderMaterial({
    uniforms:{time,duck,falls:{value:new T.Vector2(falls.x-pond,falls.z)}},
    vertexShader:`
      varying vec2 p,bank;
      attribute vec2 coast;
      void main() {
        p=position.xz;
        bank=coast;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p,bank;
      uniform float time;
      uniform vec2 falls,duck;
      float ripple(float radius,float phase) {
        float x=abs(fract(radius-phase)-.5);
        return 1.-smoothstep(.009,.06,x);
      }
      void main() {
        float wave=.032*sin(p.y*13.+sin(5.*p.x-time)+time*1.2);
        float shore=bank.x+wave*.55;
        float shallow=smoothstep(.32,1.,shore);
        float distance=smoothstep(1.,23.,-p.y);
        vec3 c=mix(vec3(.05,.46,.92),vec3(.08,.84,.94),distance);
        c=mix(c,vec3(.22,.95,.86),shallow*.85);
        c+=.19*smoothstep(.92,1.,shore);
        float rock=length((p-falls)*vec2(.58,1.1));
        float foam=1.-smoothstep(.48,1.03,rock+wave);
        float splash=ripple(rock+wave,time*.77)*(1.-smoothstep(.6,2.1,rock));
        float d=length(p-duck);
        float wake=ripple(d*2.2+wave,time*.84)*(1.-smoothstep(.3,1.18,d));
        c*=.72+.28*smoothstep(.19,.45,d);
        float sun=sin(20.*p.y+sin(3.*p.x+time)+time)
                 +sin(4.*p.x-time+3.7*sin(p.y*8.)+cos(p.y*17.+time*.4));
        float glint=smoothstep(1.76,1.98,sun);
        c+=.035*sun;
        float lap=smoothstep(.92,.99,shore)*(1.-smoothstep(.98,1.04,shore));
        c=mix(c,vec3(.93,1.,1.),.68*lap);
        c*=.63+.37*bank.y;
        c=mix(c,vec3(.91,1.,1.),clamp(foam+.77*splash+.84*wake+.68*glint,0.,1.));
        gl_FragColor=vec4(c,1.);
      }`
  });
  const pool=new T.Mesh(surface,material);
  pool.position.set(pond,water,0);
  scene.add(pool);
  const sheet=new T.PlaneGeometry(3.48,1,16,18);
  const pos=sheet.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),t=.5-pos.getY(i);
    pos.setXYZ(i,x*(1+t*.19),5.48-6.1*t*t,-3.6+3.74*t+.12*Math.cos(x*7));
  }
  const cascade=new T.Mesh(sheet,new T.ShaderMaterial({
    uniforms:{time},
    vertexShader:`
      varying vec2 flow;
      void main(){
        flow=vec2(uv.x,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 flow;
      uniform float time;
      void main(){
        float x=flow.x, t=flow.y;
        float folds=sin(x*33.)*.23+.12*cos(59.*x);
        float streak=smoothstep(.79,.99,sin(101.*x));
        float flash=smoothstep(.47,.97,cos(t*14.-time*6.+x*35.));
        float edge=smoothstep(.45,.49,abs(x-.5));
        float white=.25+folds+.59*flash*streak+.66*edge+.56*pow(t,6.);
        vec3 c=mix(vec3(.048,.74,.98),vec3(.88,1.,1.),clamp(white,0.,1.));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  cascade.position.set(falls.x,0,falls.z);
  scene.add(cascade);
  // A faint bow in the spray, fading towards the banks. It uses a single
  // strip of coloured vertices and stays behind the playable scenery.
  const segments=56;
  const bow=new T.RingGeometry(8.6,10.9,segments,8,0,Math.PI);
  const bands=[0x9d72ff,0x9263ff,0x4584ff,0x2ce7f7,0x63fa82,0xfff06a,0xffa350,0xff669c,0xff669c];
  const colours=[];
  for(let i=0;i<bow.attributes.position.count;i++){
    const band=Math.floor(i/(segments+1));
    const rgb=new T.Color(bands[band]);
    const alpha=.53*Math.sin(Math.PI*band/(bands.length-1))**.45*T.MathUtils.smoothstep(bow.attributes.position.getY(i),0,8);
    colours.push(rgb.r,rgb.g,rgb.b,alpha);
  }
  bow.setAttribute('color',new T.Float32BufferAttribute(colours,4));
  const rainbow=new T.Mesh(bow,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false}));
  rainbow.position.set(falls.x+3,-.5,falls.z-6.4);
  scene.add(rainbow);
  return (t,position)=>{
    time.value=t;
    duck.value.set(position.x-pond,position.z);
  };
}
