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

test('closing Family keeps the music playing and returns to the same bedtime visit',async({page})=>{
  test.setTimeout(60000);
  await start(page,{pets:[{},{kind:6}],play:{eggs:[1,0,0]}});
  await page.evaluate(()=>{
    window.music=[];
    window.disconnects=0;
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      if(this.loop)music.push(this);
      return play.call(this);
    };
    const disconnect=AudioNode.prototype.disconnect;
    AudioNode.prototype.disconnect=function(...args){
      window.disconnects++;
      return disconnect.apply(this,args);
    };
  });
  const room=page.locator('.bedroom'),dialog=page.locator('.cottageDialog');
  const family=room.getByRole('button',{name:'Family'});
  const tuck=room.getByRole('button',{name:/Pebble.*Tuck in/});
  await page.locator('[data-cottage="0"]').tap();
  await expect.poll(()=>page.evaluate(()=>music[0]?.currentTime||0)).toBeGreaterThan(0);
  await room.getByRole('button',{name:/Pebble.*Walk in/}).tap();
  await expect(tuck).toBeVisible();
  await family.tap();
  await expect(dialog).toBeVisible();
  await expect(page.locator('#meadow')).toHaveClass(/insideBedroom/);
  await dialog.getByRole('button',{name:'Close cottages'}).tap();
  await expect(dialog).toBeHidden();
  await expect(tuck).toBeVisible();
  await family.tap();
  await dialog.getByRole('button',{name:'All cottages'}).tap();
  await dialog.locator('[data-house="1"]').tap();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(()=>[music.length,music[0].paused,window.disconnects])).toEqual([1,false,0]);
  await tuck.tap();
  await expect(room.getByRole('button',{name:/Pebble.*Wake up/})).toBeVisible();
  await room.locator('[data-outside]').tap();
  await expect(room).toBeHidden();
});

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

test('on a narrow phone each quilt selects its owner even when labels spread apart',async({page})=>{
  await start(page,{active:1,pets:[{},{kind:6},{kind:7},{kind:8}],play:{eggs:[1,1,1]}});
  await page.locator('[data-cottage="0"]').tap();
  await expect(page.locator('#meadow')).toHaveClass(/insideBedroom/);
  // Inner edges of the outer quilts, directly above Honey's wider label.
  for(const [x,name] of [[118,'Pebble'],[202,'Frost'],[160,'Honey']]){
    await page.touchscreen.tap(x,296);
    await expect(page.getByRole('button',{name:new RegExp(name+'.*Tuck in')})).toBeVisible();
    await page.touchscreen.tap(x,296);
    await expect(page.getByRole('button',{name:new RegExp(name+'.*Wake up')})).toBeVisible();
  }
});

test('empty scenery cannot wake a resident or refill their energy',async({page})=>{
  await page.setViewportSize({width:844,height:390});
  await start(page,{pets:[{energy:12}]});
  await page.keyboard.press('i');
  await page.locator('[data-bedtime]').tap();
  const home=page.locator('[data-cottage="6"]');
  await expect(home).toContainText('1 asleep');
  const {sleep}=(await saved(page)).pets[0];
  await page.touchscreen.tap(227,74);
  expect((await saved(page)).pets[0]).toMatchObject({energy:12,sleep});
  await page.touchscreen.tap(390,300);
  await expect(home).toContainText('1 asleep');
  expect((await saved(page)).pets[0]).toMatchObject({energy:12,sleep});
});

test('Pip finishes walking to bed when the player switches to Mochi',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:844,height:390});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await start(page,{stars:3,pets:[{energy:18},{kind:1}]});
  await page.keyboard.press('i');
  await page.locator('[data-bedtime]').tap();
  // The picker is available again when the close-up has zoomed out.
  await expect(page.locator('[data-cottage]:visible').first()).toBeVisible();
  await page.keyboard.press('n');
  await expect(page.locator('.meadowPick')).toHaveText('Mochi');
  expect((await saved(page)).pets[0].sleep).toBeUndefined();
  await page.keyboard.press('c');
  await expect.poll(async()=>!!(await saved(page)).pets[0].sleep,{timeout:30000}).toBe(true);
  expect((await saved(page)).active).toBe(1);
  await expect(page.locator('.meadowPick')).toHaveText('Mochi');
});

test('Call out waits for the first free place and keeps the other five naps',async({page})=>{
  test.setTimeout(60000);
  const now=Date.now();
  await page.clock.setFixedTime(now);
  const pets=Array.from({length:6},(_,i)=>({sleep:{until:now+(i?napLength:1000)},energy:12}));
  await start(page,{stars:35,pets,play:{eggs:[1,0,0]}});
  await page.locator('[data-cottage="0"]').tap();
  await page.locator('[data-family]').tap();
  const call=page.getByRole('button',{name:'Call out · Pebble'});
  await call.tap();
  await expect(page.locator('.cottageDialog .visitNews')).toContainText('All six are sleeping');
  await page.clock.setFixedTime(now+1001);
  await call.tap();
  await expect(page.locator('.meadowPick')).toHaveText('Pebble');
  const s=await saved(page);
  expect(s.active).toBe(6);
  expect(s.pets[0]).toMatchObject({away:true,energy:100});
  expect(s.pets.slice(1,6)).toMatchObject(pets.slice(1));
});
