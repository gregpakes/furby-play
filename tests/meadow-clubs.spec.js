import { test, expect } from './fixtures.js';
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
  expect((await saved(page)).village.bag.fruit).toBe(2);
  await sign.tap();
  await expect(sign).toContainText('Repair Fishing');
  await sign.tap();
  expect((await saved(page)).village.bag.fruit).toBe(1);
  // Send Pip with the helper shortcut. Moving the camera hides the sign,
  // while the trip keeps running and the gift appears on the building.
  await expect(page.locator('.trailGuide button')).toContainText('Go fishing');
  await canvas.press('Enter');
  await expect(sign).toContainText('Pip');
  await page.keyboard.press('ArrowLeft');
  await expect(sign).toBeHidden();
  await page.clock.fastForward(31000);
  await findClub(page);
  await expect(sign).toContainText('Collect gifts');
  await canvas.dblclick({position:{x:265,y:219}});
  await expect(page.locator('#meadow output')).toHaveText('1');
  expect(await saved(page)).toMatchObject({stars:1,pets:[{trips:2}],village:{levels:{fishing:1},bag:{fruit:5}}});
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
  await sign.tap();
  await page.keyboard.press('k');
  await expect(sign).toContainText('Repair Fishing');
  await sign.dblclick();
  await page.reload();
  const v=(await saved(page)).village;
  expect(v.levels).toMatchObject({fishing:1,diving:2,dance:3});
  expect(v.bag).toMatchObject({fruit:10,shampoo:1});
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
  expect((await saved(page)).village.bag.fruit).toBe(13);
  await page.keyboard.press('Escape');
  await findClub(page);
  await sign.tap();
  expect((await saved(page)).village.bag.fruit).toBe(17);
});

test('the orchard points out the basket on a narrow phone and remembers the next step',async({page})=>{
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
  await expect(sign).toContainText('4s to hook · 2 fruit per win');
  await sign.tap();
  await expect(guide).toContainText('Lv 2');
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
  await expect(guide).toContainText('+2 fruit');
  await page.keyboard.press('Space');
  await expect(guide.locator('button')).toBeHidden();
  await page.clock.fastForward(1200);
  await expect(guide.locator('button')).toContainText('Fish again');
  await page.reload();
  expect(await saved(page)).toMatchObject({wins:{fishing:1},stars:3,village:{
    levels:{fishing:2},bag:{fruit:2},trips:{}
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
    await page.clock.fastForward(650);
    await expect(guide).toContainText('Wait for green',{useInnerText:true});
    await page.mouse.up();
    await expect(sign).toBeHidden();
    await expect(page.locator('.meadowRoute strong')).toHaveText('Lily Pond');
    for(let i=0;i<24;i++)await page.clock.fastForward(100);
    await page.keyboard.press('Escape');
    expect((await saved(page)).village.trips).toEqual({});
  }
});
