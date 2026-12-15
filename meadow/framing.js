import { clamp, level, trail, libraryX, eggX, theatreX, toiletX, ridgeX } from './trail.js';

// Keep the lens and the position of the ground underfoot consistent. Dolly
// back on narrow screens so the three friends fit across the opening shot.
export const distances={close:16,wide:20.5,far:24.5};
export function cameraDepth(aspect,view) {
  return distances[view]*clamp(.69/aspect,1,1.36);
}

export function frameTrail(camera,x,depth,lift) {
  const y=level(x)+lift,z=trail(x);
  // Travel on a shallower curve than the path, so the near bends actually
  // come towards us. Ease round the hills instead of matching each bump.
  const hill=clamp(1-Math.abs(x-toiletX)/10,0,1);
  const rise=hill*hill*(3-2*hill);
  // Face the arch head-on and leave space above it for a rider's ears.
  const ridge=clamp(1-Math.abs(x-ridgeX)/10,0,1);
  const arch=ridge*ridge*(3-2*ridge);
  // Frame the piano on the left and both ends of the slide on the right.
  // Fit them in Close, then preserve the extra distance chosen
  // for Wide and Far. Clamping each view separately collapses them on phones.
  const extraWidth=32.5/camera.aspect-4-cameraDepth(camera.aspect,'close');
  depth+=arch*Math.max(0,20-depth,extraWidth);
  const centre=x-3.5*arch;
  const headOn=clamp(1-Math.min(Math.abs(x-libraryX),Math.abs(x-eggX))/6,0,1);
  camera.position.set(centre+(1-rise-arch-headOn*headOn*(3-2*headOn))*3.94*Math.sin(x*.183),level(x)*.42+lift+.283*depth+1.38*rise,z*.39+depth);
  const marquee=clamp(1-Math.abs(x-theatreX)/7,0,1);
  camera.lookAt(centre,y+.154*depth+.93*marquee*marquee*(3-2*marquee)+.96*rise+arch*(.79-.14*Math.max(0,depth-20.5)),z);
  camera.updateMatrixWorld();
  return depth;
}

// Limit how much of the trail one swipe can skip on wide displays.
// Picking and throwing always use the actual size of a projected metre.
export function panScale(width,pixelsPerMetre) {
  return Math.max(pixelsPerMetre,width/14);
}

// Let a short hop play out inside the frame. Reserve room for the character
// and the camera's easing distance during the fastest throw on a phone.
export function followAim(previous,x,span,destination) {
  // Keep a tapped cap in view while a visible friend walks towards it.
  // Off-screen friends enter at the edge, then we track the actual bounce.
  const room=destination==='spring'?Math.max(0,span*.5-2):clamp((span-5)*.2,0,2.65);
  return clamp(previous,x-room,x+room);
}
