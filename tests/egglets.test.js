import { hatchStar } from './star-egg.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeEgg, maxEggs } from '../public/egglets.js';
import { launchFood, useSupply, bathStep, careFor, careStep, comfyDrop, games, nextStar, starReady, playTogether, restore } from '../public/progress.js';
import { build, gather, send } from '../public/village.js';

const reload = state => restore(JSON.parse(JSON.stringify(state)));
const balance = state => state.play.egglets;
test('free star shells resume independently and unlock in order without changing the nest or stars',()=>{
  const nest={ready:2,cracks:2,eggs:[1,0,0],egglets:13};
  let s=restore({stars:2,play:{...nest,starCracks:2}});
  assert.equal(s.play.starCracks,-1);
  assert.equal(hatchStar(s),false);
  for(const [index,stars] of [3,8,15,24,35].entries()) {
    s.stars=stars;
    assert.ok(starReady(s));
    careStep(s,'crack',true);
    assert.equal(s.play.starCracks,-1);
    careStep(s,'lay',true);
    for(let tap=0;tap<3;tap++) {
      s=reload(s);
      assert.equal(nextStar(s),index+1);
      assert.equal(s.play.starCracks,tap);
      careStep(s,'crack',true);
    }
    assert.equal(s.pets[s.active].kind,index+1);
    assert.equal(starReady(s),false);
    assert.equal(s.stars,stars);
    assert.partialDeepStrictEqual(s.play,{...nest,starCracks:-1});
  }
  assert.equal(hatchStar(s),false);
  assert.equal(careStep(s,'crack'),2);
  assert.equal(s.pets[s.active].name,'Honey');
});

test('a full queue cannot consume a turn',()=>{
  const {play}=restore({play:{ready:maxEggs,egglets:10,cracks:2}});
  assert.equal(makeEgg(play),false);
  assert.equal(play.egglets,10);
  assert.equal(play.cracks,2);
});

function flush(s) {
  careStep(s,'squeeze');
  careStep(s,'flush');
}
function bath(s) {
  for (const step of [comfyDrop(s.pets[s.active].kind),'head','mouth','lift']) bathStep(s,step);
}

test('wins repeat, daily tasks and the full list pay once per local day',t=>{
  t.mock.timers.enable({apis:['Date'],now:new Date(2026,11,13,23,59,59).getTime()});
  let s=restore({pets:[{clean:100,food:100}]});
  for (const id of games) careFor(s,id);
  assert.equal(balance(s),23);
  careFor(s,'food','apple');
  careFor(s,'clean');
  assert.equal(balance(s),30);
  s=reload(s);
  careFor(s,'food','apple');
  careFor(s,'clean');
  assert.equal(balance(s),30);
  t.mock.timers.tick(1000);
  careFor(s,'clean');
  assert.equal(balance(s),33);
});

test('only completed care, new surprises and fulfilled requests pay',()=>{
  let s=restore({pets:[{joy:30}]});
  playTogether(s,'hug',0);
  playTogether(s,'hug',0);
  assert.equal(balance(s),1);
  s.play.pending='melon';
  careStep(s,'mouth');
  careStep(s,'mouth');
  assert.equal(balance(s),1);
  s=reload(s);
  careStep(s,'wipe');
  careStep(s,'wipe');
  assert.equal(balance(s),7);
  flush(s);
  flush(s);
  assert.equal(balance(s),11);
  s=reload(s);
  s.play.pending='melon';
  careStep(s,'mouth');
  careStep(s,'wipe');
  flush(s);
  assert.equal(balance(s),16);
  bath(s);
  bathStep(s,'lift');
  assert.equal(balance(s),22);
  s.pets[0].food=10;
  s.village.bag.fruit=2;
  useSupply(s,'fruit');
  useSupply(s,'fruit');
  assert.equal(balance(s),23);
  s.pets[0].energy=10;
  careFor(s,'energy');
  careFor(s,'energy');
  assert.equal(balance(s),24);
});

test('collecting, repairing and upgrading pay only on a successful transition',()=>{
  let s=restore({village:{bag:{}}});
  send(s,'tree');
  const end=s.village.trips.tree.end;
  s=reload(s);
  gather(s,'tree',end-1);
  assert.equal(balance(s),0);
  gather(s,'tree',end);
  s=reload(s);
  gather(s,'tree',end);
  assert.equal(balance(s),2);
  assert.ok(build(s,'fishing'));
  s.village.bag.fruit=2; // One short of the upgrade.
  assert.ok(!build(s,'fishing'));
  assert.equal(balance(s),7);
  assert.ok(send(s,'fishing'));
  gather(s,'fishing',s.village.trips.fishing.end);
  assert.equal(balance(s),11);
  assert.ok(build(s,'fishing'));
  assert.equal(balance(reload(s)),16);
});

test('old saves keep queued eggs, shell, residents and goals without retroactive credit',()=>{
  const old={stars:8,pets:[{name:'Dot'},{}],wins:{fishing:4},day:new Date().toDateString(),today:['game'],
    village:{levels:{fishing:2}},play:{ready:2,cracks:2,eggs:[1,0,0],found:['beans']}};
  for (const egglets of [undefined,-1,1.5,'10',Infinity]) {
    const s=restore({...old,play:{...old.play,egglets}});
    assert.equal(balance(s),0);
    assert.ok(!makeEgg(s.play));
  }
  const s=restore(old);
  careFor(s,'fishing');
  careFor(s,'fishing');
  careFor(s,'flying');
  assert.ok(makeEgg(s.play));
  assert.ok(!makeEgg(s.play));
  const back=reload(reload(s));
  assert.equal(balance(back),5);
  assert.equal(back.play.ready,3);
  assert.equal(back.play.cracks,2);
  assert.deepEqual(back.play.found,['beans']);
  assert.deepEqual(back.pets.map(p=>p.name),['Dot','Mochi','Pebble']);
  careStep(back,'crack');
  assert.equal(back.play.ready,2);
  assert.equal(back.pets[back.active].name,'Honey');
  assert.equal(balance(back),5);
});

// Spend every full meter and hatch every available star friend after each round.
function simulate(rounds) {
  const s=restore();
  for (let i=0;i<18;i++) {
    rounds[i%rounds.length](s);
    while (makeEgg(s.play)) {
      for (const action of ['lay','crack','crack','crack']) careStep(s,action);
    }
    while (hatchStar(s)) continue;
  }
  return [s.stars,nextStar(s),s.play.eggs.reduce((a,b)=>a+b),s.pets.length,balance(s)];
}

test('18 rounds from a fresh world, on the same day',t=>{
  t.mock.timers.enable({apis:['Date'],now:new Date(2026,11,13,12).getTime()});
  const win=s=>careFor(s,'fishing');
  const feed=s=>{ careFor(s,'food','apple'); flush(s); };
  const beans=s=>{ if(launchFood(s,'beans')) { careStep(s,'tail'); flush(s); } };
  const trip=id=>s=>{
    assert.ok(send(s,id));
    assert.ok(gather(s,id,s.village.trips[id].end));
  };
  const improve=s=>assert.ok(build(s,'fishing'));
  assert.deepEqual(simulate([feed]),[6,2,1,3,1]);
  assert.deepEqual(simulate([win]),[55,6,9,15,3]);
  assert.deepEqual(simulate([beans]),[12,3,2,5,5]);
  assert.deepEqual(simulate([win,trip('tree'),improve,trip('fishing'),feed,bath]),[30,5,7,12,3]);
});
