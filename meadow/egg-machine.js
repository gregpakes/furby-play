import * as T from 'three';
import { clamp, eggX as x, eggZ as z, terrain, trail } from './trail.js';

const colours=[0xd7e5ff,0xffcc37,0x56efff];
const ink=0x44226c, gold=0xffb528, berry=0xf13975, cream=0xfff3ba;
const y=terrain(x,z), tau=Math.PI*2;
const nestX=i=>(i-1)*1.79;
const ease=t=>t*t*(3-2*t);

// Split along a matching sawtooth seam. Both halves share the same profile
// as the eggs in the globe and can tumble independently on the last pat.
function shellGeometry(side) {
  const geo=new T.SphereGeometry(1,36,12,0,tau,side>0?0:Math.PI/2,Math.PI/2);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const h=pos.getY(i),r=1-.17*h;
    const edge=Math.abs(h)<.001?(i%37%2?.105:-.105):0;
    pos.setXYZ(i,r*pos.getX(i),h+edge,r*pos.getZ(i));
  }
  geo.computeVertexNormals();
  return geo;
}

export function eggMachine(scene,kit,ui,project) {
  const {group,assemble,part,round,stem,leaf,bud,ring,star}=kit;
  const root=group(scene,x,y,z);
  const wheel=group(root,-.82,2.54,1.67);
  const drum=group(root,0,4.51,0);
  assemble(root,add=>{
    add(round,0x46af66,0,-.22,.92,3.68,.78,3.15);
    add(stem,ink,0,.4,.82,3.24,.66,2.93);
    add(round,gold,0,.66,.82,3.17,.26,2.86);
    add(round,0x63dfba,0,.77,.82,3.06,.23,2.74);
    add(stem,0x0b9eae,0,2,0,2.25,2.4,1.64);
    add(round,0x32dbcb,0,2.38,0,2.07,1.42,1.54);
    add(round,berry,0,3.52,0,2.15,.36,1.94);
    add(round,gold,0,3.74,0,1.98,.27,1.85);
    add(round,berry,0,5.84,0,1.56,.44,1.49);
    add(round,gold,0,6.05,0,1.26,.32,1.26);
    add(star,gold,0,6.57,0,.52,.52,.8);
    for(let i=-6;i<=6;i++) {
      const a=i*.237;
      add(bud,cream,2.08*Math.sin(a),3.49,1.9*Math.cos(a),.103);
    }
    for(const sign of [-1,1]) {
      for(let i=0;i<3;i++) {
        add(leaf,cream,sign*(1.83+i*.18),3.78+i*.32,0,.31,.75,.25,-sign*1.12);
        add(leaf,i%2?0x55cc38:0x098d76,sign*(2.16+i*.27),1.13,.25,.35,.94,.29,-sign*(.28+i*.29));
      }
    }
    // Brass crank plate and the recessed delivery chute.
    for(const [r,c,d] of [[1,ink,1.26],[.93,gold,1.34],[.79,cream,1.42],[.69,ink,1.5]])
      add(round,c,-.82,2.54,d,r,r,.22);
    for(let i=0;i<10;i++){
      const a=tau*i/10;
      add(bud,berry,-.82+.835*Math.cos(a),2.54+.835*Math.sin(a),1.47,.058);
    }
    add(round,gold,.99,2.24,1.32,.74,.84,.23);
    add(round,ink,.99,2.24,1.43,.64,.74,.22);
    add(round,berry,1,1.69,1.7,.74,.15,.57);
    for(let i=0;i<3;i++){
      const dx=nestX(i);
      add(round,0x994733,dx,1.03,2.54,.82,.33,.78);
      for(let j=0;j<16;j++){
        const a=tau*j/16;
        add(round,j%2?0xffbb56:0xe68632,dx+.68*Math.sin(a),1.22+.045*Math.sin(5*a),
          2.54+.64*Math.cos(a),.31,.145,.15,.24,a);
      }
      add(star,cream,dx,1.1,3.27,.164);
    }
  });
  assemble(wheel,add=>{
    add(round,0xff8829,.29,0,.11,.61,.195,.13);
    add(round,gold,.29,0,.18,.61,.15,.14);
    add(round,cream,0,0,.24,.22);
    add(round,berry,.69,0,.42,.31,.31,.42);
    add(bud,0xffeddd,.61,.11,.78,.085);
  });
  assemble(drum,add=>{
    for(let i=0;i<12;i++) {
      const a=i*2.4, r=i<7?1.21:i<11?.84:0;
      add(round,colours[i%3],r*Math.cos(a),i<7?-.24:i<11?.39:1,r*Math.sin(a),.46,.57,.46,i*.73);
    }
  });
  const glass=new T.Mesh(kit.egg,new T.MeshPhongMaterial({
    color:0xb9f6ff,transparent:true,opacity:.24,depthWrite:false,shininess:70,specular:0xffffff
  }));
  drum.add(glass);
  glass.scale.set(1.91,1.77,1.91);
  part(root,round,0xffffff,-1.09,5.12,1.39,.13,.37,.09,true).rotation.z=-.45;
  part(root,bud,0xffffff,-1.26,4.57,1.41,.105);
  const halves=[shellGeometry(1),shellGeometry(-1)];
  const paints=[...colours,0xb477ff].map(color=>new T.MeshPhongMaterial({color,side:T.DoubleSide,shininess:38}));
  const nests=Array.from({length:3},(_,i)=>{
    const egg=group(root,nestX(i),1.65,2.54);
    const pieces=halves.map((shape,j)=>{
      const piece=group(egg);
      const mesh=new T.Mesh(shape,paints[i]);
      piece.add(mesh);
      part(piece,j?ring:star,0xffffff,0,j?-.33:.41,j?0:.86,j?.998:.24,j?.998:.19,j?.82:.24).rotation.x=j?Math.PI/2:0;
      return {piece,mesh};
    });
    return {egg,pieces};
  });
  const cracks=[[[0,1,.02],[.18,.81,.53],[-.13,.61,.72],[.16,.32,.92]],
    [[.16,.32,.92],[-.24,.07,1],[.1,-.17,1.05],[-.22,-.45,.96],[.13,-.68,.85],[0,-1,.02]]].map(points=>{
    const path=new T.CurvePath();
    for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(new T.Vector3(...points[i-1]),new T.Vector3(...points[i])));
    const line=new T.Mesh(new T.TubeGeometry(path,40,.036,6),new T.MeshBasicMaterial({color:ink}));
    nests[0].egg.add(line);
    return line;
  });
  // A soft halo masks the machinery directly behind the shell and friend.
  const halo=new T.Mesh(new T.PlaneGeometry(7,7),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 uv0;
      void main(){uv0=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 uv0;
      void main(){
        float r=length(uv0);
        vec3 colour=mix(vec3(1.,.91,.72),vec3(.66,.43,.98),smoothstep(.04,.34,r));
        gl_FragColor=vec4(colour,1.-smoothstep(.28,.5,r));
      }`
  }));
  root.add(halo);
  halo.position.set(0,2.56,3.06);
  const stars=Array.from({length:13},()=>part(root,star,gold,0,0,0,.1));
  const destination=new T.Vector3(),rotation=new T.Quaternion();
  let phase='',tier=0,starEgg=false,count=0,marks=0,age=0,angle=0,turn=0,zoom=0,close=0;
  const seat={seated:true,x,d:z+4.31-trail(x),seatHeight:y+1,action:'idle',squash:0,hop:0,
    yaw:0,roll:0,blink:0,look:0,delighted:1};
  function set(next,data,cut=false){
    if(cut)zoom=close=0;
    phase=next;
    age=0;
    if(data)({tier,star:starEgg=false,count,marks,turn=0}=data);
    angle=turn;
  }
  function update(camera,dt,quiet) {
    const near=phase==='shell'||phase==='welcome';
    zoom=quiet?Number(!!phase):clamp(zoom+dt*(phase?2:-2.6),0,1);
    close=quiet?Number(near):clamp(close+dt*(near?2.4:-3),0,1);
    root.visible=!!zoom || Math.abs(camera.position.x-x)<(camera.position.z-z)*.39*camera.aspect+10;
    if(!root.visible)return;
    const k=ease(zoom),lift=ease(close),rolling=phase==='roll',hatching=phase==='welcome';
    age=quiet?3:age+dt;
    const roll=rolling?clamp((age-(turn?0:.43))/.86,0,1):1;
    const pop=hatching?clamp(age/.64,0,1):0;
    wheel.rotation.z=rolling && !turn?-tau*ease(Math.min(1,age/.43)):-angle;
    drum.rotation.y=-wheel.rotation.z*.5;
    if(k) {
      const reach=Math.max(16.5,12.2/camera.aspect)*(1-lift)+Math.max(7.7,5.6/camera.aspect)*lift;
      destination.set(x,y+3.52-.91*lift+reach*.13,z+1.48+2.79*lift+reach);
      camera.position.lerp(destination,k);
      rotation.setFromAxisAngle(axis,-.129);
      camera.quaternion.slerp(rotation,k);
      camera.updateMatrixWorld();
      const centre=project(x-.82,y+2.54,z+2.12);
      ui.position(centre,project(x+.3,y+2.54,z+2.12).x-centre.x,
        project(x+nestX(0),y+1.57,z+2.54));
    }
    halo.visible=lift>0;
    halo.scale.setScalar(lift);
    const index=Math.min(2,count-1);
    nests.forEach(({egg,pieces},i)=>{
      egg.visible=i<count && !(i===0 && pop===1);
      if(!egg.visible)return;
      const moving=rolling && i===index;
      const t=moving?roll:1, up=i===0?lift:0;
      const dx=nestX(i);
      egg.position.set(.99+(dx-.99)*t-dx*up,2.28-.63*t+.46*Math.sin(t*Math.PI)+.96*up,1.66+.88*t+1.73*up);
      const size=(.46+.57*up)*(1-up*pop);
      egg.scale.set(size,size*1.23,size);
      egg.rotation.z=moving?tau*(1-t):up*.14*Math.sin(24*age)*Math.max(0,1-3*age);
      pieces.forEach(({piece,mesh},j)=>{
        mesh.material=paints[starEgg?3:(tier+i)%3];
        const split=(j?1:-1)*up*pop;
        piece.position.set(2.2*split,-2*split-2*pop*pop*up,0);
        piece.rotation.z=-split*2;
      });
    });
    cracks.forEach((line,i)=>line.visible=marks>i);
    stars.forEach((star,i)=>{
      star.visible=pop>0 && pop<1;
      if(!star.visible)return;
      const a=tau*i/stars.length,r=.6+pop*1.7;
      star.position.set(r*Math.sin(a),2.6+r*Math.cos(a),4.24);
      star.rotation.z=pop*4;
      star.scale.setScalar(.21*Math.sin(pop*Math.PI));
    });
    seat.size=1.04*ease(pop);
    seat.y=y+1.41+.52*Math.sin(pop*Math.PI);
    seat.time=age;
    if(rolling && roll===1)ui.settled();
  }
  const axis=new T.Vector3(1,0,0);
  // A single bounding sphere also covers the cottage door on the hill.
  // Only visible meshes should intercept a tap on the trail.
  function hit(pointer) {
    const hits=[];
    root.traverseVisible(part=>{
      if(!hits.length && part.isMesh)part.raycast(pointer,hits);
    });
    return hits.length>0;
  }
  return {set,update,seat,hit,drag(value){angle=value;},
    get busy(){return !!phase || zoom>0;},get revealing(){return phase==='welcome' && seat.size>0;}};
}
