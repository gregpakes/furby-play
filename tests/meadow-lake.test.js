import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, PerspectiveCamera, Raycaster, Scene, Vector3} from 'three';
import {boardwalk, swimDuck} from '../meadow/waterfront.js';
import {cameraDepth, frameTrail, pickTrail} from '../meadow/framing.js';
import {shapes} from '../meadow/shapes.js';
import {dock, hut, landing, pond, water, falls, swimDepth} from '../meadow/lake.js';
import {playground, trail, terrain, pathFloor, paths, inPond, clubSites, toiletX, cottages, doorstep} from '../meadow/trail.js';

test('the boardwalk spans the lake with a continuous timber pier to the fishing hut',()=>{
  const scene=new Scene(),kit=shapes();
  boardwalk(kit);
  kit.batch(scene);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const track=paths.find(path=>path.x===clubSites.fishing);
  assert.equal(track.end+dock.z,hut.z+hut.front);
  const check=(x,d)=>{
    assert.equal(pathFloor(x,d),dock.y);
    const z=trail(x)+d;
    // The tiny seams between boards are narrower than a foot.
    for(const offset of [0,.016,-.016]){
      ray.ray.origin.set(x+offset,5,z+offset);
      const hit=ray.intersectObjects(scene.children)[0];
      if(hit && Math.abs(hit.point.y-dock.y)<.025)return;
    }
    assert.fail('No board at '+x+', '+z);
  };
  for(let x=dock.left+.1;x<dock.right;x+=.23)check(x,0);
  for(let d=track.end+.04;d<0;d+=.12)check(track.centre(d),d);
  assert.ok(terrain(hut.x,hut.z)<water);
  for(const x of [dock.left,dock.right])assert.ok(Math.abs(terrain(x,dock.z)-dock.y)<.1);
});

test('taps hit the visible planks and still reach open water on both sides',()=>{
  const ray=new Raycaster(),point=new Vector3();
  for(const aspect of [390/844,844/390])for(const view of ['close','wide','far']){
    const camera=new PerspectiveCamera(33,aspect,.1,220);
    const tap=(x,d,kind)=>{
      const y=kind==='walk'?dock.y:water;
      point.set(x,y,dock.z+d).project(camera);
      assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<1);
      ray.setFromCamera(point,camera);
      const hit=pickTrail(ray.ray,point);
      assert.equal(hit.kind,kind);
      assert.ok(Math.hypot(hit.x-x,hit.d-d)<.01);
    };
    frameTrail(camera,pond,cameraDepth(aspect,view),0);
    for(const x of [pond-1,pond,pond+2])for(const d of [-1,0,1])tap(x,d,'walk');
    for(const d of [-6.6,3.6])tap(pond,d,'swim');
    frameTrail(camera,hut.x,cameraDepth(aspect,view),0);
    tap(hut.x,-3,'walk');
    tap(landing.left+1.5,landing.back+1-dock.z,'walk');
  }
});

test('friends turn onto the landing and cross back without falling into the lake',()=>{
  const sim=playground(()=>{},()=>.5,{x:dock.right-.5});
  for(const [x,d] of [[landing.left+2.6,landing.back+1-dock.z],[hut.x,-3],[dock.right-.4,0]]){
    sim.walk(x,d);
    for(let i=0;i<1800 && sim.destination;i++){
      sim.step(1/120,true);
      assert.equal(sim.p.wet,false);
      assert.equal(sim.p.y,dock.y);
    }
    assert.equal(sim.destination,undefined);
    assert.ok(Math.hypot(sim.p.x-x,sim.p.d-d)<.03);
  }
});

test('dry walks line up with both banks without triggering a wash',()=>{
  const routes=[
    [[25,2.8],[53,0]],
    [[56,4],[landing.left+1.5,landing.back+1-dock.z]],
    [[34,4.6],[51,-6.8]],
    ...[cottages[0],cottages[2]].map(x=>[[x,doorstep(x)],[cottages[4],doorstep(cottages[4])]])
  ];
  for(const [a,b] of routes)for(const [[x,d],[tx,td]] of [[a,b],[b,a]]){
    const sim=playground(assert.fail,()=>.5,{x,d});
    sim.walk(tx,td,cottages.includes(tx)?'visit':'walk');
    for(let i=0;i<3600 && sim.destination;i++){
      sim.step(1/120,true);
      assert.equal(sim.p.wet,false);
    }
    assert.equal(sim.destination,undefined);
    assert.ok(Math.hypot(sim.p.x-tx,sim.p.d-td)<.03);
  }
});

test('the duck has room for its bill and wings all the way around the loop',()=>{
  const duck=new Group();
  swimDuck(duck,0);
  for(const aspect of [320/900,390/844]){
    const camera=new PerspectiveCamera(33,aspect,.1,220);
    frameTrail(camera,pond,cameraDepth(aspect,'close'),0);
    const bill=duck.localToWorld(new Vector3(.55,.2,0)).project(camera);
    assert.ok(Math.abs(bill.x)<.95 && Math.abs(bill.y)<.95,'Duck visible with reduced motion');
  }
  for(let frame=0;frame<20*30;frame++){
    swimDuck(duck,frame/30);
    const {x,z}=duck.position;
    for(const dx of [-.55,0,.55])for(const dz of [-.55,0,.55]){
      assert.ok(inPond(x+dx,z+dz-dock.z));
    }
  }
});

test('there is open water from the swimming spot to the falls and dry land beyond the dock',()=>{
  assert.ok(dock.right-dock.left>22);
  assert.ok(toiletX-clubSites.diving>20);
  for(let i=0;i<=40;i++){
    const x=pond+(falls.x-pond)*i/40;
    const d=swimDepth+(falls.z-dock.z-swimDepth)*i/40;
    assert.ok(inPond(x,d));
  }
  for(let x=dock.right;x<=toiletX;x+=.25)assert.ok(!inPond(x,0));
});
