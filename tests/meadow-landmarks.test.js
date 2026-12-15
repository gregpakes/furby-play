import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { shapes } from '../meadow/shapes.js';
import { landscape } from '../meadow/landscape.js';
import { clubs } from '../meadow/clubs.js';
import { restore } from '../public/progress.js';
import { landmarks } from '../meadow/landmarks.js';
import { cameraDepth, frameTrail } from '../meadow/framing.js';
import { eggMachine } from '../meadow/egg-machine.js';
import { arch, radius } from '../meadow/rainbow.js';
import { rainbowPiano } from '../meadow/piano.js';
import { eggX, trail, level, ridgeX, pianoX, pianoZ, pianoYaw, millX, groveX } from '../meadow/trail.js';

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
    assert.equal(places.target(ray(millX,wheel.position)),millX);
    assert.equal(places.target(ray(ridgeX,star.position)),ridgeX);
    assert.equal(places.target(ray(ridgeX,star.position.clone().add(new T.Vector3(0,2.25,-.72)))),ridgeX);
    assert.equal(places.groveTarget(ray(groveX,new T.Vector3(groveX,5,trail(groveX)-7.5))),15.6);
    assert.equal(places.groveTarget(ray(groveX,new T.Vector3(groveX+3.68,3,trail(groveX+3.68)-5.63))),19.9);
    for(const x of [millX,groveX,ridgeX]) {
      const path=ray(x,new T.Vector3(x,level(x),trail(x)));
      assert.equal(places.target(path),undefined);
      assert.equal(places.groveTarget(path),undefined);
    }
  }
});

test('the wind dies away and the star returns to its idle pose',()=>{
  const {places,wheel,star}=build();
  places.animate(0,.05,false);
  const start=wheel.rotation.z;
  places.activate(millX,false);
  places.animate(.05,.05,false);
  assert.ok(start-wheel.rotation.z>.2);
  places.activate(ridgeX,false);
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
  places.activate(millX,true);
  places.activate(ridgeX,true);
  assert.notEqual(wheel.rotation.z,angle);
  assert.notEqual(star.rotation.z,0);
  const rotations=[wheel.rotation.toArray(),star.rotation.toArray()];
  places.animate(0,1,true);
  assert.deepEqual([wheel.rotation.toArray(),star.rotation.toArray()],rotations);
});

test('club taps ignore foreground scenery and reduced motion shows each tier immediately',()=>{
  const scene=new T.Scene(),kit=shapes();
  const {levels}=restore().village;
  const destinations=clubs(scene,kit,levels);
  for(const id of Object.keys(levels)){
    const root=scene.getObjectByName(id);
    const point=root.position.clone().add(new T.Vector3(0,id==='flying'?3:1.66,0));
    const obstruction=kit.part(scene,kit.round,0x00ff00,point.x,point.y,point.z+3,3);
    for(let tier=0;tier<=3;tier++){
      levels[id]=tier;
      destinations.update(id,true);
      destinations.frame(.05,true);
      scene.updateMatrixWorld();
      assert.equal(root.getObjectByName('Boards').visible,!tier);
      for(let n=1;n<=3;n++)assert.equal(root.getObjectByName('Level '+n).visible,n<=tier);
      assert.deepEqual(root.scale.toArray(),[1,1,1]);
      for(const aspect of [390/844,844/390]){
        const ray=aim(point.x,point,aspect);
        assert.ok(ray.intersectsSphere(new T.Sphere(obstruction.position,3)));
        const pointer=new T.Raycaster(ray.origin,ray.direction);
        assert.deepEqual(destinations.hit(pointer),{id});
      }
    }
  }
});

test('the supply, the extra item and the wrapped gift have separate trail hits',()=>{
  const scene=new T.Scene(),kit=shapes();
  const destinations=clubs(scene,kit,restore().village.levels);
  for(const id of ['tree','bloom','gems']){
    const root=scene.getObjectByName(id);
    const x=root.position.x;
    const pick=(dx,dy,dz)=>{
      const ray=aim(x,root.position.clone().add(new T.Vector3(dx,dy,dz)),540/390);
      return destinations.hit(new T.Raycaster(ray.origin,ray.direction));
    };
    scene.updateMatrixWorld();
    assert.deepEqual(pick(0,id==='tree'?.61:1.48,0),{id});
    assert.deepEqual(pick(id==='tree'?-1.41:1.91,.42,1.02),{id,extra:true});
    destinations.ready(id,true);
    scene.updateMatrixWorld();
    assert.deepEqual(pick(0,1.3,2.4),{id,gift:true});
    destinations.ready(id,false);
    assert.ok(!pick(0,1.3,2.4)?.gift);
  }
});

