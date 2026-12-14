import { test, expect } from './fixtures.js';

const save=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('furby.world.v3')));
const tap=(page,selector)=>page.locator(selector).tap();

test('drag to gather, resume the trip, collect once and repair in the same save as Village',async({page})=>{
  await page.clock.install();
  await page.goto('/#valley');
  const pip=page.locator('[data-traveller="0"]');
  const orchard=page.locator('[data-stop=tree]');
  await pip.dragTo(orchard);
  await expect(orchard).toContainText(/\ds/);
  await page.reload();
  await page.clock.fastForward(11000);
  await expect(orchard).toContainText('Collect');
  await orchard.tap();
  expect((await save(page)).village.bag.fruit).toBe(2);
  await tap(page,'[data-guide]');
  await tap(page,'[data-repair]');
  expect((await save(page)).village.levels.fishing).toBe(1);
  await tap(page,'[data-round=fishing]');
  await expect(page.locator('.board.fishing')).toBeVisible();
  await tap(page,'#toValley');
  await tap(page,'#panorama [data-page=world]');
  await tap(page,'[data-place=fishing]');
  await expect(page.locator('[data-stock=fruit] b')).toHaveText('1');
  await expect(page.locator('[data-task=send]')).toBeVisible();
});

test('swiping a landmark pans without selecting it and bag drops care for the chosen friend',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#valley');
  await page.evaluate(()=>localStorage.setItem('furby.world.v3',JSON.stringify({
    stars:3,pets:[{},{}],village:{bag:{fruit:2}}
  })));
  await page.reload();
  const position=()=>page.locator('.viewfinder').evaluate(el=>el.scrollLeft);
  const start=await position();
  await page.mouse.move(190,300);
  await page.mouse.down();
  await page.mouse.move(20,300,{steps:5});
  await page.mouse.up();
  expect(await position()).toBeGreaterThan(start);
  await expect(page.locator('[data-trip]')).toHaveCount(0);
  await tap(page,'[data-tools]');
  await tap(page,'[data-inventory]');
  await page.locator('[data-give=fruit]').dragTo(page.locator('[data-traveller="1"]'));
  const state=await save(page);
  expect(state.pets[1].food).toBe(100);
  expect(state.pets[0].food).toBe(55);
  expect(state.village.bag.fruit).toBe(1);
  await expect(page.locator('[data-stars]')).toContainText('4');
  await tap(page,'[data-tools]');
  await tap(page,'[data-station=cannon]');
  await expect(page).toHaveURL(/#world$/);
  await tap(page,'#toValley');
  await expect(page.locator('[data-traveller="1"]')).toHaveAttribute('aria-pressed','true');
});

test('phone and tablet players can use the tap and keyboard alternatives',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#valley');
  for (const [width,height] of [[320,568],[844,390],[768,1024],[1024,768]]) {
    await page.setViewportSize({width,height});
    for (const selector of ['[data-stop=tree]','[data-traveller]','[data-tools]','[data-call]']) {
      await expect(page.locator(selector)).toBeInViewport({ratio:.99});
    }
  }
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('[data-stop=fishing]')).toBeInViewport();
  await tap(page,'[data-guide]');
  await tap(page,'[data-trip=juice]');
  expect((await save(page)).village.trips.tree.item).toBe('juice');
  await tap(page,'#panorama [data-page=world]');
  await page.goBack();
  await expect(page.locator('.workingPal')).toBeVisible();
});

test('a sideways fling travels with a trail and lands without sending a helper',async({page})=>{
  await page.goto('/#valley');
  const pip=page.locator('[data-traveller]');
  const box=await pip.boundingBox();
  const y=box.y+box.height/2;
  const before=await page.locator('.viewfinder').evaluate(node=>node.scrollLeft);
  await page.mouse.move(box.x+box.width/2,y);
  await page.mouse.down();
  // Sample the camera per frame, independent of how fast the test device runs.
  await page.evaluate(()=>{
    const view=document.querySelector('.viewfinder');
    let last=view.scrollLeft;
    window.maxCameraStep=0;
    function sample() {
      const x=view.scrollLeft;
      window.maxCameraStep=Math.max(window.maxCameraStep,Math.abs(x-last)/view.clientWidth);
      last=x;
      if (document.querySelector('.airborne')) requestAnimationFrame(sample);
    }
    view.addEventListener('pointerup',()=>requestAnimationFrame(sample),{once:true});
  });
  await page.mouse.move(920,y-15,{steps:3});
  await page.mouse.up();
  await expect(page.locator('.airborne')).toBeVisible();
  await expect(page.locator('.stardust').first()).toBeVisible();
  await expect(page.locator('.airborne')).toHaveCount(0);
  const maxStep=await page.evaluate(()=>window.maxCameraStep);
  expect(maxStep).toBeGreaterThan(0);
  expect(maxStep).toBeLessThan(.12);
  expect(await page.locator('.viewfinder').evaluate(node=>node.scrollLeft)).toBeGreaterThan(before);
  await expect(pip).toBeInViewport();
  await expect(page.locator('.workingPal')).toHaveCount(0);
});

