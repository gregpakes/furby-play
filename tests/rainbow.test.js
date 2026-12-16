import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3,Raycaster,Scene} from 'three';
import {company} from '../meadow/company.js';
import {arch,bands,radius,rainbow} from '../meadow/rainbow.js';
import {ridgeX,trail,pathFloor,cottages,doorstep} from '../meadow/trail.js';
import {shapes} from '../meadow/shapes.js';
import {landscape} from '../meadow/landscape.js';
import {landmarks} from '../meadow/landmarks.js';
import {cameraDepth,frameTrail} from '../meadow/framing.js';

function visit() {
  const events=[],cues=[];
  const {members,step}=company(6,e=>events.push(e),()=>.5);
  const ridge=rainbow(members,(kind,i)=>cues.push([kind,i]),()=>.5);
  function run(seconds,visible=true,quiet=false,busy=false) {
    for(let i=0;i<seconds*120;i++) {
      ridge.step(1/120,visible,quiet,busy);
      step(1/120,quiet);
    }
  }
  return {ridge,members,events,cues,run};
}

test('every visible stripe plays separately, leaving the star and path free',()=>{
  const scene=new Scene();
  const places=landmarks(scene,shapes(),landscape());
  for(const aspect of [390/844,844/390,4/3])for(const view of ['close','wide','far']) {
    const camera=new PerspectiveCamera(33,aspect,.1,150);
    frameTrail(camera,ridgeX,cameraDepth(aspect,view),0);
    const aim=(x,y,z)=>{
      const point=new Vector3(x,y,z).project(camera);
      assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<1);
      const ray=new Raycaster();
      ray.setFromCamera(point,camera);
      return ray;
    };
    for(const angle of [-1,0,1])for(const i of bands.keys()) {
      const r=radius(i);
      const ray=aim(ridgeX+r*Math.sin(angle),arch.y+r*Math.cos(angle),arch.z+i*.065);
      assert.equal(places.stripeAt(ray).index,i);
      assert.ok(!places.starAt(ray.ray));
    }
    const star=aim(...scene.getObjectByName('Rainbow star').position.toArray());
    assert.equal(places.stripeAt(star),undefined);
    assert.ok(places.starAt(star.ray));
    assert.equal(places.stripeAt(aim(ridgeX,pathFloor(ridgeX,0),trail(ridgeX)),true),undefined);
    aim(ridgeX,arch.y+7.8,arch.z+1);
  }
});

test('portrait camera distances keep the full slide visible at three distinct sizes',()=>{
  for(const aspect of [390/844,320/568,768/1024]) {
    const widths=['close','wide','far'].map(view=>{
      const camera=new PerspectiveCamera(33,aspect,.1,150);
      frameTrail(camera,ridgeX,cameraDepth(aspect,view),0);
      const edge=new Vector3(ridgeX+radius(0)+.196,arch.y+1,arch.z).project(camera);
      assert.ok(edge.x<1);
      return edge.x;
    });
    assert.ok(widths[0]>widths[1]*1.05 && widths[1]>widths[2]*1.05, widths.join(', '));
  }
});

test('a drop rides either half of the rainbow, bounces off the clouds and lands on the trail',()=>{
  for(const side of [-1,1]) {
    const {members,ridge,cues,events,run}=visit();
    const m=members[1],p=m.p;
    m.hold(ridgeX,3);
    ridge.slide(1,side,false);
    run(.65);
    assert.ok(ridge.pose(p,1,false).y>arch.y+5);
    run(1.24);
    const end=ridge.pose(p,1,false);
    assert.ok((end.x-ridgeX)*side>4.8 && end.y<arch.y+2);
    run(.8);
    assert.equal(p.action,'idle');
    assert.equal(p.y,pathFloor(p.x,p.d));
    assert.deepEqual(cues,[['slide',1],['landing',1]]);
    assert.ok(events.every(e=>e==='ripple'));
  }
});

test('idle friends take turns without interrupting play, leaving the ridge cancels the queue',()=>{
  const {members,ridge,cues,events,run}=visit();
  members[0].hold(0,3);
  run(5,false);
  run(6,true,true);
  run(6,true,false,true);
  assert.deepEqual(cues,[]);
  run(1.5);
  assert.equal(members[1].destination,'slide');
  run(2,false);
  assert.deepEqual(cues,[]);
  run(22);
  assert.deepEqual(cues.filter(([kind])=>kind==='slide').map(([,i])=>i),[2,3]);
  assert.equal(members[0].p.action,'held');
  assert.ok(events.every(e=>e==='ripple'));
  ridge.stop();
});

test('browsing Rainbow Ridge leaves a fishing helper at work and queues another rider',()=>{
  const {members,run}=visit();
  const [helper,friend]=members;
  helper.help('fishing',undefined,false);
  run(2,false);
  const {task,x}=helper.p;
  assert.equal(task.id,'fishing');
  run(2);
  assert.equal(helper.p.task,task);
  assert.equal(friend.destination,'slide');
  run(1,false);
  assert.equal(helper.p.x,x);
});

test('a party gathers six dancers, plays sixteen beats and returns everyone to free play',()=>{
  const {members,ridge,cues,events,run}=visit();
  ridge.dance(false);
  run(2.2);
  assert.ok(members.every(m=>m.p.action==='dancing'));
  const dancer=members[0].p;
  assert.ok(ridge.pose(dancer,0,false).y>dancer.y);
  members[1].hold(ridgeX,1);
  run(4.4);
  assert.equal(ridge.party,0);
  assert.equal(members[1].p.action,'held');
  assert.equal(dancer.action,'idle');
  assert.deepEqual(cues,[['party',undefined],...Array.from({length:16},(_,i)=>['beat',i])]);
  assert.ok(events.every(e=>e==='ripple'));
});

test('a party leaves sleeping friends and bedtime walks alone',()=>{
  for(const quiet of [false,true]){
    const {members,ridge,run}=visit();
    const [sleeper,walker]=members;
    sleeper.sleep={x:sleeper.p.x,d:sleeper.p.d};
    sleeper.p.action='sleeping';
    walker.walk(cottages[2],doorstep(cottages[2]),'bed');
    ridge.dance(quiet);
    run(.2,true,quiet);
    assert.equal(sleeper.p.action,'sleeping');
    assert.equal(sleeper.p.x,sleeper.sleep.x);
    assert.equal(walker.destination,'bed');
  }
});

test('reduced motion gives the landing and party poses without a moving ride',()=>{
  const {members,ridge,run,cues}=visit();
  ridge.slide(0,1,true);
  assert.equal(members[0].p.action,'idle');
  ridge.dance(true);
  const p=members[0].p;
  assert.equal(p.action,'dancing');
  run(1,true,true);
  assert.equal(ridge.pose(p,0,true).y,p.y);
  run(1,false,true);
  const end=cues.length;
  run(15,true,true);
  assert.equal(cues.length,end);
  assert.ok(members.every(m=>m.p.action==='idle'));
});

test('the slide and dance party take over from an outdoor routine',()=>{
  for(const action of ['slide','dance']) {
    const {members,ridge,run}=visit();
    run(.95,false);
    assert.ok(members[0].routine);
    if(action==='slide')ridge.slide(0,1,false);
    else ridge.dance(false);
    assert.equal(members[0].routine,0);
    run(2);
    assert.equal(members[0].p.action,action==='slide'?'sliding':'dancing');
    assert.equal(members[0].routine,0);
  }
});