test('each club grows wider, then taller, without disturbing earlier construction',()=>{
  const scene=new T.Scene(),kit=shapes();
  const {levels}=restore().village;
  const destinations=clubs(scene,kit,levels);
  for(const id of Object.keys(levels)){
    const root=scene.getObjectByName(id);
    function size(){
      scene.updateMatrixWorld();
      const bounds=new T.Box3();
      root.traverseVisible(mesh=>{
        if(mesh.isMesh)bounds.expandByObject(mesh);
      });
      return bounds.getSize(new T.Vector3());
    }
    levels[id]=1;
    destinations.update(id);
    const base=size();
    levels[id]=2;
    destinations.update(id,true);
    const wings=root.getObjectByName('Level 2');
    assert.ok(wings.scale.y<.1);
    destinations.frame(.2,false);
    assert.ok(wings.scale.y>.5);
    destinations.frame(1.6,false);
    const extended=size();
    assert.ok(extended.x>base.x+1.25,id+' gains wings');
    levels[id]=3;
    destinations.update(id,true);
    assert.equal(wings.scale.y,1);
    destinations.frame(2,false);
    assert.ok(size().y>extended.y+1.25,id+' gains a skyline');
    assert.deepEqual(root.getObjectByName('Level 3').scale.toArray(),[1,1,1]);
  }
});

test('club details move with their own upgrade and settle for reduced motion',()=>{
  const scene=new T.Scene(),levels={fishing:1,flying:1,diving:1,dance:1};
  const destinations=clubs(scene,shapes(),levels);
  const parts=[
    ['fishing',3,'Rotating beacon'],['flying',2,'Propeller'],
    ['diving',1,'Clownfish'],['diving',3,'Bubbles'],
    ['dance',1,'Equaliser'],['dance',3,'Mirror ball']
  ];
  for(const [id,tier,name] of parts){
    const detail=scene.getObjectByName(id).getObjectByName(name);
    assert.equal(detail.parent.name,'Level '+tier);
    assert.equal(detail.parent.visible,tier===1);
  }
  for(const id of Object.keys(levels)){
    levels[id]=3;
    destinations.update(id);
  }
  function poses(quiet){
    destinations.frame(.18,quiet);
    scene.updateMatrixWorld();
    return parts.map(([,,name])=>scene.getObjectByName(name).matrixWorld.toArray());
  }
  const still=poses(true),moving=poses(false);
  for(const [i,[,,name]] of parts.entries())assert.notDeepEqual(moving[i],still[i],name);
  assert.deepEqual(poses(true),still);
  assert.deepEqual(poses(true),still);
});

test('the Egg Machine accepts taps on its globe but leaves the hillside beside it clear',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,390/844,.1,150);
  const machine=eggMachine(scene,shapes());
  frameTrail(camera,eggX,cameraDepth(camera.aspect,'wide'),0);
  machine.update(camera,0,true);
  scene.updateMatrixWorld();
  const pointer=new T.Raycaster();
  function tap(x,y) {
    pointer.setFromCamera(new T.Vector2(2*x/390-1,1-2*y/844),camera);
    return machine.hit(pointer);
  }
  assert.equal(tap(305,364),false); // Exposed hillside beside the globe.
  assert.equal(tap(195,380),true);
});

test('the Egg Machine finishes one roll per turn and skips animation for reduced motion',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,390/844,.1,150);
  const project=(x,y,z)=>new T.Vector3(x,y,z).project(camera);
  const egg={tier:1,count:2,marks:1};
  let deliveries=0;
  const ui={
    position(centre,radius,first) {
      assert.ok(radius>0 && Number.isFinite(first.y) && Number.isFinite(centre.x));
    },
    settled(){deliveries++;machine.set('ready',egg);}
  };
  const machine=eggMachine(scene,shapes(),ui,project);
  function step(quiet=false){
    frameTrail(camera,eggX,cameraDepth(camera.aspect,'wide'),0);
    machine.update(camera,.05,quiet);
  }
  machine.set('idle',egg);
  step(true);
  machine.set('roll',egg);
  for(let i=0;i<10;i++)step();
  assert.equal(deliveries,0);
  for(let i=0;i<30;i++)step();
  assert.equal(deliveries,1);
  machine.set('roll',egg);
  step(true);
  assert.equal(deliveries,2);
  machine.set('shell',egg);
  step(true);
  machine.set('welcome',egg);
  step();
  assert.ok(machine.revealing && machine.seat.size<1);
  step(true);
  assert.ok(machine.seat.size>=1);
  machine.set('',egg);
  step(true);
  assert.equal(machine.busy,false);
});

