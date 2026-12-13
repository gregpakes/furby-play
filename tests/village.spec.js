import { test, expect } from './fixtures.js';

test('a gathering trip unlocks a club, a win can still be played and a scout can recover',async({page})=>{
  await page.clock.install();
  await page.goto('/#world');
  const tap=selector=>page.locator(selector).tap();
  await tap('[data-place=tree]');
  await tap('[data-task=send]');
  await page.reload();
  await tap('[data-place=tree]');
  await expect(page.locator('[data-task=collect]')).toBeDisabled();
  await page.clock.fastForward(11000);
  await tap('[data-task=collect]');
  await expect(page.locator('[data-stock=fruit] b')).toHaveText('2');
  await tap('[data-place=fishing]');
  await tap('[data-task=build]');
  await expect(page.locator('[data-stock=fruit] b')).toHaveText('1');
  for (let trip=0;trip<2;trip++) {
    await tap('[data-task=send]');
    await page.clock.fastForward(31000);
    await tap('[data-task=collect]');
  }
  await expect(page.locator('.news')).toContainText('Needs medicine');
  await expect(page.locator('#stars')).toContainText('2');
  await tap('.worldTabs [data-tab=home]');
  await tap('[data-find]');
  await expect(page.locator('[data-place=gems]')).toHaveAttribute('aria-pressed','true');
  await tap('[data-task=send]');
  await page.clock.fastForward(9000);
  await tap('[data-task=collect]');
  await tap('.worldTabs [data-tab=home]');
  await tap('[data-use=medicine]');
  await expect(page.locator('.bubble')).toHaveText('All better!');
  await tap('[data-use=fruit]');
  await expect(page.locator('.meters progress').first()).toHaveAttribute('value','100');
  await tap('[data-place=fishing]');
  await expect(page.locator('[data-stock=medicine] b')).toHaveText('0');
  await expect(page.locator('[data-task=send]')).toBeEnabled();
  await tap('[data-play-trip=fishing]');
  await expect(page.locator('.board.fishing')).toBeVisible();
  await expect(page.locator('#primary [aria-current=page]')).toHaveText('Games');
});

test('the daily list resets at midnight while a landmark stays open',async({page})=>{
  await page.clock.install({time:new Date(2026,11,13,23,59,40)});
  await page.goto('/#world');
  await page.evaluate(()=>localStorage.setItem('furby.world.v3',JSON.stringify({
    day:new Date().toDateString(),today:['food','clean','game']
  })));
  await page.reload();
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=send]').tap();
  const daily=page.locator('.daily');
  await expect(daily).toContainText('All done!');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']));
  const before=await saved();
  await page.clock.fastForward(21000);
  await expect(daily).toContainText('Today’s list');
  await expect(daily.locator('.done')).toHaveCount(0);
  expect(await saved()).toEqual(before);
  await page.locator('[data-task=collect]').tap();
  await expect(page.locator('[data-stock=fruit] b')).toHaveText('2');
  await expect(daily.locator('.done')).toHaveCount(0);
  expect((await saved()).today).toEqual([]);
});

test('phone village supports parallel helpers and never renders a nickname as markup',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.install();
  await page.goto('/#world');
  await page.evaluate(()=>localStorage.setItem('furby.world.v3',JSON.stringify({stars:3,pets:[{name:'<img src=foo>'},{}]})));
  await page.reload();
  await page.locator('[data-place=tree]').tap();
  await expect(page.locator('.helper option:checked')).toHaveText('<img src=foo>');
  await expect(page.locator('.outpost img')).toHaveCount(0);
  await page.locator('[data-task=send]').tap();
  await expect(page.locator('.talent b')).toHaveText('<img src=foo>');
  await expect(page.locator('.outpost img')).toHaveCount(0);
  await page.getByLabel('Next helper').selectOption('1');
  await expect(page.locator('.talent b')).toHaveText('<img src=foo>');
  await page.locator('[data-place=bloom]').tap();
  await page.locator('[data-task=send]').tap();
  await page.clock.fastForward(12000);
  await expect(page.locator('.valley .ready')).toHaveCount(2);
  await page.locator('[data-task=collect]').tap();
  await expect(page.locator('.gift')).toHaveCount(0);
  await page.locator('[data-place=tree]').tap();
  await expect(page.locator('.talent b')).toHaveText('<img src=foo>');
  await expect(page.getByLabel('Next helper')).toHaveValue('1');
  await page.locator('[data-task=collect]').tap();
  await expect(page.locator('[data-stock=soap] b')).toHaveText('2');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('.toNest').tap();
  await expect(page.locator('.careRoom.eggs')).toBeVisible();
});

