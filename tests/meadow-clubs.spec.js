import { test, expect, emptyBag } from './fixtures.js';
import { worldKey } from '../public/progress.js';

test.use({viewport:{width:540,height:390},reducedMotion:'reduce'});
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);

async function findClub(page) {
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.locator('#worldMenuButton').tap();
  await page.locator('[data-shortcut=clubs]').tap();
  const sign=page.locator('.trailSign');
  await expect(sign).toBeVisible({timeout:15000});
  return sign;
}

test('drag fruit into the basket, unwrap gifts and repair Fishing on the full trail',async({page})=>{
  await emptyBag(page);
  test.setTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const canvas=page.locator('#meadow canvas');
  const size=await canvas.boundingBox();
  const sign=await findClub(page);
  await expect(sign).toContainText('Orchard');
  await expect(sign).toContainText('0/1');
  await sign.tap();
  await expect(sign).toHaveAccessibleName('Pick fruit');
  expect(await canvas.boundingBox()).toEqual(size);
  await expect(page.locator('#meadow select')).toHaveCount(0);
  await expect(page.locator('#worldMenuButton')).toBeVisible();
  // Take an apple from the right branch and drop it on the 3D basket.
  await page.mouse.move(345,182);
  await page.mouse.down();
  await page.mouse.move(250,226,{steps:4});
  await page.mouse.up();
  await expect(sign).toContainText('Pip');
  await expect(sign).toBeDisabled();
  await page.clock.fastForward(11000);
  await expect(sign).toContainText('Collect gifts');
  await canvas.tap({position:{x:258,y:217}});
  await expect(sign).toContainText('Fishing');
  await expect(sign).toContainText('+6 fruit collected');
  expect((await saved(page)).village.bag.fruit).toBe(6);
  await sign.tap();
  await expect(sign).toContainText('Repair Fishing');
  await sign.tap();
  expect((await saved(page)).village.bag.fruit).toBe(5);
  // Send Pip with the helper shortcut. Moving the camera hides the sign,
  // while the trip keeps running and the gift appears on the building.
  await expect(page.locator('.trailGuide button')).toContainText('Go fishing');
  await canvas.press('Enter');
  await expect(sign.getByRole('progressbar',{name:'Pip is fishing'})).toBeVisible();
  await expect(sign).toContainText('+16');
  await page.keyboard.press('ArrowLeft');
  await expect(sign).toBeHidden();
  await page.clock.fastForward(31000);
  await findClub(page);
  await expect(sign).toContainText('Collect gifts');
  await canvas.dblclick({position:{x:265,y:219}});
  await expect(page.locator('#meadow output')).toHaveText('1');
  expect(await saved(page)).toMatchObject({stars:1,pets:[{trips:2}],village:{levels:{fishing:1},bag:{fruit:21}}});
  expect((await saved(page)).village.trips).toEqual({});
  await expect(page).toHaveURL(/#world$/);
  expect(errors).toEqual([]);
});

test('double taps and reload preserve the repair, upgraded clubs and in-flight gifts',async({page})=>{
  test.setTimeout(150000);
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const now=Date.now();
  await page.clock.setFixedTime(new Date(now));
  await page.goto('/#home');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const end=await page.evaluate(key=>{
    const end=Date.now()+55000;
    localStorage.setItem(key,JSON.stringify({stars:8,pets:[{},{sick:true},{}],village:{
      levels:{dance:3,diving:2},bag:{fruit:11},trips:{dance:{helper:0,end},bloom:{helper:1,end:1,item:'shampoo'}}
    }}));
    return end;
  },worldKey);
  await page.reload();
  await page.goto('/#world');
  const sign=await findClub(page);
  await expect(sign).toContainText('Collect gifts');
  await expect(sign).toContainText('+5');
  await expect(sign).toContainText('shampoo');
  await sign.tap();
  await page.keyboard.press('k');
  await expect(sign).toContainText('Repair Fishing');
  await sign.dblclick();
  await page.reload();
  const v=(await saved(page)).village;
  expect(v.levels).toMatchObject({fishing:1,diving:2,dance:3});
  expect(v.bag).toMatchObject({fruit:10,shampoo:5});
  expect(v.trips.dance).toEqual({helper:0,end});
  await findClub(page);
  await page.keyboard.press('k');
  await expect(sign).toContainText('Upgrade Fishing');
  await sign.dblclick();
  expect((await saved(page)).village.bag.fruit).toBe(7);
  await expect(sign).toContainText('Have 7');
  await page.locator('#meadow canvas').press('Enter');
  await expect(sign).toContainText('Fin');
  expect((await saved(page)).village.trips.fishing.helper).toBe(2);
  await page.clock.setFixedTime(new Date(now+60000));
  await page.keyboard.press('Escape');
  await findClub(page);
  await expect(sign).toContainText('Collect gifts');
  await sign.tap();
  expect((await saved(page)).village.bag.fruit).toBe(33);
  await page.keyboard.press('Escape');
  await findClub(page);
  await sign.tap();
  expect((await saved(page)).village.bag.fruit).toBe(53);
});

test('the orchard points out the basket on a narrow phone and remembers the next step',async({page})=>{
  await emptyBag(page);
  test.setTimeout(60000);
  await page.setViewportSize({width:390,height:844});
  await page.clock.install();
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const guide=page.locator('.trailGuide');
  await expect(guide).toContainText('Tap the basket',{timeout:20000});
  await page.clock.fastForward(20000);
  await expect(guide).toBeVisible();
  await expect(page.locator('.trailPointer')).toBeInViewport({ratio:1});
  await page.touchscreen.tap(58,520);
  await expect(guide).toContainText('gift');
  await page.keyboard.press('ArrowRight');
  await page.clock.fastForward(11000);
  await expect(guide.locator('button')).toContainText('Collect your gift');
  await guide.locator('button').tap();
  await expect(guide).toContainText('Tap the wrapped gift');
  await page.locator('.trailSign').tap();
  await page.reload();
  await expect(guide.locator('button')).toContainText('Go to Fishing',{timeout:20000});
  await guide.locator('button').tap();
  await expect(page.locator('.trailSign')).toContainText('Spend 1 fruit');
});

test('cast at Lily Pond, miss a bite and reel three fish for the upgraded reward',async({page})=>{
  test.setTimeout(90000);
  await page.clock.install();
  await page.goto('/#home');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    pets:[{}],village:{levels:{fishing:1},bag:{fruit:3}}
  })),worldKey);
  await page.reload();
  await page.goto('/#world');
  const sign=await findClub(page);
  const guide=page.locator('.trailGuide');
  const canvas=page.locator('#meadow canvas');
  await page.clock.pauseAt(new Date(Date.now()+120000));
  await expect(guide).toContainText('3s to hook');
  await expect(sign).toContainText('4s to hook · 10 fruit per win');
  await sign.tap();
  await expect(guide).toContainText('Lv 2 · 4s to hook · 10 fruit');
  await expect(page.locator('#meadow [data-meadow=machine]')).toHaveText('5 Egglets');
  await canvas.tap({position:{x:264,y:182}});
  await expect(guide).toContainText('Wait for green');
  await expect(page.locator('.meadowRoute strong')).toHaveText('Lily Pond');
  await page.keyboard.press('Space');
  await expect(guide).toContainText('0/3');
  await page.clock.fastForward(2700);
  await expect(guide).toContainText('Hook now',{useInnerText:true});
  await page.clock.fastForward(4100);
  await expect(guide).toContainText('got away');
  for(let i=0;i<3;i++){
    await page.clock.fastForward(1300);
    await page.clock.fastForward(2700);
    await expect(guide).toContainText('Hook now',{useInnerText:true});
    if(i===0)await canvas.tap({position:{x:225,y:296}});
    if(i===1)await page.keyboard.press('Space');
    if(i===2)await guide.locator('button').tap();
    await expect(guide).toContainText('Wait for the fish',{useInnerText:true});
    await page.clock.fastForward(1800);
    await expect(guide).toContainText('Land it!',{useInnerText:true});
    if(i===0)await canvas.tap({position:{x:236,y:249}});
    else await page.keyboard.press('Space');
    await expect(guide).toContainText((i+1)+'/3',{useInnerText:true});
  }
  await expect(guide).toContainText('+10 fruit');
  await page.keyboard.press('Space');
  await expect(guide.locator('button')).toBeHidden();
  await page.clock.fastForward(1200);
  await expect(guide.locator('button')).toContainText('Fish again');
  await page.reload();
  expect(await saved(page)).toMatchObject({wins:{fishing:1},stars:3,village:{
    levels:{fishing:2},bag:{fruit:10},trips:{}
  }});
});

