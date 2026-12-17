import test from 'node:test';
import assert from 'node:assert/strict';
import { meadowFishing } from '../public/meadow-fishing.js';
import { restore } from '../public/progress.js';

test('upgraded rods extend the bite and award fruit only once per three catches',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const tick=ms=>t.mock.timers.tick(ms);
  for(const level of [1,2,3]){
    const state=restore({village:{levels:{fishing:level}}});
    let phase,writes=0;
    const pond={cast(){},rod(value){phase=value;}};
    const game=meadowFishing(state,()=>pond,{cue(){}},()=>{},()=>writes++);
    game.play();
    for(let i=0;i<3;i++){
      if(i)tick(1250);
      assert.equal(phase,'waiting');
      tick(2600);
      assert.equal(phase,'bite');
      tick((level+2)*1000-1);
      assert.equal(phase,'bite');
      assert.equal(writes,0);
      game.reel();
      assert.equal(phase,'swim');
      tick(1800);
      assert.equal(phase,'land');
      game.reel();
      game.reel();
    }
    game.play();
    assert.equal(phase,'won');
    assert.equal(writes,1);
    assert.equal(state.wins.fishing,1);
    assert.equal(state.village.bag.fruit,5*level);
    tick(1100);
    game.play();
    assert.equal(phase,'waiting');
    game.stop();
  }
});

test('pausing freezes a bite and leaving cancels it without completing a helper trip',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const state=restore({pets:[{}],village:{levels:{fishing:1},trips:{fishing:{helper:0,end:1}}}});
  let phase;
  const pond={cast(slot){assert.equal(slot,null);},rod(value){phase=value;}};
  const game=meadowFishing(state,()=>pond,{cue(){}},()=>{},()=>assert.fail('unexpected win'));
  game.play();
  t.mock.timers.tick(2600);
  game.pause(true);
  t.mock.timers.tick(60000);
  assert.equal(phase,'bite');
  game.pause(false);
  game.stop();
  t.mock.timers.tick(60000);
  game.reel();
  assert.equal(phase,'');
  assert.equal(state.village.trips.fishing.helper,0);
  assert.equal(state.wins.fishing,0);
});

test('reeling outside the ring loses the fish and waiting gives two more passes',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const state=restore({village:{levels:{fishing:1}}});
  let phase,ms;
  const pond={cast(){},rod(next,time){phase=next;ms=time;}};
  const game=meadowFishing(state,()=>pond,{cue(){}},()=>{},()=>assert.fail('unexpected win'));
  const next=()=>t.mock.timers.tick(ms);
  game.play();
  next();
  game.reel();
  game.reel();
  assert.equal(phase,'missed');
  next();
  next();
  game.reel();
  for(let pass=0;pass<3;pass++){
    assert.equal(phase,'swim');
    next();
    assert.equal(phase,'land');
    next();
  }
  assert.equal(phase,'missed');
  game.stop();
});
