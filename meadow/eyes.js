import * as T from 'three';

// Paint the iris and both lids on a curved lens. Gaze stays within the
// eyelids, even during a blink or a turn away from the camera.
const vertexShader=`
  varying vec2 p;
  void main() {
    p=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const fragmentShader=`
  varying vec2 p;
  uniform vec3 rim,iris;
  uniform vec2 gaze;
  uniform float blink,joy,tilt;
  float edge(float d) {
    float aa=max(.012,.53*fwidth(d));
    return smoothstep(-aa,aa,d);
  }
  void main() {
    float r=length(p);
    vec3 ink=vec3(.105,.055,.17);
    vec3 shell=rim*(.9+.24*p.y-.08*p.x);
    shell=mix(shell,ink,.44*smoothstep(.89,1.,r));
    shell+=.19*edge(p.y-.61)*edge(.06-abs(r-.88));
    vec2 v=p-gaze;
    float l=length(v);
    vec3 colour=mix(iris,ink,smoothstep(-.28,.42,v.y)*.7);
    colour+=vec3(.21,.17,.07)*edge(-v.y-.32);
    colour=mix(colour,ink,edge(l-.55));
    colour=mix(colour,ink,edge(.36-length(v-vec2(0.,.035))));
    colour=mix(colour,vec3(1.),edge(.113-length(v-vec2(-.19,.235))));
    colour=mix(colour,vec3(1.,.97,.84),edge(.067-length(v-vec2(.195,-.115))));
    vec3 white=vec3(1.,.995,.97)-vec3(.08,.11,.06)*smoothstep(.32,.81,p.y);
    colour=mix(colour,white,edge(l-.589));
    float arch=p.y-.13+.92*p.x*p.x;
    vec3 happy=mix(white,ink,edge(.115-abs(arch))*edge(.58-abs(p.x)));
    colour=mix(colour,happy,joy);
    float top=mix(.712+tilt*p.x-.26*p.x*p.x,.09,blink);
    float bottom=mix(-.75+.09*p.x*p.x,.08,blink);
    float opening=max(r-.818,max(p.y-top,bottom-p.y));
    colour=mix(colour,ink,edge(opening+.024)*.8);
    colour=mix(colour,shell,edge(opening));
    gl_FragColor=vec4(colour,1.);
  }
`;

export function eye(parent,geometry,accent,iris,tilt) {
  const uniforms={
    rim:{value:new T.Color(accent).convertLinearToSRGB()},
    iris:{value:new T.Color(iris).convertLinearToSRGB()},
    gaze:{value:new T.Vector2()},tilt:{value:tilt},blink:{value:0},joy:{value:0}
  };
  const lens=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}));
  lens.scale.set(.241,.246,.116);
  parent.add(lens);
  return (x,y,blink,smile)=>{
    uniforms.gaze.value.set(x,y);
    uniforms.blink.value=blink;
    uniforms.joy.value=smile?1:0;
  };
}