test('phone and tablet map actions stay visible above navigation',async({page})=>{
  await page.goto('/#world');
  for (const [width,height] of [[320,640],[375,667],[390,844],[768,1024],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.reload();
    await page.evaluate(()=>document.fonts.ready);
    await page.locator('[data-place=tree]').tap();
    const visible=async selector=>{
      const action=page.locator(selector);
      await expect(action).toBeInViewport({ratio:1});
      const bar=await page.locator('#primary').boundingBox();
      const rect=await action.boundingBox();
      if (width<=740) expect(rect.y+rect.height).toBeLessThanOrEqual(bar.y);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    };
    await visible('[data-task=send]');
    await page.locator('[data-place=dance]').tap();
    await visible('[data-task=build]');
    await visible('[data-play-trip=dance]');
  }
});

test('upgrade hints use the chosen club, remaining amounts and the right supply source',async({page})=>{
  await page.goto('/#world');
  await page.evaluate(()=>localStorage.setItem('furby.world.v3',JSON.stringify({
    village:{bag:{fruit:6,soap:4,medicine:1},levels:{dance:2,fishing:1}}
  })));
  await page.reload();
  const tap=selector=>page.locator(selector).tap();
  await tap('[data-place=dance]');
  await expect(page.locator('[data-task=build]')).toBeDisabled();
  await expect(page.locator('.guidepost button')).toHaveText(['2 more soap · Dew flowers ›','5 more medicine · Crystals ›']);
  await tap('.guidepost [data-go=gems]');
  await expect(page.locator('.guidepost')).toContainText('Upgrade Dance');
  await expect(page.locator('[data-place=gems]')).toHaveAttribute('aria-pressed','true');
  await tap('[data-place=fishing]');
  const picture=()=>page.locator('[data-place=fishing]>svg').innerHTML();
  const before=await picture();
  await tap('[data-task=build]');
  await expect(page.locator('.tripTitle')).toContainText('Lv 2');
  expect(await picture()).not.toEqual(before);
  await expect(page.locator('.guidepost [data-go=tree]')).toContainText('3 more fruit');
  await expect(page.locator('[data-stock=fruit] b')).toHaveText('3');
});

test('the countdown leaves other helpers alone and collection celebrates once',async({page})=>{
  await page.clock.install();
  await page.goto('/#world');
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=send]').tap();
  await page.evaluate(()=>{
    window.changes=0;
    const observer=new MutationObserver(records=>changes+=records.length);
    observer.observe(document.querySelector('[data-place=bloom]'),{childList:true,subtree:true,attributes:true});
    const animate=Element.prototype.animate;
    window.flights=0;
    Element.prototype.animate=function(...args){
      if(this.matches('.gift')) flights++;
      return animate.apply(this,args);
    };
  });
  await page.locator('.helper select').focus();
  await page.clock.fastForward(11000);
  await expect(page.locator('.helper select')).toBeFocused();
  expect(await page.evaluate(()=>changes)).toBe(0);
  await page.locator('[data-task=collect]').tap();
  expect(await page.evaluate(()=>flights)).toBe(1);
  await expect(page.locator('.stock .gift')).toHaveCount(0);
  await expect(page.locator('[data-stock=fruit] b')).toHaveText('2');
});

test('Preview chimes follow deliberate actions and stay quiet when the trip timer finishes',async({page})=>{
  await page.clock.install();
  await page.addInitScript(()=>{
    window.tones=[];
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){
      tones.push(this.frequency.value);
      return start.apply(this,args);
    };
  });
  await page.goto('/#world');
  const tap=selector=>page.locator(selector).tap();
  // Hold the effect deadline still while the native audio thread wakes up.
  await page.clock.pauseAt(new Date(Date.now()+1000));
  const count=()=>page.evaluate(()=>tones.length);
  await tap('.careButtons [data-care=food]');
  await tap('[data-snack=apple]');
  await expect.poll(count).toBeGreaterThan(0);
  const fed=await count();
  await tap('[data-place=tree]');
  await tap('[data-task=send]');
  await page.clock.fastForward(11000);
  expect(await count()).toBe(fed);
  await tap('[data-task=collect]');
  const collected=await count();
  expect(collected).toBeGreaterThan(fed);
  await tap('[data-place=fishing]');
  await tap('[data-task=build]');
  const built=await count();
  expect(built).toBeGreaterThan(collected);
  await tap('.worldTabs [data-tab=home]');
  await tap('[data-room=toilet]');
  await tap('[data-do=help]');
  await tap('[data-do=flush]');
  await tap('[data-room=eggs]');
  await tap('[data-do=help]');
  for (let i=0;i<3;i++) await tap('[data-do=crack]');
  expect(await count()).toBeGreaterThan(built);
});