test('the piano fits both phone orientations and lights the key under each label',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,150);
  const project=(x,y,z)=>new T.Vector3(x,y,z).project(camera);
  let back,front;
  const piano=rainbowPiano(scene,shapes(),project,(a,b)=>{back=a;front=b;});
  scene.updateMatrixWorld();
  const pointer=new T.Raycaster();
  for(const aspect of [320/568,568/320,1024/768]) {
    camera.aspect=aspect;
    camera.updateProjectionMatrix();
    piano.resize();
    piano.update(camera,0,true);
    assert.ok(back.x>0 && back.x<front.x && front.x<1);
    assert.ok(back.y>front.y && front.y>-.56);
    for(let i=0;i<8;i++){
      const x=(i-3.5)/4*(back.x+front.x)/2;
      pointer.setFromCamera(new T.Vector2(x,(front.y+back.y)/2),camera);
      const key=pointer.intersectObject(scene)[0].object;
      const y=key.position.y;
      piano.strike(i);
      assert.ok(key.position.y<y && key.material.emissiveIntensity>0);
      piano.update(camera,.1,true);
      assert.equal(Math.abs(piano.seat.roll),0);
      piano.reset();
      assert.equal(key.position.y,y);
      assert.equal(key.material.emissiveIntensity,0);
    }
  }
});

test('the whole piano sits to the left of the rainbow on the trail',()=>{
  const scene=new T.Scene();
  const piano=rainbowPiano(scene,shapes());
  scene.updateMatrixWorld();
  const trailScene=new T.Scene();
  const destinations=clubs(trailScene,shapes(),{fishing:3,flying:3,diving:3,dance:3});
  trailScene.updateMatrixWorld();
  const {star}=build();
  for(const aspect of [390/844,320/568,4/3,844/390])for(const view of ['close','wide','far']){
    const camera=new T.PerspectiveCamera(33,aspect,.1,150);
    frameTrail(camera,ridgeX,cameraDepth(aspect,view),0);
    // Project the rotated meshes. A world-aligned box includes empty corners.
    const screen=new T.Box3(),point=new T.Vector3();
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh)return;
      const vertices=mesh.geometry.attributes.position;
      for(let i=0;i<vertices.count;i++){
        point.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld).project(camera);
        screen.expandByPoint(point);
      }
    });
    const left=new T.Vector3(arch.x-radius(0),arch.y+1,arch.z).project(camera);
    assert.ok(screen.min.x>-1 && screen.max.x<left.x,[aspect,view,screen.min.x,screen.max.x,left.x].join(', '));
    const pointer=new T.Raycaster();
    // Club taps take priority on the trail. Keep even the outer keys clear.
    for(const offset of [-2.45,0,2.45]){
      const key=new T.Vector3(pianoX+offset*Math.cos(pianoYaw),1.6,pianoZ-offset*Math.sin(pianoYaw));
      pointer.ray=aim(ridgeX,key,aspect,view);
      assert.ok(piano.hit(pointer));
      assert.equal(destinations.hit(pointer),undefined);
    }
    pointer.ray=aim(ridgeX,star.position,aspect,view);
    assert.ok(!piano.hit(pointer));
  }
});

test('the camera arcs from the trail to face the keys before the labels appear',()=>{
  const camera=new T.PerspectiveCamera(33,4/3,.1,150);
  let fitted=0;
  const piano=rainbowPiano(new T.Scene(),shapes(),()=>{},()=>fitted++);
  const frame=dt=>{
    frameTrail(camera,ridgeX,cameraDepth(camera.aspect,'wide'),0);
    piano.update(camera,dt,false);
    const {x,z}=camera.position;
    return {angle:Math.atan2(x-pianoX,z-pianoZ),distance:Math.hypot(x-pianoX,z-pianoZ)};
  };
  const start=frame(0),mid=frame(.41);
  assert.equal(fitted,0);
  const end=frame(.41);
  assert.ok(start.angle<mid.angle && mid.angle<end.angle);
  assert.ok(start.distance>mid.distance && mid.distance>end.distance);
  assert.ok(Math.abs(end.angle-pianoYaw)<1e-6);
  assert.equal(fitted,1);
  piano.reset();
  assert.deepEqual(frame(0),start);
});
