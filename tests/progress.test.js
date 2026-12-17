import { hatchStar } from './star-egg.js';
import { makeEgg } from '../public/egglets.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { friendTraits, watchTraits } from '../public/traits.js';
import { send, gather } from '../public/village.js';
import { favouritePal, playTogether, gardenFriends, toggleVisit, careFor, feedFavourite, launchFood, bathStep, comfyDrop, restore, refresh, wish,
  families, familyCount, nextFamily, careStep } from '../public/progress.js';

test('nest hints follow all six trios and reunions leave every family complete',()=>{
  const s=restore({play:{ready:21}});
  const counts=state=>families.map(f=>familyCount(state,f));
  assert.equal(new Set(families.map(f=>f.icon)).size,6);
  for (let i=0;i<21;i++) {
    const family=nextFamily(s.play);
    assert.equal(family,families[Math.floor(i/3)%6]);
    careStep(s,'lay');
    for (let tap=0;tap<3;tap++) careStep(s,'crack');
    const p=s.pets[s.active];
    assert.equal(p.kind,6+i%18);
    p.name='Twins';
    assert.equal(familyCount(s,family),i<18?i%3+1:3);
    assert.deepEqual(counts(restore(s)),counts(s));
  }
  assert.deepEqual(counts(s),[3,3,3,3,3,3]);
  assert.equal(s.pets.length,19);
});

test('older egg counts credit resting friends even when a trio is missing its middle member',()=>{
  const s=restore({play:{eggs:[2,1,2]}});
  assert.deepEqual(gardenFriends(s),[0]);
  assert.deepEqual(families.map(f=>familyCount(s,f)),[3,2,0,0,0,0]);
  assert.deepEqual(restore(s).pets,s.pets);
});

test('quick care spends the starter supplies and an empty save stays empty',()=>{
  const s=restore();
  assert.deepEqual(s.village.bag,{fruit:4,juice:2,soap:3,shampoo:3,medicine:0,balm:0});
  for(const [action,dish,count] of [['food','apple',4],['food','juice',2],['clean',undefined,3]]){
    for(let i=0;i<count;i++)assert.notEqual(careFor(s,action,dish),false);
    const before=structuredClone(s);
    assert.equal(careFor(s,action,dish),false);
    assert.deepEqual(s,before);
  }
  assert.deepEqual(restore(s).village.bag,{fruit:0,juice:0,soap:0,shampoo:3,medicine:0,balm:0});
});

test('one fruit trip and one shampoo trip feed and wash five Furblings',()=>{
  const s=restore({stars:24,pets:[{},{},{},{},{}],active:1,village:{bag:{}}});
  for(const [id,item] of [['tree','fruit'],['bloom','shampoo']]){
    assert.ok(send(s,id,100,item));
    assert.deepEqual(gather(s,id,10100),{item,amount:5});
  }
  for(const [slot,p] of s.pets.entries()){
    assert.notEqual(careFor(s,'food','apple',slot),false);
    for(const step of [comfyDrop(p.kind),'head','mouth'])bathStep(s,step,p);
    assert.ok(bathStep(s,'lift',p).done);
    assert.equal(s.village.bag.fruit,4-slot);
    assert.equal(s.village.bag.shampoo,4-slot);
  }
});

test('launching a recipe and applying shampoo cost once across reloads',()=>{
  let s=restore({village:{bag:{juice:1,shampoo:1}}});
  assert.equal(launchFood(s,'beans'),false);
  assert.equal(launchFood(s,'fizz'),true);
  assert.equal(s.village.bag.juice,0);
  bathStep(s,'mild');
  bathStep(s,'head');
  assert.equal(s.village.bag.shampoo,0);
  s=restore(s);
  careStep(s,'shake');
  assert.equal(s.play.meal,'fizz');
  assert.equal(launchFood(s,'juice'),false);
  bathStep(s,'mouth');
  assert.ok(bathStep(s,'lift').done);
  bathStep(s,'mild');
  assert.equal(bathStep(s,'head'),null);
  assert.equal(s.pets[0].bath,'shampoo');
  assert.equal(s.village.bag.soap,0);
});

test('favourite snacks draw from the shared bag only for a successful feed',()=>{
  const s=restore({stars:8,pets:[{food:70},{food:20},{food:20}],village:{bag:{fruit:2,juice:1}}});
  assert.deepEqual(feedFavourite(s,0),{snack:'apple',earned:1});
  assert.equal(s.pets[0].food,100);
  assert.equal(s.village.bag.fruit,1);
  const full=structuredClone(s);
  assert.equal(feedFavourite(s,0),false);
  assert.deepEqual(s,full);
  assert.deepEqual(feedFavourite(s,2),{snack:'juice',earned:0});
  assert.equal(s.pets[2].food,55);
  assert.equal(s.village.bag.juice,0);
  assert.equal(s.village.bag.fruit,1);
  assert.equal(feedFavourite(s,2),false);
  assert.deepEqual(feedFavourite(s,1),{snack:'cake',earned:0});
  assert.equal(s.village.bag.fruit,0);
  const empty=structuredClone(s);
  assert.equal(feedFavourite(s,1),false);
  assert.deepEqual(s,empty);
});

