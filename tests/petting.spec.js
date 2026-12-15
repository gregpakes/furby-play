import { test, expect } from './fixtures.js';

const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('furby.world.v4')));
async function open(page,state={}) {
  await page.clock.install();
  await page.goto('/#play');
  await page.evaluate(data=>localStorage.setItem('furby.world.v4',JSON.stringify(data)),state);
  await page.reload();
  await page.evaluate(()=>document.fonts.ready);
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+500)));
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

test('a star welcome grows in confidence, then returns to World with one greeting',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page,{stars:3});
  await page.locator('[data-hatch]').tap();
  const card=page.locator('.petPlay');
  const mood=card.locator('.confidence');
  await expect(card).toContainText('Pip says hi to Mochi!');
  await expect(mood).toContainText('Feeling shy');
  await expect(card.getByRole('button',{name:'Skip'})).toBeInViewport();
  expect((await saved(page)).pets[1].hugs).toBe(0);
  for (const [kind,label] of [['tap','Warming up'],['stroke','Feeling brave'],['cuddle','Ready to play!']]) {
    const button=card.locator('[data-comfort='+kind+']');
    await expect(button).toHaveClass(/suggested/);
    await button.tap();
    await expect(mood).toContainText(label);
  }
  expect(await card.evaluate(node=>node.getAnimations({subtree:true}).length)).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const done=card.getByRole('button',{name:/Play together/});
  await expect(done).toBeInViewport();
  await done.tap();
  await expect(page.locator('.meadowPick')).toContainText('Mochi');
  await expect(page.locator('.petGreeting')).toHaveCount(0);
  expect((await saved(page)).pets.map(p=>p.hugs)).toEqual([0,3]);
});

test('skipping a star welcome and leaving a nest welcome both keep the selected friend',async({page})=>{
  await open(page,{stars:3,play:{ready:2,cracks:2}});
  await page.locator('[data-hatch]').tap();
  await page.getByRole('button',{name:'Skip'}).tap();
  await expect(page.locator('.meadowPick')).toContainText('Mochi');
  await page.goto('/#care');
  await page.locator('[data-room=eggs]').tap();
  await page.locator('[data-do=crack]').tap();
  await expect(page.locator('#petTitle')).toContainText('Pebble hatched');
  await expect(page.locator('.petGreeting')).toHaveText('Pip says hi to Pebble!');
  await expect(page.locator('.eggReward')).toContainText('Silver sticker');
  await expect(page.locator('.eggReward')).toContainText('Next egg');
  await page.locator('.petTarget').tap();
  await page.locator('.worldTabs [data-tab=play]').tap();
  await page.locator('.gardenFoot .openCottages').tap();
  await page.locator('[data-house="0"]').tap();
  await expect(page.locator('[data-friend="2"]')).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.locator('#nickname')).toHaveValue('Pebble');
  await expect(page.locator('.petPlay')).toHaveCount(0);
  const s=await saved(page);
  expect(s.pets.map(p=>p.hugs)).toEqual([0,0,1]);
  expect(s.play.ready).toBe(1);
  expect(s.play.eggs).toEqual([1,0,0]);
  expect(s.stars).toBe(4);
});

test('a reunion keeps the name, milestones and existing gift without a second welcome',async({page})=>{
  await open(page,{village:{bag:{}},pets:[{},{kind:6,name:'Cookie',hugs:8,trips:4,away:true,moves:{catch:3}}],
    play:{eggs:[6,6,6],ready:1,cracks:2}});
  await page.goto('/#care');
  await page.locator('[data-room=eggs]').tap();
  await page.locator('[data-do=crack]').tap();
  await expect(page.locator('.careCall')).toContainText('Cookie hatched!');
  await expect(page.locator('.careFoot')).toContainText('Reunion gift');
  await expect(page.locator('.petPlay')).toHaveCount(0);
  const s=await saved(page);
  expect(s.pets[s.active]).toMatchObject({kind:6,name:'Cookie',hugs:8,trips:4,away:false,moves:{catch:3}});
  expect(s.village.bag.fruit).toBe(2);
});

test('the touch area responds once per gesture and ignores scrolling and cancelled holds',async({page})=>{
  await open(page,{pets:[{name:'Pip',hugs:0}]});
  await page.locator('[data-petting]').tap();
  const target='.petTarget';
  await page.locator(target).tap();
  await expect(page.locator('.petGreeting')).toHaveText('Hello, friend!');
  await gesture(page,target,90,0,800);
  await expect(page.locator('.petGreeting')).toHaveText('That feels lovely…');
  await gesture(page,target,-90,0,100);
  await expect(page.locator('.petGreeting')).toHaveText('Hee hee!');
  await gesture(page,target,0,0,800);
  await expect(page.locator('.petGreeting')).toHaveText('Big hugs!');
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
  await open(page);
  await page.locator('[data-petting]').tap();
  for(let i=0;i<4;i++) await page.locator('[data-comfort=tap]').tap();
  await expect(page.locator('.petGreeting')).toContainText('break');
  expect((await saved(page)).pets[0].hugs).toBe(3);
  await page.clock.runFor(2000);
  await page.locator('[data-comfort=tap]').press('Enter');
  expect((await saved(page)).pets[0].hugs).toBe(4);
});

