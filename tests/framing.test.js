import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {cameraDepth,frameTrail,panScale,panDistance,followAim} from '../meadow/framing.js';
import {pathFloor,trail} from '../meadow/trail.js';

function projection(aspect,view) {
  const camera=new PerspectiveCamera(33,aspect,.1,150);
  frameTrail(camera,0,cameraDepth(aspect,view),0);
  return (x,d,y)=>new Vector3(x,pathFloor(x,d)+y,trail(x)+d).project(camera);
}

test('Wide leaves a clear lower path and room above a throw',()=>{
  for (const aspect of [4/3,16/9,844/390]) {
    const project=projection(aspect,'wide');
    const feet=project(0,.55,0);
    const fraction=(project(0,.55,2.06).y-feet.y)/2;
    assert.ok(fraction>.14 && fraction<.17);
    assert.ok((1-feet.y)/2>.72 && (1-feet.y)/2<.78);
    assert.ok(project(0,.55,6.1).y<.8);
  }
});

test('camera distances stay distinct and the opening group fits in portrait',()=>{
  for(const aspect of [390/844,320/568,768/1024,844/390]) {
    const heights=['close','wide','far'].map(view=>{
      const project=projection(aspect,view);
      if (view!=='close') {
        assert.ok(project(-2.8,.93,1).x> -1);
        assert.ok(project(2.68,.08,1).x<1);
      }
      return project(0,.55,2).y-project(0,.55,0).y;
    });
    assert.ok(heights[0]>heights[1] && heights[1]>heights[2]);
  }
});

test('long touch swipes cover more trail in either direction without speeding up small adjustments',()=>{
  for(const [width,unit] of [[390,50],[840,30]]) {
    const scale=panScale(width,unit);
    const short=width*.2,long=width*.8;
    assert.equal(panDistance(short,scale,width),short/scale);
    assert.equal(panDistance(long,scale,0),long/scale);
    const distance=panDistance(long,scale,width);
    assert.ok(distance>3*long/scale);
    assert.equal(panDistance(-long,scale,width),-distance);
  }
});

test('wheel scrolling stays measured and short hops leave the camera alone',()=>{
  assert.equal(840/panScale(840,30),14);
  assert.equal(panScale(390,50),50);
  assert.equal(followAim(0,2,22),0);
  assert.equal(followAim(0,4,22),1.35);
  assert.ok(followAim(0,4,7)>3.5);
});

test('a friend in view can approach the grove without pulling the camera back to the orchard',()=>{
  assert.equal(followAim(9,0,26,'spring'),9);
  assert.equal(followAim(9,0,8,'spring'),2);
  assert.equal(followAim(9,8.1,26),9);
  assert.ok(followAim(9,14,26)>9);
});
