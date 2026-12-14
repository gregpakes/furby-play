import { test, expect } from './fixtures.js';

test('What’s new opens directly from the header and from Settings without leaving the current page',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#games');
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
  await expect(page.locator('#primary [aria-current=page]')).toHaveAccessibleName('Games');
});

test('all six navigation buttons fit on phones and tablets and stay in view while scrolling', async ({page})=>{
  await page.goto('/#games');
  const nav = page.getByRole('navigation',{name:'Main'});
  await expect(nav.locator('button svg')).toHaveCount(6);
  for (const [width,height] of [[320,568],[390,844],[741,600],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>document.fonts.ready);
    const labels = ['Home','Remote','World','Games',width<=740?'Media':'Entertainment','Library'];
    expect(await nav.locator('button').allInnerTexts()).toEqual(labels);
    await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await expect(nav).toBeInViewport({ratio:1});
    expect(await nav.locator('button').evaluateAll(buttons=>buttons.every(b=>
      b.scrollWidth<=b.clientWidth && b.getBoundingClientRect().height>=44
    ))).toBe(true);
    await nav.getByRole('button',{name:labels[4]}).tap();
    await expect(page.locator('#piano')).toBeVisible();
    await expect(nav.locator('[aria-current=page]')).toHaveAccessibleName(labels[4]);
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
    await nav.getByRole('button',{name:'Games'}).tap();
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
  await page.goto('/#play');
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

test('Home fits a phone in either orientation with all six choices in reach',async({page})=>{
  await page.goto('/#home');
  const menu=page.getByRole('navigation',{name:'Main menu'});
  await expect(menu).toBeVisible();
  await expect(page.locator('#primary')).toBeHidden();
  expect(await menu.locator('button').allInnerTexts()).toEqual(['World','Remote','Music','Entertainment','Games','Library']);
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('#settingsButton')).toBeInViewport({ratio:1});
    const bounds=await menu.locator('button').evaluateAll(buttons=>buttons.map(b=>{
      const rect=b.getBoundingClientRect();
      return rect.left>=0 && rect.right<=innerWidth && rect.top>=0 && rect.bottom<=innerHeight &&
        b.scrollWidth<=b.clientWidth && b.clientHeight>=44;
    }));
    expect(bounds,width+'px').toEqual(Array(6).fill(true));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
});

test('Home only loads the World engine for World destinations',async({page})=>{
  const requests=[];
  page.on('request',req=>{if(new URL(req.url()).pathname.endsWith('/meadow.min.js')) requests.push(req.url());});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.locator('#explore').tap();
  for(const [name,selector] of [['Remote','#tickle'],['Music','#piano'],['Entertainment','#cinema .screen'],['Games','.clubs']]){
    await page.locator('#home').getByRole('button',{name}).tap();
    await expect(page.locator(selector)).toBeVisible();
    await expect(page.locator('#home')).toBeHidden();
    await page.locator('#primary [data-page=home]').tap();
    await expect(page.locator('#home')).toBeVisible();
  }
  expect(requests).toEqual([]);
  await page.goBack();
  await expect(page.locator('.clubs')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#home')).toBeVisible();
});

test('Home opens the Library in World and history leaves the book',async({page})=>{
  await page.goto('/#home');
  await page.locator('#home').getByRole('button',{name:'Library'}).tap();
  await expect(page).toHaveURL(/#library$/);
  await expect(page.locator('#dictionary')).toBeVisible();
  await expect(page.locator('#meadow')).toBeVisible();
  await expect(page.locator('#primary')).toBeHidden();
  await page.goBack();
  await expect(page.locator('#home')).toBeVisible();
  await expect(page.locator('#dictionary')).toBeHidden();
  await expect(page.locator('header #connect')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#dictionary')).toBeVisible();
});

test('the start screen is a local preference and explicit links always win',async({page})=>{
  await page.setViewportSize({width:568,height:320});
  // Start on a direct link with no welcome decision or saved World.
  await page.goto('/#home');
  for(const [mode,selector] of [['remote','#remote'],['world','#meadow'],['home','#home']]){
    await page.locator('#settingsButton').tap();
    await page.getByLabel('Start screen').selectOption(mode);
    await page.keyboard.press('Escape');
    await page.goto('/');
    await expect(page.locator(selector)).toBeVisible();
    if (mode==='world') await page.locator('#worldHome').tap();
    if (mode==='remote') await page.locator('#primary [data-page=home]').tap();
    await expect(page.locator('#home')).toBeVisible();
    await page.reload();
    await expect(page.locator('#home')).toBeVisible();
  }
  await page.goto('/#remote');
  await expect(page.locator('#remote')).toBeVisible();
});

test('cloud tips open Save & restore in place and leave cloud saves opt-in',async({page})=>{
  await page.setViewportSize({width:568,height:320});
  const requests=[];
  page.on('request',r=>{if(r.url().endsWith('/api/save'))requests.push(r.method());});
  await page.goto('/#home');
  const homeTip=page.locator('.homeExtras .saveTip');
  await expect(homeTip).toContainText('Back up your Furblings');
  await homeTip.tap();
  await expect(page.locator('#saveAdvice')).toContainText('Enable cloud saves');
  await expect(page.locator('#cloudState')).toHaveText('Local only');
  await expect(page.locator('#enableBackup')).toBeVisible();
  await expect(page.locator('#saveAdvice')).toContainText('recovery code');
  await page.keyboard.press('Escape');
  await expect(page.locator('#backups')).toBeHidden();
  await expect(page.locator('#home')).toBeVisible();
  expect(requests).toEqual([]);
});