test('choosing a friend for care cannot start a trip',async({page})=>{
  await open(page,{stars:3,pets:[{},{}]});
  await page.locator('[data-pal="1"]').tap();
  await page.locator('[data-petting]').tap();
  await gesture(page,'.petTarget',50,0,650);
  await expect(page.locator('.petGreeting')).toHaveText('That feels lovely…');
  const s=await saved(page);
  expect(s.pets.map(p=>p.hugs)).toEqual([0,1]);
  expect(s.village.trips).toEqual({});
});

test('a phone scroll or cancelled swipe on the hatchling leaves the save alone',async({page,browserName})=>{
  await page.setViewportSize({width:375,height:667});
  await open(page,{stars:3});
  await page.locator('[data-hatch]').tap();
  const before=await saved(page);
  const top=await page.evaluate(()=>scrollY);
  const box=await page.locator('.petTarget').boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  if (browserName==='chromium') {
    const session=await page.context().newCDPSession(page);
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',{x,y});
    await send('touchMove',{x:x+50,y});
    await send('touchCancel');
    await send('touchStart',{x,y});
    await send('touchMove',{x,y:y+60});
    await send('touchEnd');
  } else {
    // WebKit has no touchMove API. Scroll mid-hold with the pointer still on the friend.
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.clock.runFor(800);
    await page.evaluate(()=>new Promise(resolve=>{
      window.addEventListener('scroll',()=>resolve(),{once:true});
      window.scrollBy(0,-40);
    }));
    await page.mouse.up();
  }
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeLessThan(top);
  await expect(page.locator('.confidence')).toContainText('Feeling shy');
  expect(await saved(page)).toEqual(before);
});

test('the family sticker leaves room for the hatchling and touches in landscape',async({page})=>{
  await page.setViewportSize({width:568,height:320});
  await open(page,{play:{eggs:[1,1,0],ready:1,cracks:2}});
  await page.goto('/#care');
  await page.locator('[data-room=eggs]').tap();
  await page.locator('[data-do=crack]').tap();
  await expect(page.locator('.familyPrize')).toBeInViewport({ratio:1});
  const nav=await page.locator('#primary').boundingBox();
  for (const selector of ['.petTarget','.petMoves']) {
    const box=await page.locator(selector).boundingBox();
    expect(box.y+box.height).toBeLessThanOrEqual(nav.y);
  }
});

test('the landscape welcome keeps every choice above the phone navigation',async({page})=>{
  await page.setViewportSize({width:667,height:375});
  await open(page,{play:{ready:1,cracks:2}});
  await page.goto('/#care');
  await page.locator('[data-room=eggs]').tap();
  await page.locator('[data-do=crack]').tap();
  await expect(page.getByRole('button',{name:'Skip'})).toBeInViewport({ratio:1});
  await expect(page.locator('.petTarget')).toBeInViewport({ratio:1});
  const moves=await page.locator('.petMoves').boundingBox();
  expect(moves.y+moves.height).toBeLessThanOrEqual((await page.locator('#primary').boundingBox()).y);
  await page.getByRole('button',{name:'Skip'}).tap();
  await expect(page.locator('.meadowPick')).toContainText('Pebble');
  expect((await saved(page)).pets[1].hugs).toBe(0);
});

test('a star egg stays ready in Play and Cottages while all six places are reserved',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const now=Date.now();
  await page.clock.setFixedTime(now);
  await page.goto('/#play');
  const pets=[0,1,2,3,4,6].map(kind=>({kind,energy:12,sleep:{until:now+(kind?40000:1000)}}));
  await page.evaluate(pets=>localStorage.setItem('furby.world.v4',JSON.stringify({
    stars:35,pets,play:{eggs:[1,0,0]}
  })),pets);
  await page.reload();
  const hatch=page.locator('[data-hatch]');
  await hatch.tap();
  await expect(page.locator('.garden .bubble')).toContainText('All six are sleeping');
  await page.locator('.openCottages').tap();
  await hatch.tap();
  await expect(page.locator('.visitNews')).toContainText('All six are sleeping');
  expect((await saved(page)).pets).toMatchObject(pets);
  await page.clock.setFixedTime(now+1001);
  await hatch.tap();
  await expect(page.locator('#petTitle')).toContainText('Pepper');
  const s=await saved(page);
  expect(s.active).toBe(6);
  expect(s.pets.slice(1,6)).toMatchObject(pets.slice(1));
});