test('one map keeps friends, care, trips and play together',async({page})=>{
  await page.clock.install();
  await page.goto('/#world');
  await page.evaluate(()=>localStorage.setItem('furby.world.v3',JSON.stringify({stars:3,pets:[{},{}]})));
  await page.reload();
  await expect(page.locator('.worldTabs .subnav button')).toHaveText(['Village','Care','Friends','Stickers']);
  const map=page.getByRole('group',{name:'Village map'});
  await map.evaluate(node=>window.originalMap=node);
  await map.locator('[data-place=tree]').tap();
  await page.locator('[data-task=send]').tap();
  await map.locator('[data-pal="1"]').tap();
  await expect(page.locator('.outpost')).toBeHidden();
  await expect(page.locator('.friendTitle h2')).toHaveText('Mochi');
  await page.locator('.careButtons [data-care=clean]').tap();
  await map.locator('[data-move=dance]').tap();
  await page.clock.fastForward(11000);
  await map.locator('[data-place=tree]').tap();
  await expect(page.locator('.talent b')).toHaveText('Pip');
  await expect(page.locator('.helper .portrait')).toHaveAttribute('data-kind','0');
  await expect(page.locator('.helper .portrait svg')).toBeVisible();
  await page.locator('[data-task=collect]').tap();
  await map.locator('[data-pal="1"]').tap();
  expect(await map.evaluate(node=>node===window.originalMap)).toBe(true);
  const s=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']));
  expect(s.pets.map(p=>p.clean)).toEqual([50,95]);
  expect(s.village.bag.fruit).toBe(2);
  expect(s.village.trips).toEqual({});
  expect(s.garden.bonds['0-1']).toBe(1);
});

test('dragging assigns the right friend without accidental care, repairs or collection',async({page})=>{
  await page.clock.install();
  await page.goto('/#world');
  await page.evaluate(()=>localStorage.setItem('furby.world.v3',JSON.stringify({
    stars:3,pets:[{},{}],village:{bag:{fruit:3}}
  })));
  await page.reload();
  const from=page.locator('[data-pal="1"]');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']));
  await from.dragTo(page.locator('[data-place=fishing]'));
  await expect(page.locator('[data-task=build]')).toBeEnabled();
  expect((await saved()).village.levels.fishing).toBe(0);
  await from.dragTo(page.locator('[data-place=bloom]'));
  await expect(page.locator('[data-task=collect]')).toBeDisabled();
  const trip=await saved();
  expect(trip.village.trips.bloom.helper).toBe(1);
  expect(trip.pets[1].hugs).toBe(0);
  await from.dragTo(page.locator('[data-place=tree]'));
  await expect(page.locator('.destination [data-go=bloom]')).toBeVisible();
  await page.clock.fastForward(11000);
  await from.dragTo(page.locator('[data-place=bloom]'));
  await expect(page.locator('[data-task=collect]')).toBeEnabled();
  expect(await saved()).toEqual(trip);
  await from.tap();
  await expect(page.locator('.nursery')).toBeVisible();
  await expect(page.locator('.carried,.dropTarget,.lifting')).toHaveCount(0);
});

