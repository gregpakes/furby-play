import { test, expect, emptyBag } from './fixtures.js';

test('a gathering trip unlocks a club, a win can still be played and a scout can recover',async({page})=>{
  await page.clock.install();
  await page.goto('/#trips');
  // Two club trips take this scout to the poorly threshold of 25.
  await page.evaluate(()=>localStorage.setItem('furby.world.v4',JSON.stringify({village:{bag:{}},pets:[{clean:29}]})));
  await page.reload();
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
  await tap('.worldTabs [data-tab=play]');
  await tap('[data-restock=medicine]');
  await expect(page.locator('[data-place=gems]')).toHaveAttribute('aria-pressed','true');
  await tap('[data-task=send]');
  await page.clock.fastForward(9000);
  await tap('[data-task=collect]');
  await tap('.worldTabs [data-tab=play]');
  await tap('[data-use=medicine]');
  await expect(page.locator('.bubble')).toHaveText('All better!');
  await tap('[data-supply=fruit]');
  await tap('[data-use=fruit]');
  await expect(page.locator('.meters progress').first()).toHaveAttribute('value','100');
  await page.locator('.worldTabs [data-tab=trips]').tap();
  await tap('[data-place=fishing]');
  await expect(page.locator('[data-stock=medicine] b')).toHaveText('0');
  await expect(page.locator('[data-task=send]')).toBeEnabled();
  await tap('[data-play-trip=fishing]');
  await expect(page.locator('.board.fishing')).toBeVisible();
  await expect(page.locator('#primary [aria-current=page]')).toHaveText('Games');
});

test('the daily list resets at midnight while a landmark stays open',async({page})=>{
  await page.clock.install({time:new Date(2026,11,13,23,59,40)});
  await page.goto('/#trips');
  await page.evaluate(()=>localStorage.setItem('furby.world.v4',JSON.stringify({
    village:{bag:{}},day:new Date().toDateString(),today:['food','clean','game']
  })));
  await page.reload();
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=send]').tap();
  const daily=page.locator('.daily');
  await expect(daily).toContainText('All done!');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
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

test('phone Trips view supports parallel helpers and never renders a nickname as markup',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.install();
  await page.goto('/#trips');
  await page.evaluate(()=>localStorage.setItem('furby.world.v4',JSON.stringify({village:{bag:{}},stars:3,pets:[{name:'<img src=foo>'},{}]})));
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
  await expect(page.locator('.tripCards .ready')).toHaveCount(2);
  await page.locator('[data-task=collect]').tap();
  await expect(page.locator('.gift')).toHaveCount(0);
  await page.locator('[data-place=tree]').tap();
  await expect(page.locator('.talent b')).toHaveText('<img src=foo>');
  await expect(page.getByLabel('Next helper')).toHaveValue('1');
  await page.locator('[data-task=collect]').tap();
  await expect(page.locator('[data-stock=soap] b')).toHaveText('2');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('.worldTabs [data-tab=care]').tap();
  await page.locator('[data-room=eggs]').tap();
  await expect(page.locator('.careRoom.eggs')).toBeVisible();
});