test('daily tasks award once, then reset by local day, games remain repeatable',()=>{
  const s = restore();
  assert.equal(careFor(s,'food','apple'),1);
  assert.equal(careFor(s,'food','cake'),0);
  assert.equal(careFor(s,'clean'),1);
  assert.equal(careFor(s,'fishing'),5);
  assert.equal(careFor(s,'dance'),2);
  assert.equal(s.stars,9);
  assert.equal(s.days,1);
  refresh(s,Date.now()+86400000);
  assert.deepEqual(s.today,[]);
  assert.equal(s.stars,9);
});

test('unlock boundaries, switching, safe bounds and recovery',()=>{
  const s = restore({stars:-3,pets:[{food:400,energy:-1}],active:7});
  assert.equal(s.active,0);
  assert.equal(s.pets[0].energy,0);
  assert.equal(s.pets[0].food,100);
  assert.equal(hatchStar(s),false);
  s.stars = 35;
  for (let i=1;i<=5;i++) {assert.ok(hatchStar(s));assert.equal(s.active,i);}
  assert.equal(hatchStar(s),false);
  refresh(s,Date.now()+7*86400000);
  assert.equal(s.pets[5].energy,100);
  assert.equal(s.pets[5].clean,20);
  assert.match(wish(s.pets[5]),/bath/);
  assert.equal(s.pets.length,6);
});

test('all snack challenges, rewards, nest and old saves survive serialisation',async()=>{
  const {recipes,careStep,nextEgg,bathStep,comfyDrop} = await import('../public/progress.js');
  let s = restore({pets:[{name:'Comet'}],stars:6,village:{bag:{shampoo:7}}});
  assert.equal(s.pets[0].name,'Comet');
  assert.equal(careStep(s,'flush'),0);
  assert.equal(careStep(s,'lay'),0);
  assert.equal(s.play.cracks,-1);
  for (const [i,key] of Object.keys(recipes).entries()) {
    s.play.pending=key;
    for(const action of recipes[key][2]){
      s=restore(JSON.parse(JSON.stringify(s)));
      careStep(s,action);
    }
    assert.equal(s.play.pending,'');
    assert.equal(s.play.meal,key);
    assert.equal(careStep(s,'flush'),0);
    careStep(s,'squeeze');
    assert.equal(careStep(s,'flush'),1);
    assert.equal(careStep(s,'flush'),0);
    // A cannon snack and flush earn seven. Finish a bath for the other three.
    for (const step of [comfyDrop(s.pets[s.active].kind),'head','mouth','lift']) bathStep(s,step);
    assert.ok(makeEgg(s.play));
    assert.equal(nextEgg(s.play),i%3);
    careStep(s,'lay');
    assert.equal(careStep(s,'crack'),0);
    assert.equal(careStep(s,'crack'),0);
    s=restore(s);
    assert.equal(careStep(s,'crack'),1+i%3);
    assert.equal(careStep(s,'crack'),0);
  }
  assert.deepEqual(s.play.eggs,[3,2,2]);
  assert.equal(s.play.found.length,7);
  const bad=restore({play:{pending:'__proto__',meal:'bad',flush:true,cracks:44,eggs:[-1,{},'x']}});
  assert.deepEqual(bad.play,restore().play);
});

test('additional care earns another egg without overwriting a cracked shell',async()=>{
  const {careStep} = await import('../public/progress.js');
  const s = restore({play:{egglets:13}});
  for (let i=0;i<2;i++) {
    careFor(s,'food','apple');
    careStep(s,'squeeze');
    careStep(s,'flush');
    assert.ok(makeEgg(s.play));
    if (!i) {
      careStep(s,'lay');
      careStep(s,'crack');
    }
  }
  assert.equal(s.play.ready,2);
  assert.equal(s.play.cracks,1);
  careStep(s,'crack');
  careStep(s,'crack');
  assert.equal(s.play.ready,1);
  assert.equal(s.play.cracks,-1);
});