test('a phone drag can be cancelled or completed, and tapping brings care into view',async({page,browserName})=>{
  await page.setViewportSize({width:375,height:667});
  await page.goto('/#world');
  await page.evaluate(()=>document.fonts.ready);
  // Chromium exposes native touch injection. In WebKit exercise the same
  // pointer path by dropping outside a landmark, followed by a real tap.
  const session=browserName==='chromium' ? await page.context().newCDPSession(page) : null;
  const point=async selector=>{
    const {x,y,width,height}=await page.locator(selector).boundingBox();
    return {x:x+width/2,y:y+height/2};
  };
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const drag=async()=>{
    const start=await point('.buddy');
    const end=await point('[data-place=tree]');
    if (session) {
      await touch('touchStart',start);
      await touch('touchMove',end);
    } else {
      await page.mouse.move(start.x,start.y);
      await page.mouse.down();
      await page.mouse.move(end.x,end.y,{steps:6});
    }
    await expect(page.locator('[data-place=tree]')).toHaveClass(/dropTarget/);
  };
  await drag();
  if (session) await touch('touchCancel');
  else {
    await page.mouse.move(5,5);
    await page.mouse.up();
  }
  await expect(page.locator('.carried,.lifting,.dropTarget')).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('furby.world.v3'))).toBeNull();
  await drag();
  if (session) await touch('touchEnd');
  else await page.mouse.up();
  await expect(page.locator('[data-task=collect]')).toBeVisible();
  await expect(page.locator('[data-task=collect]')).toBeInViewport({ratio:1});
  await page.locator('.buddy').tap();
  await expect(page.locator('.nursery')).toBeVisible();
  const controls=await page.locator('.careButtons').boundingBox();
  expect(controls.y+controls.height).toBeLessThanOrEqual((await page.locator('#primary').boundingBox()).y);
  const state=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']));
  expect(state.village.trips.tree.helper).toBe(0);
  expect(state.pets[0].hugs).toBe(0);
  await page.locator('.buddy').tap();
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']).pets[0].hugs)).toBe(1);
});

test('a first visit leads from the Orchard to playing Fishing using one button',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.clock.install();
  await page.goto('/#world');
  const step=page.locator('[data-step]');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']));
  await expect(page.locator('.goal b')).toHaveText('Open Fishing club');
  await expect(page.locator('.target')).toHaveAttribute('data-place','tree');
  await expect(step).toHaveText('Pick fruit');
  await expect(step).toBeInViewport({ratio:1});
  await step.tap();
  await expect(step).toBeDisabled();
  await page.reload();
  await page.clock.fastForward(11000);
  await expect(step).toHaveText('Collect gifts');
  expect((await saved()).village.bag.fruit).toBe(0);
  await step.tap();
  await expect(step).toContainText('Repair');
  await expect(page.locator('.route .done')).toHaveCount(2);
  await expect(page.locator('.target')).toHaveAttribute('data-place','fishing');
  expect((await saved()).village.bag.fruit).toBe(2);
  await step.tap();
  await expect(page.locator('.route .done')).toHaveCount(3);
  await expect(step).toHaveText('Play Fishing');
  expect((await saved()).village.bag.fruit).toBe(1);
  const help=page.getByRole('button',{name:'How to play',exact:true});
  await expect(help).toBeInViewport({ratio:1});
  await help.tap();
  const guide=page.getByRole('dialog',{name:'How to play'});
  await expect(guide).toContainText('Pick fruit');
  await expect(guide).toContainText('Play Fishing');
  await guide.getByText('Hatch a friend').scrollIntoViewIfNeeded();
  await expect(guide.getByText('Hatch a friend')).toBeInViewport();
  await guide.getByRole('button',{name:'Close how to play'}).tap();
  await expect(step).toHaveText('Play Fishing');
  await step.tap();
  await expect(page.locator('.board.fishing')).toBeVisible();
});

async function visitVillage(page,state) {
  await page.clock.install();
  await page.addInitScript(()=>{ Math.random=()=>0; });
  await page.goto('/#world');
  await page.evaluate(s=>localStorage.setItem('furby.world.v3',JSON.stringify(s)),state);
  await page.reload();
}

for (const [width,height] of [[320,568],[390,844]]) test('village shortcuts reveal the name form or the family album at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height});
  await visitVillage(page,{active:1,pets:[{},{kind:6}],play:{eggs:[1,0,0]}});
  const atFoot=async selector=>{
    await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await page.locator('.gardenFoot '+selector).tap();
  };
  await atFoot('.name');
  await expect(page.locator('#nickname')).toHaveValue('Pebble');
  await expect(page.locator('#naming')).toBeInViewport({ratio:1});
  const form=await page.locator('#naming').boundingBox();
  expect(form.y+form.height).toBeLessThanOrEqual((await page.locator('#primary').boundingBox()).y);
  await page.locator('#nickname').fill('Rocky');
  await page.locator('#naming button').tap();
  await expect(page.locator('.gardenFoot .name')).toContainText('Rocky');

  await atFoot('.egg');
  await expect(page.locator('.worldTabs')).toBeInViewport({ratio:1});
  await expect(page.locator('.familyAlbum summary')).toBeInViewport({ratio:1});
  await expect(page.locator('.nestHint')).toBeInViewport({ratio:1});
  await expect(page.locator('.family').first()).toContainText('Rocky');
});

