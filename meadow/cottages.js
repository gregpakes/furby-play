import * as T from 'three';
import { extensions } from './construction.js';
import { trail, terrain, cottages, doorstep } from './trail.js';
import { cottageThemes, cottageShapes } from './cottage-themes.js';

const cream=0xfff4cd,gold=0xffc54a,rose=0xff76a9,mint=0x66efd7;

export function buildCottages(scene,shapes,dome) {
  const {plant,part,round,stem,box,star,leaf,ring}=shapes;
  const {rainbow,jewel,flameCharm,crescent,cloud}=cottageShapes(round);
  return cottages.map((x,i)=>{
    const size=.92+.09*Math.sin(x),theme=cottageThemes[i];
    const {roof,trim,wall,motif}=theme;
    // Set the threshold on the front slope. The ground can rise or fall
    // between the back of a cottage and the first stone on its path.
    const z=trail(x)+doorstep(x)-2.17,y=terrain(x,z+1.35*size);
    const place=(shape,c,dx,dy,dz,w,h=w,d=w,rz=0,ry=0,rx=0)=>
      plant(shape,c,x+dx*size,y+dy*size,z+dz*size,w*size,h*size,d*size,rz,ry,rx);
    const plaster=new T.Color(cream).lerp(new T.Color(roof),.44);
    place(stem,wall,0,-.23,0,1.24,.68,1.24);
    place(stem,plaster,0,1,0,1.18,2.28,1.18);
    place(round,trim,0,2,0,1.75,.21,1.75);
    place(dome,roof,0,2.08,0,1.68,1.54,1.68);

    // A round attic window and a clear archway stay in the same place
    // across all eight silhouettes so the door zoom lands on the handle.
    place(round,roof,0,.65,1.115,.56,.91,.139);
    place(round,wall,0,.59,1.186,.43,.79,.125);
    place(round,gold,-.235,.62,1.315,.084);
    place(round,cream,0,2.59,1.72,.51,.51,.235);
    place(round,wall,0,2.59,1.81,.426,.43,.19);
    const pane=part(scene,round,0x52cfff,x,y+2.59*size,z+1.928*size,.335*size,.333*size,.119*size);
    pane.material=pane.material.clone();
    place(box,cream,0,2.59,2.043,.061,.68,.051);
    place(box,cream,0,2.59,2.043,.68,.061,.051);
    for(let step=0;step<3;step++){
      const front=z+1.41+step*.46;
      plant(round,step%2?0xffcb83:0xf3b367,x,terrain(x,front)+.025,front,.59,.085,.29);
    }

    // The family roofline is recognisable before the first egg hatches.
    for(const s of [-1,1]) {
      place(round,wall,.86*s,1.21,.79,.29,.325,.177);
      place(round,0x72e3ff,.863*s,1.21,.825,.231,.257,.17);
      place(round,0xfff9ed,.8*s,1.3,.965,.057);
      const side=s*1.04;
      switch(motif) {
        case 'sprout':
          place(leaf,s===1?0x99df35:0x2bc28b,.36*s,3.6,0,.32,.72,.25,-s*1.02);
          for(let j=0;j<6;j++){
            const a=j*Math.PI/3;
            place(round,s<0?rose:cream,side+.25*Math.sin(a),2.65+.25*Math.cos(a),1.34,.17,.22,.14,-a);
          }
          place(round,gold,side,2.65,1.49,.21);
          break;
        case 'cloud':
          cloud(place,side,2.41,1.69,.59);
          break;
        case 'paw':
          place(leaf,wall,1.02*s,3.24,0,.59,.84,.39,-s*.42);
          place(leaf,rose,1.055*s,3.25,.16,.4,.63,.33,-s*.42);
          for(const j of [-1,0,1]) {
            place(round,wall,1.06*s,2.6+.17*j,1.38,.49,.047,.055,s*j*.32);
          }
          break;
        case 'crown':
          place(leaf,gold,s*.8,3.38,.87,.42,.82,.23,-s*.68);
          place(round,cream,s*1.3,3.95,.95,.15);
          place(star,gold,side,2.57,1.39,.34,.34,.35,-s*.26);
          break;
        case 'moth':
          place(leaf,0x8749de,s*1.32,3.09,.48,.68,1.16,.25,-s*.87);
          place(round,rose,s*1.64,2.26,.57,.52,.62,.24,s*.62);
          place(round,mint,s*1.54,3.26,.73,.29,.29,.09);
          place(star,cream,s*.91,2.72,1.46,.21,.21,.19);
          break;
        case 'flame':
          place(star,gold,side,2.65,1.36,.33,.33,.33,-s*.26);
          break;
        case 'planet':
          place(round,s===1?rose:0xb39cff,s*1.69,2.65,.13,.34);
          place(star,cream,s*.8,3.12,1.05,.23,.23,.23,s*.29);
          break;
        case 'sun':
          for(let j=1;j<=5;j++){
            const a=j*.327;
            place(leaf,0xff9b24,s*1.68*Math.sin(a),2.15+1.65*Math.cos(a),.12,.29,.56,.22,-s*a);
          }
          place(round,cream,side,2.53,1.34,.22,.16,.15);
          break;
      }
    }
    if(motif==='crown'){
      place(leaf,gold,0,3.47,.89,.48,.64,.23);
      place(round,gold,0,3.21,1.31,1.03,.24,.23);
      place(jewel,roof,0,3.35,1.57,.215,.28,.135);
    }
    if(motif==='cloud')rainbow(place,0,2.51,1.55,1.36,.18);
    if(motif==='flame')flameCharm(place,0,3.57,1.15,.73,0xf43a24);
    if(motif==='planet')place(ring,mint,0,2.51,0,2.21,2.21,2.21,0,.42,1.12);
    if(motif==='sun')place(leaf,0xff9b24,0,3.79,.12,.3,.51,.22);

    const plot=shapes.group(scene,x,y,z);
    plot.scale.setScalar(size);
    const upgrade=extensions(plot,shapes,theme,plaster,add=>{
      for(const side of [-1.04,1.04]){
        switch(motif){
          case 'sprout':
            add(round,0x39c989,side,.16,1.16,.53,.52,.5);
            add(round,0xff4868,side,.58,1.25,.37,.26,.36);
            add(round,cream,side,.68,1.55,.085);
            break;
          case 'cloud':
          case 'sun':
            cloud(add,side,.28,1.11,.6);
            break;
          case 'paw':
            for(const j of [-1,0,1])add(round,cream,side+.27*j,.51-.1*j*j,1.17,.16,.19,.21);
            add(round,cream,side,.16,1.16,.48,.37,.32);
            add(round,rose,side,.18,1.41,.31,.22,.14);
            break;
          case 'crown':
            add(jewel,side<0?mint:rose,side,.46,1.08,.56,.59,.54,0,.49);
            add(ring,gold,side,.46,1.08,.49,.49,.49,0,0,Math.PI/2);
            break;
          case 'moth':
            add(crescent,gold,side,.45,1.06,.51,.51,.65,side*.16);
            add(star,cream,side+.17,.61,1.21,.14,.14,.15);
            break;
          case 'flame':
            flameCharm(add,side,.44,1.18,.55,0xf43a24);
            break;
          case 'planet':
            add(star,gold,side,.43,1.13,.53,.53,.74,-side*.24);
        }
      }
    });
    upgrade({level:0});
    return {x,y,z,size,theme,upgrade,light(on){
      pane.material.color.set(on?0xffeb75:0x52cfff);
      pane.material.emissive.set(on?0xffb631:0x000000);
    }};
  });
}
