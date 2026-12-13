import { test, expect } from './fixtures.js';

test('a gathering trip unlocks a club, a win can still be played and a scout can recover',async({page})=>{
  await page.clock.install();
  await page.goto('/#world');
  const tap=selector=>page.locator(selector).tap();
  await tap('[data-tab=village]');
  await tap('[data-task=send]');
  await page.reload();
  await tap('[data-tab=village]');
  await expect(page.locator('[data-task=collect]')).toBeDisabled();
  await page.clock.fastForward(11000);
  await tap('[data-task=collect]');
  await expect(page.locator('.stock')).toContainText('🍎 2');
  await tap('[data-place=fishing]');
  await tap('[data-task=build]');
  await expect(page.locator('.stock')).toContainText('🍎 1');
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
  await tap('[data-tab=village]');
  await tap('[data-place=fishing]');
  await expect(page.locator('[data-task=send]')).toBeEnabled();
  await tap('[data-play-trip=fishing]');
  await expect(page.locator('.board.fishing')).toBeVisible();
  await expect(page.locator('#primary [aria-current=page]')).toHaveText('Games');
});

test('phone village supports parallel helpers and never renders a nickname as markup',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.install();
  await page.goto('/#world');
  await page.evaluate(()=>localStorage.setItem('furby.world.v2',JSON.stringify({stars:3,pets:[{name:'<img src=foo>'},{}]})));
  await page.reload();
  await page.locator('[data-tab=village]').tap();
  await expect(page.locator('.talent')).toContainText('<img src=foo>');
  await expect(page.locator('.outpost img')).toHaveCount(0);
  await page.locator('[data-task=send]').tap();
  await page.locator('.helper select').selectOption('1');
  await page.locator('[data-place=bloom]').tap();
  await page.locator('[data-task=send]').tap();
  await page.clock.fastForward(12000);
  await expect(page.locator('.valley .ready')).toHaveCount(2);
  await page.locator('[data-task=collect]').tap();
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=collect]').tap();
  await expect(page.locator('.stock')).toContainText('🫧 2');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('.toNest').tap();
  await expect(page.locator('.careRoom.eggs')).toBeVisible();
});
