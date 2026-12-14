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
  // Send Pip by tapping the hut. Moving the camera hides the sign,
  // while the trip keeps running and the gift appears on the building.
  await canvas.tap({position:{x:264,y:182}});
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