test('hover a friend over the hut or rod to cast, then release without throwing',async({page})=>{
  test.setTimeout(100000);
  await page.clock.install();
  await page.goto('/#home');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    pets:[{}],village:{levels:{fishing:3},trips:{}}
  })),worldKey);
  await page.reload();
  await page.goto('/#world');
  const sign=await findClub(page);
  const guide=page.locator('.trailGuide');
  await page.clock.pauseAt(new Date(Date.now()+120000));
  // Give the friend time to cross the valley with the physics step capped.
  for(let i=0;i<36;i++)await page.clock.fastForward(100);
  for(const [x,y,tx,ty] of [[190,263,265,187],[360,270,303,231]]){
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(tx,ty,{steps:5});
    await expect(guide).toContainText('Hold here to fish',{useInnerText:true});
    const ring=page.getByRole('progressbar',{name:'Hold here to fish'});
    await page.clock.fastForward(750);
    await expect(ring).toBeVisible();
    expect(Number(await ring.getAttribute('aria-valuenow'))).toBeCloseTo(50,-1);
    if(x===190){
      await page.mouse.move(80,110);
      await page.clock.fastForward(1600);
      await expect(ring).toBeHidden();
      await expect(guide).not.toContainText('Wait for green');
      await page.mouse.move(tx,ty);
      await page.clock.fastForward(750);
      await expect(ring).toBeVisible();
    }
    await page.clock.fastForward(800);
    await expect(ring).toBeHidden();
    await expect(guide).toContainText('Wait for green',{useInnerText:true});
    await page.mouse.up();
    await expect(sign).toBeHidden();
    await expect(page.locator('.meadowRoute strong')).toHaveText('Lily Pond');
    for(let i=0;i<24;i++)await page.clock.fastForward(100);
    await page.keyboard.press('Escape');
    expect((await saved(page)).village.trips).toEqual({});
  }
});

