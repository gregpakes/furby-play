// World-space layout shared by the banks, water, timber and foot placement.
export const pond=38.5, water=-.35, swimDepth=-3.6;
export const dock={left:29.1,right:55.2,z:.55,y:.26,half:1.62};
export const hut={x:32.1,z:-8.5,half:1.48,front:1.8};
export const landing={left:hut.x+hut.half,back:hut.z+hut.front,width:3.24,depth:2.48};
export const falls={x:pond+2.78,z:-22.4};

export function onDock(x,d) {
  if(x<dock.left || x>dock.right)return false;
  const z=dock.z+d;
  if(Math.abs(d)<=dock.half)return true;
  if(z<landing.back || d>0)return false;
  return Math.abs(x-hut.x)<=hut.half ||
    (x>=landing.left && x<=landing.left+landing.width && z<=landing.back+landing.depth);
}

// Line up with the crossing before leaving land. The western cove
// reaches behind the first planks, towards the last mushroom.
function bankTurns(p){
  if(Math.abs(p.d)<=dock.half)return [];
  if(p.x<=dock.left)return [{x:p.d<0?dock.left-2:dock.left,d:0}];
  if(p.x>=dock.right)return [{x:dock.right,d:0}];
  // At the two little beaches alongside the boards, follow the bank
  // out of the cove before turning onto the crossing.
  const x=p.x<pond?dock.left+2:dock.right-1.5;
  return [{x,d:p.d},{x,d:0}];
}

// Walk around the inside corners instead of cutting across the water.
export function dockTurns(from,to,swimming){
  if(Math.max(from.x,to.x)<=dock.left || Math.min(from.x,to.x)>=dock.right)return;
  const pier=p=>p.d< -dock.half && onDock(p.x,p.d);
  const turns=[];
  const junction={x:hut.x,d:0};
  const corner={x:hut.x,d:landing.back+landing.depth/2-dock.z};
  if(pier(from) && pier(to)){
    if((from.x>landing.left || to.x>landing.left) &&
        Math.max(from.d,to.d)>landing.back+landing.depth-dock.z)turns.push(corner);
    return turns;
  }
  if(pier(from)){
    if(from.x>landing.left)turns.push(corner);
    turns.push(junction);
  }else if(!swimming)turns.push(...bankTurns(from));
  if(pier(to)){
    turns.push(junction);
    if(to.x>landing.left)turns.push(corner);
  }else if(!swimming)turns.push(...bankTurns(to).reverse());
  return turns.length?turns:undefined;
}

// The channel narrows and bends below the falls, then opens out into a
// shallow cove. Measure from each bank in metres to keep a narrow beach
// even where the lake is wide.
export function bank(z,side) {
  const bay=Math.exp(-(((z+3)/9.8)**2));
  const bend=1.24*Math.sin(z*.34)-.62*Math.cos(z*.5);
  const sandbar=(side>0?2.76:3.6)*Math.exp(-(((z+8)/3.4)**2));
  return falls.x+bend+side*(4.37+(side<0?6.77:8.26)*bay)-sandbar;
}
export function shore(x,z) {
  if(x<pond-16 || x>pond+20 || z>13 || z< -29)return Infinity;
  const near=z>7?z-10.2+.78*Math.sin((x-pond)*.68):z-10;
  const edge=Math.max(x-bank(z,1),bank(z,-1)-x,near,-24-z);
  return 1+edge*.24;
}
