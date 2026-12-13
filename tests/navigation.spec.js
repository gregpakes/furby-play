import { test, expect } from './fixtures.js';

test('What’s new opens directly from the header and from Settings without leaving the current page',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#furbish');
  const shortcut = page.getByRole('banner').getByRole('button',{name:'What’s new'});
  await expect(shortcut).toBeInViewport({ratio:1});
  await shortcut.tap();
  const news = page.getByRole('dialog',{name:'What’s new'});
  const dates = news.locator('time');
  await expect(dates.first()).toBeInViewport({ratio:1});
  const days = await dates.evaluateAll(items=>items.map(item=>item.dateTime));
  expect(days).toEqual([...new Set(days)].sort().reverse());
  const entries = news.getByRole('heading',{level:4});
  await expect(entries.first()).toBeInViewport({ratio:1});
  await entries.last().scrollIntoViewIfNeeded();
  await expect(entries.last()).toBeInViewport({ratio:1});
  await news.getByRole('button',{name:'Close what’s new'}).tap();
  await expect(news).toBeHidden();

  await page.getByRole('button',{name:'Settings'}).tap();
  const settings = page.getByRole('dialog',{name:'Settings'});
  await settings.getByRole('button',{name:'What’s new'}).tap();
  await expect(settings).toBeHidden();
  await expect(dates.first()).toBeInViewport({ratio:1});
  await page.keyboard.press('Escape');
  await expect(news).toBeHidden();
  await expect(page.locator('#primary [aria-current=page]')).toHaveAccessibleName('Furbish');
});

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
    const activities = page.getByRole('navigation',{name:'Entertainment activities'});
    expect(await activities.locator('button').allInnerTexts()).toEqual(['Piano','Songs','Movie Theatre']);
    const cinema = activities.getByRole('button',{name:'Movie Theatre'});
    await cinema.tap();
    await expect(cinema).toHaveAttribute('aria-pressed','true');
    await expect(cinema).toBeInViewport({ratio:1});
    await expect(page.locator('#cinema .screen')).toBeInViewport({ratio:1});
    await expect(page.locator('#piano')).toBeHidden();
    await expect(page.locator('#songs')).toBeHidden();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await nav.getByRole('button',{name:'Furbish'}).tap();
  }
});

test('the whole movie screen is reachable above the navigation on landscape phones',async({page})=>{
  await page.goto('/#entertainment');
  for (const [width,height] of [[568,320],[667,375],[844,390]]) {
    await page.setViewportSize({width,height});
    await page.locator('[data-mode=piano]').tap();
    await page.locator('[data-mode=cinema]').tap();
    const screen = await page.locator('#cinema .screen').boundingBox();
    const nav = await page.locator('#primary').boundingBox();
    expect(screen.y).toBeGreaterThanOrEqual(width>740 ? nav.y+nav.height : 0);
    expect(screen.y+screen.height).toBeLessThanOrEqual(width>740 ? height+1 : nav.y);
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
