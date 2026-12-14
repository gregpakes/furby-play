import * as T from 'three';

// The same local coordinates drive the duck, its wake and the shower rings.
function surface(root,duck) {
  const time={value:0},wake={value:new T.Vector2()},rain={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{time,wake,rain},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=vec2(position.x,-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform vec2 wake;
      uniform float time,rain;
      float ripple(float d,float speed){
        float band=abs(fract(2.8*d-time*speed)-.5);
        return 1.-smoothstep(.01,.06+fwidth(d),band);
      }
      void main(){
        float wave=.029*sin(9.*p.x+time*3.+2.*p.y)+.017*cos(14.*p.y-time*2.);
        float r=length(p)+wave;
        float d=length(p-wake)+wave*.5;
        vec3 water=mix(vec3(.04,.64,.87),vec3(.32,.97,.91),smoothstep(.65,2.22,r));
        float edge=smoothstep(2.07,2.16,r);
        float rings=ripple(d,1.06)*(1.-smoothstep(.26,.79,d));
        rings+=rain*ripple(r,2.)*smoothstep(.63,.94,r)*(1.-smoothstep(1.1,2.1,r));
        float light=sin(18.*p.x+time+sin(15.*p.y))+cos(p.y*26.+time+wave*44.);
        float sparkle=smoothstep(1.79,2.,light);
        water*=.74+.26*smoothstep(.15,.54,length(p-vec2(1.83,-.6)));
        water*=.74+.26*smoothstep(.15,.54,length(p-vec2(-1.83,-.7)));
        water*=.69+.31*smoothstep(.1,.37,d);
        gl_FragColor=vec4(mix(water,vec3(.94,1.,1.),min(1.,edge+.75*rings+.74*sparkle)),1.);
      }`
  });
  const pool=new T.Mesh(new T.CircleGeometry(2.22,64),material);
  pool.position.y=.406;
  pool.rotation.x=-Math.PI/2;
  root.add(pool);
  return (t,strength,splash)=>{
    const a=-.76+.087*Math.sin(1.54*t);
    duck.position.set(1.72*Math.sin(a),.414+.014*Math.sin(t*4)+.15*splash,1.72*Math.cos(a));
    duck.rotation.set(.07*Math.cos(3*t),-.41+.16*Math.sin(t*1.54),.083*Math.sin(4*t)+.32*splash);
    time.value=t;
    rain.value=strength;
    wake.value.set(duck.position.x,duck.position.z);
  };
}

// A thin film with a transparent centre, coloured rim and two softbox
// reflections. Billboards share one draw call, including the tiny bubbles.
function soapFilm() {
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        vec4 centre=modelViewMatrix*instanceMatrix[3];
        centre.xy+=p*instanceMatrix[0].x*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        float r=length(p),aa=fwidth(r);
        float film=smoothstep(.45,1.,r);
        vec3 c=mix(vec3(.98,.66,1.),vec3(.52,.95,1.),smoothstep(-.9,.4,p.y+.38*p.x));
        float glint=1.-smoothstep(.1,.22,length((p-vec2(-.38,.54))*vec2(.84,1.23)));
        glint+=1.-smoothstep(.04,.11,length(p-vec2(-.62,.26)));
        glint+=smoothstep(.37,.66,-p.y)* (1.-smoothstep(.02,.1,abs(r-.76)));
        glint+=smoothstep(.83,.96,r);
        gl_FragColor=vec4(mix(c,vec3(1.),min(1.,glint)),
          min(1.,.13+.56*film+glint)*(1.-smoothstep(1.-aa,1.,r)));
      }`
  });
}