test('phone and tablet trip actions stay visible above navigation',async({page})=>{
  await page.goto('/#trips');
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
  await page.goto('/#trips');
  await page.evaluate(()=>localStorage.setItem('furby.world.v4',JSON.stringify({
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
  await emptyBag(page);
  await page.clock.install();
  await page.goto('/#trips');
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
  await page.goto('/#play');
  const tap=selector=>page.locator(selector).tap();
  // Hold the effect deadline still while the native audio thread wakes up.
  await page.clock.pauseAt(new Date(Date.now()+1000));
  const count=()=>page.evaluate(()=>tones.length);
  await tap('.careButtons [data-care=food]');
  await tap('[data-snack=apple]');
  await expect.poll(count).toBeGreaterThan(0);
  const fed=await count();
  await page.locator('.worldTabs [data-tab=trips]').tap();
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
  await tap('.worldTabs [data-tab=play]');
  await tap('[data-room=toilet]');
  await tap('[data-do=help]');
  await tap('[data-do=flush]');
  await tap('[data-room=eggs]');
  await tap('[data-do=redeem]');
  await tap('[data-do=help]');
  for (let i=0;i<3;i++) await tap('[data-do=crack]');
  expect(await count()).toBeGreaterThan(built);
});

test('Play and Trips keep the chosen helper and care progress without the old map',async({page})=>{
  await openPlay(page,{stars:3,pets:[{},{}]});
  const coat=i=>page.locator('[data-pal="'+i+'"] .mud');
  await expect(coat(0)).toBeVisible();
  await expect(coat(1)).toBeVisible();
  await page.locator('[data-pal="1"]').tap();
  await page.locator('[data-move=dance]').tap();
  await page.locator('.careButtons [data-care=clean]').tap();
  await expect(coat(0)).toBeVisible();
  await expect(coat(1)).toHaveCount(0);
  await expect(page.locator('.personality .mud')).toHaveCount(0);
  await page.locator('.worldTabs [data-tab=trips]').tap();
  await expect(page.locator('.helper option:checked')).toHaveText('Mochi');
  await page.locator('[data-task=send]').tap();
  await page.locator('[data-resume]').tap();
  await expect(page.locator('.name')).toContainText('Mochi');
  const s=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  expect(s.pets.map(p=>p.clean)).toEqual([50,95]);
  expect(s.village.trips.tree.helper).toBe(1);
  expect(s.garden.bonds['0-1']).toBe(1);
});

test('a phone reaches Play and care from Home and still shares progress with World',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#world');
  await page.locator('#worldHome').tap();
  await page.getByRole('button',{name:'Play & care'}).tap();
  await expect(page.locator('.garden')).toBeVisible();
  await expect(page.locator('.valley,[data-place],#meadow')).toHaveCount(0);
  await page.locator('.careButtons [data-care=clean]').tap();
  await expect(page.locator('#eggletNews')).toHaveText('+3 Egglets · 3 total');
  await page.goBack();
  await expect(page.locator('#home')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#meadow output')).toHaveText('1');
  await expect(page.locator('#meadow [data-meadow=machine]')).toHaveText('3 Egglets');
  await expect(page.locator('#worldMenu')).toBeHidden();
  await page.goForward();
  await expect(page.locator('#home')).toBeVisible();
  await page.goForward();
  await expect(page.locator('.daily .done')).toHaveCount(1);
});

test('the backpack keeps the same scene and Home leaves World directly',async({page})=>{
  test.setTimeout(60000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:740,height:360});
  await page.goto('/#world');
  const menu=page.locator('#worldMenu');
  const canvas=await page.locator('#meadow canvas').elementHandle();
  if (await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) {
    await page.locator('#worldMenuButton').tap();
    await expect(menu).toHaveAccessibleName('Backpack');
    await expect(menu.locator('[data-destination],[data-launch],[data-page],a')).toHaveCount(0);
    await expect(menu.locator('[data-shortcut=movies]')).toBeInViewport({ratio:1});
    await menu.locator('[data-shortcut=heart]').tap();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/#world$/);
    await expect(page.locator('#primary')).toBeHidden();
    await page.locator('#worldMenuButton').tap();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  }
  expect(await canvas.evaluate(node=>node===document.querySelector('#meadow canvas'))).toBe(true);
  await page.getByRole('button',{name:'Home',exact:true}).tap();
  await expect(page.locator('#meadow')).toHaveCount(0);
  await expect(page.locator('#home')).toBeVisible();
  await page.locator('#settingsButton').tap();
  await expect(page.locator('#settings')).toBeVisible();
});

test('a first visit leads from the Orchard to playing Fishing using one button',async({page})=>{
  await emptyBag(page);
  await page.setViewportSize({width:320,height:640});
  await page.clock.install();
  await page.goto('/#trips');
  const step=page.locator('[data-step]');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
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
  await guide.getByText('Hatch a Furbling').scrollIntoViewIfNeeded();
  await expect(guide.getByText('Hatch a Furbling')).toBeInViewport();
  await guide.getByRole('button',{name:'Close how to play'}).tap();
  await expect(step).toHaveText('Play Fishing');
  await step.tap();
  await expect(page.locator('.board.fishing')).toBeVisible();
});

async function openPlay(page,state) {
  await page.clock.install();
  await page.addInitScript(()=>{ Math.random=()=>0; });
  await page.goto('/#play');
  await page.evaluate(s=>localStorage.setItem('furby.world.v4',JSON.stringify(s)),state);
  await page.reload();
}

for (const [width,height] of [[320,568],[390,844]]) test('Play shortcuts reveal the name form or the family album at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height});
  await openPlay(page,{active:1,pets:[{},{kind:6}],play:{eggs:[1,0,0]}});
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
  await expect(page.locator('.meadowPick')).toHaveText('Rocky');
  await page.goto('/#play');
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
  await openPlay(page,{stars:3,play:{eggs:[1,1,0]},pets:[{},{kind:6,name,away:true},{kind:1},{kind:7}]});
  await page.locator('.gardenFoot .openCottages').tap();
  const first=page.locator('.family').first();
  await expect(page.locator('#houseTitle')).toHaveText('Cottages · 4/24');
  await expect(page.getByLabel('Furbling name')).toBeVisible();
  await expect(page.locator('.family')).toHaveCount(6);
  await expect(first.locator('.familyTitle')).toContainText('Little Sprouts 2/3');
  await expect(first.locator('[data-member="1"]')).toContainText(name+'Resting');
  await expect(first.locator('.missing')).toContainText('Diamond');
  await expect(page.locator('.missing svg')).toHaveCount(16);
  await expect(page.locator('.nestHint')).toContainText('Diamond · Little Sprouts');
  await expect(page.locator('.nestHint button')).toContainText('Egg Machine');
  await first.tap();
  await page.locator('[data-visit="1"]').tap();
  await page.locator('[data-all]').tap();
  await expect(first.locator('[data-member="1"]')).toContainText(name+'Playing');
  await expect(page.locator('#gardenCount')).toHaveText('4 playing');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(await page.locator('.trio>span').evaluateAll(cards=>cards.every(c=>c.scrollWidth<=c.clientWidth))).toBe(true);
  // Check the shortcut without waiting for the walk on software WebGL.
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.nestHint button').tap();
  await expect(page).toHaveURL(/#world$/);
  if (await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) {
    await expect(page.locator('.hatchery')).toBeVisible({timeout:20000});
  }
});

test('a final crack celebrates one sticker and advances the hint after rename and reload',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await openPlay(page,{play:{eggs:[1,1,0],ready:1,cracks:2}});
  const tap=selector=>page.locator(selector).tap();
  const stickers=page.locator('.earned').filter({hasText:'Little Sprouts family'});
  await tap('.worldTabs [data-tab=stickers]');
  await expect(stickers).toHaveCount(0);
  await tap('.pageTitle .openCottages');
  await tap('.worldTabs [data-tab=care]');
  await tap('[data-room=eggs]');
  await tap('[data-do=crack]');
  await expect(page.locator('#petTitle')).toContainText('Frost hatched!');
  await expect(page.locator('.familyPrize')).toBeInViewport({ratio:1});
  await expect(page.locator('.familyPrize')).toContainText('Little Sprouts complete!');
  await expect(page.locator('.familyPrize')).toContainText('Stickers');
  await tap('.worldTabs [data-tab=stickers]');
  await expect(stickers).toHaveCount(1);
  await tap('.pageTitle .openCottages');
  await page.locator('#nickname').fill('<b>Snowdrop</b>');
  await tap('#naming button');
  await page.reload();
  await page.goto('/#friends');
  await expect(page.locator('.family.complete .familyTitle')).toContainText('Little Sprouts 3/3');
  await expect(page.locator('.family.complete [data-member] b')).toHaveText(['Pebble','Honey','<b>Snowdrop</b>']);
  await expect(page.locator('.nestHint')).toContainText('Silver · Cloud Hoppers');
  await tap('.worldTabs [data-tab=stickers]');
  await expect(stickers).toHaveCount(1);
});

test('reunion eggs give supplies without another family celebration',async({page})=>{
  await openPlay(page,{play:{eggs:[6,6,6],ready:1,cracks:2}});
  await page.locator('.worldTabs [data-tab=care]').tap();
  await page.locator('[data-room=eggs]').tap();
  await page.locator('[data-do=crack]').tap();
  await expect(page.locator('.careFoot')).toContainText('Reunion gift · +2 supplies');
  await expect(page.locator('.familyPrize')).toHaveCount(0);
  await page.locator('.worldTabs [data-tab=stickers]').tap();
  await expect(page.locator('.earned').filter({hasText:'family'})).toHaveCount(6);
});

test('How to play stays available for all clubs without changing progress or selection',async({page})=>{
  await openPlay(page,{stars:35,pets:[{food:10},{},{},{},{},{}],
    village:{levels:{fishing:1,flying:2,diving:3,dance:1}}});
  const saved=()=>page.evaluate(()=>localStorage['furby.world.v4']);
  const before=await saved();
  const help=page.getByRole('button',{name:'How to play',exact:true});
  const guide=page.getByRole('dialog',{name:'How to play'});
  await expect(page.locator('.buddy')).toHaveCount(6);
  await page.locator('.worldTabs [data-tab=trips]').tap();
  await expect(page.locator('.trail')).toBeHidden();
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
  await openPlay(page,{village:{bag:{}},stars:3,active:1,pets:[{name,visits:{tree:2},trips:2},{}]});
  const offer=page.locator('[data-offer=tree]');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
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
  await page.locator('.worldTabs [data-tab=trips]').tap();
  await page.locator('[data-step]').tap();
  expect((await saved()).village.bag.fruit).toBe(2);
});

test('friends show their own needs and greet returning residents',async({page})=>{
  await openPlay(page,{stars:24,pets:[{food:10},{clean:10},{energy:10},{sick:true},{away:true}]});
  await expect(page.locator('.buddy em')).toHaveText(['🍎','🫧','💤','💊']);
  await page.clock.fastForward(11500);
  await page.locator('[data-choose="0"]').tap();
  await expect(page.locator('.requested')).toHaveText(/Feed/);
  for (const [i,label] of [[1,'Wash'],[2,'Nap'],[3,'Find more']]) {
    await page.locator('[data-pal="'+i+'"]').tap();
    await expect(page.locator('.requested')).toContainText(label);
  }
  await page.locator('.gardenFoot .openCottages').tap();
  await page.locator('[data-visit="4"]').tap();
  await page.locator('.worldTabs [data-tab=play]').tap();
  await expect(page.locator('.bubble')).toHaveText('Pip says hi to Plum!');
  await page.clock.fastForward(4000);
  await expect(page.locator('.bubble')).toHaveText('Medicine, please!');
});

test('offers pause in dialogs, outside Play and with reduced motion',async({page})=>{
  await openPlay(page,{pets:[{trips:2,visits:{tree:2}}]});
  const offer=page.locator('[data-offer]');
  await page.locator('#settingsButton').tap();
  await page.clock.fastForward(12000);
  await expect(offer).toHaveCount(0);
  await page.locator('#settings [data-close]').tap();
  await page.locator('.gardenFoot .openCottages').tap();
  await page.clock.fastForward(12000);
  await expect(offer).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.worldTabs [data-tab=play]').tap();
  await page.clock.fastForward(12000);
  await expect(offer).toHaveCount(0);
  await page.locator('.worldTabs [data-tab=trips]').tap();
  await expect(page.locator('[data-step]')).toBeEnabled();
});

test('Caring and Music lover react differently in Play without changing progress',async({page})=>{
  await openPlay(page,{stars:24,pets:[
    {hugs:5},{away:true},{away:true},{moves:{dance:3}},{sick:true}
  ]});
  const saved=()=>page.evaluate(()=>localStorage['furby.world.v4']);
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
  await expect(page.locator('.requested')).toHaveAttribute('data-restock','medicine');
});

test('collecting a third trip gift unlocks Explorer for the helper who went',async({page})=>{
  await openPlay(page,{stars:3,pets:[{},{trips:2}],village:{trips:{tree:{helper:1,end:1}}}});
  await page.locator('.worldTabs [data-tab=trips]').tap();
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=collect]').tap();
  await expect(page.locator('#traitNews')).toContainText('Mochi unlocked Explorer!');
  await expect(page.locator('#traitNews')).toContainText('Explores the Dew flowers for soap.');
  await page.locator('.worldTabs [data-tab=play]').tap();
  await page.locator('.gardenFoot .openCottages').tap();
  await expect(page.locator('.badges').nth(0)).toBeEmpty();
  await expect(page.locator('.badges').nth(1)).toContainText('Explorer');
});

for (const [width,height] of [[320,640],[1024,768]]) {
  test('tapping a trait notice dismisses it without navigating at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height});
    await openPlay(page,{pets:[{moves:{catch:2}}]});
    const play=page.locator('[data-move=catch]');
    await play.tap();
    const notice=page.locator('#traitNews');
    await expect(notice).toContainText('Pip unlocked Ball star!');
    // A real touch must land on the reward, even over a navigation button.
    const box=await notice.boundingBox();
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await expect(notice).toBeEmpty({timeout:1000});
    await expect(play).toBeVisible();
    await page.locator('.gardenFoot .openCottages').tap();
    await expect(page.locator('.badges')).toContainText('Ball star');
  });
}