test('garden friendships follow friends through hatching, renaming and restoring older saves',()=>{
  const s = restore({stars:8,pets:[{},{}]});
  assert.deepEqual(s.garden,{bonds:{},learned:[0,0]});
  playTogether(s,'dance',1);
  assert.ok(hatchStar(s));
  assert.deepEqual(s.garden.learned,[2,2,0]);
  for (let i=0;i<4;i++) playTogether(s,'catch',0,1);
  assert.equal(s.pets[2].joy,65);
  s.pets[1].name='Dot';
  assert.deepEqual(favouritePal(restore(s),0),{pal:1,score:5,level:'Close pals'});
  for (let i=0;i<7;i++) playTogether(s,'hug',1);
  assert.deepEqual(favouritePal(s,1),{pal:0,score:12,level:'Best friends'});
  assert.equal(s.pets[2].hugs,7);
  assert.deepEqual(restore({...s,garden:{bonds:{'0-1':10001,'1-2':-1,'2-3':10},learned:[255,-1]}}).garden,
    {bonds:{'0-1':9999},learned:[7,0,0]});
});

test('away friends keep their slots and progress but sit out garden play',()=>{
  const s = restore({stars:15,pets:[{},{name:'Dot',bath:'brush'},{}],active:1,garden:{bonds:{'0-1':6}}});
  assert.deepEqual(gardenFriends(s),[0,1,2]);
  toggleVisit(s,1);
  assert.equal(s.active,0);
  const away = structuredClone(s.pets[1]);
  playTogether(s,'catch',0,2);
  playTogether(s,'dance',2);
  playTogether(s,'hug',0);
  assert.deepEqual(s.pets[1],away);
  assert.deepEqual(s.garden,{bonds:{'0-1':6,'0-2':3},learned:[4,0,4]});
  assert.equal(favouritePal(s,0,gardenFriends(s)).pal,2);
  assert.equal(favouritePal(s,0).pal,1);
  assert.ok(hatchStar(s));
  const back = restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(gardenFriends(back),[0,2,3]);
  toggleVisit(back,1);
  assert.equal(back.active,3);
  assert.deepEqual(back.pets[1],{...away,away:false});
  assert.deepEqual(gardenFriends(back),[0,1,2,3]);
});

test('one friend always stays available, including after a malformed restore',()=>{
  const s = restore({stars:3,pets:[{away:true},{away:true}],active:1});
  toggleVisit(s,1);
  assert.deepEqual(gardenFriends(s),[1]);
  assert.equal(s.active,1);
  const other = restore({stars:3,pets:[{away:true},{away:'true'}],active:0});
  assert.deepEqual(gardenFriends(other),[1]);
  assert.equal(other.active,1);
});

test('bath steps belong to each friend and only a finished wash earns the daily reward',async()=>{
  const { bathStep,comfyDrop }=await import('../public/progress.js');
  let s=restore({stars:3,pets:[{bath:'invalid'},{}]});
  assert.equal(s.pets[0].bath,'');
  assert.equal(bathStep(s,'lift'),null);
  bathStep(s,'cold');
  s=restore(JSON.parse(JSON.stringify(s)));
  assert.equal(s.pets[0].bath,'cold');
  bathStep(s,comfyDrop(0));
  bathStep(s,'head');
  assert.equal(bathStep(s,'head'),null);
  s.active=1;
  bathStep(s,comfyDrop(0));
  assert.equal(s.pets[1].bath,comfyDrop(0));
  bathStep(s,comfyDrop(1));
  bathStep(s,'head');
  bathStep(s,'mouth');
  s=restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(s.pets.map(p=>p.bath),['brush','dry']);
  assert.deepEqual(s.today,[]);
  assert.deepEqual(bathStep(s,'lift'),{done:true,stars:1});
  assert.equal(bathStep(s,'lift'),null);
  assert.deepEqual(s.pets.map(p=>[p.clean,p.hugs]),[[50,0],[95,1]]);
  s.active=0;
  bathStep(s,'mouth');
  assert.deepEqual(bathStep(s,'lift'),{done:true,stars:0});
  assert.deepEqual(s.today,['clean']);
  assert.equal(s.stars,4);
  assert.equal(careFor(s,'clean'),0);
  assert.equal(restore(s).pets[0].bath,'');
});

test('invitations use the selected friend’s needs and remember only the activities played together',async()=>{
  const { suggestion }=await import('../public/conversations.js');
  const { favouriteMove }=await import('../public/progress.js');
  const s=restore({stars:3,pets:[{},{moves:{dance:-1,catch:'oops'}}],active:1});
  const [pip,mochi]=s.pets;
  assert.equal(suggestion(pip,0),'catch');
  assert.equal(suggestion(mochi,1),'hug');
  playTogether(s,'dance',1);
  assert.equal(favouriteMove(restore(s).pets[1],1),'dance');
  assert.equal(favouriteMove(pip,0),'catch');
  assert.equal(suggestion(mochi,1),'dance');
  assert.notEqual(suggestion(mochi,1,'dance'),'dance');
  mochi.joy=12;
  assert.equal(suggestion(mochi,1),'hug');
  mochi.food=25;
  assert.equal(suggestion(mochi,1),'food');
});

