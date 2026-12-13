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
  await page.evaluate(()=>localStorage.setItem('furby.world.v2',JSON.stringify({
    day:new Date().toDateString(),today:['food','clean','game']
  })));
  await page.reload();
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=send]').tap();
  const daily=page.locator('.daily');
  await expect(daily).toContainText('All done!');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v2']));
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
  await page.evaluate(()=>localStorage.setItem('furby.world.v2',JSON.stringify({stars:3,pets:[{name:'<img src=foo>'},{}]})));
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
  await page.evaluate(()=>localStorage.setItem('furby.world.v2',JSON.stringify({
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
  await page.evaluate(()=>localStorage.setItem('furby.world.v2',JSON.stringify({stars:3,pets:[{},{}]})));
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
  const s=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v2']));
  expect(s.pets.map(p=>p.clean)).toEqual([50,95]);
  expect(s.village.bag.fruit).toBe(2);
  expect(s.village.trips).toEqual({});
  expect(s.garden.bonds['0-1']).toBe(1);
});

test('dragging assigns the right friend without accidental care, repairs or collection',async({page})=>{
  await page.clock.install();
  await page.goto('/#world');
  await page.evaluate(()=>localStorage.setItem('furby.world.v2',JSON.stringify({
    stars:3,pets:[{},{}],village:{bag:{fruit:3}}
  })));
  await page.reload();
  const from=page.locator('[data-pal="1"]');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v2']));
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
  expect(await page.evaluate(()=>localStorage.getItem('furby.world.v2'))).toBeNull();
  await drag();
  if (session) await touch('touchEnd');
  else await page.mouse.up();
  await expect(page.locator('[data-task=collect]')).toBeVisible();
  await expect(page.locator('[data-task=collect]')).toBeInViewport({ratio:1});
  await page.locator('.buddy').tap();
  await expect(page.locator('.nursery')).toBeVisible();
  const controls=await page.locator('.careButtons').boundingBox();
  expect(controls.y+controls.height).toBeLessThanOrEqual((await page.locator('#primary').boundingBox()).y);
  const state=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v2']));
  expect(state.village.trips.tree.helper).toBe(0);
  expect(state.pets[0].hugs).toBe(0);
  await page.locator('.buddy').tap();
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v2']).pets[0].hugs)).toBe(1);
});
