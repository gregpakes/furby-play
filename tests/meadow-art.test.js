import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { families, friends, starCount } from '../public/progress.js';
import { meadowAppearance } from '../public/art.js';
import { friend } from '../meadow/friend.js';
import { shapes } from '../meadow/shapes.js';
import { playground } from '../meadow/trail.js';

test('a walking friend shifts over alternating planted feet and settles in reduced motion',()=>{
  const scene=new T.Scene();
  const actor=friend(scene,shapes(),meadowAppearance(0));
  const feet=scene.getObjectsByProperty('name','foot');
  const bulb=scene.getObjectByName('antennaBulb');
  const {p,walk,step}=playground(assert.fail,()=>.5,{yaw:0,d:0});
  const position=part=>part.getWorldPosition(new T.Vector3());
  actor.pose(p,false,0,true);
  const floor=position(feet[0]).y-p.y;
  walk(0,4);
  const supports=new Set();
  let last;
  for(let i=0;i<90;i++){
    step(1/120);
    actor.pose(p,false,0,true);
    const [low,high]=feet.map(position).sort((a,b)=>a.y-b.y);
    assert.ok(Math.abs(low.y-p.y-floor)<1e-6);
    if(p.walkWeight===1 && high.y-low.y>.12){
      assert.ok(position(bulb).x*low.x>0);
      supports.add(Math.sign(low.x));
      if(last && last.x===low.x)assert.ok(Math.abs(last.z-low.z)<1e-6);
      last=low;
    } else last=null;
  }
  assert.equal(supports.size,2);
  actor.pose(p,true,0,true);
  assert.equal(position(bulb).x,0);
  for(const foot of feet){
    assert.equal(foot.position.z,0);
    assert.ok(Math.abs(position(foot).y-p.y-floor)<1e-6);
  }
});

test('sensor poses move the selected model, then restore its trail pose',()=>{
  const scene=new T.Scene();
  const actor=friend(scene,shapes(),meadowAppearance(0));
  const bulb=scene.getObjectByName('antennaBulb');
  const {p}=playground(()=>{});
  const before={...p};
  function antenna(part,quiet=false) {
    actor.pose(p,quiet,0,true,part && {part,age:.5,duration:1.2});
    return bulb.getWorldPosition(new T.Vector3());
  }
  const rest=antenna();
  assert.ok(antenna('left').x<rest.x-.4);
  assert.ok(antenna('right').x>rest.x+.4);
  assert.ok(antenna('inverted').y<rest.y-.8);
  assert.deepEqual(antenna(),rest);
  assert.deepEqual(antenna('inverted',true),antenna(undefined,true));
  antenna('side',true);
  assert.ok(bulb.material.emissiveIntensity>1);
  antenna();
  assert.equal(bulb.material.emissiveIntensity,1);
  assert.deepEqual(p,before);
});

test('each nest family shares its meadow silhouette and keeps three distinct coats',()=>{
  for (const [row,family] of families.entries()) {
    const trio=family.kinds.map(meadowAppearance);
    assert.ok(trio.every(member=>member.nest && member.style===row));
    assert.equal(new Set(trio.map(member=>member.coat)).size,trio.length);
  }
});

test('every friend has an antenna between the ears and the right forehead badge in both scenes',()=>{
  const kit=shapes();
  for (const kind of friends.keys()) {
    const scene=new T.Scene();
    const actor=friend(scene,kit,meadowAppearance(kind));
    let stars=0;
    scene.traverse(mesh=>{if(mesh.geometry===kit.star) stars++;});
    assert.equal(stars,kind>=starCount?1:0);
    const bulbs=scene.getObjectsByProperty('name','antennaBulb');
    assert.equal(bulbs.length,1);
    for (const seated of [false,true]) {
      actor.pose({x:0,y:0,d:0,yaw:seated?Math.PI:0,roll:0,action:'idle',
        time:1,hop:0,blink:0,look:0,squash:0,delighted:0,seated},false,.3,false);
      const box=new T.Box3().setFromObject(scene);
      assert.ok(box.min.toArray().concat(box.max.toArray()).every(Number.isFinite));
      assert.ok(box.max.y>1 && box.max.y<(seated?1.5:2.25));
      const bulb=bulbs[0].getWorldPosition(new T.Vector3());
      const ears=[-1,1].map(side=>actor.earPoint(side,new T.Vector3()).x);
      assert.ok(bulb.x>Math.min(...ears) && bulb.x<Math.max(...ears));
      assert.ok(bulb.y>(seated?1:1.6));
    }
  }
});
