import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { meadowAppearance } from '../public/art.js';
import { places } from '../public/village.js';
import { company } from '../meadow/company.js';
import { friend } from '../meadow/friend.js';
import { shapes } from '../meadow/shapes.js';

test('each trip animates the helper and its props until the gift is ready',()=>{
  const group=company(1,assert.fail,()=>.5),member=group.members[0];
  const scene=new Scene(),actor=friend(scene,shapes(),meadowAppearance(0));
  const bulb=scene.getObjectByName('antennaBulb');
  function pose(){
    actor.pose(member.p,false,0,true,null,member);
    return bulb.getWorldPosition(new Vector3());
  }
  for(const [id,place] of Object.entries(places)){
    for(const item of place.extra?[undefined,place.extra]:[undefined]){
      member.help(id,item,false);
      assert.equal(member.p.action,'walking');
      for(let i=0;i<300 && member.destination;i++)group.step(1/120,false,true);
      const before=pose(),stage=scene.getObjectByName('trip '+(item || id));
      assert.ok(stage.visible);
      for(let i=0;i<540;i++)group.step(1/120,false,false);
      assert.ok(pose().distanceTo(before)>.05,item || id);
      assert.equal(member.routine,0);
      assert.ok(stage.visible);
      member.finishTrip(id);
      pose();
      assert.equal(stage.visible,false);
    }
  }
});

test('a quiet trip holds a still pose and yields to pickups and early finishes',()=>{
  const group=company(1,assert.fail,()=>.5),member=group.members[0];
  const scene=new Scene(),actor=friend(scene,shapes(),meadowAppearance(0));
  const pose=()=>actor.pose(member.p,true,0,true,null,member);
  member.help('bloom',undefined,true);
  pose();
  const props=scene.getObjectByName('trip bloom');
  assert.ok(props.visible);
  const position=props.children[0].position.clone();
  group.step(1,true);
  pose();
  assert.deepEqual(props.children[0].position,position);
  member.finishTrip('bloom',true);
  pose();
  assert.equal(props.visible,false);
  assert.equal(member.p.delighted,0);
  assert.equal(member.p.hop,0);
  member.help('bloom',undefined,true);
  member.hold(member.p.x,2);
  pose();
  assert.equal(props.visible,false);
  member.finishTrip('bloom');
  assert.equal(member.p.action,'held');
  member.help('tree','juice',false);
  member.finishTrip('tree');
  for(let i=0;i<240;i++)group.step(1/120,true);
  assert.ok(!member.p.task);
});