export function bathWater(root,kit,duck) {
  const pool=surface(root,duck);
  const dot=new T.Object3D();
  function batch(geometry,material,count) {
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  }
  const spray=batch(kit.round,new T.MeshPhongMaterial({
    specular:0xffffff,shininess:28,transparent:true,opacity:.83,depthWrite:false
  }),96);
  const bubbles=batch(new T.PlaneGeometry(2,2),soapFilm(),64);
  const foam=batch(kit.round,new T.MeshPhongMaterial({color:0xf2ffff,shininess:24}),96);
  function bead(mesh,x,y,z,r,h=r,tilt=0) {
    dot.position.set(x,y,z);
    dot.scale.set(r,h,r);
    dot.rotation.z=tilt;
    dot.updateMatrix();
    mesh.setMatrixAt(mesh.count++,dot.matrix);
  }
  foam.name='lather';
  spray.name='shower';
  bubbles.name='bubbles';
  const layers=[foam,spray,bubbles];
  // Leave the landing clear. Pick suds by their resting positions so
  // bobbing across the edge of the gap never removes a visible bead.
  const rim=[],radius=1.99;
  for(let i=0;i<42;i++){
    const s=Math.sin(i*2.4),c=Math.cos(i*2.4);
    if(radius*c>1.77 || radius*s<-.72 && radius*c>.55)continue;
    rim.push({i,s,c,size:.088+.052*Math.cos(13*i)});
  }
  function update(t,{flow,water,splash,soap,lather,offset,scrub,gargle,shine}) {
    for(const layer of layers)layer.count=0;
    pool(t,flow,Math.sin(Math.PI*splash));
    spray.material.color.set(water==='cold'?0x52acff:water==='hot'?0xffab82:0x61eaff);
    if(flow){
      // Ten jets leave the holes in the plate. Each breaks into beads
      // at the crown, then fans out under gravity past the cheeks.
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,s=Math.sin(a),c=Math.cos(a);
        for(let j=0;j<4;j++){
          const f=(t*2.9+i*.37+j*.25)%1;
          const r=.404+.143*f;
          bead(spray,r*s,3.097-.89*f*(.6+.4*f),r*c,.023*flow,(.088+.069*f)*flow,.16*s);
        }
        // Split the front streams to clear the eyes and beak.
        const side=c>.65 ? (s<0?-1:1) : s;
        for(let j=0;j<3;j++){
          const f=(t*1.48+j/3+i*.751)%1;
          const r=.54+f*(.91+.25*Math.sin(4*i));
          bead(spray,side*r,2.21+.61*f-2.42*f*f,c*.56,.041*flow,(.048+.063*f)*flow,.43*side);
        }
      }
    }
    if(splash<1){
      for(let i=0;i<24;i++){
        const u=splash,side=i%2?1:-1;
        bead(spray,side*(.48+u*(.9+i%5*.29)),.51+u*(5+i%4)-7.8*u*u,.85+.53*Math.cos(i),
          .056*(1-u*u),.094*(1-u*u),side*(u-.5)*2.8);
      }
    }
    for(const {i,s,c,size} of rim){
      const r=radius+.107*Math.sin(19*i+t);
      const x=r*s,z=r*c;
      bead(foam,x,.434+.026*Math.sin(i+t*3),z,size);
      if(i%4===0)bead(bubbles,x,.51+size,z,size*.79);
    }
    if(soap<1){
      // Stagger the beads from the pump to the crown in a single arc.
      for(let i=0;i<9;i++){
        const f=(soap-i*.036)/.71;
        if(f<0 || f>1)continue;
        bead(foam,1.318-1.23*f,1.98+f*(2.36-2*f),-.6+.88*f+.7*Math.sin(f*Math.PI),.092-.006*i);
      }
    }
    if(lather){
      for(let i=0;i<33;i++){
        const a=i*2.4,r=Math.sqrt(i/33),x=.626*r*Math.sin(a);
        const y=2.175+(.375*(1-r)+.024*Math.cos(5*t+i))*lather;
        const z=.235+.409*r*Math.cos(a);
        const radius=(.154+.059*Math.sin(i*13))*lather;
        bead(foam,x*lather+offset,y,z,radius);
        if(i%4===0)bead(bubbles,x*lather+offset,y+radius,z+.081,radius*.72);
      }
    }
    if(scrub || gargle){
      for(let i=0;i<14;i++){
        const f=(t*1.42+i*.373)%1;
        const x=(i%2?1:-1)*(.115+f*(.26+.34*Math.sin(i)));
        if(gargle)bead(bubbles,x,1.534+.48*f*f,1.138+f*.34,(.044+.057*Math.sin(f*Math.PI))*(1-f*f));
        else bead(foam,x*scrub,1.357+.18*f+.071*Math.sin(i*8),1.24,.057*(1-f*f));
      }
    }
    // Rise outside the face. Shrink at both ends so a loop never pops in.
    for(let i=0;i<16;i++){
      const f=(t*(.23+.042*(i%4))+i*.38197)%1;
      const side=i%2?1:-1;
      const x=1.16+i%3*.562+.106*Math.sin(t*2+i);
      const r=(.076+.054*Math.cos(i*7)+.043*lather+.048*shine)*Math.sin(Math.PI*f);
      bead(bubbles,side*x,.47+2.7*f,i%3===1?-.87:.53+.58*Math.sin(i),r);
    }
    for(const layer of layers){
      layer.visible=layer.count>0;
      layer.instanceMatrix.needsUpdate=true;
    }
  }
  return update;
}
