import { Color } from 'three';
import { dirtLevel } from '../public/cleanliness.js';
import { clamp } from './trail.js';

// Centres on the unposed unit sphere, radius and dirt level at first
// appearance. Continue around the sides and back for turns on the trail.
const spots=[
  [-.55,-.42,.72,.265,0],[-.34,-.52,.78,.135,0],[-.28,-.31,.91,.075,0],
  [.62,.56,.55,.23,.12],[.44,.67,.6,.11,.12],
  [.26,-.68,.69,.26,.26],[.48,-.58,.66,.1,.26],[.05,-.57,.82,.07,.26],
  [-.8,.36,.48,.22,.45],[.69,-.26,.67,.27,.54],[-.22,.74,.63,.18,.65],
  [.94,-.32,-.07,.32,.09],[-.92,-.26,-.28,.36,.21],
  [.54,.14,-.83,.35,.18],[.33,.35,-.88,.16,.19],[-.39,-.44,-.81,.31,0],
  [-.63,.52,-.58,.26,.52],[.47,-.71,-.52,.23,.52]
];

// Sample once per tuft so its roots and tip wash together. Retain the clean
// colours so repeated washes restore the original markings exactly.
export function mudMask() {
  const stains=[];
  function sample(x,y,z,first,count) {
    let strength=0,onset;
    for(const [a,b,c,r,start] of spots) {
      const d=((x-a)**2+(y-b)**2+(z-c)**2)/(r*r);
      if(d>=1.45)continue;
      const mass=1-d+.23*Math.sin(35*x+17*z)*Math.sin(24*y-13*x);
      if(mass>strength){strength=mass;onset=start;}
    }
    if(strength<=0)return;
    const hue=Math.sin(x*24+z*15+y*18);
    const clay=new Color(0x71351c).lerp(sand,.36+.27*hue);
    stains.push({first,count,onset,strength,y,clay});
  }
  function bind(colors) {
    const original=colors.array.slice();
    let lastLevel=0,lastRinse=0;
    return (clean,rinse=0)=>{
      const level=dirtLevel(clean);
      if(level===lastLevel && (lastRinse===rinse || !level))return;
      lastLevel=level;
      lastRinse=rinse;
      for (const {first,count,onset,strength,y,clay} of stains) {
        const growth=clamp((level-onset)/.48,0,1);
        const edge=clamp((strength-.38*(1-growth))*4,0,1);
        const remaining=clamp((1.23-y-2.55*rinse)*3.5,0,1);
        const amount=growth*edge*remaining;
        for(let i=first;i<first+count;i++) {
          const shade=i===first+2?1.36:1;
          colors.setXYZ(i,
            original[3*i]*(1-amount)+clay.r*shade*amount,
            original[3*i+1]*(1-amount)+clay.g*shade*amount,
            original[3*i+2]*(1-amount)+clay.b*shade*amount);
        }
      }
      colors.needsUpdate=true;
    };
  }
  return {sample,bind};
}
const sand=new Color(0xc57739);
