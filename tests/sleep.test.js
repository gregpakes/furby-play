import test from 'node:test';
import * as T from 'three';
import { bedroom } from '../meadow/bedroom.js';
import { buildCottages } from '../meadow/cottages.js';
import { landscape } from '../meadow/landscape.js';
import { shapes } from '../meadow/shapes.js';
import { meadowAppearance } from '../public/art.js';
import assert from 'node:assert/strict';
import { restore, refresh, careStep, friends, homes, homeOf, gardenFriends, toggleVisit } from '../public/progress.js';
import { energyClock, fallAsleep, napLength, tired } from '../public/sleep.js';
import { cottages, doorstep, playground } from '../meadow/trail.js';

test('every resident has exactly one bed and can reach it without earning a reward',()=>{
  assert.equal(homes.length,cottages.length);
  assert.deepEqual(homes.flatMap(f=>f.kinds).sort((a,b)=>a-b),friends.map((_,i)=>i));
  for(const [i,x] of cottages.entries()){
    assert.equal(homes[i].kinds.length,3);
    assert.equal(homeOf({kind:homes[i].kinds[2]}),i);
    const m=playground(kind=>assert.equal(kind,'ripple'),()=>.5,{x:x-9,d:1});
    let arrived=0;
    m.walk(x,doorstep(x),'bed',()=>arrived++);
    for(let n=0;n<600;n++)m.step(1/120,true);
    assert.equal(arrived,1);
    assert.ok(Math.abs(m.p.d-doorstep(x))<.03);
    m.walk(x,doorstep(x),'bed',assert.fail);
    m.cancelJourney();
    m.step(.01);
  }
});

test('bed and trail naps survive reload, then wake independently with the same group and no chore',()=>{
  const now=500000;
  const state=restore({stars:35,pets:[{energy:0},{},{},{},{},{}]},now);
  fallAsleep(state.pets[0],{x:4,d:.7},now);
  fallAsleep(state.pets[3],null,now+1000);
  const saved=restore(JSON.parse(JSON.stringify(state)),now+2000);
  assert.deepEqual(saved.pets[0].sleep,{until:now+napLength,x:4,d:.7});
  refresh(saved,now+napLength);
  assert.equal(saved.pets[0].energy,100);
  assert.ok(!saved.pets[0].sleep && saved.pets[3].sleep);
  const back=restore(saved,now+napLength+1000);
  assert.equal(back.pets[3].energy,100);
  assert.ok(!back.pets[3].sleep);
  assert.deepEqual(gardenFriends(back),[0,1,2,3,4,5]);
  assert.equal(back.stars,35);
  assert.deepEqual(back.today,[]);
});

test('the last player can sleep and a seventh player does not displace a sleeper',()=>{
  const s=restore({stars:35,pets:[{},{},{},{},{},{},{kind:6,away:true}],play:{eggs:[1,0,0]}});
  fallAsleep(s.pets[1]);
  toggleVisit(s,6);
  assert.ok(s.pets[1].sleep && !s.pets[1].away && s.pets[2].away);
  const solo=restore();
  fallAsleep(solo.pets[0]);
  assert.ok(restore(solo).pets[0].sleep);
  assert.equal(restore({pets:[{sleep:{until:Number.MAX_SAFE_INTEGER}}]}).pets[0].sleep,undefined);
});

test('tiredness builds slowly and stays with the selected resident',()=>{
  const spend=energyClock(),a={energy:26},b={energy:1};
  for(let i=0;i<59;i++){spend(a);spend(b);}
  assert.equal(tired(a),false);
  assert.ok(spend(a) && tired(a));
  assert.equal(b.energy,1);
  assert.ok(spend(b));
  assert.equal(b.energy,0);
  fallAsleep(a);
  for(let i=0;i<100;i++)assert.equal(spend(a),false);
  assert.equal(a.energy,25);
});

test('each family has matching decor outside and inside, a visible light and three personalised quilts',()=>{
  const world=new T.Scene(),kit=shapes();
  const houses=buildCottages(world,kit,landscape().roof);
  kit.batch(world);
  world.updateMatrixWorld();
  assert.deepEqual(houses.map(({theme},i)=>[homes[i].icon,theme.motif]),[
    ['🌱','sprout'],['☁️','cloud'],['🐾','paw'],['🌟','crown'],
    ['🦋','moth'],['🔥','flame'],['⭐','planet'],['☀️','sun']
  ]);
  for(const {x,y,z,size,theme,light} of houses){
    // Look through the top right quarter of the attic window from the path.
    const origin=new T.Vector3(x+.14*size,y+2.73*size,z+6*size);
    const ray=new T.Raycaster(origin,new T.Vector3(0,0,-1));
    const [hit]=ray.intersectObjects(world.children,false);
    light(true);
    assert.equal(hit.object.material.emissive.getHex(),0xffb631,theme.motif);
    light(false);
    assert.equal(hit.object.material.emissive.getHex(),0,theme.motif);
  }

  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  scene.fog=new T.Fog();
  const room=bedroom(scene,shapes(),(x,y)=>({x,y}));
  // Sample the blanket and folded edge from above, clear of the star patches.
  function colourAt(meshes,origin,direction) {
    const ray=new T.Raycaster(origin,direction);
    const [hit]=ray.intersectObjects(meshes,false);
    const colour=new T.Color();
    hit.object.getColorAt(hit.instanceId,colour);
    return colour.getHexString();
  }
  const fabric=(meshes,x,z)=>colourAt(meshes,new T.Vector3(x,100,z),new T.Vector3(0,-1,0));
  for(const [i,count] of [[0,1],[0,2],...houses.map((_,i)=>[i,3]),[0,1]]){
    const home=houses[i];
    const beds=homes[i].kinds.slice(0,count).map(kind=>({kind,...meadowAppearance(kind),button:{style:{setProperty(){}}}}));
    room.enter(home,beds,true);
    room.update(camera,[],[],0,true);
    scene.updateMatrixWorld();
    const meshes=[];
    scene.traverseVisible(m=>{if(m.isInstancedMesh)meshes.push(m);});
    const wall=colourAt(meshes,new T.Vector3(.61,65,0),new T.Vector3(0,0,-1));
    assert.equal(wall,new T.Color(home.theme.wall).getHexString());
    const positions=beds.map(b=>parseFloat(b.button.style.left));
    assert.equal(positions[0]+positions.at(-1),0);
    assert.equal(new Set(positions).size,count);
    for(const {button,coat,accent} of beds){
      const x=parseFloat(button.style.left);
      assert.equal('#'+fabric(meshes,x,.63),coat);
      assert.equal('#'+fabric(meshes,x,.23),accent);
    }
    room.leave();
  }
});

