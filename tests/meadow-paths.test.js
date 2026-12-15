import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera, Raycaster, Scene, Vector3} from 'three';
import {ground, pathEdge} from '../meadow/ground.js';
import {cameraDepth, frameTrail} from '../meadow/framing.js';
import {paths, trail, terrain, playground, millX, theatreX, libraryX, cannonX, eggX,
  toiletX, pianoX, ridgeX, cottages, doorstep, stops, pond, clubSites, groveX} from '../meadow/trail.js';

test('the painted ground connects every turn-off to its landing, including the cottage steps',()=>{
  const scene=new Scene();
  ground(scene,[],null);
  for(const section of scene.children)section.geometry.computeBoundingBox();
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const sites=[...stops.map(([x])=>x).filter(x=>x!==pond && x!==0),pianoX,...cottages,...Object.values(clubSites)];
  for(const site of sites){
    const path=paths.find(p=>p.x===site);
    assert.ok(path,`Missing path at ${site}`);
    for(let i=0;i<=20;i++){
      const d=path.end*i/20,x=path.centre(d),z=trail(x)+d;
      ray.ray.origin.set(x,20,z);
      const hit=ray.intersectObjects(scene.children)[0];
      assert.ok(hit && Math.abs(hit.point.y-terrain(x,z))<.09,`Ground at ${site}, depth ${d}`);
      const {color}=hit.object.geometry.attributes;
      const {a,b,c}=hit.face;
      // A gap of turf in the middle of a track would be greener than red.
      const sample=k=>color.getX(k)-color.getY(k);
      assert.ok(sample(a)+sample(b)+sample(c)>0,`Gap at ${site}, depth ${d}`);
    }
  }
  // Showing both ends of the arch pulls the camera well beyond Far in
  // portrait. Every ray along the bottom edge still has to hit grass.
  for(const aspect of [320/900,390/844,320/568]) {
    const camera=new PerspectiveCamera(33,aspect,.1,220);
    frameTrail(camera,ridgeX,cameraDepth(aspect,'far'),0);
    for(const x of [-1,-.5,0,.5,1]){
      ray.setFromCamera({x,y:-1},camera);
      assert.ok(ray.intersectObjects(scene.children).length,`Exposed edge at ${aspect}, ${x}`);
    }
  }
});

test('walkers take the painted bends to the front steps and retrace them on departure',()=>{
  for(const x of [millX,theatreX,libraryX,cannonX,eggX,toiletX,pianoX,ridgeX]){
    const path=paths.find(p=>p.x===x);
    const sim=playground(assert.fail,()=>.5,{x});
    for(const leaving of [false,true]){
      sim.journey(x,leaving,false);
      for(let frame=0;frame<480 && sim.destination;frame++){
        sim.step(1/120);
        const {x:u,d}=sim.p;
        if(d< -2)assert.ok(pathEdge(path,u,d)<-.35,`Left the path at ${x}, depth ${d}`);
      }
      assert.equal(sim.destination,undefined);
      assert.ok(Math.abs(sim.p.d-(leaving?.45:path.end))<.03);
      assert.ok(Math.abs(sim.p.x-(leaving?x:path.centre(path.end)))<.03);
    }
  }
});

test('near and distant doorways stay in view throughout the climb on a phone',()=>{
  const depths=cottages.map(doorstep);
  assert.ok(Math.max(...depths)-Math.min(...depths)>5);
  for(const aspect of [390/844,844/390])for(const view of ['close','wide','far']){
    const camera=new PerspectiveCamera(33,aspect,.1,220);
    for(const {x,end,centre} of paths){
      frameTrail(camera,x===pianoX?ridgeX:x,cameraDepth(aspect,view),0);
      for(let i=0;i<=10;i++){
        const d=end*i/10,u=centre(d),z=trail(u)+d;
        const point=new Vector3(u,terrain(u,z)+.95,z).project(camera);
        assert.ok(Math.abs(point.x)<.9 && Math.abs(point.y)<.9,`${x} at ${d} in ${view}`);
      }
    }
  }
});

test('the orchard spans three slopes and the trail dips gently through the grove',()=>{
  const camera=new PerspectiveCamera(33,900/480,.1,220);
  const frame=x=>frameTrail(camera,x,cameraDepth(camera.aspect,'wide'),0);
  function project(x,d=0) {
    const z=trail(x)+d;
    return new Vector3(x,terrain(x,z),z).project(camera);
  }
  frame(0);
  const doors=[cottages[0],cottages[6],cottages[1]].map(x=>project(x,doorstep(x)));
  // The three landings must read separately in the same shot. Moving a
  // house back without raising it can still leave the thresholds lined up.
  for(let i=1;i<doors.length;i++)assert.ok(doors[i].y-doors[i-1].y>.09);
  frame(cannonX);
  const landing=x=>{
    const {centre,end}=paths.find(path=>path.x===x);
    return project(centre(end),end);
  };
  assert.ok(landing(eggX).y-landing(cannonX).y>.4);
  frame(groveX);
  const valley=project(19.9);
  // Measure the clearing in screen space. A steep approach combined with
  // a sharp bend used to turn the walk between mushrooms into a V.
  for(const x of [12,26]){
    const drop=(project(x).y-valley.y)/2;
    assert.ok(drop>.07 && drop<.18);
  }
  for(let x=12;x<26;x+=.25){
    const a=project(x),b=project(x+.25);
    assert.ok(Math.abs(b.y-a.y)<.5*(b.x-a.x)*camera.aspect);
  }
});