for (const width of [320,768]) test('nest families show resting friends and locked silhouettes at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:width===320?640:1024});
  const name='W'.repeat(18);
  await visitVillage(page,{stars:3,play:{eggs:[1,1,0]},pets:[{},{kind:6,name,away:true},{kind:1},{kind:7}]});
  await page.locator('.worldTabs [data-tab=friends]').tap();
  const first=page.locator('.family').first();
  await expect(page.locator('.pageTitle h2')).toHaveText('My friends · 4/24');
  await expect(page.locator('.family')).toHaveCount(6);
  await expect(first.locator('h3')).toContainText('Little Sprouts 2/3');
  await expect(first.locator('[data-member="1"]')).toContainText(name+'Resting');
  await expect(first.locator('.missing')).toContainText('Diamond');
  await expect(page.locator('.missing svg')).toHaveCount(16);
  await expect(page.locator('.nestHint')).toContainText('Diamond · Little Sprouts');
  await expect(page.locator('.nestHint button')).toContainText('Go to Care');
  await page.locator('[data-visit="1"]').tap();
  await expect(first.locator('[data-member="1"]')).toContainText(name+'In village');
  await expect(page.locator('#gardenCount')).toHaveText('4 in the village');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(await page.locator('.trio>div').evaluateAll(cards=>cards.every(c=>c.scrollWidth<=c.clientWidth))).toBe(true);
  await page.locator('.nestHint button').tap();
  await expect(page.locator('.stations')).toBeVisible();
});

test('a final crack celebrates one sticker and advances the hint after rename and reload',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visitVillage(page,{play:{eggs:[1,1,0],ready:1,cracks:2}});
  const tap=selector=>page.locator(selector).tap();
  const stickers=page.locator('.earned').filter({hasText:'Little Sprouts family'});
  await tap('.worldTabs [data-tab=stickers]');
  await expect(stickers).toHaveCount(0);
  await tap('.worldTabs [data-tab=friends]');
  await tap('.nestHint [data-room=eggs]');
  await tap('[data-do=crack]');
  await expect(page.locator('#petTitle')).toContainText('Frost hatched!');
  await expect(page.locator('.familyPrize')).toBeInViewport({ratio:1});
  await expect(page.locator('.familyPrize')).toContainText('Little Sprouts complete!');
  await expect(page.locator('.familyPrize')).toContainText('Stickers');
  await tap('.worldTabs [data-tab=stickers]');
  await expect(stickers).toHaveCount(1);
  await tap('.worldTabs [data-tab=friends]');
  await page.locator('#nickname').fill('<b>Snowdrop</b>');
  await tap('#naming button');
  await page.reload();
  await tap('.worldTabs [data-tab=friends]');
  await expect(page.locator('.family.complete h3')).toContainText('Little Sprouts 3/3');
  await expect(page.locator('.family.complete [data-member] b')).toHaveText(['Pebble','Honey','<b>Snowdrop</b>']);
  await expect(page.locator('.nestHint')).toContainText('Silver · Cloud Hoppers');
  await tap('.worldTabs [data-tab=stickers]');
  await expect(stickers).toHaveCount(1);
});

test('reunion eggs give supplies without another family celebration',async({page})=>{
  await visitVillage(page,{play:{eggs:[6,6,6],ready:1,cracks:2}});
  await page.locator('.worldTabs [data-tab=care]').tap();
  await page.locator('[data-room=eggs]').tap();
  await page.locator('[data-do=crack]').tap();
  await expect(page.locator('.careFoot')).toContainText('Reunion gift · +2 supplies');
  await expect(page.locator('.familyPrize')).toHaveCount(0);
  await page.locator('.worldTabs [data-tab=stickers]').tap();
  await expect(page.locator('.earned').filter({hasText:'family'})).toHaveCount(6);
});

test('How to play stays available for a full village without changing progress or selection',async({page})=>{
  await visitVillage(page,{stars:35,pets:[{food:10},{},{},{},{},{}],
    village:{levels:{fishing:1,flying:2,diving:3,dance:1}}});
  const saved=()=>page.evaluate(()=>localStorage['furby.world.v3']);
  const before=await saved();
  const help=page.getByRole('button',{name:'How to play',exact:true});
  const guide=page.getByRole('dialog',{name:'How to play'});
  await expect(page.locator('.buddy')).toHaveCount(6);
  await expect(page.locator('.trail')).toBeHidden();
  await expect(page.locator('.requested')).toContainText('Feed');
  await help.press('Enter');
  await expect(guide).toContainText('Upgrade a club');
  await expect(guide).toContainText('Egg nest');
  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();
  await expect(help).toBeFocused();
  await page.locator('[data-place=flying]').tap();
  await help.tap();
  await guide.getByRole('button',{name:'Close how to play'}).tap();
  await expect(page.locator('[data-place=flying]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.destination')).toContainText('Upgrade');
  expect(await saved()).toEqual(before);
});

