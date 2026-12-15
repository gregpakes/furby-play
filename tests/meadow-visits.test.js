import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { cameraDepth, frameTrail } from '../meadow/framing.js';
import { shapes } from '../meadow/shapes.js';
import { toilet } from '../meadow/toilet.js';
import { playground, trail, pathFloor, millX, theatreX, libraryX, libraryZ, toiletX, toiletPath, cannonX, eggX, ridgeX, pond, tree, cottages, doorstep } from '../meadow/trail.js';

const tick=sim=>sim.step(1/120);

test('the Library stays out of the orchard and theatre views on a landscape phone',()=>{
  const aspect=844/390;
  const camera=new PerspectiveCamera(33,aspect,.1,150);
  for(const [stop,side] of [[0,-1],[theatreX,1]]) {
    frameTrail(camera,stop,cameraDepth(aspect,'wide'),0);
    // The back corner of the book roof extends furthest into the frame.
    const corner=new Vector3(libraryX-side*4.4,5,libraryZ-5).project(camera);
    assert.ok(side*corner.x>1);
  }
});

test('landmarks wait for real steps, then leave the same friend on the local trail without care',()=>{
  for(const x of [millX,theatreX,libraryX,toiletX,cannonX,eggX,ridgeX]) {
    const events=[];
    const sim=playground(kind=>events.push(kind),()=>.5);
    const {p}=sim;
    let arrivals=0;
    sim.journey(x,false,false,()=>arrivals++);
    assert.equal(p.action,'walking');
    assert.equal(p.x,0);
    for(let i=0;i<600 && !arrivals;i++) {
      tick(sim);
      if(x===toiletX && p.d< -2)assert.ok(Math.abs(p.x-toiletPath(p.d))<.15);
    }
    assert.equal(arrivals,1);
    assert.ok(p.stride>0 && p.d< -1.4);
    assert.equal(p.y,pathFloor(p.x,p.d));
    const stride=p.stride;
    if(x===millX || x===ridgeX) {
      for(let i=0;i<240;i++)tick(sim);
    } else sim.journey(x,true,false);
    assert.equal(p.action,'walking');
    for(let i=0;i<400 && sim.destination;i++)tick(sim);
    assert.ok(p.stride>stride && p.d>0 && Math.abs(p.x-x)<.03);
    assert.equal(p.action,'idle');
    assert.ok(events.every(e=>e==='ripple'));
  }
});

test('interrupted walks never open a room and reduced motion skips the wait in both directions',()=>{
  const sim=playground(()=>{});
  sim.journey(toiletX,false,false,()=>assert.fail('stale activity'));
  tick(sim);
  sim.cancelJourney();
  for(let i=0;i<600;i++)tick(sim);
  let opened=false;
  sim.journey(cannonX,false,true,()=>opened=true);
  assert.ok(opened && sim.p.d<0);
  sim.journey(cannonX,true,true);
  assert.equal(sim.p.x,cannonX);
  assert.equal(sim.p.action,'idle');
  assert.ok(sim.p.d>0);
});

test('friends walk back after an apple, a swim or a cottage visit',()=>{
  for(const [x,d,kind] of [[tree+.82,.12,'apple'],[pond,.14,'swim'],[cottages[0],doorstep(cottages[0]),'visit']]){
    const sim=playground(()=>{},()=>.5,{x:x-1});
    sim.walk(x,d,kind);
    for(let i=0;i<1500 && sim.destination!=='return';i++)tick(sim);
    assert.equal(sim.destination,'return');
    for(let i=0;i<700 && sim.destination;i++)tick(sim);
    assert.ok(sim.p.d>1 && !sim.p.wet);
  }
});

test('the Toilet keeps the visitor in view on the way up, through the flush and back down',()=>{
  const room=toilet(new Scene(),shapes(),()=>{});
  const sim=playground(()=>{});
  sim.journey(toiletX,false,true);
  for(const aspect of [390/844,540/390,844/390])for(const view of ['close','wide','far']) {
    const camera=new PerspectiveCamera(33,aspect,.1,150);
    const depth=cameraDepth(aspect,view);
    for(const phase of ['ready','swirl','']) {
      room.set(phase,'snack');
      for(let frame=0;frame<42;frame++) {
        frameTrail(camera,toiletX,depth,0);
        room.update(camera,1/30,false,false);
        const p=room.perch(sim.p);
        const centre=new Vector3(p.x,p.y+.82*p.size,trail(p.x)+p.d).project(camera);
        assert.ok(Math.abs(centre.x)<.78 && Math.abs(centre.y)<.78,`${aspect} ${view} ${phase} ${frame}: ${centre.toArray()}`);
      }
    }
    assert.equal(room.busy,false);
  }
});
