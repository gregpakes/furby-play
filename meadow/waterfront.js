import * as T from 'three';
import {pond, dock, hut, landing, bank, falls, water} from './lake.js';

// Keep the whole loop in the channel, clear of the landing and the cast.
export function swimDuck(duck,t){
  // Reduced motion holds the first pose in view beyond the fishing rod.
  const angle=t*.41-1.75,cos=Math.cos(angle),sin=Math.sin(angle);
  duck.position.set(falls.x+2.95*cos,water+.126+.04*Math.sin(t*3),-6.45+1.32*sin);
  duck.rotation.y=Math.atan2(-1.32*cos,-2.95*sin);
}

// A level crossing with a second run of boards going back to the harbour.
// Leave the junction open for walkers and the middle of the lake for casts.
export function boardwalk({plant,box,stem,bud,round}){
  const {left,right,half,y,z}=dock;
  const post=(x,z)=>{
    plant(stem,0x86422b,x,y-.39,z,.163,1.52,.163);
    plant(stem,0xbd6036,x,y+.29,z,.174,.13,.174);
    plant(stem,0xffc575,x,y+.365,z,.177,.044,.177);
    plant(stem,0xca7142,x+.018,y+.39,z,.094,.012,.085);
  };
  const wood=[0xe27940,0xf59350,0xee8642,0xe97f43,0xffa452];
  const boards=44,span=(right-left)/boards;
  for(const side of [-1,1]){
    plant(box,0x89422e,(left+right)/2,y-.28,z+side*(half-.17),right-left,.27,.22);
  }
  for(let i=0;i<boards;i++) {
    const x=left+(i+.5)*span;
    plant(box,wood[i%wood.length],x,y-.102,z,span-.009,.204,2*half+.038*Math.sin(i*1.16));
    for(const side of [-1,1]){
      if(side<0 && Math.abs(x-hut.x)<hut.half)continue;
      plant(bud,0x854439,x,y,z+side*(half-.21),.043,.018,.043);
      if(i%6===2 && (side>0 || Math.abs(x-pond)>1.5))post(x,z+side*half);
    }
  }
  const end=landing.back,length=z-half-end;
  for(const side of [-1,1]){
    const x=hut.x+side*hut.half;
    plant(box,0x89422e,x,y-.28,end+length/2,.23,.27,length);
    post(x,z-half);
    post(x,end+.37);
    post(x,end+length*.51);
  }
  for(let i=0;i<12;i++){
    const depth=end+(i+.5)*length/12;
    plant(box,wood[i%wood.length],hut.x,y-.102,depth,2*hut.half,.204,length/12-.009);
  }
  // A short landing extends past the hut over the water. Keep the
  // bollards out of the approach and leave room for the upgraded wings.
  const {left:edge,width,depth}=landing;
  for(let i=0;i<6;i++){
    plant(box,wood[(i+2)%wood.length],edge+(i+.5)*width/6,y-.102,end+depth/2,width/6-.009,.204,depth);
  }
  for(const v of [end+.12,end+depth-.13]){
    plant(box,0x89422e,edge+width/2,y-.28,v,width,.27,.22);
    post(edge+width-.14,v);
  }
  const cream=0xfff2c2,lifebelt=new T.TorusGeometry(1,.29,7,24);
  for(const [x,depth] of [[hut.x-hut.half,end+length*.51],[right-3.2,z-half]]){
    plant(stem,cream,x,y+.62,depth,.063,1.21,.063);
    plant(lifebelt,0xff5538,x,y+.99,depth,.37);
    for(let j=0;j<4;j++) {
      const angle=Math.PI*(.25+j*.5);
      plant(round,cream,x+.37*Math.cos(angle),y+.99+.37*Math.sin(angle),depth,.131,.095,.127,angle);
    }
  }
}

export function lakeside(art,kit) {
  const {plant,round,leaf,bud,stem}=kit;
  boardwalk(kit);
  // Stagger low bluffs on the two bends, with a notch at the head of
  // the channel for the cascade. Keep the middle open down to the water.
  for(const side of [-1,1]) {
    for(let j=0;j<3;j++) {
      const x=falls.x+side*(2.57+j*1.35);
      const y=4.79-j*1.23,z=falls.z-4.21+j*1.19;
      plant(art.bluff,0xbf729f,x,-1.3,z,2.25,y+1.76,2.54);
      plant(art.crown,0x82dc36,x,y+.43,z,2.35,.68,2.67);
      for (const dir of [-1,0,1]) {
        plant(leaf,dir?0x37c594:0xaedb24,x+.37*dir,y+1.18,z,.313,.66,.326,-.63*dir);
      }
      for(let k=0;k<6;k++) {
        const a=(k-2.5)*.44;
        const u=x+2.28*Math.sin(a),v=z+2.52*Math.cos(a);
        plant(leaf,0x91df34,u,y+.13,v,.32,.51+.17*Math.sin(2*k),.248,0,a,2.89);
        if(k%2===0)plant(bud,0xff91ae,u,y+.48,v+.08,.13,.17,.15);
      }
    }
  }
  plant(round,0x42d6ea,falls.x,5.12,falls.z-4.47,2.06,.36,1.54);
  for(let i=0;i<15;i++){
    plant(round,0xb3f9fd,falls.x-2.1+i*.3,water+.08,falls.z+.16*Math.cos(i*3),.47,.26+.12*Math.sin(i),.51);
  }
  // Small headlands break up the long channel. Each rock sits below a
  // cap of grass and has a little pale ledge at the waterline.
  for(const [side,z,r,h] of [[-1,-16,3.22,2.05],[-1,-13.7,2.36,1.28],[1,-19,3.32,3.02],[1,-16.4,2.3,1.96]]){
    const x=bank(z,side)+side*r*.68;
    plant(art.bluff,0xe27c5d,x,water-.56,z,r,h+.56,r*.85,0,z);
    plant(round,0x84dc27,x,water+h,z,r*1.08,.57,r*.91);
    plant(round,0xffdca2,x,water-.03,z,r*1.11,.21,r*.91);
    for(const dx of (h>1.9?[-.34,.13,.5]:[.26])){
      const height=1.08+.49*Math.sin(8*dx+z);
      plant(leaf,dx<0?0x14a995:0x69cb3b,x+dx*r,water+h+height,z+.34,.48,height,.54,.13);
    }
  }
  // Little clusters on either side of the open water.
  for(const [side,z] of [[-1,-13],[-1,-10],[1,-11],[1,-8.8],[1,-3],[-1,3.7],[1,4.2],[1,6],[-1,6.7]]) {
    const x=bank(z,side);
    for(let i=0;i<3;i++){
      const u=x-(.58+i*.54)*side,v=z+.36*Math.cos(i*4+z);
      plant(round,0x47aa5b,u,water+.026,v,.43-.06*i,.051,.34-.045*i);
      if(i===1)for(let j=0;j<5;j++)plant(bud,0xffabd6,u+.098*Math.sin(j*1.26),water+.141,v+.098*Math.cos(j*1.26),.098,.12,.102);
      const w=x-.22*side;
      plant(stem,0x529239,w,water+.34,v,.025,1.08,.025);
      plant(round,0x9e5436,w,water+.88,v,.064,.19,.064);
    }
    plant(round,0xf5b285,x+.16*side,water+.09,z,.47,.29,.41);
  }
}
