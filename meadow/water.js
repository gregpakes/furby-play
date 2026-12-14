import * as T from 'three';
import { pond,water } from './trail.js';

// One surface for the entire pool. Use metres relative to the centre of
// the pond so the ripples stay with the duck and waterfall as we pan.
export function pool(scene,fallsX) {
  const time={value:0},duck={value:new T.Vector2()};
  const material=new T.ShaderMaterial({
    uniforms:{time,duck,falls:{value:new T.Vector2(fallsX-pond,-2.25)}},
    vertexShader:`
      varying vec2 p;
      void main() {
        p=position.xy*vec2(5.41,-3.51);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float time;
      uniform vec2 falls,duck;
      float ripple(float radius,float phase) {
        float x=abs(fract(radius-phase)-.5);
        return 1.-smoothstep(.009,.06,x);
      }
      void main() {
        float wave=.032*sin(p.y*13.+sin(5.*p.x-time)+time*1.2);
        float shore=length(p/vec2(5.41,3.51))+wave*.34;
        float depth=1.-smoothstep(.39,1.,shore);
        vec3 c=mix(vec3(.37,.97,.88),vec3(.045,.69,.92),depth);
        c+=.16*smoothstep(.9,.95,shore);
        float rock=length((p-falls)*vec2(.58,1.1));
        float foam=1.-smoothstep(.48,1.03,rock+wave);
        float splash=ripple(rock+wave,time*.77)*(1.-smoothstep(.6,2.1,rock));
        float d=length(p-duck);
        float wake=ripple(d*2.2+wave,time*.84)*(1.-smoothstep(.3,1.18,d));
        c*=.72+.28*smoothstep(.19,.45,d);
        float sun=sin(20.*p.y+sin(3.*p.x+time)+time)
                 +sin(4.*p.x-time+3.7*sin(p.y*8.)+cos(p.y*17.+time*.4));
        float glint=smoothstep(1.82,1.99,sun);
        c=mix(c,vec3(.91,1.,1.),clamp(foam+.77*splash+.84*wake+.68*glint,0.,1.));
        gl_FragColor=vec4(c,1.);
      }`
  });
  const pool=new T.Mesh(new T.CircleGeometry(1,52),material);
  pool.rotation.x=-Math.PI/2;
  pool.scale.set(5.41,3.51,1);
  pool.position.set(pond,water,-1);
  scene.add(pool);
  const sheet=new T.PlaneGeometry(2.26,1,16,18);
  const pos=sheet.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),t=.5-pos.getY(i);
    pos.setXYZ(i,x*(1+t*.19),4.31-4.89*t*t,-6.93+3.75*t+.12*Math.cos(x*7));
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
  cascade.position.x=fallsX;
  scene.add(cascade);
  return (t,position)=>{
    time.value=t;
    duck.value.set(position.x-pond,position.z+1);
  };
}
