import test from 'node:test';
import assert from 'node:assert/strict';
import { restore, hatch, careStep, careFor, gardenFriends, playTogether, toggleVisit, wish, nextStar } from '../public/progress.js';
import { build, send, gather, outing, rank, useSupply, specialty, familiarPlaces, clubPlan } from '../public/village.js';

function crack(state) {
  state.play.ready++;
  for (const step of ['lay','crack','crack','crack']) careStep(state,step);
}

test('nest arrivals interleave with star unlocks and preserve names, bonds and visits',()=>{
  const s=restore({stars:35});
  crack(s);
  assert.equal(s.pets[1].name,'Pebble');
  s.pets[1].name='Pebbles';
  playTogether(s,'dance',1);
  assert.equal(nextStar(s),1);
  hatch(s);
  assert.equal(s.pets[2].name,'Mochi');
  for (let i=1;i<18;i++) crack(s);
  while(hatch(s)) continue;
  assert.equal(s.pets.length,24);
  assert.equal(gardenFriends(s).length,6);
  assert.equal(new Set(s.pets.map(p=>p.kind)).size,24);
  const restored=restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(restored,s);
  assert.equal(restored.garden.bonds['0-1'],1);
  assert.equal(restored.garden.learned[0],2);
  crack(restored);
  assert.equal(restored.active,1);
  assert.equal(restored.pets[1].name,'Pebbles');
  assert.equal(restored.village.bag[specialty(restored.pets[1])],2);
  assert.equal(gardenFriends(restored).length,6);
  assert.ok(gardenFriends(restored).includes(1));
});

test('old stickers become friends without moving existing residents',()=>{
  const s=restore({stars:3,pets:[{},{}],active:1,play:{eggs:[2,1,1]}});
  assert.deepEqual(s.pets.map(p=>p.name),['Pip','Mochi','Pebble','Honey','Frost','Cloud']);
  assert.deepEqual(gardenFriends(s),[0,1]);
  assert.equal(s.active,1);
  assert.deepEqual(restore(s),s);
});

test('trips continue across reloads, with one helper per job and one payout',()=>{
  const now=Date.now();
  const s=restore({stars:3,pets:[{},{}]});
  assert.ok(!send(s,'fishing',now));
  assert.ok(send(s,'tree',now));
  assert.ok(!send(s,'bloom',now));
  s.active=1;
  assert.ok(!send(s,'tree',now));
  assert.ok(send(s,'bloom',now));
  toggleVisit(s,0);
  const back=restore(s,now+9999);
  assert.equal(gather(back,'tree',now+9999),null);
  assert.deepEqual(gather(back,'tree',now+10000),{item:'fruit',amount:2});
  assert.equal(gather(back,'tree',now+10001),null);
  assert.equal(back.pets[0].trips,1);
  assert.equal(back.pets[1].trips,0);
  assert.deepEqual(gather(back,'bloom',now+10000),{item:'soap',amount:2});
  assert.equal(back.stars,3);
});

test('club repairs spend exact supplies, improve rewards and leave games playable',()=>{
  const s=restore();
  const v=s.village;
  careFor(s,'fishing');
  assert.equal(v.bag.fruit,1);
  assert.ok(!build(v,'dance'));
  assert.ok(build(v,'fishing'));
  assert.ok(!build(v,'fishing'));
  assert.equal(v.bag.fruit,0);
  assert.ok(send(s,'fishing'));
  v.bag.fruit=10;
  assert.ok(!build(v,'fishing'));
  assert.equal(gather(s,'fishing',v.trips.fishing.end).amount,4);
  assert.equal(s.stars,4);
  assert.ok(build(v,'fishing'));
  assert.ok(build(v,'fishing'));
  assert.ok(!build(v,'fishing'));
  assert.equal(v.bag.fruit,5);
  assert.equal(outing(v,'fishing',s.pets[0]).amount,6);
  Object.assign(v.bag,{soap:1,medicine:1});
  assert.ok(build(v,'dance'));
  assert.deepEqual(v.bag,{fruit:4,soap:0,medicine:0});
});

