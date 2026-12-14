import { test, expect } from './fixtures.js';
import { worldKey } from '../public/progress.js';

test.use({viewport:{width:540,height:390},reducedMotion:'reduce'});
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);

async function clubs(page) {
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.locator('#worldMenuButton').tap();
  await page.locator('[data-shortcut=clubs]').tap();
  return page.locator('.meadowClubs');
}

test('repair Fishing from an empty bag and collect a club trip in the same World',async({page})=>{
  test.setTimeout(90000);
  await page.clock.install();
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const canvas=await page.locator('#meadow canvas').elementHandle();
  const panel=await clubs(page);
  const build=panel.locator('[data-task=build]');
  const send=panel.locator('[data-task=send]');
  const collect=panel.locator('[data-task=collect]');
  await expect(build).toBeDisabled();
  await expect(build).toHaveAccessibleName(/Repair.*fruit 1/);
  await expect(panel.locator('.clubBag svg')).toHaveCount(6);
  await panel.getByRole('button',{name:/1 more fruit · Orchard/}).tap();
  await expect(send).toContainText('Pick fruit');
  await send.tap();
  await expect(collect).toBeDisabled();
  await page.clock.fastForward(11000);
  await collect.tap();
  await expect(panel.locator('p')).toContainText('2 fruit');
  await panel.getByRole('button',{name:/Back to Fishing/}).tap();
  await build.tap();
  await expect(panel.locator('p')).toContainText('Fishing club is open!');
  await expect(build).toHaveAccessibleName(/Upgrade.*fruit 3/);
  await expect(build).toBeDisabled();
  await page.keyboard.press('Escape');
  // The camera is now on the actual hut. A tap on the roof reopens it.
  await page.locator('#meadow canvas').tap({position:{x:264,y:182}});
  await expect(send).toContainText('Cast a line');
  await send.tap();
  await expect(collect).toBeDisabled();
  await page.clock.fastForward(31000);
  await collect.dblclick();
  await expect(page.locator('#meadow output')).toHaveText('1');
  expect(await saved(page)).toMatchObject({stars:1,pets:[{trips:2}],village:{levels:{fishing:1},bag:{fruit:5}}});
  expect((await saved(page)).village.trips).toEqual({});
  expect(await canvas.evaluate(c=>c===document.querySelector('#meadow canvas'))).toBe(true);
  await expect(page).toHaveURL(/#world$/);
});

test('a double tap and reload preserve one repair, older levels and in-flight gifts',async({page})=>{
  test.setTimeout(100000);
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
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
  const panel=await clubs(page);
  const build=panel.locator('[data-task=build]');
  await build.dblclick();
  await page.reload();
  await clubs(page);
  const v=(await saved(page)).village;
  expect(v.levels).toMatchObject({fishing:1,diving:2,dance:3});
  expect(v.bag.fruit).toBe(10);
  expect(v.trips.dance).toEqual({helper:0,end});
  await expect(panel.locator('.clubTrip option:checked')).toHaveText('Fin');
  await build.dblclick();
  expect((await saved(page)).village.bag.fruit).toBe(7);
  await expect(build).toHaveAccessibleName(/Upgrade.*fruit 6/);
  const choose=panel.locator('.clubHead select');
  await choose.selectOption('bloom');
  await panel.locator('[data-task=collect]').tap();
  await choose.selectOption('fishing');
  await expect(panel.locator('.clubTrip select')).toContainText('Mochi · Poorly');
  await panel.locator('[data-task=send]').tap();
  expect((await saved(page)).village.trips.fishing.helper).toBe(2);
  await choose.selectOption('dance');
  await expect(build).toHaveCount(0);
  await page.clock.fastForward(60000);
  await panel.locator('[data-task=collect]').tap();
  expect((await saved(page)).village.bag).toMatchObject({shampoo:1,fruit:13});
});
