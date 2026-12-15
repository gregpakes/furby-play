import { test, expect, enterWorld, worldReady, backpack } from './fixtures.js';

test.use({viewport:{width:540,height:390},reducedMotion:'reduce'});

const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('furby.world.v4')));
async function open(page,state={},route='world') {
  await page.addInitScript(state=>{
    if(!localStorage['furby.world.v4'])localStorage.setItem('furby.world.v4',JSON.stringify(state));
  },state);
  await enterWorld(page,route);
}

async function gesture(page,selector,dx,dy,ms) {
  const box=await page.locator(selector).boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x-dx/2,y-dy/2);
  await page.mouse.down();
  await page.clock.runFor(ms);
  await page.mouse.move(x+dx/2,y+dy/2,{steps:4});
  await page.mouse.up();
}

test('a star hatchling earns three hearts in their 3D close-up and only gets one welcome',async({page})=>{
  await open(page,{stars:3},'cottages');
  await page.locator('[data-hatch]').tap();
  await page.keyboard.press('i');
  const hearts=page.locator('.welcomeHearts');
  await expect(hearts).toHaveText('♡♡♡');
  await expect(page.locator('.friendWords')).toContainText('Pip says hi!');
  for(const move of ['tap','stroke','cuddle']){
    const button=page.locator('[data-pet-action='+move+']');
    await expect(button).toHaveClass('suggested');
    await button.tap();
  }
  await expect(hearts).toHaveText('♥♥♥');
  await expect(page.locator('.friendWords')).toHaveText('Ready to play!');
  await page.keyboard.press('Escape');
  await page.keyboard.press('i');
  await expect(hearts).toBeHidden();
  const state=await saved(page);
  expect(state.active).toBe(1);
  expect(state.pets[1].hugs).toBe(3);
});

test('a reunion keeps the name, milestones and existing gift without a second welcome',async({page})=>{
  await open(page,{village:{bag:{}},pets:[{},{kind:6,name:'Cookie',hugs:8,trips:4,away:true,moves:{catch:3}}],
    play:{eggs:[6,6,6],ready:1,cracks:2}});
  await backpack(page,'machine');
  await page.locator('[data-nest]').tap();
  await page.locator('[data-shell]').tap();
  await expect(page.locator('.hatchery')).toContainText('Cookie');
  await page.keyboard.press('Escape');
  await page.keyboard.press('i');
  await expect(page.locator('.welcomeHearts')).toBeHidden();
  const s=await saved(page);
  expect(s.pets[s.active]).toMatchObject({kind:6,name:'Cookie',hugs:8,trips:4,away:false,moves:{catch:3}});
  expect(s.village.bag.fruit).toBe(2);
});

test('the touch area responds once per gesture and ignores scrolling and cancelled holds',async({page})=>{
  await page.clock.install();
  await open(page,{pets:[{name:'Pip',hugs:0}]});
  await page.keyboard.press('i');
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+1000)));
  const target='.friendTarget';
  await page.locator(target).tap();
  await expect(page.locator('.friendWords')).toHaveText('Hello, friend!');
  await gesture(page,target,90,0,800);
  await expect(page.locator('.friendWords')).toHaveText('That feels lovely…');
  await gesture(page,target,-90,0,100);
  await expect(page.locator('.friendWords')).toHaveText('Hee hee!');
  await gesture(page,target,0,0,800);
  await expect(page.locator('.friendWords')).toHaveText('Big hugs!');
  const before=await saved(page);
  expect(before.pets[0].hugs).toBe(4);
  await gesture(page,target,1,60,800);
  for (const event of ['pointercancel','scroll']) {
    await page.locator(target).hover();
    await page.mouse.down();
    await page.clock.runFor(1000);
    if (event==='scroll') await page.evaluate(()=>window.dispatchEvent(new Event('scroll')));
    else await page.locator(target).dispatchEvent(event,{pointerId:1});
    await page.mouse.up();
  }
  expect(await saved(page)).toEqual(before);
});

test('repeated pokes give a short break with no extra credit',async({page})=>{
  await page.clock.install();
  await open(page);
  await page.keyboard.press('i');
  // Keep each tap inside the 600 ms window even on a slow 3D renderer.
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+1000)));
  for(let i=0;i<4;i++) {
    await page.locator('[data-pet-action=tap]').tap();
    await page.clock.fastForward(100);
  }
  await expect(page.locator('.friendWords')).toContainText('break');
  expect((await saved(page)).pets[0].hugs).toBe(3);
  await page.clock.runFor(2000);
  await page.locator('[data-pet-action=tap]').press('Enter');
  expect((await saved(page)).pets[0].hugs).toBe(4);
});

test('a star egg stays ready in Cottages while all six places are reserved',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const now=Date.now();
  await page.clock.setFixedTime(now);
  await page.goto('/#cottages');
  const pets=[0,1,2,3,4,6].map(kind=>({kind,energy:12,sleep:{until:now+(kind?40000:1000)}}));
  await page.evaluate(pets=>localStorage.setItem('furby.world.v4',JSON.stringify({
    stars:35,pets,play:{eggs:[1,0,0]}
  })),pets);
  await page.reload();
  await worldReady(page);
  const hatch=page.locator('[data-hatch]');
  await hatch.tap();
  await expect(page.locator('.visitNews')).toContainText('All six are sleeping');
  expect((await saved(page)).pets).toMatchObject(pets);
  await page.clock.setFixedTime(now+1001);
  await hatch.tap();
  await expect(page.locator('.meadowPick')).toContainText('Pepper');
  const s=await saved(page);
  expect(s.active).toBe(6);
  expect(s.pets.slice(1,6)).toMatchObject(pets.slice(1));
});
