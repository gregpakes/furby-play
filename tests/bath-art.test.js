import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, PerspectiveCamera } from 'three';
import { bathX, bathZ } from '../meadow/trail.js';
import { cleaningStation } from '../meadow/bath.js';
import { shapes } from '../meadow/shapes.js';

function setup() {
  const scene=new Scene(),camera=new PerspectiveCamera(33,1.5,.1,150);
  const station=cleaningStation(scene,shapes(),assert.fail);
  const mesh=name=>scene.getObjectByName(name);
  function frame(quiet=false,k=1) {
    camera.position.set(bathX,6,bathZ+14);
    station.update(camera,1/60,quiet,false,k);
  }
  return {scene,station,frame,mesh};
}

test('the dryer stays off the trail before and after a reduced-motion wash',()=>{
  const {scene,station,frame,mesh}=setup();
  const tool=mesh('hairdryer');
  function visible(){
    let found=false;
    scene.traverseVisible(o=>{if(o===tool)found=true;});
    return found;
  }
  frame(true,0);
  assert.equal(visible(),false);
  station.set('dry','right',2);
  frame(true);
  assert.equal(visible(),true);
  station.set('');
  frame(true,0);
  assert.equal(visible(),false);
});

test('rim suds stay visible throughout a full bobbing cycle',()=>{
  const {station,frame,mesh}=setup();
  station.set('shower','off',-1);
  frame();
  const foam=mesh('lather'),count=foam.count;
  assert.ok(count>0);
  for(let i=0;i<2*Math.PI*60;i++){
    frame();
    assert.equal(foam.count,count);
  }
});

test('foam grows, the rinse stops and even a mid-rinse splash fits the particle batches',()=>{
  const {station,frame,mesh}=setup();
  station.set('shampoo','right',2,10);
  frame();
  const foam=mesh('lather'),spray=mesh('shower'),bubbles=mesh('bubbles');
  const resting=foam.count;
  assert.ok(spray.count>0);
  station.set('brush','right',2,10);
  station.extra('foam',3);
  station.extra('splash');
  for(let i=0;i<100;i++){
    frame();
    for(const layer of [foam,spray,bubbles]){
      assert.ok(layer.count<=layer.instanceMatrix.count);
      assert.ok(layer.instanceMatrix.array.every(Number.isFinite));
    }
  }
  assert.ok(foam.count>resting);
  assert.equal(spray.count,0);
  assert.equal(station.seat.rinse,1);
  station.set('gargle','right',2);
  frame(true);
  assert.equal(foam.count,resting);
  const still=bubbles.instanceMatrix.array.slice();
  frame(true);
  assert.deepEqual(bubbles.instanceMatrix.array,still);
});