test('an idle offer can be dismissed or accepted and never collects on its own',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const name='M'.repeat(18);
  await visitVillage(page,{stars:3,active:1,pets:[{name,visits:{tree:2},trips:2},{}]});
  const offer=page.locator('[data-offer=tree]');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']));
  const before=await saved();
  await page.clock.fastForward(11500);
  await expect(offer).toContainText(name);
  const later=page.getByRole('button',{name:'Not now'});
  await expect(later).toBeInViewport({ratio:1});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await later.tap();
  await page.clock.runFor(24000);
  await expect(offer).toHaveCount(0);
  expect(await saved()).toEqual(before);
  await page.reload();
  await page.clock.fastForward(11500);
  await offer.tap();
  await expect(page.locator('.talent b')).toHaveText(name);
  const sent=await saved();
  expect(sent.village.trips.tree.helper).toBe(0);
  await page.locator('[data-resume]').tap();
  await page.clock.runFor(25000);
  await expect(offer).toHaveCount(0);
  expect(await saved()).toEqual(sent);
  await page.locator('[data-step]').tap();
  expect((await saved()).village.bag.fruit).toBe(2);
});

test('friends show their own needs and greet returning residents',async({page})=>{
  await visitVillage(page,{stars:24,pets:[{food:10},{clean:10},{energy:10},{sick:true},{away:true}]});
  await expect(page.locator('.buddy em')).toHaveText(['🍎','🫧','💤','💊']);
  await page.clock.fastForward(11500);
  await page.locator('[data-choose="0"]').tap();
  await expect(page.locator('.requested')).toHaveText(/Feed/);
  for (const [i,label] of [[1,'Wash'],[2,'Nap'],[3,'Find medicine']]) {
    await page.locator('[data-pal="'+i+'"]').tap();
    await expect(page.locator('.requested')).toContainText(label);
  }
  await page.locator('.worldTabs [data-tab=friends]').tap();
  await page.locator('[data-visit="4"]').tap();
  await page.locator('.worldTabs [data-tab=home]').tap();
  await expect(page.locator('.bubble')).toHaveText('Pip says hi to Plum!');
  await page.clock.fastForward(4000);
  await expect(page.locator('.bubble')).toHaveText('Medicine, please!');
});

test('offers pause during a drag, in dialogs, off the map and with reduced motion',async({page})=>{
  await visitVillage(page,{pets:[{trips:2,visits:{tree:2}}]});
  const offer=page.locator('[data-offer]');
  const buddy=page.locator('.buddy');
  await buddy.hover();
  await page.mouse.down();
  await page.mouse.move(120,300,{steps:5});
  await page.clock.fastForward(12000);
  await expect(page.locator('.carried')).toBeVisible();
  await expect(offer).toHaveCount(0);
  await page.mouse.move(0,0);
  await page.mouse.up();
  await page.locator('#settingsButton').tap();
  await page.clock.fastForward(12000);
  await expect(offer).toHaveCount(0);
  await page.locator('#settings [data-close]').tap();
  await page.locator('.worldTabs [data-tab=friends]').tap();
  await page.clock.fastForward(12000);
  await expect(offer).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.worldTabs [data-tab=home]').tap();
  await page.clock.fastForward(12000);
  await expect(offer).toHaveCount(0);
  await expect(page.locator('[data-step]')).toBeEnabled();
});

test('Caring and Music lover react differently in the same village without changing progress',async({page})=>{
  await visitVillage(page,{stars:24,pets:[
    {hugs:5},{away:true},{away:true},{moves:{dance:3}},{sick:true}
  ]});
  const saved=()=>page.evaluate(()=>localStorage['furby.world.v3']);
  const before=await saved();
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+400)));
  await page.clock.runFor(10800);
  await expect(page.locator('.bubble')).toHaveText('Pip visits Plum!');
  await expect(page.locator('.gardenEffect')).toHaveText('💝');
  await page.clock.runFor(11000);
  await expect(page.locator('.bubble')).toHaveText('Sunny starts a dance party!');
  await expect(page.locator('.gardenEffect')).toHaveText('♫');
  await expect(page.locator('#traitNews')).toBeEmpty();
  expect(await saved()).toBe(before);
  await page.locator('[data-pal="4"]').tap();
  await expect(page.locator('.requested')).toHaveText(/Find medicine/);
});

