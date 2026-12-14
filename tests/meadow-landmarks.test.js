import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { shapes } from '../meadow/shapes.js';
import { landscape } from '../meadow/landscape.js';
import { landmarks } from '../meadow/landmarks.js';
import { cameraDepth, frameTrail } from '../meadow/framing.js';
import { trail, level } from '../meadow/trail.js';

function build() {
  const scene=new T.Scene(),kit=shapes();
  const places=landmarks(scene,kit,landscape());
  kit.batch(scene);
  return {places,wheel:scene.getObjectByName('Windmill sails'),star:scene.getObjectByName('Rainbow star')};
}

function aim(x,point,aspect=844/390,view='wide'){
  const camera=new T.PerspectiveCamera(33,aspect,.1,150);
  frameTrail(camera,x,cameraDepth(aspect,view),0);
  const screen=point.clone().project(camera);
  assert.ok(Math.abs(screen.x)<1 && Math.abs(screen.y)<1);
  const pointer=new T.Raycaster();
  pointer.setFromCamera(screen,camera);
  return pointer.ray;
}

test('taps on the scenery leave the path free in both phone orientations',()=>{
  const {places,wheel,star}=build();
  for(const aspect of [390/844,844/390])for(const view of ['close','wide','far']){
    const ray=(x,p)=>aim(x,p,aspect,view);
    assert.equal(places.tap(ray(-23,wheel.position),true),true);
    assert.equal(places.tap(ray(31,star.position),true),true);
    assert.equal(places.tap(ray(31,star.position.clone().add(new T.Vector3(0,2.25,-.72))),true),true);
    assert.equal(places.groveTarget(ray(9,new T.Vector3(9,5,-4))),8.1);
    assert.equal(places.groveTarget(ray(9,new T.Vector3(11.8,3,-4))),10.6);
    for(const x of [-23,9,31]) {
      const path=ray(x,new T.Vector3(x,level(x),trail(x)));
      assert.equal(places.tap(path,false),false);
      assert.equal(places.groveTarget(path),undefined);
    }
  }
});

test('the wind dies away and the star returns to its idle pose',()=>{
  const {places,wheel,star}=build();
  places.animate(0,.05,false);
  const start=wheel.rotation.z;
  places.tap(aim(-23,wheel.position),false);
  places.animate(.05,.05,false);
  assert.ok(start-wheel.rotation.z>.2);
  places.tap(aim(31,star.position),false);
  for(let i=1;i<=60;i++){
    places.animate(i*.05,.05,false);
    if(i===10)assert.ok(Math.abs(Math.sin(star.rotation.y))>.4);
  }
  const settled=wheel.rotation.z;
  places.animate(0,.05,false);
  assert.ok(settled-wheel.rotation.z<.02);
  assert.equal(star.rotation.y,0);
});

test('reduced motion gives a single change on tap without continuous animation',()=>{
  const {places,wheel,star}=build();
  const angle=wheel.rotation.z;
  places.tap(aim(-23,wheel.position),true);
  places.tap(aim(31,star.position),true);
  assert.notEqual(wheel.rotation.z,angle);
  assert.notEqual(star.rotation.z,0);
  const rotations=[wheel.rotation.toArray(),star.rotation.toArray()];
  places.animate(0,1,true);
  assert.deepEqual([wheel.rotation.toArray(),star.rotation.toArray()],rotations);
});
