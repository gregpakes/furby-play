import { test, expect } from './fixtures.js';
import { worldKey } from '../public/progress.js';
import { napLength } from '../public/sleep.js';

test.use({viewport:{width:320,height:568},reducedMotion:'reduce'});
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
async function start(page,seed){
  await page.goto('/#home');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[worldKey,seed]);
  await page.reload();
  await page.goto('/#world');
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:25000});
}
async function later(page){
  await page.evaluate(ms=>{const now=Date.now()+ms;Date.now=()=>now;},napLength+1);
}

test('a tired friend walks home, a sibling walks in manually and both wake outside',async({page})=>{
  test.setTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await start(page,{active:2,pets:[{},{kind:7},{kind:6,name:'Pipkin',energy:12},{kind:8}],play:{eggs:[1,1,1]}});
  const sign=page.locator('[data-cottage="0"]'),room=page.locator('.bedroom');
  await expect(page.locator('.meadowPick')).toContainText('Sleepy');
  await expect(page.locator('[data-need=energy]:visible')).toHaveText('💤');
  await page.keyboard.press('i');
  await page.getByRole('button',{name:'Go to bed'}).tap();
  await expect(sign).toContainText('1 asleep');
  expect((await saved(page)).pets[2].sleep.until).toBeGreaterThan(0);
  await page.reload();
  await expect(sign).toContainText('1 asleep',{timeout:25000});
  await sign.tap();
  await expect(room.getByRole('button',{name:/Pipkin.*Wake up/})).toBeVisible();
  await expect(room.locator('[data-bed]')).toHaveCount(3);
  await room.getByRole('button',{name:/Honey.*Walk in/}).tap();
  await room.getByRole('button',{name:/Honey.*Tuck in/}).tap();
  await expect(room.getByRole('button',{name:/Wake up/})).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(sign).toContainText('2 asleep');
  await later(page);
  await expect(sign).toContainText('0 at home');
  const s=await saved(page);
  expect(s.pets.map(p=>p.energy)).toEqual([75,100,100,75]);
  expect(s.pets.every(p=>!p.away && !p.sleep)).toBe(true);
  expect(errors).toEqual([]);
});

test('an exhausted solo resident naps in place, sleeps through a call and wakes without help',async({page})=>{
  test.setTimeout(60000);
  // Skip the first fruit tutorial, which moves the starting group on narrow phones.
  await start(page,{pets:[{energy:0}],village:{bag:{fruit:1}}});
  await expect(page.locator('.meadowPick')).toContainText('💤');
  const dreams=page.locator('[data-need=asleep]:visible');
  await expect(dreams).toHaveText('Zzz');
  const {sleep}=(await saved(page)).pets[0];
  expect(sleep).toMatchObject({x:0,d:.55});
  await page.keyboard.press('c');
  await expect(page.locator('[data-cottage].asleep')).toHaveCount(0);
  await later(page);
  await expect(page.locator('.meadowPick')).toHaveText('Pip');
  await expect(dreams).toHaveCount(0);
  expect((await saved(page)).pets[0]).toMatchObject({energy:100,away:false,hugs:0});
});

test('Pip can take the animated path to a star cottage and wake early',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:844,height:390});
  await page.emulateMedia({reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await start(page,{pets:[{energy:25}]});
  await page.keyboard.press('i');
  await page.locator('[data-bedtime]').tap();
  const home=page.locator('[data-cottage="6"]');
  await expect(home).toContainText('1 asleep',{timeout:30000});
  await home.tap();
  const bed=page.getByRole('button',{name:/Pip.*Wake up/});
  await expect(bed).toBeInViewport({timeout:15000});
  await bed.tap();
  await expect(home).toContainText('0 at home');
  expect((await saved(page)).pets[0].sleep).toBeUndefined();
  expect(errors).toEqual([]);
});

test('the third sibling can sleep through the upgrade from sleeping bag to bed',async({page})=>{
  test.setTimeout(90000);
  const now=Date.now();
  await page.clock.setFixedTime(now);
  await start(page,{active:2,stars:8,pets:[{},{kind:1},{kind:2,name:'Finn',buildUntil:now+20000}]});
  const sign=page.locator('[data-cottage="6"]'),room=page.locator('.bedroom');
  await sign.tap();
  await expect(room.locator('[data-bed]')).toHaveCount(2);
  const bag=room.locator('[data-bedroll]');
  await expect(bag).toContainText('Finn');
  await bag.tap();
  await expect(bag).toContainText('Tuck in');
  await bag.tap();
  await expect(bag).toContainText('Wake up');
  const sleep=(await saved(page)).pets[2].sleep;
  await page.clock.setFixedTime(now+20000);
  await expect(room.locator('[data-bed]')).toHaveCount(3);
  await expect(room.locator('[data-bed]').last()).toContainText('Wake up');
  await page.reload();
  await expect(sign).toContainText('Level 3',{timeout:25000});
  await expect(sign).toContainText('1 asleep');
  expect((await saved(page)).pets[2].sleep).toEqual(sleep);
});
