import { test, expect } from './fixtures.js';

test('the footer, Settings and What’s new link to the project in a new tab',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  const checkLink = async container => {
    const link = container.getByRole('link',{name:/GitHub/});
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href','https://github.com/gregpakes/furby-play');
    await expect(link).toHaveAttribute('target','_blank');
    await expect(link).toHaveAttribute('rel',/\bnoopener\b/);
  };
  await checkLink(page.getByRole('contentinfo'));
  await page.getByRole('button',{name:'Explore without a Furby'}).tap();
  await checkLink(page.getByRole('contentinfo'));
  await page.getByRole('button',{name:'Settings'}).tap();
  const settings = page.getByRole('dialog',{name:'Settings'});
  await checkLink(settings);
  await settings.getByRole('button',{name:'What’s new'}).tap();
  await checkLink(page.getByRole('dialog',{name:'What’s new'}));
});

test('What’s new opens directly from the header and from Settings without leaving the current page',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#remote');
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
  await expect(page.locator('#primary [aria-current=page]')).toHaveAccessibleName('Remote');
});

test('Remote offers Home and a direct World switch at phone and tablet sizes',async({page})=>{
  await page.goto('/#remote');
  const nav=page.getByRole('navigation',{name:'Main'});
  await expect(nav.locator('button')).toHaveText(['Home','World','Remote']);
  await expect(page.getByRole('button',{name:/^(Games|Entertainment|Media|Piano|Library)$/})).toHaveCount(0);
  for(const [width,height] of [[320,568],[390,844],[568,320],[812,375],[741,600],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>document.fonts.ready);
    await expect(nav).toBeInViewport({ratio:1});
    expect(await nav.locator('button').evaluateAll(buttons=>buttons.every(b=>
      b.scrollWidth<=b.clientWidth && b.getBoundingClientRect().height>=44
    )),width+'px').toBe(true);
  }
  await nav.getByRole('button',{name:'World'}).tap();
  await expect(page).toHaveURL(/#world$/);
  await expect(page.locator('#meadow')).toBeVisible();
  await expect(nav).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(/#remote$/);
  await expect(page.locator('#remote')).toBeVisible();
});

test('a saved Entertainment link still offers Songs and Movie Theatre',async({page})=>{
  await page.goto('/#entertainment');
  await expect(page.locator('#songs')).toBeVisible();
  const activities=page.getByRole('navigation',{name:'Entertainment activities'});
  await expect(activities.locator('button')).toHaveText(['Songs','Movie Theatre']);
  const cinema=activities.getByRole('button',{name:'Movie Theatre'});
  await cinema.tap();
  await expect(cinema).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#cinema .screen')).toBeInViewport({ratio:1});
  await expect(page.locator('#piano')).toBeHidden();
  await expect(page.locator('#songs')).toBeHidden();
});

test('Remote keeps the antenna colours and reactions clear of the navigation',async({page})=>{
  await page.goto('/#remote');
  const remote=page.locator('#remote');
  await expect(remote.locator('#palette button')).toHaveCount(8);
  await expect(remote.locator('#actions button')).toHaveCount(6);
  await page.evaluate(()=>document.fonts.ready);
  for(const [width,height] of [[320,568],[375,667],[390,844],[568,320],[812,375],[768,1024],[1024,768]]) {
    await page.setViewportSize({width,height});
    const covered=await remote.locator('button:visible').evaluateAll(buttons=>buttons.filter(button=>{
      const {x,y,width,height}=button.getBoundingClientRect();
      return !button.contains(document.elementFromPoint(x+width/2,y+height/2));
    }).map(button=>button.id || button.getAttribute('aria-label') || button.textContent));
    expect(covered,width+'px').toEqual([]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
  await remote.getByRole('button',{name:'Blue'}).tap();
  await expect(remote.getByRole('button',{name:'Blue'})).toHaveAttribute('aria-pressed','true');
  await expect(remote.locator('#words')).toHaveText('Blue!');
  await remote.getByRole('button',{name:'Café'}).tap();
  await remote.getByRole('button',{name:'Apple'}).tap();
  await expect(remote.locator('#words')).toHaveText('Crunch!');
  await remote.getByRole('button',{name:'Routines'}).tap();
  await remote.getByRole('button',{name:'Brush teeth'}).tap();
  await expect(remote.locator('#words')).toHaveText('Gargle!');
});

test('the whole movie screen is reachable above the navigation on landscape phones',async({page})=>{
  await page.goto('/#entertainment');
  for (const [width,height] of [[568,320],[667,375],[844,390]]) {
    await page.setViewportSize({width,height});
    await page.locator('[data-mode=songs]').tap();
    await page.locator('[data-mode=cinema]').tap();
    const screen = await page.locator('#cinema .screen').boundingBox();
    const nav = await page.locator('#primary').boundingBox();
    expect(screen.y).toBeGreaterThanOrEqual(width>740 ? nav.y+nav.height : 0);
    expect(screen.y+screen.height).toBeLessThanOrEqual(width>740 ? height+1 : nav.y);
  }
});

test('history follows the active destination and stops the activity being left', async ({page})=>{
  await page.goto('/#world');
  await page.locator('#worldHome').tap();
  await page.locator('[data-launch=remote]').tap();
  await page.goto('/#games');
  await expect(page.locator('.clubs')).toBeVisible();
  await page.locator('[data-mode=game]').tap();
  await expect(page.locator('#prompt')).toBeVisible();
  await page.locator('#backGames').tap();
  await expect(page.locator('.clubs')).toBeVisible();
  await page.goto('/#entertainment');
  await page.locator('[data-mode=songs]').tap();
  await page.locator('#perform').tap();
  await expect(page.locator('#perform')).toHaveText('Stop');
  await page.goBack();
  await expect(page.locator('.clubs')).toBeVisible();
  await expect(page.locator('#perform')).toHaveText('Play song');
  await page.goBack();
  await expect(page.locator('#remote')).toBeVisible();
  await page.goForward();
  await expect(page.locator('.clubs')).toBeVisible();
});

test('Home fits a phone in either orientation with both choices in reach',async({page})=>{
  await page.goto('/#home');
  const menu=page.getByRole('navigation',{name:'Main menu'});
  await expect(menu).toBeVisible();
  await expect(page.locator('#primary')).toBeHidden();
  await expect(page.locator('[data-launch=play]')).toHaveCount(0);
  expect(await menu.locator('button').allInnerTexts()).toEqual(['World','Remote']);
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('#settingsButton')).toBeInViewport({ratio:1});
    const bounds=await menu.locator('button').evaluateAll(buttons=>buttons.map(b=>{
      const rect=b.getBoundingClientRect();
      return rect.left>=0 && rect.right<=innerWidth && rect.top>=0 && rect.bottom<=innerHeight &&
        b.scrollWidth<=b.clientWidth && b.clientHeight>=44;
    }));
    expect(bounds,width+'px').toEqual([true,true]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
});

test('Remote only loads the 3D engine when World is chosen',async({page})=>{
  const requests=[];
  page.on('request',req=>{if(new URL(req.url()).pathname.endsWith('/meadow.min.js')) requests.push(req.url());});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.locator('#explore').tap();
  await page.locator('#home [data-launch=remote]').tap();
  await page.locator('#tickle').tap();
  await expect(page.locator('#words')).toHaveText('Hee hee!');
  await expect(page.locator('#remote :is([data-launch],[data-page]):visible')).toHaveCount(0);
  await page.locator('#primary [data-page=home]').tap();
  await expect(page.locator('#home')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#remote')).toBeVisible();
  expect(requests).toEqual([]);
  await page.locator('#primary [data-page=world]').tap();
  await expect.poll(()=>requests.length).toBe(1);
});

test('a saved Library link opens World and history leaves the book',async({page})=>{
  await page.goto('/#home');
  await page.goto('/#library');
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