test('collecting a third trip gift unlocks Explorer for the helper who went',async({page})=>{
  await visitVillage(page,{stars:3,pets:[{},{trips:2}],village:{trips:{tree:{helper:1,end:1}}}});
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=collect]').tap();
  await expect(page.locator('#traitNews')).toContainText('Mochi unlocked Explorer!');
  await expect(page.locator('#traitNews')).toContainText('Explores the Dew flowers for soap.');
  await page.locator('.worldTabs [data-tab=friends]').tap();
  await expect(page.locator('.badges').nth(0)).toBeEmpty();
  await expect(page.locator('.badges').nth(1)).toContainText('Explorer');
});

for (const [width,height] of [[320,640],[1024,768]]) {
  test('tapping a trait notice dismisses it without navigating at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height});
    await visitVillage(page,{pets:[{moves:{catch:2}}]});
    const play=page.locator('[data-move=catch]');
    await play.tap();
    const notice=page.locator('#traitNews');
    await expect(notice).toContainText('Pip unlocked Ball star!');
    // A real touch must land on the reward, even over a navigation button.
    const box=await notice.boundingBox();
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await expect(notice).toBeEmpty({timeout:1000});
    await expect(play).toBeVisible();
    await page.locator('.worldTabs [data-tab=friends]').tap();
    await expect(page.locator('.badges')).toContainText('Ball star');
  });
}

test('the Games menu names the selected friend and shows All games only during play',async({page})=>{
  await visitVillage(page,{stars:3,active:1,pets:[{},{}]});
  await page.locator('#primary [data-page=games]').tap();
  const title=page.getByRole('heading',{name:'Play with Mochi'});
  const back=page.getByRole('button',{name:/All games/});
  await expect(title).toBeVisible();
  await expect(back).toBeHidden();
  await page.locator('[data-club=fishing]').tap();
  await expect(title).toBeHidden();
  await back.tap();
  await expect(title).toBeVisible();
  await expect(back).toBeHidden();
});

test('a friend’s next hint, discovery and badge follow them through a visit and reload',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await visitVillage(page,{stars:3,pets:[{name:'<img src=x>',moves:{catch:2}},{}]});
  const tap=selector=>page.locator(selector).tap();
  const card=page.locator('.friendCard').first();
  const news=page.locator('#traitNews');
  await tap('.worldTabs [data-tab=friends]');
  const mochi=page.locator('.friendCard').nth(1).locator('summary');
  await expect(card.locator('summary')).toContainText('Play catch once more');
  await expect(mochi).toContainText('Tap Group hug');
  await tap('.worldTabs [data-tab=home]');
  await tap('[data-move=catch]');
  await expect(news).toContainText('<img src=x> unlocked Ball star!');
  await expect(news).toContainText('Throws a sparkling ball.');
  await expect(news.locator('img')).toHaveCount(0);
  await expect(page.locator('.starBall')).toBeVisible();
  await page.clock.fastForward(6500);
  await tap('[data-move=catch]');
  await expect(news).toBeEmpty();
  await tap('.worldTabs [data-tab=friends]');
  await tap('[data-visit="0"]');
  await expect(card.locator('summary')).toContainText('Ball star');
  await expect(mochi).toContainText('Tap Hug under the map');
  await tap('[data-visit="0"]');
  await expect(mochi).toContainText('Tap Group hug');
  await tap('[data-friend="0"]');
  await page.locator('#nickname').fill('Poppy');
  await tap('#naming button');
  await page.reload();
  await expect(news).toBeEmpty();
  await tap('.worldTabs [data-tab=friends]');
  await expect(card.locator('b')).toHaveText('Poppy');
  await expect(card.locator('summary')).toContainText('Reach level 2');
  await card.locator('summary').tap();
  await expect(card.locator('p').first()).toContainText('Throws a sparkling ball.');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('a poorly friend can find balm with an empty bag and still use free care on a phone',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await visitVillage(page,{stars:3,pets:[{},{sick:true}],active:1});
  await expect(page.locator('.bubble')).toHaveText('Balm, please!');
  const bag=page.locator('.bag');
  await expect(bag.locator('[data-use]')).toHaveCount(6);
  await expect(bag.locator('[data-use]:enabled')).toHaveCount(0);
  await expect(bag.locator('[data-go]')).toHaveText(['Orchard ›','Dew flowers ›','Find balm · Crystals ›']);
  await expect(bag).toContainText('Itchy fur · Try balm. Medicine works too.');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await bag.locator('[data-find]').tap();
  await expect(page.locator('.destination button').first()).toContainText('Gather balm');
  await page.locator('[data-task=extra]').tap();
  await page.reload();
  await page.clock.fastForward(11000);
  await page.locator('[data-place=gems]').tap();
  await page.locator('[data-task=collect]').tap();
  await expect(page.locator('[data-stock=balm] b')).toHaveText('1');
  await page.locator('.guidepost [data-resume]').tap();
  await expect(page.locator('.requested')).toHaveAttribute('data-use','balm');
  await page.locator('[data-use=balm]').tap();
  await expect(page.locator('.bubble')).toHaveText('All better!');
  await expect(page.locator('.daily .done')).toHaveCount(0);
  await page.locator('.careButtons [data-care=food]').tap();
  await page.locator('[data-snack=cake]').tap();
  await page.locator('.careButtons [data-care=clean]').tap();
  await expect(page.locator('.daily .done')).toHaveCount(2);
  const s=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']));
  expect(s.pets[1].sick).toBe(false);
  expect(s.village.bag.balm).toBe(0);
});

