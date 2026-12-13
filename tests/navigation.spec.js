import { test, expect } from './fixtures.js';

test('all five destinations fit on phones and tablets and stay in view while scrolling', async ({page})=>{
  await page.goto('/#furbish');
  const nav = page.getByRole('navigation',{name:'Main'});
  await expect(nav.locator('button svg')).toHaveCount(5);
  for (const [width,height] of [[320,568],[390,844],[741,600],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>document.fonts.ready);
    const labels = ['Remote','World','Games',width<=740?'Media':'Entertainment','Furbish'];
    expect(await nav.locator('button').allInnerTexts()).toEqual(labels);
    await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await expect(nav).toBeInViewport({ratio:1});
    expect(await nav.locator('button').evaluateAll(buttons=>buttons.every(b=>
      b.scrollWidth<=b.clientWidth && b.getBoundingClientRect().height>=44
    ))).toBe(true);
    await nav.getByRole('button',{name:labels[3]}).tap();
    await expect(page.locator('#piano')).toBeVisible();
    await expect(nav.locator('[aria-current=page]')).toHaveAccessibleName(labels[3]);
    await page.locator('[data-mode=songs]').tap();
    await expect(page.locator('#songs')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await nav.getByRole('button',{name:'Furbish'}).tap();
  }
});

test('history follows the active destination and stops the activity being left', async ({page})=>{
  await page.goto('/#world');
  const current = page.locator('#primary [aria-current=page]');
  await page.locator('.daily [data-tab=games]').tap();
  await expect(current).toHaveAccessibleName('Games');
  await page.locator('[data-mode=game]').tap();
  await expect(page.locator('#prompt')).toBeVisible();
  await page.locator('#backGames').tap();
  await expect(page.locator('.clubs')).toBeVisible();
  await page.locator('#primary [data-page=entertainment]').tap();
  await page.locator('[data-mode=songs]').tap();
  await page.locator('#perform').tap();
  await expect(page.locator('#perform')).toHaveText('Stop');
  await page.goBack();
  await expect(current).toHaveAccessibleName('Games');
  await expect(page.locator('#perform')).toHaveText('Play song');
  await page.goBack();
  await expect(current).toHaveAccessibleName('World');
  await expect(page.locator('.garden')).toBeVisible();
  await page.goForward();
  await expect(page.locator('.clubs')).toBeVisible();
});
