import { clamp, level, trail, libraryX, theatreX, toiletX } from './trail.js';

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
  const library=clamp(1-Math.abs(x-libraryX)/6,0,1);
  camera.position.set(x+(1-rise-library*library*(3-2*library))*3.94*Math.sin(x*.183),level(x)*.42+lift+.283*depth+1.38*rise,z*.39+depth);
  const marquee=clamp(1-Math.abs(x-theatreX)/7,0,1);
  camera.lookAt(x,y+.154*depth+.93*marquee*marquee*(3-2*marquee)+2.39*rise,z);
  camera.updateMatrixWorld();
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