test('play, friendship and Scout traits unlock at their boundaries and only once',()=>{
  const s=restore({pets:[{moves:{catch:2},hugs:3,trips:2}]});
  const changes=watchTraits(s);
  const pip=s.pets[0];
  const traits=()=>friendTraits(pip).filter(t=>t.earned).map(t=>t.id);
  assert.deepEqual(traits(),[]);
  assert.match(friendTraits(pip)[0].hint,/once more/);
  playTogether(s,'dance',0,0);
  careFor(s,'clean');
  assert.deepEqual(changes(),[]);
  playTogether(s,'catch',0,0);
  assert.deepEqual(changes().map(c=>c.trait.name),['Ball star']);
  playTogether(s,'catch',0,0);
  assert.deepEqual(changes(),[]);
  careFor(s,'food','apple'); // Favourite food passes the boundary in one turn.
  assert.deepEqual(changes().map(c=>c.trait.id),['caring']);
  assert.ok(send(s,'tree'));
  assert.deepEqual(changes(),[]);
  const end=s.village.trips.tree.end;
  gather(s,'tree',end);
  assert.deepEqual(changes().map(c=>c.trait.id),['explorer']);
  assert.equal(gather(s,'tree',end),null);
  assert.deepEqual(changes(),[]);
  assert.deepEqual(traits(),['catch','caring','explorer']);
});

test('existing discoveries follow each kind through renaming, visits and restore',()=>{
  // A nest friend joined before the second star friend.
  const s=restore({stars:3,play:{eggs:[1]},pets:[
    {kind:0,trips:3},{kind:6,moves:{catch:3}},{kind:1,hugs:5,moves:{hug:3}}
  ],style:{id:'pirate',found:[]}});
  const changes=watchTraits(s);
  assert.deepEqual(changes(),[]);
  const earned=state=>state.pets.map(p=>friendTraits(p).filter(t=>t.earned).map(t=>t.name));
  assert.deepEqual(earned(s),[['Explorer'],['Ball star'],['Cuddle bug','Caring']]);
  s.pets[2].name='Pip';
  toggleVisit(s,2);
  assert.deepEqual(changes(),[]);
  const back=restore(JSON.parse(JSON.stringify(s)));
  toggleVisit(back,2);
  assert.deepEqual(earned(back),earned(s));
  assert.equal(back.style.id,'pirate');
  assert.deepEqual(watchTraits(back)(),[]);
});

test('a group hug credits each participant and only the leader learns their play trait',()=>{
  const s=restore({stars:8,active:1,pets:[
    {hugs:4},{hugs:4,moves:{hug:2}},{hugs:4,away:true}
  ]});
  const changes=watchTraits(s);
  playTogether(s,'hug',1,0);
  assert.deepEqual(changes().map(({pet,trait})=>[pet.name,trait.name]),[
    ['Pip','Caring'],['Mochi','Cuddle bug'],['Mochi','Caring']
  ]);
  assert.deepEqual(changes(),[]);
  assert.equal(s.pets[2].hugs,4);
  assert.equal(s.stars,8);
});

test('only participating Furblings learn dances, gain hugs and build bonds',()=>{
  const s=restore({stars:8,pets:[{},{},{}]});
  const before=structuredClone(s.pets[1]);
  for(const move of ['dance','hug','catch'])playTogether(s,move,0,2,[0,2]);
  assert.deepEqual(s.pets[1],before);
  assert.equal(s.garden.learned[1],0);
  assert.equal(s.garden.learned[2],1);
  assert.deepEqual(s.garden.bonds,{'0-2':3});
});

test('only lasting trail discoveries survive a World save',()=>{
  assert.deepEqual(restore().play.secrets,[]);
  const data={play:{secrets:['wind','toot','whistle','toot','grove','orchard','duet',9],spot:1}};
  const state=restore(data);
  assert.deepEqual(state.play.secrets,['orchard','grove','whistle','toot','duet']);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))).play.secrets,state.play.secrets);
  assert.equal('spot' in state.play,false);
  assert.deepEqual(restore({play:{secrets:'whistle'}}).play.secrets,[]);
  const badges=['sneaky','treeStar','echoStar','tootStar'];
  assert.deepEqual(restore({play:{secrets:[...badges,'spot1','treeStar']}}).play.secrets,badges);
});