test('the Games menu names the selected friend and shows All games only during play',async({page})=>{
  await openPlay(page,{stars:3,active:1,pets:[{},{}]});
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
  await openPlay(page,{stars:3,pets:[{name:'<img src=x>',moves:{catch:2}},{}]});
  const tap=selector=>page.locator(selector).tap();
  const card=page.locator('.friendCard').first();
  const news=page.locator('#traitNews');
  await tap('.gardenFoot .openCottages');
  const mochi=page.locator('.friendCard').nth(1).locator('summary');
  await expect(card.locator('summary')).toContainText('Play catch once more');
  await expect(mochi).toContainText('Tap Group hug');
  await tap('.worldTabs [data-tab=play]');
  await tap('[data-move=catch]');
  await expect(news).toContainText('<img src=x> unlocked Ball star!');
  await expect(news).toContainText('Throws a sparkling ball.');
  await expect(news.locator('img')).toHaveCount(0);
  await expect(page.locator('.starBall')).toBeVisible();
  await page.clock.fastForward(6500);
  await tap('[data-move=catch]');
  await expect(news).toBeEmpty();
  await tap('.gardenFoot .openCottages');
  await tap('[data-visit="0"]');
  await expect(card.locator('summary')).toContainText('Ball star');
  await expect(mochi).toContainText('Tap Hug in Play');
  await tap('[data-visit="0"]');
  await expect(mochi).toContainText('Tap Group hug');
  await tap('[data-friend="0"]');
  await page.locator('#nickname').fill('Poppy');
  await tap('#naming button');
  await page.reload();
  await expect(news).toBeEmpty();
  await page.goto('/#friends');
  await expect(card.locator('b')).toHaveText('Poppy');
  await expect(card.locator('summary')).toContainText('Reach level 2');
  await card.locator('summary').tap();
  await expect(card.locator('p').first()).toContainText('Throws a sparkling ball.');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('a poorly friend can find balm with an empty bag and cannot use empty supplies on a phone',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await openPlay(page,{village:{bag:{}},stars:3,pets:[{},{sick:true}],active:1});
  await expect(page.locator('.bubble')).toHaveText('Balm, please!');
  const inventory=page.locator('.inventory');
  await expect(inventory.locator('[data-supply]')).toHaveCount(6);
  await expect(inventory.locator('[data-supply=balm]')).toHaveAttribute('aria-pressed','true');
  await expect(inventory).toContainText('Itchy fur');
  for(const item of ['fruit','juice','soap','shampoo','medicine','balm']){
    await inventory.locator('[data-supply='+item+']').tap();
    await expect(inventory.locator('[data-use='+item+']')).toBeDisabled();
    await expect(inventory.locator('[data-restock='+item+']')).toBeEnabled();
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await inventory.locator('[data-restock=balm]').tap();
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
  await expect(page.locator('[data-snack=cake]')).toBeDisabled();
  await page.locator('[data-back]').tap();
  await page.locator('.careButtons [data-care=clean]').tap();
  await expect(page.locator('.bubble')).toContainText('Out of soap');
  await expect(page.locator('.daily .done')).toHaveCount(0);
  const s=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  expect(s.pets[1].sick).toBe(false);
  expect(s.village.bag.balm).toBe(0);
});

test('Inventory prioritises the chosen supply when two share a collection spot',async({page})=>{
  await openPlay(page,{pets:[{food:12}],village:{bag:{}}});
  const panel=page.locator('.inventory');
  await panel.locator('[data-supply=juice]').tap();
  await panel.getByRole('button',{name:'Find more Juice at Orchard'}).tap();
  await expect(page.locator('.destination button').first()).toHaveAttribute('data-task','extra');
  await expect(page.locator('.destination button').first()).toContainText('Gather juice');
});

test('another food meets the request without spending the preferred item or paying twice',async({page})=>{
  await openPlay(page,{pets:[{food:12}],village:{bag:{fruit:1,juice:2}}});
  await expect(page.locator('.bubble')).toHaveText('Fruit, please!');
  await expect(page.locator('[data-supply=fruit]')).toHaveAccessibleName('Fruit ×1 · Favourite');
  await page.locator('[data-supply=juice]').tap();
  const juice=page.locator('[data-use=juice]');
  await juice.dblclick();
  await expect(juice).toBeDisabled();
  await expect(page.locator('.supplyFriend')).toContainText('I like that!');
  await expect(page.locator('.bubble')).toHaveText('I like that! +1 ★');
  const s=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  expect(s.village.bag).toMatchObject({fruit:1,juice:1});
  expect(s.pets[0]).toMatchObject({food:100,hugs:1});
  expect(s.today).toEqual(['food']);
});

test('two taps on shampoo do not feed the friend after their need clears',async({page})=>{
  await page.setViewportSize({width:375,height:667});
  await openPlay(page,{pets:[{clean:12}],village:{bag:{juice:1,shampoo:1}}});
  await page.evaluate(()=>document.fonts.ready);
  const button=page.locator('[data-use=shampoo]');
  await button.evaluate(el=>el.scrollIntoView({block:'center'}));
  const {x,y,width,height}=await button.boundingBox();
  const tap=()=>page.touchscreen.tap(x+width/2,y+height/2);
  await expect(page.locator('.nursery .requested')).toBeVisible();
  await tap();
  await page.clock.runFor(130);
  await expect(page.locator('.nursery .requested')).toBeHidden();
  await tap();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  const s=await saved();
  expect(s.village.bag).toMatchObject({shampoo:0,juice:1});
  expect(s.today).toEqual(['clean']);
  expect(s.stars).toBe(1);
  expect(s.play.meal).toBe('');
  expect(Math.abs((await button.boundingBox()).y-y)).toBeLessThan(5);
  // Deliberately choosing another supply lets us use it straight away.
  await page.locator('[data-supply=juice]').tap();
  const juice=page.locator('[data-use=juice]');
  await juice.evaluate(el=>el.scrollIntoView({block:'center'}));
  expect(Math.abs((await juice.boundingBox()).y-y)).toBeLessThan(5);
  await tap();
  expect((await saved()).today).toEqual(['clean','food']);
});

test('the guide shows fruit for Fishing while the Orchard trip brings juice',async({page})=>{
  await openPlay(page,{village:{bag:{}}});
  await page.locator('.worldTabs [data-tab=trips]').tap();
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

test('old Friends links open Cottages, including full houses, the last player and star eggs',async({page})=>{
  await openPlay(page,{stars:3,play:{eggs:[1,1,1]}});
  await page.goto('/#friends');
  await expect(page).toHaveURL(/#cottages$/);
  await expect(page.locator('[data-tab=friends]')).toHaveCount(0);
  await page.locator('[data-house="0"]').press('Enter');
  await expect(page.locator('#gardenCount')).toContainText('3 at home');
  await expect(page.locator('.residents [data-visit]')).toHaveText(['Call out','Call out','Call out']);
  await page.locator('[data-all]').press('Enter');
  await page.getByRole('button',{name:/Star Furblings/}).press('Enter');
  await expect(page.locator('[data-visit="0"]')).toBeDisabled();
  await page.locator('[data-hatch]').press('Enter');
  await expect(page.locator('#petTitle')).toContainText('Mochi hatched!');
});

test('a hatchling joins the right cottage and names the friend who went home',async({page})=>{
  await openPlay(page,{stars:35,pets:[{},{},{},{},{},{}],play:{ready:1,cracks:2}});
  await page.locator('.worldTabs [data-tab=care]').tap();
  await page.locator('[data-room=eggs]').tap();
  await page.locator('[data-do=crack]').tap();
  await expect(page.locator('#petTitle')).toContainText('Mochi went home to rest.');
  await page.goto('/#cottages');
  await page.reload();
  await expect(page.locator('[data-house="0"]')).toContainText('PebblePlaying');
  await expect(page.locator('[data-friend="1"]')).toContainText('Resting');
  await page.locator('[data-house="0"]').tap();
  await expect(page.locator('[data-friend="6"]')).toHaveAttribute('aria-pressed','true');
});