test('another food meets the request without spending the preferred item or paying twice',async({page})=>{
  await visitVillage(page,{pets:[{food:12}],village:{bag:{fruit:1,juice:2}}});
  await expect(page.locator('.bubble')).toHaveText('Fruit, please!');
  await expect(page.locator('[data-use=fruit]')).toContainText('Favourite');
  const juice=page.locator('[data-use=juice]');
  await juice.dblclick();
  await expect(juice).toBeDisabled();
  await expect(juice).toContainText('I like that!');
  await expect(page.locator('.bubble')).toHaveText('I like that! +1 ★');
  const s=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']));
  expect(s.village.bag).toMatchObject({fruit:1,juice:1});
  expect(s.pets[0]).toMatchObject({food:100,hugs:1});
  expect(s.today).toEqual(['food']);
});

test('two taps on shampoo do not feed the friend when the club guide returns',async({page})=>{
  await page.setViewportSize({width:375,height:667});
  await visitVillage(page,{pets:[{clean:12}],village:{bag:{juice:1,shampoo:1}}});
  await page.evaluate(()=>document.fonts.ready);
  const button=page.locator('[data-use=shampoo]');
  await button.evaluate(el=>el.scrollIntoView({block:'center'}));
  const {x,y,width,height}=await button.boundingBox();
  const tap=()=>page.touchscreen.tap(x+width/2,y+height/2);
  await expect(page.locator('.trail')).toBeHidden();
  await tap();
  await page.clock.runFor(130);
  await expect(page.locator('.trail')).toBeVisible();
  await tap();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v3']));
  const s=await saved();
  expect(s.village.bag).toMatchObject({shampoo:0,juice:1});
  expect(s.today).toEqual(['clean']);
  expect(s.stars).toBe(1);
  expect(s.play.meal).toBe('');
  expect(Math.abs((await button.boundingBox()).y-y)).toBeLessThan(5);
  await page.locator('[data-use=juice]').tap();
  expect((await saved()).today).toEqual(['clean','food']);
});

test('the guide shows fruit for Fishing while the Orchard trip brings juice',async({page})=>{
  await visitVillage(page,{});
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=extra]').tap();
  const step=page.locator('[data-step]');
  await expect(page.locator('.goal b')).toHaveText('Open Fishing club');
  await expect(page.locator('.route .current svg')).toHaveAttribute('aria-label','fruit');
  await expect(page.locator('.tripTitle .supply')).toHaveAttribute('aria-label','juice');
  await expect(step).toContainText('Juice in');
  await page.clock.fastForward(11000);
  await expect(step).toHaveText('Collect juice');
  await expect(page.locator('.route .current svg')).toHaveAttribute('aria-label','fruit');
  await step.tap();
  await expect(step).toHaveText('Pick fruit');
  await expect(page.locator('[data-stock=juice] b')).toHaveText('1');
  await expect(page.locator('[data-stock=fruit] b')).toHaveText('0');
});
