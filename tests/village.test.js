import { hatchStar } from './star-egg.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { restore, careStep, careFor, gardenFriends, playTogether, toggleVisit, wish, nextStar, useSupply, preference, requestedSupply, friends } from '../public/progress.js';
import { supplies, build, send, gather, outing, rank, specialty, familiarPlaces, clubPlan } from '../public/village.js';

function crack(state) {
  state.play.ready++;
  for (const step of ['lay','crack','crack','crack']) careStep(state,step);
}

test('nest arrivals interleave with star unlocks and preserve names, bonds and visits',()=>{
  const s=restore({stars:35,village:{bag:{}}});
  crack(s);
  assert.equal(s.pets[1].name,'Pebble');
  s.pets[1].name='Pebbles';
  playTogether(s,'dance',1);
  assert.equal(nextStar(s),1);
  hatchStar(s);
  assert.equal(s.pets[2].name,'Mochi');
  for (let i=1;i<18;i++) crack(s);
  while(hatchStar(s)) continue;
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
  assert.deepEqual(gather(back,'tree',now+10000),{item:'fruit',amount:6});
  assert.equal(gather(back,'tree',now+10001),null);
  assert.equal(back.pets[0].trips,1);
  assert.equal(back.pets[1].trips,0);
  assert.deepEqual(gather(back,'bloom',now+10000),{item:'soap',amount:6});
  assert.equal(back.stars,3);
});

test('club repairs spend exact supplies, improve rewards and leave games playable',()=>{
  const s=restore({village:{bag:{}}});
  const v=s.village;
  careFor(s,'fishing');
  assert.equal(v.bag.fruit,5);
  assert.ok(!build(s,'dance'));
  assert.ok(build(s,'fishing'));
  assert.equal(v.bag.fruit,4);
  assert.ok(send(s,'fishing'));
  assert.ok(!build(s,'fishing'));
  assert.equal(gather(s,'fishing',v.trips.fishing.end).amount,16);
  assert.equal(s.stars,4);
  assert.ok(build(s,'fishing'));
  assert.ok(build(s,'fishing'));
  assert.ok(!build(s,'fishing'));
  assert.equal(v.bag.fruit,11);
  assert.equal(outing(v,'fishing',s.pets[0]).amount,26);
  Object.assign(v.bag,{soap:1,medicine:1,juice:2,shampoo:3,balm:4});
  assert.ok(build(s,'dance'));
  assert.deepEqual(v.bag,{fruit:10,soap:0,medicine:0,juice:2,shampoo:3,balm:4});
});

test('each club scales trip and win supplies without multiplying the Scout bonus',()=>{
  for (const [id,item] of Object.entries({fishing:'fruit',flying:'medicine',diving:'soap',dance:'fruit'})) {
    for (const [level,trip,win] of [[1,15,5],[2,20,10],[3,25,15]]) {
      const s=restore({village:{levels:{[id]:level}}});
      const amount=trip+Number(item==='fruit'); // Pip specialises in fruit.
      assert.ok(send(s,id,100));
      assert.equal(gather(s,id,30099),null);
      assert.deepEqual(gather(s,id,30100),{item,amount});
      careFor(s,id);
      assert.equal(s.village.bag[item],amount+win);
    }
  }
});

test('trip signs, collections and wins respect the inventory limit',()=>{
  const s=restore({village:{bag:{shampoo:9997,fruit:9998},levels:{fishing:3}}});
  assert.ok(send(s,'bloom',100,'shampoo'));
  assert.equal(outing(s.village,'bloom',s.pets[0]).amount,2);
  assert.deepEqual(gather(s,'bloom',10100),{item:'shampoo',amount:2});
  assert.equal(s.village.bag.shampoo,9999);
  careFor(s,'fishing');
  assert.equal(s.village.bag.fruit,9999);
});

test('a poorly scout can always find medicine, heal and improve',()=>{
  const s=restore({pets:[{clean:27,trips:2}],village:{levels:{flying:1}}});
  const v=s.village;
  const pip=s.pets[0];
  send(s,'flying');
  gather(s,'flying',v.trips.flying.end);
  assert.equal(pip.clean,25);
  assert.equal(rank(pip),2);
  assert.match(wish(pip),/Medicine/);
  assert.ok(!send(s,'flying'));
  v.bag.medicine=0;
  assert.ok(!useSupply(s,'medicine'));
  assert.ok(send(s,'gems',1000));
  assert.equal(v.trips.gems.end,9000);
  gather(s,'gems',9000);
  assert.equal(v.bag.medicine,5);
  assert.ok(useSupply(s,'medicine'));
  assert.equal(v.bag.medicine,4);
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
  assert.deepEqual(s.village,{bag:{medicine:9999,fruit:0,soap:0,juice:0,shampoo:0,balm:0},levels:{dance:3,diving:0,flying:0,fishing:0},trips:{tree:{helper:0,end:60100}}});
});