test('furniture follows construction in the open bedroom, including queued upgrades and revisits',()=>{
  const scene=new T.Scene(),kit=shapes();
  scene.fog=new T.Fog();
  const houses=buildCottages(new T.Scene(),kit,landscape().roof);
  const camera=new T.PerspectiveCamera();
  const room=bedroom(scene,kit,(x,y)=>({x,y}));
  const beds=homes[0].kinds.map(kind=>({kind,...meadowAppearance(kind),button:{style:{setProperty(){}}}}));
  function show(level,progress=0,quiet=true){
    room.furnish(houses[0],{level,progress},quiet);
    room.update(camera,[],[],0,quiet);
    const items=[];
    scene.traverseVisible(obj=>{if(obj.isGroup && obj.name)items.push(obj.name);});
    return items.sort();
  }
  // All siblings have arrived, but the first building project has just begun.
  room.enter(houses[0],beds,true);
  assert.deepEqual(show(0),[]);
  assert.deepEqual(show(0,.25,false),['Reading stool']);
  const stool=scene.getObjectByName('Reading stool');
  assert.ok(stool.scale.x>0 && stool.scale.x<1);
  const first=['Dressing stool','Moon window','Reading stool'];
  assert.deepEqual(show(1),first);
  assert.equal(stool.scale.x,1);
  assert.deepEqual(show(1,.24),[...first,'Storybook shelf']);
  assert.equal(scene.getObjectByName('Storybook shelf').scale.x,1);
  const second=[...first,'Star rug','Storybook shelf'];
  second.unshift('Dresser and mirror');
  assert.deepEqual(show(2),second);
  const complete=[...second,'Plush toy','Plush toy','Star canopy'].sort();
  assert.deepEqual(show(3),complete);
  room.leave();
  room.enter(houses[0],beds.slice(0,1),true);
  assert.deepEqual(show(1),first);
  room.leave();
  room.enter(houses[0],beds,true);
  assert.deepEqual(show(3),complete);
  assert.equal(scene.getObjectByName('Reading stool'),stool);
});

test('calling out a resident swaps the last awake player without disturbing five sleepers',()=>{
  const s=restore({stars:35,pets:[{},{},{},{},{},{}],play:{eggs:[1,0,0]}});
  for(const p of s.pets.slice(1,6))fallAsleep(p);
  const sleeping=structuredClone(s.pets.slice(1,6));
  assert.ok(toggleVisit(s,6));
  assert.equal(s.active,6);
  assert.deepEqual(gardenFriends(s),[1,2,3,4,5,6]);
  assert.deepEqual(s.pets.slice(1,6),sleeping);
  assert.deepEqual(gardenFriends(restore(s)),[1,2,3,4,5,6]);
});

test('six naps reserve the whole group until a place opens for a call or hatch',()=>{
  const s=restore({stars:35,pets:[{},{},{},{},{},{kind:6}],play:{eggs:[1,1,0],ready:1,cracks:2,starCracks:2}});
  for(const p of s.pets.slice(0,6))fallAsleep(p);
  const sleeping=structuredClone(s);
  assert.equal(toggleVisit(s,6),false);
  const crackStar=state=>{careStep(state,'crack',true);return state.play.starCracks===-1;};
  assert.equal(crackStar(s),false);
  assert.equal(careStep(s,'crack'),0);
  assert.deepEqual(s,sleeping);
  // An expired nap can free a place even while the cottage panel is open.
  s.pets[0].sleep.until=Date.now()-1;
  for(const action of [state=>toggleVisit(state,6),crackStar,state=>careStep(state,'crack')]){
    const state=structuredClone(s);
    assert.ok(action(state));
    assert.equal(state.pets[0].away,true);
    assert.equal(state.pets[0].energy,100);
    assert.ok(state.active>=6 && !state.pets[state.active].away);
    assert.equal(gardenFriends(state).length,6);
    assert.deepEqual(state.pets.slice(1,6),sleeping.pets.slice(1,6));
  }
});
