import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Group,Fog,PerspectiveCamera} from 'three';
import {shapes} from '../meadow/shapes.js';
import {clubStage} from '../meadow/club-stage.js';
import {clubRound} from '../public/club-games.js';

test('reduced motion previews the next Dance side and turns the stationary star gold on beat',()=>{
  const scene=new Scene(),kit=shapes(),camera=new PerspectiveCamera(33,1,.1,150);
  scene.fog=new Fog(0xffffff);
  const stage=clubStage(scene,kit);
  const game=clubRound('dance',1,()=>.5);
  stage.start('dance',{model:new Group(),pose(){}});
  function cue(){
    stage.draw(camera,18,game.s,true);
    const stars=[];
    scene.traverseVisible(o=>{
      if(o.geometry===kit.star && !o.isInstancedMesh)stars.push(o);
    });
    assert.equal(stars.length,1);
    return stars[0];
  }
  game.press(0,0);
  game.step(1);
  const preview=cue().position.clone();
  assert.ok(preview.x<0);
  assert.notEqual(cue().material.color.getHex(),0xffea39);
  game.step(.85);
  assert.deepEqual(cue().position,preview);
  assert.equal(cue().material.color.getHex(),0xffea39);
  game.press(-1,0);
  assert.equal(game.s.score,1);
  assert.ok(cue().position.x>0);
});

test('the finished courses keep animating the same friend without advancing the game',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(33,1,.1,150);
  scene.fog=new Fog(0xffffff);
  const stage=clubStage(scene,shapes());
  let pose;
  const actor={model:new Group(),pose(p){pose=p;}};
  for(const id of ['flying','diving','dance']){
    const game=clubRound(id,1,()=>.5);
    game.press(0,0);
    game.step(40);
    const {s}=game;
    assert.equal(s.finished,true);
    const score=s.score,clock=s.time;
    stage.start(id,actor);
    function frame(time,quiet=false){
      s.ending.time=time;
      stage.draw(camera,18,s,quiet);
      return [pose.x,pose.y,pose.pitch??0,pose.yaw,pose.roll];
    }
    for(const won of [false,true]){
      s.ending={time:0,won};
      assert.notDeepEqual(frame(.3),frame(.87),id+' finish');
      assert.notDeepEqual(frame(2),frame(2.65),id+' idle');
      assert.deepEqual(frame(2,true),frame(3,true),id+' reduced motion');
      assert.equal(s.score,score);
      assert.equal(s.time,clock);
    }
    stage.stop();
    assert.equal(actor.model.parent,scene);
  }
});