async function openCourse(page,number,group={pets:[{}]}){
  await page.clock.install();
  await page.goto('/#home');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await page.evaluate(([key,group])=>localStorage.setItem(key,JSON.stringify({
    ...group,
    village:{levels:{fishing:1,flying:1,diving:1,dance:1},trips:{},bag:{fruit:3,soap:3,medicine:6}}
  })),[worldKey,group]);
  await page.reload();
  await page.goto('/#world');
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.clock.pauseAt(new Date(Date.now()+120000));
  for(let i=0;i<number;i++)await page.keyboard.press('k');
  await page.clock.fastForward(100);
  await page.evaluate(()=>{Math.random=()=>.5;});
  return page.locator('.trailSign');
}

test('the soap sign shows Scout progress and returns to the same trip after browsing',async({page})=>{
  test.setTimeout(75000);
  await page.setViewportSize({width:320,height:568});
  await page.clock.install();
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({pets:[{trips:8}],village:{bag:{}}})),worldKey);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.clock.pauseAt(new Date(Date.now()+120000));
  await page.locator('#worldMenuButton').tap();
  await page.locator('[data-supply=soap]').tap();
  await page.locator('[data-restock=soap]').tap();
  await page.clock.fastForward(100);
  const sign=page.locator('.trailSign');
  await sign.tap();
  const bar=sign.getByRole('progressbar',{name:'Pip is gathering soap'});
  await page.clock.fastForward(3000);
  await expect(bar).toBeInViewport({ratio:1});
  await expect(bar).toHaveJSProperty('value',50);
  await expect(sign).not.toContainText(/\d+s/);
  await expect(sign).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(bar).toBeHidden();
  await page.clock.fastForward(1500);
  await page.locator('.trailGuide button').tap();
  await page.clock.fastForward(100);
  await expect(bar).toBeVisible();
  expect(await bar.evaluate(el=>el.value)).toBeGreaterThanOrEqual(75);
  await page.clock.fastForward(1400);
  await expect(bar).toHaveCount(0);
  await expect(sign).toContainText('Collect gifts');
  expect((await saved(page)).village.bag.soap).toBe(0);
  await sign.tap();
  expect((await saved(page)).village.bag.soap).toBe(5);
});