test('club guidance follows the bag, an active trip and the chosen goal',()=>{
  const s=restore({village:{bag:{}}});
  const v=s.village;
  assert.deepEqual(clubPlan(s),{goal:'fishing',id:'tree',action:'send'});
  send(s,'tree',100);
  assert.equal(clubPlan(s,null,101).action,'wait');
  assert.equal(clubPlan(s,null,10100).action,'collect');
  assert.equal(v.bag.fruit,0);
  gather(s,'tree',10100);
  assert.deepEqual(clubPlan(s),{goal:'fishing',id:'fishing',action:'build',bill:{fruit:1}});
  build(s,'fishing');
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

test('all friends have five distinct reactions and keep their favourite through renaming and restore',()=>{
  for (const kind of friends.keys()) {
    const tastes=Object.keys(supplies).map(item=>preference({kind},item));
    assert.equal(new Set(tastes.map(t=>t.reply)).size,5);
    assert.equal(new Set(tastes.map(t=>t.joy)).size,5);
    assert.equal(preference({kind},friends[kind][2]).label,'Favourite');
    assert.equal(preference({kind},'fruit'),preference({kind},'apple'));
  }
  const s=restore({stars:3,play:{eggs:[1]},pets:[{},{kind:6},{kind:1,food:10}]});
  const mochi=s.pets[2];
  assert.equal(requestedSupply(mochi),'juice');
  mochi.name='Pip';
  toggleVisit(s,2);
  const back=restore(s);
  toggleVisit(back,2);
  assert.equal(requestedSupply(back.pets[2]),'juice');
  assert.equal(preference(back.pets[2],'soap').label,'Favourite');
  assert.equal(preference(back.pets[0],'soap').label,'Neutral');
});

test('alternative gifts survive reloads, pay once and cannot be substituted at a different place',()=>{
  let s=restore({pets:[{sick:true}],village:{bag:{}}});
  for (const [id,item] of [['tree','juice'],['bloom','shampoo'],['gems','balm']]) {
    assert.equal(send(s,id,100,'unknown'),false);
    assert.ok(send(s,id,100,item));
    s=restore(JSON.parse(JSON.stringify(s)),101);
    assert.deepEqual(gather(s,id,10100),{item,amount:5});
    assert.equal(gather(s,id,10100),null);
    assert.equal(s.village.bag[item],5);
  }
  assert.ok(useSupply(s,'balm'));
  assert.equal(s.pets[0].sick,false);
  assert.equal(s.pets[0].energy,100);
  assert.deepEqual(s.today,[]);
  const old=restore({village:{bag:{juice:-5,shampoo:1e8,balm:'2'},trips:{tree:{helper:0,end:100,item:'balm'}}}});
  assert.equal(gather(old,'tree').item,'fruit');
  assert.deepEqual(old.village.bag,{fruit:6,soap:0,medicine:0,juice:0,shampoo:9999,balm:0});
});

test('substitutes fill the need once, share daily awards and preserve the current recipe',()=>{
  const s=restore({pets:[{clean:10,food:5,joy:0}],play:{meal:'melon',pending:'beans'},
    village:{bag:{fruit:2,juice:2,shampoo:2,balm:2}}});
  const p=s.pets[0];
  assert.equal(requestedSupply(p),'soap');
  assert.equal(useSupply(s,'soap'),false);
  assert.equal(useSupply(s,'balm'),false);
  assert.equal(useSupply(s,'shampoo').earned,1);
  assert.equal(p.clean,100);
  assert.equal(p.joy,0);
  assert.equal(requestedSupply(p),'fruit');
  assert.equal(useSupply(s,'juice').earned,1);
  assert.equal(p.joy,15);
  assert.equal(p.food,100);
  assert.equal(useSupply(s,'juice'),false);
  assert.equal(useSupply(s,'fruit'),false);
  assert.equal(useSupply(s,'shampoo'),false);
  assert.equal(s.play.meal,'melon');
  assert.equal(s.play.pending,'beans');
  assert.equal(careFor(s,'clean'),false);
  assert.equal(careFor(s,'food','apple'),0);
  assert.equal(careFor(s,'dance'),5);
  assert.equal(useSupply(s,'fruit').earned,0);
  assert.equal(s.days,1);
  assert.equal(s.stars,7);
  assert.deepEqual(s.village.bag,{fruit:5,soap:0,medicine:0,juice:1,shampoo:1,balm:2});
});