test('the long trail takes multiple swipes and the cinema opens from the far end',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#valley');
  await expect(page.locator('[data-stop=nest]')).not.toBeInViewport();
  for (const id of ['nest','toilet','cannon','gems','diving','cinema']) {
    await tap(page,'[data-shift="1"]');
    await expect(page.locator('[data-stop='+id+']')).toBeInViewport({ratio:.95});
  }
  await tap(page,'[data-stop=cinema]');
  await expect(page.locator('#cinema')).toBeVisible();
  await tap(page,'#toValley');
  await expect(page.locator('[data-stop=cinema]')).toBeInViewport();
});

test('visit care stations on the trail and return to the same place',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#valley');
  for (const [id,steps] of [['bath',-2],['nest',3],['toilet',1],['cannon',1]]) {
    for (let i=0;i<Math.abs(steps);i++) await tap(page,'[data-shift="'+Math.sign(steps)+'"]');
    const place=page.locator('[data-stop='+id+']');
    await expect(place).toBeInViewport({ratio:.98});
    await place.tap();
    await expect(page.locator('.careRoom.'+(id==='nest'?'eggs':id))).toBeVisible();
    await tap(page,'#toValley');
    await expect(place).toBeInViewport({ratio:.98});
  }
});

test('friends stay put when the camera moves, even across a visit and a rotation',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.install();
  await page.goto('/#valley');
  const pip=page.locator('[data-traveller="0"]');
  const worldX=()=>pip.evaluate(node=>node.offsetLeft);
  const start=await worldX();
  // Oversized parallax artwork must not create a second camera during drag.
  expect(await page.locator('.lakeside').evaluate(land=>{
    land.scrollLeft=100;
    return land.scrollLeft;
  })).toBe(0);
  await tap(page,'[data-shift="1"]');
  await page.clock.fastForward(2400);
  expect(await worldX()).toBe(start);
  await expect(pip).not.toBeInViewport();
  await tap(page,'[data-stop=nest]');
  await tap(page,'#toValley');
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('[data-stop=nest]')).toBeInViewport();
  await expect(pip).not.toBeInViewport();
  await tap(page,'[data-shift="-1"]');
  await expect(pip).toBeInViewport({ratio:.99});
  await tap(page,'[data-shift="-1"]');
  await tap(page,'[data-call]');
  await expect(pip).toBeInViewport({ratio:.99});
  await tap(page,'[data-shift="1"]');
  await expect(pip).not.toBeInViewport();
});

test('neighbours look towards each other and only turn to the player briefly when greeted',async({page})=>{
  await page.clock.install();
  await page.addInitScript(()=>localStorage.setItem('furby.world.v3',JSON.stringify({stars:3,pets:[{},{}]})));
  await page.goto('/#valley');
  const pip=page.locator('[data-traveller="0"]');
  const mochi=page.locator('[data-traveller="1"]');
  await expect(pip).toHaveAttribute('data-facing','right');
  await expect(mochi).toHaveAttribute('data-facing','left');
  await pip.tap();
  await expect(pip).toHaveAttribute('data-facing','front');
  await expect(mochi).toHaveAttribute('data-facing','left');
  await page.clock.fastForward(1800);
  await expect(pip).toHaveAttribute('data-facing','right');
  await tap(page,'[data-dismiss]');
  await pip.dragTo(page.locator('[data-stop=tree]'));
  await expect(page.locator('.workingPal')).toBeVisible();
  await tap(page,'[data-shift="1"]');
  await expect(page.locator('[data-stop=nest]')).toBeInViewport();
  await page.clock.fastForward(11500);
  await expect(mochi).not.toBeInViewport();
  await tap(page,'[data-guide]');
  await expect(pip).toBeInViewport();
  await expect(mochi).toBeInViewport();
});