test('a poorly scout can always find medicine, heal and improve',()=>{
  const s=restore({pets:[{clean:30,trips:2}],village:{levels:{flying:1}}});
  const v=s.village;
  const pip=s.pets[0];
  send(s,'flying');
  gather(s,'flying',v.trips.flying.end);
  assert.equal(rank(pip),2);
  assert.match(wish(pip),/Medicine/);
  assert.ok(!send(s,'flying'));
  v.bag.medicine=0;
  assert.ok(!useSupply(s,'medicine'));
  assert.ok(send(s,'gems',1000));
  assert.equal(v.trips.gems.end,9000);
  gather(s,'gems',9000);
  assert.ok(useSupply(s,'medicine'));
  assert.ok(!pip.sick);
  assert.ok(send(s,'flying'));
  v.bag.fruit=v.bag.soap=2;
  assert.ok(useSupply(s,'fruit'));
  assert.ok(!useSupply(s,'fruit'));
  assert.equal(v.bag.fruit,1);
  assert.ok(useSupply(s,'soap'));
  assert.equal(pip.clean,100);
});

test('restore bounds untrusted helpers, inventory, levels and timestamps',()=>{
  const s=restore({village:{bag:{medicine:1e9,fruit:-4,soap:'4'},levels:{dance:10,diving:-1},trips:{
    tree:{helper:0,end:1e12}, bloom:{helper:0,end:500}, gems:{helper:7,end:300}, diving:{helper:0,end:1}
  }}},100);
  assert.deepEqual(s.village,{bag:{medicine:9999,fruit:0,soap:0},levels:{dance:3,diving:0,flying:0,fishing:0},trips:{tree:{helper:0,end:60100}}});
});

test('club guidance follows the bag, an active trip and the chosen goal',()=>{
  const s=restore();
  const v=s.village;
  assert.deepEqual(clubPlan(s),{goal:'fishing',id:'tree',action:'send'});
  send(s,'tree',100);
  assert.equal(clubPlan(s,null,101).action,'wait');
  assert.equal(clubPlan(s,null,10100).action,'collect');
  assert.equal(v.bag.fruit,0);
  gather(s,'tree',10100);
  assert.deepEqual(clubPlan(s),{goal:'fishing',id:'fishing',action:'build',bill:{fruit:1}});
  build(v,'fishing');
  assert.deepEqual(clubPlan(s),{goal:'flying',id:'bloom',action:'send'});
  assert.equal(clubPlan(s,'fishing'),undefined);
  assert.equal(clubPlan(s,'diving').id,'gems');
  assert.equal(clubPlan(s,'dance').id,'bloom');
  v.bag.soap=1;
  assert.equal(clubPlan(s,'dance').id,'gems');
  v.bag.medicine=1;
  assert.equal(clubPlan(s,'dance').action,'build');
  for (const club in v.levels) v.levels[club]=1;
  assert.equal(clubPlan(s),undefined);
});

test('only collected gathering trips teach that friend a routine at that place',()=>{
  const s=restore({stars:3,pets:[{trips:8},{}]});
  for (const id of ['tree','bloom','tree']) {
    assert.deepEqual(familiarPlaces(s,0),[]);
    send(s,id);
    assert.deepEqual(familiarPlaces(s,0),[]);
    gather(s,id,s.village.trips[id].end);
  }
  const restored=restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(familiarPlaces(restored,0),['tree']);
  assert.deepEqual(familiarPlaces(restored,1),[]);
  restored.active=1;
  assert.ok(send(restored,'tree'));
  assert.deepEqual(familiarPlaces(restored,0),[]);
  toggleVisit(s,0);
  assert.deepEqual(familiarPlaces(s,0),[]);
  const invalid=restore({pets:[{visits:{tree:-2,bloom:1e8,gems:'2',fishing:2,other:8}}]});
  assert.deepEqual(invalid.pets[0].visits,{bloom:2});
});