test('Go fishing awards the win to the selected Furbling',async({page})=>{
  test.setTimeout(75000);
  await openCourse(page,0,{stars:3,pets:[{},{}]});
  await page.keyboard.press('n');
  await expect(page.locator('.meadowPick')).toHaveText('Mochi');
  const before=await saved(page);
  const guide=page.locator('.trailGuide');
  await guide.getByRole('button',{name:/Go fishing/}).tap();
  for(let i=0;i<3;i++){
    if(i)await page.clock.fastForward(1300);
    await page.clock.fastForward(2700);
    await page.keyboard.press('Space');
    await page.clock.fastForward(1800);
    await page.keyboard.press('Space');
  }
  await expect(guide).toContainText('3/3 fish! +3 ★ · +5 fruit');
  const after=await saved(page);
  expect(after.wins.fishing).toBe(1);
  expect(after.stars).toBe(before.stars+3);
  expect(after.village.bag.fruit).toBe(before.village.bag.fruit+5);
  expect(after.pets).toMatchObject([before.pets[0],{hugs:2}]);
});

test('the hold ring and guide distinguish each bottle from its main supply',async({page})=>{
  test.setTimeout(75000);
  // Frame all three supplies in one shot and change targets without letting go.
  await page.setViewportSize({width:1320,height:390});
  await openCourse(page,0);
  await page.mouse.move(660,260);
  await page.mouse.down();
  for(const [x,y,label] of [
    [539,231,'Pick fruit'],[502,239,'Get juice'],
    [910,211,'Gather soap'],[975,246,'Get shampoo'],
    [330,206,'Find medicine'],[364,233,'Get balm']
  ]){
    await page.mouse.move(x,y);
    await expect(page.getByRole('progressbar',{name:label})).toBeVisible();
    await expect(page.locator('.trailGuide')).toContainText(label);
  }
  await page.clock.fastForward(1600);
  await page.mouse.up();
  expect((await saved(page)).village.trips.gems.item).toBe('balm');
});

test('Flying starts after a full hover and needs steering to stay in the air',async({page})=>{
  test.setTimeout(120000);
  const sign=await openCourse(page,2);
  await expect(sign).toContainText('20% wider hoops');
  await sign.tap();
  for(let i=0;i<44;i++)await page.clock.fastForward(100);
  await page.mouse.move(185,260);
  await page.mouse.down();
  await page.mouse.move(265,184,{steps:5});
  const ring=page.getByRole('progressbar',{name:'Go flying'});
  await expect(ring).toBeVisible();
  const hud=page.locator('.clubRound');
  await page.clock.fastForward(1400);
  await expect(hud).toBeHidden();
  await page.clock.fastForward(150);
  await page.mouse.up();
  await expect(hud).toContainText('Hold to take off');
  await expect(ring).toBeHidden();
  await page.keyboard.down('Space');
  for(let i=0;i<20;i++)await page.clock.fastForward(100);
  await expect(hud).toContainText('2 lives');
  await page.keyboard.up('Space');
  await page.keyboard.press('Escape');
  await expect(hud).toBeHidden();
  expect((await saved(page)).village).toMatchObject({levels:{flying:2},trips:{},bag:{soap:0}});
});

