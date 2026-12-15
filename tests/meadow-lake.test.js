import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster, Scene, Vector3} from 'three';
import {boardwalk} from '../meadow/waterfront.js';
import {shapes} from '../meadow/shapes.js';
import {dock, hut, landing, pond, water, falls, swimDepth} from '../meadow/lake.js';
import {playground, trail, terrain, pathFloor, paths, inPond, clubSites, toiletX} from '../meadow/trail.js';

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
