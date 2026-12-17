import { clamp, level, routeX, trail, libraryX, eggX, theatreX, millX, groveX, pond, toiletX, ridgeX, bathX, clubSites,
  terrain, bounds, laneAt, inPond } from './trail.js';
import { dock, onDock, water } from './lake.js';

// Keep the lens and the position of the ground underfoot consistent. Dolly
// back on narrow screens so the three friends fit across the opening shot.
export const distances={close:16,wide:20.5,far:24.5};
export function cameraDepth(aspect,view) {
  return distances[view]*clamp(.69/aspect,1,1.36);
}

function near(distance,reach){
  const t=clamp(1-distance/reach,0,1);
  return t*t*(3-2*t);
}

export function frameTrail(camera,x,depth,lift) {
  const y=level(x)+lift,z=trail(x);
  // Travel on a shallower curve than the path, so the near bends actually
  // come towards us. Ease round the hills instead of matching each bump.
  const rise=near(Math.abs(x-toiletX),10);
  // Face the arch head-on and leave space above it for a rider's ears.
  const arch=near(Math.abs(x-ridgeX),10);
  // Frame the piano on the left and both ends of the slide on the right.
  // Fit them in Close, then preserve the extra distance chosen
  // for Wide and Far. Clamping each view separately collapses them on phones.
  const extraWidth=32.5/camera.aspect-4-cameraDepth(camera.aspect,'close');
  depth+=arch*Math.max(0,20-depth,extraWidth);
  const centre=x-3.5*arch;
  const grove=near(Math.abs(x-groveX),8);
  const lake=near(Math.max(0,Math.abs(x-pond-3)-4),9);
  const u=routeX(x);
  const flying=near(Math.abs(x-clubSites.flying),8);
  const headOn=near(Math.min(Math.abs(x-libraryX),Math.abs(x-eggX)),6);
  const sweep=(1-rise-arch-headOn-lake)*3.94*Math.sin(u*.183);
  // Look down into the hollows. Stay low enough to reach the supplies
  // in the orchard and swipe across the arch from the bath.
  const low=near(Math.min(Math.abs(x),Math.abs(x-bathX),Math.abs(x-clubSites.flying)),11);
  const angle=(1-arch)*(1-low)*(.047+.03*Math.sin(u*.24));
  const eye=level(x)*.42+lift+(.283+angle-.078*lake)*depth+1.38*rise;
  camera.position.set(centre+sweep-1.8*grove,eye,z*.39+depth);
  const marquee=near(Math.abs(x-theatreX),7);
  const overlook=near(Math.min(Math.abs(x-millX),Math.abs(x-eggX)),10);
  const target=y+.154*depth+.72*overlook+.93*marquee+.96*rise+.47*flying;
  camera.lookAt(centre,target+arch*(.79-.14*Math.max(0,depth-20.5)),z);
  camera.updateMatrixWorld();
  return depth;
}

// A ray can cross the boards, the water and the lake bed in that order.
// Check the two flat surfaces first. Only the hillside needs refinement.
export function pickTrail(ray,point) {
  const {origin,direction}=ray;
  ray.at((dock.y-origin.y)/direction.y,point);
  if(!onDock(point.x,point.z-dock.z)){
    ray.at((water-origin.y)/direction.y,point);
    if(!inPond(point.x,point.z-trail(point.x))){
      let near=0,far=origin.z+25;
      for(let i=0;i<14;i++){
        const distance=(near+far)/2;
        ray.at(distance,point);
        if(point.y>terrain(point.x,point.z))near=distance;
        else far=distance;
      }
    }
  }
  const x=bounds(point.x),d=laneAt(x,point.z-trail(x));
  return {x,d,kind:inPond(x,d)?'swim':'walk'};
}

// Keep short drags and wheel scrolling precise even on wide displays.
// Picking and throwing always use the actual size of a projected metre.
export function panScale(width,pixelsPerMetre) {
  return Math.max(pixelsPerMetre,width/14);
}

// Use the whole drag so reversing course retraces the same ground. After
// the first fifth of the screen, ease in up to 28 extra metres by full reach.
export function panDistance(dx,scale,touchWidth) {
  const drag=dx/scale;
  if(!touchWidth)return drag;
  const reach=near(touchWidth-Math.abs(dx),touchWidth*.8);
  return drag+Math.sign(dx)*28*reach;
}

// Let a short hop play out inside the frame. Reserve room for the character
// and the camera's easing distance during the fastest throw on a phone.
export function followAim(previous,x,span,destination) {
  // Keep a tapped cap in view while a visible friend walks towards it.
  // Off-screen friends enter at the edge, then we track the actual bounce.
  const room=destination==='spring'?Math.max(0,span*.5-2):clamp((span-5)*.2,0,2.65);
  return clamp(previous,x-room,x+room);
}