test('Diving and Dance pay the upgraded supply reward once per win on the trail',async({page})=>{
  test.setTimeout(150000);
  const sign=await openCourse(page,3);
  const play=page.locator('.trailGuide button');
  const hud=page.locator('.clubRound');
  const advance=async n=>{for(let i=0;i<n;i++)await page.clock.fastForward(100);};
  await expect(sign).toContainText('24s of air');
  await sign.tap();
  await expect(play).toBeVisible();
  await play.tap();
  await expect(hud).toContainText('24s air');
  for(let i=0;i<5;i++){
    await page.touchscreen.tap(i%2?134:406,195);
    await advance(16);
    await expect(hud).toContainText((i+1)+'/5 pearls');
  }
  await expect(hud).toContainText('+10 soap');
  await hud.getByText('Play again').tap();
  await expect(hud).toContainText('0/5 pearls');
  await hud.getByText('World').tap();
  await expect(hud).toBeHidden();
  for(let i=0;i<4;i++)await page.keyboard.press('k');
  await advance(1);
  await expect(sign).toContainText('±220 ms');
  await sign.tap();
  await expect(play).toBeVisible();
  await play.tap();
  await expect(hud).toContainText('Tap the star’s side when it turns gold');
  await page.touchscreen.tap(270,185);
  // The first star lands on the left, followed by right stars at a rising tempo.
  for(const [i,n] of [18,8,8,8,8,7,7,7].entries()){
    await advance(n);
    if(i===0)await page.touchscreen.tap(165,245);
    else await page.keyboard.press('ArrowRight');
  }
  await advance(2);
  await expect(hud).toContainText('8/8 beats');
  await expect(hud).toContainText('+10 fruit');
  await page.keyboard.press('Escape');
  await page.reload();
  expect(await saved(page)).toMatchObject({wins:{diving:1,dance:1},village:{
    levels:{diving:2,dance:2},bag:{fruit:10,soap:10,medicine:0},trips:{}
  }});
});

async function offerFlyingTrip(page){
  await openCourse(page,2,{stars:3,pets:[{},{}]});
  for(let i=0;i<44;i++)await page.clock.fastForward(100);
  await page.mouse.move(185,260);
  await page.mouse.down();
  await page.mouse.move(265,184,{steps:5});
  await page.clock.fastForward(700);
  await expect(page.getByRole('progressbar')).toBeVisible();
  await page.mouse.up();
  await page.clock.fastForward(2000);
  await expect(page.getByRole('progressbar')).toBeHidden();
  await expect(page.locator('.clubRound')).toBeHidden();
  expect((await saved(page)).village.trips).toEqual({});
  const offer=page.getByRole('button',{name:/Send Pip on a trip/});
  await expect(offer).toBeVisible();
  return offer;
}

test('a quick drop cancels the ring and waits for permission to send the helper',async({page})=>{
  test.setTimeout(75000);
  const offer=await offerFlyingTrip(page);
  await offer.tap();
  expect((await saved(page)).village.trips.flying.helper).toBe(0);
});

for(const action of ['swiping away','switching Furblings','pressing Escape']){
  test(action+' dismisses a trip offer without sending the helper',async({page})=>{
    test.setTimeout(75000);
    const offer=await offerFlyingTrip(page);
    if(action==='swiping away'){
      await page.mouse.move(265,184);
      await page.mouse.down();
      await page.mouse.move(70,184,{steps:5});
      await page.mouse.up();
    } else await page.keyboard.press(action==='switching Furblings'?'n':'Escape');
    await expect(offer).toBeHidden();
    await expect(page.locator('.trailGuide button')).toContainText('Go fishing');
    expect((await saved(page)).village.trips).toEqual({});
  });
}

test('Dance lets the last beat finish before replay and awards the win just once',async({page})=>{
  test.setTimeout(150000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await openCourse(page,4);
  await page.clock.fastForward(5000);
  await page.locator('.trailGuide button').tap();
  const hud=page.locator('.clubRound');
  const replay=hud.getByText('Play again');
  // Use the full 150 ms game step to avoid extra WebGL frames on software renderers.
  async function advance(ms){
    for(;ms>0;ms-=150)await page.clock.fastForward(Math.min(ms,150));
  }
  await page.touchscreen.tap(270,185);
  for(const [i,ms] of [1800,800,800,800,800,700,700,700].entries()){
    await advance(ms);
    await page.keyboard.press(i?'ArrowRight':'ArrowLeft');
  }
  await expect(hud).toHaveAttribute('data-result','won');
  await expect(replay).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await advance(1500);
  await expect(replay).toBeVisible();
  expect((await saved(page)).wins.dance).toBe(1);
  await replay.tap();
  await expect(hud).toContainText('0/8 beats');
  await page.touchscreen.tap(270,185);
  await advance(12000);
  await expect(hud).toHaveAttribute('data-result','lost');
  await expect(hud).toContainText('pad turns gold');
  await expect(replay).toBeVisible();
  expect((await saved(page)).wins.dance).toBe(1);
  await page.keyboard.press('Escape');
  await expect(hud).toBeHidden();
});
