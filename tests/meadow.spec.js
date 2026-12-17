import { hash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {test,expect,emptyBag,enterWorld,worldReady} from './fixtures.js';
import {restore,worldKey} from '../public/progress.js';
import {buildTime} from '../public/cottage-levels.js';

test.use({viewport:{width:540,height:390},reducedMotion:'reduce'});

async function shortcut(page,key,keyboard=false) {
  const bag=page.locator('#worldMenuButton');
  const control=page.locator('#worldMenu [data-shortcut='+key+']');
  if (keyboard) {
    await bag.press('Enter');
    await control.press('Enter');
  } else {
    await bag.tap();
    await control.tap();
  }
}

async function holdRenderer(page) {
  const {promise:gate,resolve:release}=Promise.withResolvers();
  await page.route('**/meadow.min.js*',async route=>{
    await gate;
    await route.continue();
  });
  return release;
}

test('a slow World load shows pairing errors and keeps Home available',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'bluetooth',{value:{
    async requestDevice(){throw new DOMException('Denied','NotAllowedError');}
  }}));
  const release=await holdRenderer(page);
  await page.goto('/#home');
  await page.locator('#home [data-launch=world]').tap();
  const view=page.locator('#meadow');
  const loading=view.getByRole('progressbar',{name:'Loading World'});
  try {
    await expect(loading).toHaveCSS('opacity','1');
    await expect(view.locator('canvas')).toBeHidden();
    await expect(view.locator('#worldMenuButton')).toBeHidden();
    await view.locator('#connect').tap();
    const status=view.locator('[role=status]');
    await expect(status).toContainText('Bluetooth access was blocked');
    await expect(status).toBeVisible();
    await expect(status).toBeInViewport({ratio:1});
    await view.locator('#worldHome').tap();
    await expect(page.locator('#home')).toBeVisible();
    await expect(view).toHaveCount(0);
  } finally {
    release();
  }
});

test('World loads 3D on demand, pans independently and shares care progress',async({page})=>{
  test.setTimeout(60000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let loaded=false;
  page.on('request',req=>{if (new URL(req.url()).pathname.endsWith('/meadow.min.js')) loaded=true;});
  await page.goto('/#remote');
  const enter=page.getByRole('button',{name:'World',exact:true});
  await expect(enter).toBeVisible();
  expect(loaded).toBe(false);
  const supported=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
  await enter.tap();
  const view=page.locator('#meadow');
  if (supported) {
    await expect(view).toHaveAttribute('data-ready','true',{timeout:12000});
    await expect(view.locator('button:visible:not([data-cottage])')).toHaveCount(7);
    await expect(view.locator('.storySign')).toHaveText('Where’s Pip?');
    await expect(view.locator('[data-meadow=machine]')).toHaveText('0 Egglets');
    const picker=view.locator('.meadowPick');
    await expect(picker).toHaveText('Pip');
    await expect(picker).toBeDisabled();
    await view.locator('#worldMenuButton').tap();
    const next=page.locator('#worldMenu [data-shortcut=next]');
    await expect(next).toBeDisabled();
    await expect(next).toHaveAccessibleName('Pip');
    await expect(next.locator('svg')).toBeHidden();
    await page.locator('#worldMenu [data-shortcut=right]').tap();
    await page.keyboard.press('n');
    await expect(picker).toHaveText('Pip');
    await expect(view.locator('strong')).toHaveText('Mushroom Grove');
    await shortcut(page,'find');
    await expect(view.locator('strong')).toHaveText('Apple Orchard');
    // Read the transient greeting in the same event turn, even if a
    // software-rendered frame takes longer than the message lasts.
    const greeting=await view.locator('[role=status]').evaluate(status=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'h'}));
      return status.textContent;
    });
    expect(greeting).toBe('Big hugs!');
    await shortcut(page,'help');
    await expect(view.locator('[data-view=wide]')).toHaveAttribute('aria-pressed','true');
    await page.keyboard.press('a');
    await expect(view.locator('.meadowHelp')).toBeVisible();
    await page.keyboard.press('Escape');
    await view.locator('canvas').tap({position:{x:230,y:146}});
    await expect(view.locator('output')).toHaveText('1',{timeout:12000});
    const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
    expect(saved.today).toContain('food');
    expect(saved.pets).toHaveLength(1);
    expect(saved.pets[0].hugs).toBe(3);
    await shortcut(page,'help',true);
    await view.locator('[data-view=far]').press('Enter');
    await expect(view.locator('.meadowHelp')).toBeHidden();
    expect(await page.evaluate(()=>localStorage.getItem('furby.meadow.view'))).toBe('far');
    await shortcut(page,'help',true);
    await expect(view.locator('[data-view=far]')).toHaveAttribute('aria-pressed','true');
    await view.locator('[data-meadow=hide]').press('Enter');
    await expect(view.locator('button:visible')).toHaveCount(1);
    await view.getByRole('button',{name:'Show buttons'}).tap();
    await expect(view.locator('.meadowBar')).toBeVisible();
  } else {
    await expect(view.locator('[role=status]')).toContainText('WebGL 2');
  }
  expect(loaded).toBe(true);
  await view.getByRole('button',{name:'Home',exact:true}).tap();
  await page.locator('[data-launch=remote]').tap();
  await expect(view).toHaveCount(0);
  await expect(enter).toBeVisible();
  if (supported) await expect(page.locator('#stars')).toContainText('1');
  expect(errors).toEqual([]);
});

test('World offers unread news again when a same-day entry lands below the first one',async({page})=>{
  test.setTimeout(60000);
  await page.addInitScript(()=>localStorage.setItem('furby.startScreen','world'));
  await page.goto('/');
  const view=page.locator('#meadow');
  const shortcut=view.getByRole('button',{name:'What’s new'});
  const news=page.getByRole('dialog',{name:'What’s new'});
  await expect(shortcut).toBeInViewport({ratio:1});
  await expect(news).toBeHidden();
  await page.reload();
  await page.setViewportSize({width:320,height:568});
  await shortcut.tap();
  await expect(news.getByRole('heading',{level:4}).first()).toBeInViewport({ratio:1});
  await page.keyboard.press('Escape');
  await expect(view.locator('canvas')).toBeFocused();
  await expect(shortcut).toBeHidden();
  await page.reload();
  await expect(view).toBeVisible();
  await expect(shortcut).toBeHidden();

  await page.route('**/whats-new.js',async route=>{
    const response=await route.fetch();
    const entry='<section><div><h4>Also today</h4></div></section>';
    const body=(await response.text())
      .replace(/export const revision = '[^']*'/, "export const revision = 'new-revision'")
      .replace('</section>','</section>'+entry);
    await route.fulfill({response,body});
  });
  await page.reload();
  await page.setViewportSize({width:1024,height:768});
  await expect(shortcut).toBeInViewport({ratio:1});
  await view.locator('#worldHome').tap();
  await page.locator('header #whatsNewButton').tap();
  await expect(news.getByRole('heading',{name:'Also today'})).toBeVisible();
  await news.getByRole('button',{name:'Close what’s new'}).tap();
  await page.locator('#home [data-launch=world]').tap();
  await expect(view).toBeVisible();
  await expect(shortcut).toBeHidden();
});

test('World keeps thought bubbles with each friend and updates them after care',async({page})=>{
  test.setTimeout(60000);
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({
    stars:24,active:1,pets:[{clean:25},{food:35,joy:20},{energy:25},{sick:true},{}]
  })),worldKey);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  const bubbles=view.locator('.meadowThought:visible');
  await expect(bubbles).toHaveText(['🍎','🫧','💤']);
  const mochi=view.getByRole('img',{name:/Mochi/});
  await expect(mochi).toHaveText('🍎');
  expect(await mochi.evaluate(el=>{
    const box=el.getBoundingClientRect();
    return document.elementFromPoint(box.x+box.width/2,box.y+box.height/2).matches('canvas');
  })).toBe(true);
  await page.keyboard.press('ArrowLeft');
  await expect(view.locator('strong')).toHaveText('Library');
  await page.keyboard.press('ArrowLeft');
  await expect(bubbles).toHaveText(['💊']);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(bubbles).toHaveText(['🍎','🫧','💤']);
  await view.locator('canvas').tap({position:{x:230,y:146}});
  await expect(mochi).toHaveText('💕',{timeout:20000});
  await page.keyboard.press('h');
  await expect(bubbles).toHaveText(['🫧','💤']);
});

test('thought bubbles stay separate when one friend walks in front of another',async({page})=>{
  test.setTimeout(60000);
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({
    stars:8,pets:[{food:20},{clean:10},{energy:15}]
  })),worldKey);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const pip=view.getByRole('img',{name:/Pip/}),fin=view.getByRole('img',{name:/Fin/});
  const canvas=view.locator('canvas');
  // Walk down the path first so Fin doesn't step aside as Pip approaches.
  await canvas.tap({position:{x:270,y:335}});
  await expect.poll(async()=>(await pip.boundingBox())?.y,{timeout:12000}).toBeGreaterThan(212);
  await canvas.tap({position:{x:335,y:326}});
  await expect.poll(async()=>(await fin.boundingBox())?.x,{timeout:12000}).toBeGreaterThan(335);
  const a=await pip.boundingBox(),b=await fin.boundingBox();
  expect(a.x+a.width).toBeLessThan(b.x);
  expect(a.y).toBeLessThan(b.y+b.height);
});

test('a still World refreshes each friend on their own hourly boundary without saving',async({page})=>{
  test.setTimeout(60000);
  await page.clock.install();
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({
    stars:3,pets:[{food:36,updated:Date.now()-30*60000},{energy:25}]
  })),worldKey);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const save=()=>page.evaluate(key=>localStorage.getItem(key),worldKey);
  const before=await save();
  const bubbles=view.locator('.meadowThought:visible');
  await expect(bubbles).toHaveText(['💤']);
  await page.clock.fastForward(31*60000);
  await expect(view.getByRole('img',{name:/Pip/})).toHaveText('🍎');
  await expect(bubbles).toHaveCount(2);
  await page.clock.fastForward(30*60000);
  await expect(bubbles).toHaveText(['🍎']);
  expect(await save()).toBe(before);
});

test('World lines up news with Home and keeps Egglets clear of the play tips',async({page})=>{
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const news=view.getByRole('button',{name:'What’s new'});
  const balance=view.getByRole('button',{name:/Egg Machine · 0 Egglets/});
  await expect(view.locator('.trailActions')).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  for (const [width,height] of [[1024,768],[540,390],[411,823],[390,844],[320,568]]) {
    await page.setViewportSize({width,height});
    await expect(news).toBeInViewport({ratio:1});
    await expect(balance).toBeInViewport({ratio:1});
    const home=await view.locator('#worldHome').boundingBox();
    const button=await news.boundingBox();
    expect(button.y).toBeCloseTo(home.y);
    expect(button.x).toBeGreaterThan(home.x+home.width);
    expect(button.x+button.width).toBeLessThan((await view.locator('#connect').boundingBox()).x);
    const egg=await balance.boundingBox();
    const tips=await view.locator('.trailActions').boundingBox();
    const backpack=await view.locator('#worldMenuButton').boundingBox();
    expect(tips.x>backpack.x+backpack.width || tips.y+tips.height<backpack.y).toBe(true);
    expect(egg.height).toBeGreaterThanOrEqual(44);
    expect(width-egg.x-egg.width).toBeLessThan(30);
    expect(height-egg.y-egg.height).toBeLessThan(30);
    expect(tips.x+tips.width<egg.x || tips.y+tips.height<egg.y).toBe(true);
  }
  await balance.tap();
  await expect(view.locator('.hatchery')).toBeVisible();
});

test('World keeps Hug and Bounce in the Backpack and leaves room to swipe above Egglets',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  // Run the ride at phone size to keep software-rendered frames inexpensive.
  const speaker=view.getByRole('button',{name:'World sounds',exact:true});
  for (const [width,height] of [[1024,768],[540,390],[320,568]]) {
    await page.setViewportSize({width,height});
    await expect(speaker).toBeInViewport({ratio:1});
    const box=await speaker.boundingBox();
    expect(box.x).toBeLessThan(30);
    expect(height-box.y-box.height).toBeLessThan(30);
    expect(box.x+box.width).toBeLessThan((await view.locator('#worldMenuButton').boundingBox()).x);
    await expect(view.locator('[data-meadow=apple]:visible,[data-meadow=heart]:visible,[data-meadow=bounce]:visible')).toHaveCount(0);
    expect(await page.evaluate(()=>document.elementFromPoint(innerWidth-40,innerHeight-96).matches('#meadow canvas'))).toBe(true);
  }
  await shortcut(page,'heart');
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).pets[0].hugs,worldKey)).toBe(1);
  await shortcut(page,'bounce');
  await expect(view.locator('strong')).toHaveText('Lily Pond',{timeout:45000});
});

async function disableWebGL(page) {
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
  });
}

test('a legacy World link without WebGL offers retry and Remote, with no 2D World',async({page})=>{
  await disableWebGL(page);
  await page.goto('/#meadow');
  await page.locator('#meadow canvas').tap({position:{x:20,y:175}});
  await expect(page.locator('#meadow [role=status]')).toContainText('WebGL 2');
  await expect(page.locator('.meadowLoading')).toHaveCount(0);
  await expect(page.locator('.meadowActions [data-meadow]:visible')).toHaveCount(0);
  await expect(page.locator('#worldMenuButton')).toBeHidden();
  await expect(page.locator('.habitat,.garden,.stations,.journal')).toHaveCount(0);
  await page.getByRole('button',{name:'Try again'}).tap();
  await expect(page.locator('#meadow [role=status]')).toContainText('WebGL 2');
  await page.getByRole('button',{name:'Remote'}).tap();
  await expect(page.locator('#hello')).toBeVisible();
});

test('the Library door and Backpack open the same book and return to the trail',async({page})=>{
  test.setTimeout(60000);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')));
  const view=page.locator('#meadow');
  const book=page.locator('#dictionary');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  const canvas=await view.locator('canvas').elementHandle();
  await shortcut(page,'left');
  await expect(view.locator('strong')).toHaveText('Library');
  await canvas.tap({position:{x:270,y:195}});
  await expect(book).toBeVisible();
  await expect(view.locator('.meadowBar')).toBeHidden();
  const search=book.getByRole('searchbox');
  await search.pressSequentially('friend');
  await expect(search).toHaveValue('friend');
  await expect(book.locator('li').first()).toContainText('Noo-lah');
  await search.press('ArrowRight');
  await book.getByRole('button',{name:'World'}).tap();
  await expect(view.locator('strong')).toHaveText('Library');
  await expect(view.locator('.meadowPick')).toHaveText('Pip');
  await page.setViewportSize({width:568,height:320});
  await page.locator('#worldMenuButton').press('Enter');
  const library=page.locator('[data-shortcut=library]');
  await expect(library).toBeInViewport({ratio:1});
  await library.press('Enter');
  await expect(search).toHaveValue('friend');
  await page.keyboard.press('Escape');
  await expect(book).toBeHidden();
  await expect(view.locator('canvas')).toBeFocused();
  expect(await canvas.evaluate(node=>node===document.querySelector('#meadow canvas'))).toBe(true);
  await page.keyboard.press('ArrowRight');
  await expect(view.locator('strong')).toHaveText('Apple Orchard');
});

test('leaving the Library before the renderer loads starts outside its door',async({page})=>{
  test.setTimeout(60000);
  const release=await holdRenderer(page);
  const request=page.waitForRequest('**/meadow.min.js*');
  await page.goto('/#library',{waitUntil:'domcontentloaded'});
  try {
    const url=new URL((await request).url());
    const bundle=readFileSync('public/meadow.min.js');
    expect(url.searchParams.get('v')).toBe(hash('sha256',bundle).slice(0,16));
    await expect(page.locator('.meadowLoading')).toBeHidden();
    await page.locator('#leaveLibrary').tap();
    await expect(page).toHaveURL(/#world$/);
    await expect(page.locator('.meadowLoading')).toHaveCSS('opacity','1');
  } finally {
    release();
  }
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')));
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(view.locator('.meadowLoading')).toHaveCount(0);
  await expect(view.locator('canvas')).toBeVisible();
  await expect(view.locator('canvas')).toBeFocused();
  await expect(view.locator('strong')).toHaveText('Library');
  await page.keyboard.press('f');
  await expect(view.locator('strong')).toHaveText('Library');
  await page.keyboard.press('r');
  await expect(page.locator('#dictionary')).toBeVisible();
});

test('finishing a slow Library exit keeps focus on the control the player chose',async({page})=>{
  const release=await holdRenderer(page);
  await page.goto('/#library',{waitUntil:'domcontentloaded'});
  const connect=page.locator('#meadow #connect');
  try {
    await page.locator('#leaveLibrary').press('Enter');
    await expect(page.locator('.meadowLoading')).toBeVisible();
    await connect.focus();
  } finally {
    release();
  }
  await expect(page.locator('.meadowLoading')).toHaveCount(0,{timeout:20000});
  await expect(connect).toBeFocused();
});

async function saveWash(other) {
  await other.evaluate(async()=>{
    const {load,save,careFor}=await import('/progress.js');
    const state=load();
    careFor(state,'clean');
    save(state);
  });
}

test('a save in another tab preserves the Library round and both tabs’ progress',async({page,context})=>{
  test.setTimeout(60000);
  await page.goto('/#furbish');
  const view=page.locator('#meadow');
  await page.locator('[data-filter=Practice]').tap();
  await expect(page.locator('#clue')).toHaveText('Noo-lah');
  const other=await context.newPage();
  await other.goto('/#home');
  await saveWash(other);
  await expect(page.locator('#stars')).toContainText('1',{timeout:15000});
  await expect(page.locator('#practice')).toBeVisible();
  await expect(page.locator('#clue')).toHaveText('Noo-lah');
  await page.locator('#meanings').getByRole('button',{name:'Friend',exact:true}).tap();
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey))
    .toMatchObject({stars:1,furbish:{'Noo-lah':1}});
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#world$/);
  await expect(view.locator('output')).toHaveText('1');
  if(await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) {
    await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
    await expect(view.locator('canvas')).toBeFocused();
    await expect(view.locator('strong')).toHaveText('Library');
  }
});

test('World shortcuts cannot open a flat activity when WebGL fails',async({page})=>{
  await disableWebGL(page);
  for(const hash of ['care','trips','friends','stickers','music','furbish']){
    await page.goto('/#'+hash);
    await expect(page.locator('.noGraphics')).toBeVisible();
    await expect(page.locator('.cottageDialog,.journal,.trailSign:visible,#piano:visible,#dictionary:visible')).toHaveCount(0);
    await page.locator('#worldHome').tap();
    await expect(page.locator('#home')).toBeVisible();
  }
});

test('losing graphics closes Inventory and Retry restores the 3D trail',async({page})=>{
  await page.goto('/#care');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await expect(page.locator('.journal')).toBeVisible({timeout:25000});
  await page.locator('#meadow canvas').dispatchEvent('webglcontextlost');
  await expect(page.locator('.journal')).toHaveCount(0);
  await page.getByRole('button',{name:'Try again'}).tap();
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.locator('#worldMenuButton').tap();
  await expect(page.locator('#worldMenu .inventory')).toBeVisible();
});

test('the trail screen opens Movie Theatre without selecting a clip and returns to the same view',async({page})=>{
  test.setTimeout(60000);
  await page.goto('/#meadow');
  const view=page.locator('#meadow');
  const room=page.locator('#cinema');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) {
    await expect(view.locator('[role=status]')).toContainText('WebGL 2');
    await expect(view.locator('[data-meadow=movies]')).toBeHidden();
    return;
  }
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.keyboard.press('ArrowLeft');
  await expect(view.locator('strong')).toHaveText('Library');
  await page.keyboard.press('ArrowLeft');
  await expect(view.locator('strong')).toHaveText('Movie Theatre');
  // Tap the physical screen in the middle of the landscape viewport.
  await view.locator('canvas').tap({position:{x:270,y:164}});
  await expect(room.locator('.bill')).toBeVisible();
  await expect(room.locator('[data-close]')).toBeHidden();
  await expect(view.locator('.meadowBar')).toBeHidden();
  await room.locator('.movieMode').tap();
  await expect(room.locator('.bill')).toBeVisible();
  // Start and end over the same poster. Even a swipe against the first
  // page must not turn into a tap that downloads a movie.
  const poster=await room.locator('.posters button').first().boundingBox();
  const swipe=async direction=>{
    const x=poster.x+poster.width/2,y=poster.y+poster.width/2;
    await page.mouse.move(x-direction*poster.width*.36,y);
    await page.mouse.down();
    await page.mouse.move(x+direction*poster.width*.36,y,{steps:4});
    await page.mouse.up();
    await expect(room.locator('.bill')).toBeVisible();
    await expect(room.locator('[data-close]')).toBeHidden();
  };
  await swipe(1);
  await expect(room.locator('.filmShelf span')).toContainText('1 /');
  await swipe(-1);
  await expect(room.locator('.filmShelf span')).toContainText('2 /');
  await swipe(1);
  await expect(room.locator('.filmShelf span')).toContainText('1 /');
  await room.getByRole('button',{name:'More clips'}).tap();
  await expect(room.locator('.filmShelf span')).toContainText('2 /');
  await view.locator('[data-meadow=exitMovies]').tap();
  await expect(room).toBeHidden();
  await expect(view.locator('strong')).toHaveText('Movie Theatre');
  await shortcut(page,'movies',true);
  await expect(room.locator('.bill')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(room).toBeHidden();
  await expect(view.locator('.meadowBar')).toBeVisible();
});

test('drag an apple from the tree and use the separate Food Cannon',async({page})=>{
  test.setTimeout(110000);
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({stars:3,pets:[{},{}]})),worldKey);
  await page.goto('/#meadow');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  const care=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.pets[0].hugs??0,worldKey);
  const fruit=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).village.bag.fruit,worldKey);
  const drag=async(start,x,y,drop=true)=>{
    await page.mouse.move(start.x,start.y);
    await page.mouse.down();
    await page.mouse.move(x,y,{steps:4});
    if(drop)await page.mouse.up();
  };
  const button=async selector=>{
    const box=await view.locator(selector).boundingBox();
    return {x:box.x+box.width/2,y:box.y+box.height/2};
  };
  const apple={x:230,y:146}; // Top right apple on the branch.
  await drag(apple,270,274,false);
  expect(await care()).toBe(0);
  await page.mouse.move(266,115);
  await page.mouse.up();
  expect(await care()).toBe(0);
  await drag(apple,270,273);
  await expect.poll(care,{timeout:10000}).toBe(2);
  expect(await fruit()).toBe(3);
  await expect(view.locator('output')).toHaveText('4');
  // Dropping the second apple on Mochi only feeds her.
  await drag(apple,206,272);
  await expect(view.locator('.meadowPick')).toHaveText('Mochi');
  await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).pets[1].hugs,worldKey)).toBe(1);
  expect(await care()).toBe(2);
  expect(await fruit()).toBe(2);
  await page.keyboard.press('n');
  await expect(view.locator('.meadowPick')).toHaveText('Pip');
  for(const place of ['Mushroom Grove','Lily Pond','Toilet','Food Cannon']) {
    await page.keyboard.press('ArrowRight');
    await expect(view.locator('strong')).toHaveText(place);
  }
  await view.locator('canvas').tap({position:{x:270,y:199}});
  const counter=view.locator('.meadowCounter');
  await expect(counter).toBeVisible();
  await expect(view.locator('[data-meadow=fire]')).toBeHidden();
  const chilli=await button('[data-treat=chilli]');
  await drag(chilli,70,210);
  await expect(view.locator('[data-meadow=fire]')).toBeHidden();
  await drag(chilli,270,195);
  await expect(view.locator('[data-meadow=fire]')).toBeVisible();
  expect(await care()).toBe(2);
  const lever=await button('[data-meadow=fire]');
  await drag(lever,lever.x,lever.y+29);
  await expect(counter).toHaveAttribute('data-phase','loaded');
  await drag(lever,lever.x,lever.y+110,false);
  await view.locator('[data-meadow=fire]').evaluate(el=>el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true})));
  await page.mouse.up();
  await expect(counter).toHaveAttribute('data-phase','loaded');
  expect(await care()).toBe(2);
  expect(await fruit()).toBe(2);
  await drag(lever,lever.x,lever.y+200);
  await expect(counter).toContainText('Pull the tail!');
  expect(await care()).toBe(2);
  expect(await fruit()).toBe(1);
  // A head pat doesn't complete the tail challenge.
  await view.locator('canvas').tap({position:{x:271,y:122}});
  await expect(counter).toHaveAttribute('data-phase','ask');
  await drag({x:179,y:238},95,266);
  await expect.poll(care,{timeout:10000}).toBe(3);
  await expect(view.locator('output')).toHaveText('5');
  await counter.locator('[data-again]').tap();
  await view.locator('[data-treat=apple]').tap();
  await view.locator('[data-meadow=fire]').tap();
  await expect.poll(care,{timeout:10000}).toBe(5);
  expect(await fruit()).toBe(0);
  await counter.locator('[data-again]').tap();
  await expect(view.locator('[data-treat=apple]')).toBeDisabled();
  await expect(view.locator('[data-treat=juice]')).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(counter).toBeHidden();
  await expect(view.locator('strong')).toHaveText('Food Cannon');
  await shortcut(page,'help');
  await view.locator('.meadowHelp [data-meadow=sound]').tap();
  await expect(view.locator('.meadowHelp [data-meadow=sound]')).toHaveAttribute('aria-pressed','false');
  expect(await page.evaluate(()=>localStorage.getItem('furby.meadow.sound'))).toBe('off');
});

test('a long touch swipe can reach Lily Pond and retrace the trail without momentum',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:390,height:844});
  await enterWorld(page);
  const canvas=page.locator('#meadow canvas');
  const place=page.locator('.meadowRoute strong');
  // Synthetic pointers have no native capture. Send every sample to the canvas.
  await canvas.evaluate(el=>{el.setPointerCapture=()=>{};});
  const touch=(type,x)=>canvas.dispatchEvent(type,{
    pointerId:2,pointerType:'touch',isPrimary:true,clientX:x,clientY:230
  });
  await touch('pointerdown',365);
  await touch('pointermove',155);
  await expect(place).toHaveText('Mushroom Grove');
  await touch('pointermove',25);
  await expect(place).toHaveText('Lily Pond');
  await touch('pointermove',365);
  await touch('pointerup',365);
  await expect(place).toHaveText('Apple Orchard');
});

test('the first horizontal scroll across World reuses the shaders prepared at startup',async({page})=>{
  test.setTimeout(60000);
  await enterWorld(page);
  const {stops,links}=await page.locator('#meadow canvas').evaluate(async canvas=>{
    // Count new programs instead of timing frames on the CI software renderer.
    const gl=canvas.getContext('webgl2'),link=gl.linkProgram.bind(gl);
    let links=0;
    gl.linkProgram=program=>{links++;link(program);};
    const stops=new Set();
    const title=document.querySelector('.meadowRoute strong');
    // Reduced motion puts each wheel step on screen in the next frame.
    for(const deltaX of [10000,...Array(16).fill(-canvas.clientWidth)]){
      canvas.dispatchEvent(new WheelEvent('wheel',{deltaX,cancelable:true}));
      await new Promise(requestAnimationFrame);
      stops.add(title.textContent);
    }
    return {stops:[...stops],links};
  });
  expect(stops).toEqual(expect.arrayContaining(['Rainbow Ridge','Lily Pond','Mushroom Grove','Windmill Hill']));
  expect(links).toBe(0);
});

test('resizing never ends a slow frame with a cleared WebGL buffer',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:390,height:320});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    if(!window.WebGL2RenderingContext)return;
    const proto=HTMLCanvasElement.prototype;
    const width=Object.getOwnPropertyDescriptor(proto,'width');
    const gl=WebGL2RenderingContext.prototype,draw=gl.drawElements;
    let resized=false;
    window.frameCheck={changes:0,blank:0};
    Object.defineProperty(proto,'width',{...width,set(value){
      if(this.closest('#meadow')){resized=true;frameCheck.changes++;}
      width.set.call(this,value);
    }});
    gl.drawElements=function(...args){
      if(this.canvas.closest('#meadow'))resized=false;
      return draw.apply(this,args);
    };
    const raf=requestAnimationFrame;
    let t=0;
    window.requestAnimationFrame=cb=>raf(now=>{
      resized=false;
      t=Math.max(now,t+36);
      cb(t);
      if(resized)frameCheck.blank++;
    });
  });
  await page.goto('/#meadow');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.waitForFunction(()=>document.querySelector('#meadow canvas').width<390,null,{timeout:30000});
  const counts=await page.evaluate(()=>window.frameCheck);
  expect(counts.changes).toBeGreaterThan(1);
  expect(counts.blank).toBe(0);
});

test('the hillside Toilet keeps a surprise across reloads and pays out once on a downward swipe',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/#meadow');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  const canvas=view.locator('canvas');
  const panel=view.locator('.meadowToilet');
  const title=view.locator('strong');
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  async function visit() {
    await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
    await page.keyboard.press('u');
    await expect(title).toHaveText('Toilet');
    await canvas.tap({position:{x:270,y:145}});
    await expect(panel).toBeVisible();
  }
  await visit();
  await expect(panel).toContainText('Tap Apple in the Food Cannon, then tap the red handle');
  await panel.getByRole('button',{name:'Food Cannon'}).tap();
  await expect(title).toHaveText('Food Cannon');
  await expect(view.locator('.meadowCounter')).toBeVisible();
  await view.locator('[data-treat=chilli]').tap();
  await view.locator('[data-meadow=fire]').tap();
  await view.getByRole('button',{name:'Pull tail'}).tap();
  await expect.poll(async()=>(await save())?.play.meal,{timeout:12000}).toBe('chilli');
  await view.locator('[data-toilet]').tap();
  await expect(title).toHaveText('Toilet');
  await expect(panel).toContainText('Help Furbling go');
  await canvas.tap({position:{x:270,y:195}});
  await expect(panel).toContainText('Fireball');
  expect((await save()).play).toMatchObject({flush:true,ready:0});
  await page.reload();
  await visit();
  await expect(panel).toContainText('Fireball');
  await page.mouse.move(270,162);
  await page.mouse.down();
  await page.mouse.move(270,253,{steps:4});
  await page.mouse.up();
  await expect(panel).toContainText('10 Egglets');
  await panel.locator('[data-leave]').tap();
  await canvas.tap({position:{x:270,y:145}});
  await expect(panel).toContainText('Hungry!');
  expect(await save()).toMatchObject({stars:3,play:{flush:false,meal:'',ready:0,egglets:10,found:['chilli']}});
});

async function visitCounter(page) {
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('l');
  await expect(view.locator('strong')).toHaveText('Food Cannon');
  await page.keyboard.press('l');
  await expect(view.locator('.meadowCounter')).toBeVisible();
}

const meal=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.play,worldKey);
async function serve(page,dish) {
  await page.locator('[data-treat='+dish+']').tap();
  await expect(page.locator('[data-meadow=fire]')).toBeVisible();
  await page.keyboard.press('ArrowDown');
}
async function rub(page,x,y,to,back=false) {
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(to,y,{steps:3});
  if(back)await page.mouse.move(x,y,{steps:3});
  await page.mouse.up();
}

test('tongue, frost, steam and head gestures clear real patches and resume an unfinished snack',async({page})=>{
  test.setTimeout(120000);
  await page.goto('/#meadow');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  await visitCounter(page);
  const counter=page.locator('.meadowCounter');
  const again=counter.locator('[data-again]');
  async function wipe(){
    await expect(counter.locator('.smear canvas')).toBeVisible();
    for(const y of [155,221,260]){
      if(!await counter.locator('.smear canvas').count())break;
      await rub(page,122,y,414);
    }
    await expect(counter.locator('.smear canvas')).toHaveCount(0);
  }
  await expect(counter.locator('[data-treat]')).toHaveCount(8);
  await serve(page,'melon');
  await expect(counter).toContainText('Press the tongue');
  await page.touchscreen.tap(270,199);
  await expect(counter.locator('.smear canvas')).toBeVisible();
  await page.touchscreen.tap(270,199);
  expect(await meal(page)).toMatchObject({pending:'melon',step:1,meal:''});
  await page.reload();
  await visitCounter(page);
  await wipe();
  expect(await meal(page)).toMatchObject({pending:'',meal:'melon'});
  await again.tap();
  await serve(page,'iceCream');
  await wipe();
  await expect(counter).toContainText('Pat the head');
  expect(await meal(page)).toMatchObject({pending:'iceCream',step:1,meal:'melon'});
  await page.touchscreen.tap(270,134);
  expect(await meal(page)).toMatchObject({pending:'',meal:'iceCream'});
  await again.tap();
  await serve(page,'soup');
  await wipe();
  expect(await meal(page)).toMatchObject({pending:'',meal:'soup'});
  await expect(page.locator('#meadow output')).toHaveText('4');
});

test('shake, tickle, change food and switching Furblings respect the shared Care save',async({page})=>{
  test.setTimeout(90000);
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({stars:3,pets:[{},{}]})),worldKey);
  await page.goto('/#meadow');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  await visitCounter(page);
  const counter=page.locator('.meadowCounter');
  const again=counter.locator('[data-again]');
  await serve(page,'fizz');
  await expect(counter).toContainText('Shake side to side');
  await rub(page,230,188,306,true);
  await expect(counter).toContainText('Buuurp!');
  await again.tap();
  await serve(page,'juice');
  await expect(counter).toContainText('Tickle');
  await rub(page,256,241,298);
  await expect(counter).toContainText('Splooosh!');
  await again.tap();
  await serve(page,'beans');
  await expect(counter).toContainText('Pull the tail!');
  await again.tap();
  expect(await meal(page)).toMatchObject({pending:'',meal:'juice'});
  await serve(page,'melon');
  await expect(counter).toContainText('Press the tongue');
  // The controls return before the camera has finished leaving the counter.
  // Switch to Mochi and travel back within one frame.
  await page.evaluate(()=>{
    for (const key of ['Escape','n','l']) window.dispatchEvent(new KeyboardEvent('keydown',{key}));
  });
  await expect(page.locator('.meadowPick')).toHaveText('Mochi');
  await expect(page.locator('#meadow strong')).toHaveText('Food Cannon');
  await page.keyboard.press('l');
  await expect(counter).toBeVisible();
  await expect(counter).toContainText('Press the tongue');
  expect(await meal(page)).toMatchObject({pending:'melon',step:0,meal:'juice'});
  await again.tap();
  await serve(page,'beans');
  await counter.getByRole('button',{name:'Pull tail'}).tap();
  await expect(counter).toContainText('Poooot!');
  expect(await meal(page)).toMatchObject({pending:'',meal:'beans'});
  await expect(page.locator('#meadow output')).toHaveText('7');
});

test('Cloud Hoppers stays tappable before reading What’s new',async({page})=>{
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const news=view.getByRole('button',{name:'What’s new'});
  const sign=view.getByRole('button',{name:/Cloud Hoppers/});
  const cottage=view.locator('.bedroom');
  // The cottage must remain tappable on both landscape phone sizes.
  for (const [width,height] of [[540,390],[480,320]]) {
    await page.setViewportSize({width,height});
    await expect(news).toBeInViewport({ratio:1});
    await sign.tap();
    await expect(cottage).toHaveAccessibleName(/Cloud Hoppers/);
    await page.keyboard.press('Escape');
    await expect(cottage).toBeHidden();
  }
  await news.tap();
  await expect(page.getByRole('dialog',{name:'What’s new'})).toBeVisible();
});

test('cottage signs return after the Egg Machine and stay tappable below the controls',async({page})=>{
  await page.setViewportSize({width:1024,height:520});
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow'),dialog=page.locator('.cottageDialog');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const sign=view.locator('[data-cottage="5"]');
  await page.keyboard.press('e');
  await expect(sign).toBeVisible();
  await page.keyboard.press('e');
  await expect(view.locator('.hatchery')).toBeVisible();
  await expect(sign).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(view.locator('.hatchery')).toBeHidden();
  // Reduced motion can stop rendering here, before another input arrives.
  await expect(sign).toBeVisible();
  await sign.tap();
  await view.locator('[data-family]').tap();
  await dialog.locator('[data-walk]').tap();
  await expect(dialog).toBeHidden();
  await sign.tap();
  await view.locator('[data-family]').tap();
  await expect(dialog).toHaveAccessibleName(/Fire Fuzzies/);
});

test('phone cottage signs, visits and a seventh player stay in sync with an existing save',async({page})=>{
  test.setTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#home');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    stars:24,play:{eggs:[2,0,0]},pets:[{},{kind:9,name:'Nimbus'},{kind:1},{kind:2},{kind:3},{kind:4},{kind:6,away:true,clean:20}]
  })),worldKey);
  await page.reload();
  await page.goto('/#world');
  const meadow=page.locator('#meadow');
  const sign=meadow.locator('[data-cottage="0"]');
  const clouds=meadow.locator('[data-cottage="1"]');
  const dialog=page.locator('.cottageDialog');
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  await expect(meadow).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(sign).toHaveAccessibleName(/Little Sprouts.*1 at home/);
  await expect(clouds).toContainText('0 at home');
  // A keyboard press does not wait for visibility. After a visit, wait for
  // the next trail frame to project the sign before trying to focus it.
  async function enterFamily(){
    await expect(sign).toBeInViewport({ratio:1,timeout:15000});
    await sign.press('Enter');
    const family=meadow.locator('[data-family]');
    await expect(family).toBeVisible();
    await family.press('Enter');
    await expect(dialog).toBeVisible();
  }
  await enterFamily();
  await expect(dialog).toHaveAccessibleName(/Little Sprouts.*1\/3/);
  await expect(dialog.locator('.missing')).toHaveCount(2);
  await dialog.locator('[data-walk]').press('Enter');
  await expect(dialog).toBeHidden();
  expect((await saved()).pets[6].away).toBe(true);
  await sign.tap();
  await meadow.locator('[data-family]').tap();
  await dialog.getByRole('button',{name:'Call out · Pebble'}).tap();
  await expect(meadow.locator('[role=status]')).toContainText('Nimbus went home to rest');
  await expect(sign).toContainText('0 at home');
  await expect(clouds).toContainText('1 at home');
  await enterFamily();
  await dialog.locator('[data-friend="6"]').press('Enter');
  await expect(dialog.locator('input')).toBeFocused();
  await dialog.locator('input').fill('Pebbles');
  await dialog.locator('input').press('Enter');
  await expect(meadow.locator('.meadowPick')).toHaveText('Pebbles');
  await expect(meadow.getByRole('img',{name:/Pebbles/})).toHaveText('🫧');
  await page.reload();
  await expect(meadow).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(sign).toContainText('0 at home');
  await expect(clouds).toContainText('1 at home');
  await expect(meadow.locator('.meadowPick')).toHaveText('Pebbles');
  // The 3D door itself opens the same controls as the keyboard sign.
  await meadow.locator('canvas').tap({position:{x:226,y:254}});
  await expect(meadow.locator('[data-bed]')).toHaveCount(1);
  await meadow.locator('[data-family]').tap();
  await dialog.getByRole('button',{name:'Send home · Pebbles'}).tap();
  await expect(sign).toContainText('1 at home');
  await expect(meadow.getByRole('img',{name:/Pebbles/})).toHaveCount(0);
  await expect(meadow.locator('.meadowPick')).toHaveText('Pip');
  await shortcut(page,'cottages',true);
  await dialog.locator('[data-house="5"]').press('Enter');
  await expect(dialog.locator('.missing b')).toHaveText(['Silver egg','Gold egg','Diamond egg']);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect((await saved()).pets.filter(p=>!p.away)).toHaveLength(5);
  expect(errors).toEqual([]);
});

test('Screen and With Furby tips follow all eleven stops without blocking the trail',async({page})=>{
  test.setTimeout(80000);
  await page.goto('/#world');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow'),hints=view.locator('.trailActions');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('ArrowLeft');
  await expect(view.locator('strong')).toHaveText('Library');
  await page.keyboard.press('ArrowLeft');
  await expect(view.locator('strong')).toHaveText('Movie Theatre');
  await page.keyboard.press('ArrowLeft');
  for(const [i,part] of ['sails','TV','Library','apple','mushroom','water','toilet','cannon','Egg Machine','shower','rainbow'].entries()){
    if(i)await page.keyboard.press('ArrowRight');
    await expect(hints.locator('.screenHint')).toContainText(part);
    await expect(hints.locator('.toyHint b')).toHaveText('With Furby');
    await expect(hints).toBeInViewport({ratio:1});
    await expect(hints).toHaveCSS('pointer-events','none');
  }
  await page.keyboard.press('u');
  await expect(view.locator('strong')).toHaveText('Toilet');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.keyboard.press('u');
  await expect(hints).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(hints).toBeVisible();
});

test('Cleaning Station applies overnight cleanliness loss on entry without opening a friend card',async({page})=>{
  test.setTimeout(60000);
  const start=new Date('2026-12-13T20:00:00Z');
  await page.clock.setFixedTime(start);
  await page.goto('/#world');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.clock.setFixedTime(new Date(start.getTime()+12*3600000));
  await page.keyboard.press('w');
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
  await page.keyboard.press('w');
  const meter=view.getByRole('meter',{name:'Cleanliness'});
  await expect(meter).toHaveJSProperty('value',47);
  await view.locator('.meadowBath [data-buttons]').tap();
  await view.locator('.meadowBath [data-drop=mild]').tap();
  await expect(meter).toHaveJSProperty('value',47);
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).pets[0].clean,worldKey)).toBe(47);
});

test('Cleaning Station follows each friend across Backpack shortcuts and reloads',async({page})=>{
  test.setTimeout(120000);
  await page.goto('/#home');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({stars:3,pets:[{clean:12},{}]})),worldKey);
  await page.reload();
  await page.goto('/#world');
  const view=page.locator('#meadow'),room=view.locator('.meadowBath');
  const title=view.locator('strong');
  const tap=s=>room.locator(s).tap();
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('l');
  await expect(title).toHaveText('Food Cannon');
  await shortcut(page,'right');
  await expect(title).toHaveText('Egg Machine');
  await shortcut(page,'right');
  await expect(title).toHaveText('Cleaning Station');
  await view.locator('canvas').tap({position:{x:270,y:169}});
  const meter=room.getByRole('meter',{name:'Cleanliness'});
  await expect(meter).toHaveJSProperty('value',12);
  await expect(room).toContainText('Keep the real Furby dry');
  await tap('[data-buttons]');
  await tap('[data-drop=cold]');
  await expect(room).toContainText('warmer');
  await tap('[data-drop=hot]');
  await expect(room).toContainText('cooler');
  await tap('[data-drop=mild]');
  await tap('[data-bath=shampoo]');
  await tap('[data-switch]');
  await expect(room).toContainText('Mochi');
  await expect(meter).toHaveJSProperty('value',50);
  await tap('[data-drop=warm]');
  await tap('[data-switch]');
  const balance=(await save()).play.egglets;
  expect((await save()).pets.map(p=>p.bath)).toEqual(['brush','shampoo']);
  await expect(room).toContainText('Pip');
  await expect(room).toHaveAttribute('data-phase','brush');
  await tap('[data-leave]');
  await expect(title).toHaveText('Cleaning Station');
  await page.locator('#worldMenuButton').tap();
  await page.locator('[data-destination=bath]').tap();
  await expect(room).toHaveAttribute('data-phase','brush');
  await tap('[data-buttons]');
  await tap('[data-bath=brush]');
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#world');
  await page.reload();
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('w');
  await expect(title).toHaveText('Cleaning Station');
  await page.keyboard.press('w');
  await expect(room).toHaveAttribute('data-phase','dry');
  await tap('[data-buttons]');
  await tap('[data-repeat]');
  await tap('[data-bath=dry]');
  await expect(room).toContainText('Pip is squeaky clean! +1');
  expect((await save()).play.egglets).toBe(balance+7); // Bath, daily task and a fulfilled wish.
  await expect(meter).toHaveJSProperty('value',95);
  expect(await save()).toMatchObject({stars:4,today:['clean'],pets:[{bath:'',clean:95,hugs:1},{bath:'shampoo',clean:50}]});
  await page.keyboard.press('Escape');
  await expect(room).toBeHidden();
  await expect(title).toHaveText('Cleaning Station');
  await page.keyboard.press('ArrowRight');
  await expect(title).toHaveText('Rainbow Ridge');
  await page.reload();
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await shortcut(page,'cottages');
  await expect(page.locator('[data-friend="0"] .mud')).toHaveCount(0);
  await expect(page.locator('[data-friend="1"] .mud')).toBeVisible();
});

test('Movie Theatre opens when chosen as the friend leaves the shower',async({page})=>{
  test.setTimeout(60000);
  await page.goto('/#world');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.keyboard.press('w');
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
  await page.keyboard.press('w');
  await expect(view.locator('.meadowBath [data-buttons]')).toBeVisible();
  const motion=await page.evaluateHandle(()=>matchMedia('(prefers-reduced-motion: reduce)'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(query=>!query.matches,motion);
  // Start the next journey before even one frame of the exit walk has run.
  await view.evaluate(root=>{
    root.querySelector('.meadowBath [data-leave]').click();
    root.querySelector('[data-meadow=movies]').click();
  });
  await expect(page.locator('#cinema .bill')).toBeVisible({timeout:30000});
});

test('wash with the dial, lather, brush and dryer without opening Buttons',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/#world');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow'),room=view.locator('.meadowBath');
  const canvas=view.locator('canvas'),clean=room.getByRole('meter',{name:'Cleanliness'});
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('w');
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
  await page.keyboard.press('w');
  await expect(clean).toHaveJSProperty('value',50);
  await expect(room.locator('[data-switch]')).toBeDisabled();
  await expect(room.locator('[data-switch]')).toHaveAccessibleName('Pip');
  await expect(room.locator('.careOptions')).toBeHidden();
  const drag=async(x,y,endX,endY,back=false)=>{
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(endX,endY,{steps:3});
    if(back)await page.mouse.move(x,y,{steps:3});
    await page.mouse.up();
  };
  await drag(155,195,105,195);
  await expect(room).toContainText('warmer');
  await drag(155,195,202,195);
  await expect(room).toHaveAttribute('data-phase','shampoo');
  await drag(250,110,295,112);
  await expect(room).toHaveAttribute('data-phase','brush');
  // Missing the brush, a single stroke and cancelled scrubs do not count.
  await drag(81,168,35,168,true);
  await drag(346,184,298,184);
  await page.mouse.move(346,184);
  await page.mouse.down();
  await page.mouse.move(295,184);
  await page.mouse.move(346,184);
  await canvas.dispatchEvent('pointercancel',{pointerId:1});
  await page.mouse.up();
  await expect(room).toHaveAttribute('data-phase','brush');
  await drag(346,184,298,184,true);
  await expect(room).toContainText('hairdryer');
  await expect(clean).toHaveJSProperty('value',50);
  await drag(380,193,350,143);
  await expect(room).toContainText('squeaky clean');
  await expect(clean).toHaveJSProperty('value',95);
  await expect(view.locator('output')).toHaveText('1');
  await page.keyboard.press('Escape');
  await page.keyboard.press('f');
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
});

test('Backpack shows six supplies and takes an empty bag to the right bottle',async({page})=>{
  test.setTimeout(70000);
  await emptyBag(page);
  await page.setViewportSize({width:320,height:568});
  await page.clock.install();
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow'),menu=page.locator('#worldMenu');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('a');
  await expect(view.locator('[role=status]')).toContainText('Out of fruit');
  await page.locator('#worldMenuButton').tap();
  await expect(menu.getByRole('heading',{name:'Inventory'})).toBeVisible();
  for(const name of ['Fruit','Juice','Soap','Shampoo','Medicine','Balm']){
    await expect(menu.getByRole('button',{name:new RegExp(name+' ×0')})).toBeInViewport({ratio:1});
  }
  await expect(menu.locator('[data-supply] svg.supply')).toHaveCount(6);
  for (const picture of await menu.locator('[data-supply] svg.supply').all()) {
    await expect(picture).toBeInViewport({ratio:1});
  }
  await menu.locator('[data-supply=juice]').tap();
  await expect(menu.locator('.supplyFriend svg')).toBeVisible();
  await expect(menu.locator('.supplyFriend')).toContainText('Pip likes juice');
  await expect(menu.locator('[data-use=juice]')).toBeDisabled();
  await menu.locator('[data-restock=juice]').tap();
  const sign=view.locator('.trailSign');
  await expect(sign).toContainText('Get juice');
  await sign.tap();
  await page.clock.fastForward(11000);
  await expect(sign).toContainText('Collect gifts');
  await sign.tap();
  await page.locator('#worldMenuButton').tap();
  await expect(menu.locator('[data-supply=juice] b')).toHaveText('5');
  await expect(menu.locator('[data-supply=fruit] b')).toHaveText('0');
});

test('Feed apple spends orchard fruit and the empty bag survives a reload',async({page})=>{
  await page.addInitScript(key=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({village:{bag:{fruit:2}}}));
  },worldKey);
  test.setTimeout(80000);
  await page.clock.install();
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow'),card=view.locator('.friendPanel');
  const feed=card.getByRole('button',{name:/Feed apple/});
  const ready=()=>expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await ready();
  await page.keyboard.press('i');
  await expect(feed).toContainText('2 fruit left');
  await feed.tap();
  await expect(feed).toContainText('1 fruit left');
  await expect(card.getByRole('meter',{name:'Fullness'})).toHaveJSProperty('value',90);
  await feed.tap();
  await expect(feed).toBeDisabled();
  await expect(feed).toContainText('0 fruit left');
  await page.keyboard.press('Escape');
  await expect(view.locator('.trailGuide')).toContainText('Tap the basket');
  await page.reload();
  await ready();
  await page.keyboard.press('i');
  await expect(feed).toContainText('0 fruit left');
  await expect(feed).toBeDisabled();
  await expect(card).toContainText('basket in Apple Orchard');
  await page.keyboard.press('Escape');
  await view.locator('.trailPointer').tap();
  await page.clock.fastForward(11000);
  await view.locator('.trailSign').filter({hasText:'Collect gifts'}).tap();
  await page.keyboard.press('i');
  await expect(feed).toContainText('6 fruit left');
});

test('tap a trail friend to inspect and care for just that friend, including on a small phone',async({page})=>{
  test.setTimeout(80000);
  await page.goto('/#home');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({stars:3,village:{bag:{fruit:1}},pets:[
    {food:17,joy:19,clean:31,energy:36},{name:'Peach',food:23,joy:14,clean:55,energy:29}
  ]})),worldKey);
  await page.reload();
  await page.goto('/#world');
  const view=page.locator('#meadow'),card=view.locator('.friendPanel');
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const tap=x=>view.locator('canvas').tap({position:{x,y:270}});
  const meter=(name,value)=>expect(card.getByRole('meter',{name})).toHaveJSProperty('value',value);
  await tap(270);
  await expect(card.getByRole('heading')).toHaveText('Pip');
  await expect(card.locator('.friendType')).toHaveText('Bookworm');
  await expect(card.locator('.friendWords')).toContainText('please!');
  await meter('Fullness',17);
  await meter('Happiness',19);
  await meter('Cleanliness',31);
  await meter('Energy',36);
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await tap(200);
  await expect(card.getByRole('heading')).toHaveText('Peach');
  await meter('Cleanliness',55);
  await page.setViewportSize({width:320,height:568});
  const pet=card.getByRole('button',{name:'Pet Peach'});
  await expect(pet).toBeInViewport();
  await expect(card.getByRole('button',{name:'Cuddle'})).toBeInViewport();
  await card.getByRole('button',{name:'Tickle'}).tap();
  await meter('Happiness',44);
  await card.getByRole('button',{name:/Feed cake/}).tap();
  await meter('Fullness',58);
  await card.getByRole('button',{name:/Nap/}).tap();
  await meter('Energy',74);
  await expect(view.locator('output')).toHaveText('4');
  await card.locator('[data-return]').tap();
  await expect(card).toBeHidden();
  const s=await save();
  expect(s.active).toBe(1);
  expect(s.village.bag.fruit).toBe(0);
  expect(s.pets).toMatchObject([{hugs:0,joy:19,food:17},{hugs:4,food:58,energy:74}]);
  await page.keyboard.press('i');
  // Renaming Mochi to Peach doesn't change the outfit or greeting.
  await expect(card.locator('.friendType')).toHaveText('Dreamer');
  await expect(card.locator('.friendWords')).toHaveText('Five more minutes…');
  await meter('Energy',74);
  await card.getByRole('heading').tap();
  await expect(card).toBeVisible();
  // The scenery just below the feet is inside the square camera frame.
  const box=await pet.boundingBox();
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height-4);
  await expect(card).toBeHidden();
  await expect(view.locator('canvas')).toBeFocused();
  expect(await save()).toEqual(s);
  await page.keyboard.press('i');
  await expect(card).toBeVisible();
  await page.touchscreen.tap(box.x+box.width*.85,box.y+box.height*.6);
  await expect(card).toBeHidden();
  expect(await save()).toEqual(s);
  await page.keyboard.press('n');
  await page.keyboard.press('i');
  await expect(card.getByRole('heading')).toHaveText('Pip');
  await meter('Happiness',19);
  await card.getByRole('button',{name:'Cuddle'}).tap();
  await expect(card).toContainText('Big hugs!');
  await card.locator('.friendTarget').click();
  await expect(card).toContainText('Hello, friend!');
  await page.mouse.click(12,155);
  await expect(card).toBeHidden();
  expect((await save()).pets).toMatchObject([{hugs:2,joy:79},s.pets[1]]);
});

async function eggMachine(page,seed) {
  if(seed) {
    await page.goto('/#home');
    await page.evaluate(([key,state])=>localStorage.setItem(key,JSON.stringify(state)),[worldKey,seed]);
    await page.reload();
    await page.goto('/#world');
  }
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('e');
  await expect(view.locator('strong')).toHaveText('Egg Machine');
  await view.locator('canvas').tap({position:{x:270,y:175}});
  const panel=view.locator('.hatchery');
  await expect(panel).toBeVisible();
  return panel;
}

test('the Egg Machine has a visible exit and accepts scenery taps with no Egglets',async({page})=>{
  test.setTimeout(60000);
  await page.goto('/#world');
  const machine=await eggMachine(page);
  const view=page.locator('#meadow'),canvas=view.locator(':scope > canvas');
  await expect(machine).toContainText('0 Egglets');
  await canvas.tap({position:{x:24,y:144}});
  await expect(machine).toBeHidden();
  await expect(canvas).toBeFocused();
  await page.setViewportSize({width:1024,height:768});
  const balance=view.locator('[data-meadow=machine]');
  await balance.click();
  const back=machine.getByRole('button',{name:'World',exact:true});
  await expect(back).toBeInViewport({ratio:1});
  await expect(view.locator('.meadowBar')).toBeHidden();
  await back.click();
  await balance.click();
  await machine.locator('.eggBalance').click();
  await expect(machine).toBeVisible();
  await canvas.click({position:{x:40,y:240}});
  await expect(machine).toBeHidden();
  await expect(balance).toHaveText('0 Egglets');
});

test('tap the scenery to leave other World destinations',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:1024,height:768});
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')));
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  for(const [key,selector] of [['u','.meadowToilet'],['l','.meadowCounter'],['w','.meadowBath'],
    ['movies','#cinema'],['library','#dictionary']]){
    if(key.length===1){
      await page.keyboard.press(key);
      await page.keyboard.press(key);
    } else await shortcut(page,key);
    const room=page.locator(selector);
    await expect(room).toBeVisible();
    await page.touchscreen.tap(32,240);
    await expect(room).toBeHidden();
    await expect(view.locator('.meadowBar')).toBeVisible();
    await expect(view.locator(':scope > canvas')).toBeFocused();
  }
});

test('earn and hatch a first egg without leaving the same 3D World',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow'),machine=view.locator('.hatchery');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const canvas=await view.locator(':scope > canvas').elementHandle();
  const picker=view.locator('.meadowPick');
  await expect(picker).toHaveText('Pip');
  await expect(picker).toBeDisabled();
  await shortcut(page,'machine');
  await expect(machine).toContainText('0 Egglets');
  await machine.getByRole('button',{name:'World',exact:true}).tap();
  await expect(machine).toBeHidden();
  await expect(view.locator('strong')).toHaveText('Egg Machine');
  expect(await canvas.evaluate(node=>node.isConnected)).toBe(true);
  await expect(page).toHaveURL(/#world$/);
  await shortcut(page,'machine');
  await machine.getByRole('button',{name:'Food Cannon'}).tap();
  await expect(view.locator('.meadowPick')).toHaveText('Pip');
  await serve(page,'chilli');
  await view.getByRole('button',{name:'Pull tail'}).tap();
  await expect(view.locator('.meadowCounter')).toContainText('+6 Egglets · 6 total');
  await view.locator('[data-toilet]').tap();
  await view.getByRole('button',{name:'Help Furbling go'}).tap();
  await view.getByRole('button',{name:'Flush'}).tap();
  await expect(view.locator('.meadowToilet')).toContainText('+4 Egglets');
  await view.locator('.meadowToilet').getByRole('button',{name:'Egg Machine'}).tap();
  await expect(machine).toContainText('10 Egglets');
  await machine.locator('[data-spin]').tap();
  await machine.getByRole('button',{name:/Lay egg/}).tap();
  for(let tap=0;tap<3;tap++)await machine.locator('[data-shell]').tap();
  await expect(machine).toContainText('Welcome, Pebble!');
  // Inspect before the renderer has had a frame to close the Egg Machine.
  await machine.getByRole('button',{name:'Play together'}).evaluate(button=>{
    button.click();
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'i'}));
  });
  await expect(view.locator('.friendPanel h2')).toHaveText('Pebble');
  await expect(view.locator('.friendPanel').getByRole('meter',{name:'Cleanliness'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(picker).toHaveText('Pebble');
  await expect(picker).toBeEnabled();
  await shortcut(page,'next');
  await expect(picker).toHaveText('Pip');
  await page.keyboard.press('n');
  await expect(picker).toHaveText('Pebble');
  await expect(view.locator('[data-meadow=machine]')).toHaveText('0 Egglets');
  expect(await canvas.evaluate(node=>node.isConnected)).toBe(true);
  await expect(page).toHaveURL(/#world$/);
  expect(await meal(page)).toMatchObject({egglets:0,ready:0,eggs:[1,0,0]});
});

// Aim at the cap or one grip height above it, below the soap flowers.
for(const [aim,x,y] of [['the pointer',457,293],['Pip’s feet',459,221]]) {
  test(`dropping with ${aim} on the orchard mushroom starts the ride to Lily Pond`,async({page})=>{
    test.setTimeout(75000);
    await page.goto('/#world');
    test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
    const view=page.locator('#meadow');
    await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
    // Pip starts in front of the spring, outside its collision radius.
    await page.mouse.move(270,270);
    await page.mouse.down();
    await page.mouse.move(x,y);
    await page.mouse.up();
    await expect(view.locator('[role=status]')).toHaveText('Wheee!');
    await expect(view.locator('[data-meadow=machine]')).toHaveText('5 Egglets',{timeout:40000});
    await expect(view.locator('strong')).toHaveText('Lily Pond');
  });
}

test('a mushroom ride pays on landing and repeats after the daily wash',async({page})=>{
  test.setTimeout(100000);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow'),balance=view.locator('[data-meadow=machine]');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.setViewportSize({width:320,height:568});
  await expect(balance).toBeInViewport({ratio:1});
  await balance.tap();
  await view.getByRole('button',{name:'Bounce +2',exact:true}).tap();
  await expect(balance).toHaveText('5 Egglets',{timeout:40000});
  await page.keyboard.press('b');
  await expect(balance).toHaveText('7 Egglets',{timeout:30000});
  await shortcut(page,'machine');
  await expect(view.locator('.hatchery')).toContainText('7 Egglets');
  expect((await meal(page)).egglets).toBe(7);
});

test('the E shortcut preserves six naps and leaves the last star egg crack waiting',async({page})=>{
  const now=Date.now();
  await page.clock.setFixedTime(now);
  const pets=[0,1,2,3,4,6].map(kind=>({kind,energy:12,sleep:{until:now+40000}}));
  await page.addInitScript(([key,pets])=>localStorage.setItem(key,JSON.stringify({
    stars:35,pets,play:{eggs:[1,0,0],starCracks:2}
  })),[worldKey,pets]);
  await enterWorld(page);
  await page.keyboard.press('e');
  await expect(page.locator('.meadowRoute strong')).toHaveText('Egg Machine');
  await page.keyboard.press('e');
  const panel=page.locator('.hatchery');
  await panel.getByRole('button',{name:'Continue star egg'}).press('Enter');
  await panel.getByRole('button',{name:'Crack shell'}).press('Enter');
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  expect(saved.pets).toMatchObject(pets);
  expect(saved.play.starCracks).toBe(2);
  await expect(panel).toContainText('All six are sleeping');
});

test('consecutive hatches leave each returning visitor in a separate spot with reduced motion',async({page})=>{
  test.setTimeout(60000);
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({play:{ready:3}})),worldKey);
  await enterWorld(page);
  const panel=page.locator('.hatchery');
  for(let egg=0;egg<3;egg++){
    await page.locator('[data-meadow=machine]').tap();
    await panel.locator('[data-nest]').tap();
    for(let i=0;i<3;i++)await panel.locator('[data-shell]').tap();
    await panel.getByRole('button',{name:'Play together'}).tap();
  }
  const houses=page.locator('[data-need=home]:visible');
  await expect(houses).toHaveCount(3);
  // Bubbles spread apart even when two Furblings overlap. Their tails
  // still point at the actual positions above the antennas.
  const anchors=await houses.evaluateAll(buttons=>buttons.map(button=>{
    const box=button.getBoundingClientRect();
    return box.x+box.width/2+parseFloat(button.style.getPropertyValue('--tail'));
  }).sort((a,b)=>a-b));
  for(let i=1;i<anchors.length;i++)expect(anchors[i]-anchors[i-1]).toBeGreaterThan(30);
});

test('short screens keep World and all three star egg actions clear of the instructions',async({page})=>{
  const panel=await eggMachine(page,{stars:3});
  await page.evaluate(()=>document.fonts.ready);
  const exit=panel.locator('[data-exit-eggs]');
  const actions=panel.locator('.eggChoices button:visible');
  await expect(actions).toHaveText(['Bounce +2','Food Cannon','Lay star egg']);
  for(const [width,height] of [[430,458],[375,445],[460,350],[568,320],[320,480],[320,568]]){
    await page.setViewportSize({width,height});
    const tips=panel.locator('.eggChoices p');
    await expect(tips).toBeInViewport({ratio:1});
    const box=await tips.boundingBox();
    for(const button of [exit,...await actions.all()]){
      await expect(button).toBeInViewport({ratio:1});
      const b=await button.boundingBox();
      expect(box.y>=b.y+b.height || b.y>=box.y+box.height ||
        box.x>=b.x+b.width || b.x>=box.x+box.width).toBe(true);
    }
  }
  await page.setViewportSize({width:430,height:458});
  await exit.tap();
  await expect(panel).toBeHidden();
});

test('Bounce +2 remains available with a star egg and an empty nest queue',async({page})=>{
  test.setTimeout(75000);
  const panel=await eggMachine(page,{stars:3,play:{egglets:8,starCracks:1}});
  await page.setViewportSize({width:320,height:568});
  const bounce=panel.getByRole('button',{name:'Bounce +2'});
  await expect(bounce).toBeInViewport({ratio:1});
  await expect(panel.getByRole('button',{name:'Continue star egg'})).toBeInViewport({ratio:1});
  await bounce.tap();
  await expect.poll(async()=>(await meal(page)).egglets,{timeout:40000}).toBeGreaterThanOrEqual(10);
  await shortcut(page,'machine');
  await expect(panel).toContainText('Free star egg · 1/3');
  await expect(panel.getByRole('button',{name:'Turn crank'})).toBeEnabled();
  await expect(bounce).toBeHidden();
  expect(await meal(page)).toMatchObject({ready:0,starCracks:1,eggs:[0,0,0]});
});

test('a circular turn pays once, a cancelled turn costs nothing and the Backpack can resume the shell',async({page})=>{
  test.setTimeout(90000);
  const panel=await eggMachine(page,{play:{egglets:23}});
  const wheel=panel.locator('[data-wheel]');
  await expect(wheel).toBeVisible();
  const box=await wheel.boundingBox();
  const point=i=>page.mouse.move(box.x+box.width*(.5+.3*Math.cos(i*Math.PI/6)),box.y+box.height*(.5+.3*Math.sin(i*Math.PI/6)));
  await point(0);
  await page.mouse.down();
  for(let i=1;i<=7;i++)await point(i);
  await page.mouse.up();
  expect((await meal(page)).egglets).toBe(23);
  await point(0);
  await page.mouse.down();
  for(let i=1;i<=12;i++)await point(i);
  await page.mouse.up();
  await expect(panel).toContainText('Egg ready!');
  await expect(panel).toContainText('13 Egglets');
  await panel.locator('[data-spin]').evaluate(button=>button.click());
  expect(await meal(page)).toMatchObject({egglets:13,ready:1,cracks:-1});
  await panel.locator('[data-basket]').tap();
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('1/3');
  await page.reload();
  await eggMachine(page);
  await panel.locator('[data-spin]').tap();
  await expect(panel).toContainText('Finish your cracked shell');
  await panel.locator('[data-nest]').tap();
  await panel.locator('[data-shell]').tap();
  await page.keyboard.press('Escape');
  await page.locator('#worldMenuButton').tap();
  await page.locator('[data-destination=machine]').tap();
  await expect(panel).toContainText('2/3');
  await panel.locator('[data-nest]').tap();
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('Welcome, Pebble!');
  expect(await meal(page)).toMatchObject({egglets:3,ready:1,cracks:-1,eggs:[1,0,0]});
});

test('the floating Egg Machine sign follows the crank, waiting shell and free star egg',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({stars:2,play:{egglets:10}})),worldKey);
  await enterWorld(page);
  const view=page.locator('#meadow'),button=view.locator('[data-meadow=machine]');
  await expect(button).toHaveAttribute('data-ready-sign','Turn crank');
  // The floating label itself is a shortcut, including on a narrow phone.
  const box=await button.boundingBox();
  await page.touchscreen.tap(box.x-35,box.y+box.height/2);
  const panel=view.locator('.hatchery');
  await panel.locator('[data-spin]').tap();
  await expect(panel).toContainText('Egg ready!');
  await panel.locator('[data-exit-eggs]').tap();
  await expect(button).toHaveText('0 Egglets');
  await expect(button).toHaveAttribute('data-ready-sign','Egg ready!');
  await button.tap();
  await panel.locator('[data-nest]').tap();
  for(let i=0;i<3;i++)await panel.locator('[data-shell]').tap();
  await panel.getByRole('button',{name:'Play together'}).tap();
  await expect(button).toHaveAttribute('data-ready-sign','Star egg!');
  await button.tap();
  await panel.getByRole('button',{name:'Lay star egg'}).tap();
  for(let i=0;i<3;i++)await panel.locator('[data-shell]').tap();
  await panel.getByRole('button',{name:'Play together'}).tap();
  await expect(button).not.toHaveAttribute('data-ready-sign');
});

test('starting a cottage upgrade clears the supply sign and shows building progress',async({page})=>{
  await page.setViewportSize({width:680,height:460});
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({
    stars:3,pets:[{},{kind:1,buildUntil:0}],village:{bag:{}}
  })),worldKey);
  await enterWorld(page);
  await page.keyboard.press('k');
  const sign=page.locator('.trailSign');
  await expect(sign).toContainText('Repair Fishing');
  await sign.tap();
  await expect(sign).toHaveAccessibleName('Pick fruit');
  await page.getByRole('button',{name:'Upgrade cottage for Mochi'}).tap();
  await page.getByRole('button',{name:'Start upgrade'}).tap();
  const cottage=page.locator('[data-cottage="6"]');
  await expect(cottage).toBeInViewport();
  await expect(cottage).toContainText('Building 2');
  await cottage.tap();
  await expect(page.locator('.roomBuild')).toBeVisible();
});

test('visiting a bedroom leaves waiting siblings out of beds until Family confirms both upgrades',async({page})=>{
  const seed=restore({
    play:{eggs:[1,1,0],egglets:4},village:{bag:{fruit:3}},
    pets:[{},{kind:6,buildUntil:0},{kind:7,buildUntil:0,away:true}]
  });
  await page.addInitScript(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[worldKey,seed]);
  await enterWorld(page);
  const sign=page.locator('[data-cottage="0"]');
  await expect(sign).toContainText('0 at home');
  await sign.tap();
  const room=page.locator('.bedroom');
  await expect(room.locator('[data-bed]')).toBeDisabled();
  await expect(room.locator('[data-bedroll]')).toHaveCount(0);
  await expect(room.locator('.roomBuild')).toBeHidden();
  await room.locator('[data-family]').tap();
  const prompt=page.locator('.upgradeHint');
  await expect(prompt).toContainText('Make room for Pebble and Honey');
  await expect(prompt).toContainText('Free · 4 min');
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  const before=await save();
  expect(before.pets.slice(1).map(p=>p.buildUntil)).toEqual([0,0]);
  await prompt.getByRole('button',{name:'Start upgrade'}).tap();
  await expect(sign).toContainText('Building 1');
  const after=await save();
  expect(after.pets[2].buildUntil-after.pets[1].buildUntil).toBe(buildTime(2));
  expect(after.play.egglets).toBe(before.play.egglets);
  expect(after.village.bag).toEqual(before.village.bag);
  expect(after.stars).toBe(before.stars);
});

test('a new egg waits for a free cottage upgrade and beds work during the build',async({page})=>{
  test.setTimeout(75000);
  const panel=await eggMachine(page,{play:{ready:1,cracks:2,eggs:[1,0,0]}});
  const now=await page.evaluate(()=>Date.now());
  const time=ms=>page.evaluate(value=>{Date.now=()=>value;},now+ms);
  await time(0);
  await panel.locator('[data-nest]').tap();
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('Welcome, Honey!');
  const deadline=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).pets.find(p=>p.kind===7).buildUntil,worldKey);
  expect(await deadline()).toBe(0);
  const duration=buildTime(2);
  await time(duration);
  await panel.getByRole('button',{name:'Play together'}).tap();
  await expect(page.locator('.meadowRoute strong')).toHaveText('Egg Machine');
  await expect(page.locator('.trailActions')).toContainText('Tap the house to make room for Honey');
  const house=page.getByRole('button',{name:'Upgrade cottage for Honey'});
  await house.tap();
  const dialog=page.locator('.cottageDialog');
  await expect(dialog).toHaveAccessibleName(/Little Sprouts/);
  await expect(dialog.locator('.upgradeHint')).toContainText('Make room for Honey');
  await expect(dialog.locator('.upgradeHint')).toContainText('Free · 3 min');
  await expect(dialog.getByRole('button',{name:'Send home · Honey'})).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(house).toBeVisible();
  expect(await deadline()).toBe(0);
  await house.tap();
  await dialog.getByRole('button',{name:'Start upgrade'}).tap();
  await expect(house).toHaveCount(0);
  const sign=page.locator('[data-cottage="0"]');
  await expect(sign).toBeInViewport();
  await expect(sign).toContainText('Building 2');
  await expect.poll(deadline).toBe(now+2*duration);
  await time(duration*1.5);
  await expect(sign).toHaveCSS('--built','50%');
  await sign.tap();
  const room=page.locator('.bedroom');
  await expect(room.locator('[data-bed]')).toHaveCount(1);
  await expect(room.locator('[data-bedroll]')).toContainText('Honey');
  await expect(room.locator('.roomBuild')).toHaveText('Level 2 · 1:30');
  await time(2*duration);
  await expect(room.locator('[data-bed]')).toHaveCount(2);
  await expect(room.locator('[data-bedroll]')).toHaveCount(0);
  await expect(room.locator('.roomBuild')).toBeHidden();
  await expect(room).toContainText('Honey’s bed is ready!');
  await page.keyboard.press('Escape');
  await expect(sign).toContainText('Level 2');
  await expect(sign).not.toHaveClass(/building/);
});

test('an existing shell hatches on the trail without funds and survives leaving the reveal',async({page})=>{
  test.setTimeout(90000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const panel=await eggMachine(page,{stars:8,play:{ready:1,cracks:2,eggs:[1,1,0],egglets:9}});
  await expect(panel.locator('[data-spin]')).toBeDisabled();
  await expect(panel).toContainText('Hatch your egg or earn more Egglets');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await panel.locator('[data-nest]').press('Enter');
  await expect(panel).toContainText('Diamond egg · 2/3');
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('Welcome, Frost! +3 ★ · Little Sprouts complete!');
  await page.reload();
  await expect(page.locator('.meadowPick')).toHaveText('Frost');
  // A reload during the reveal still offers the house, without starting work.
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.getByRole('button',{name:'Upgrade cottage for Frost'})).toBeVisible();
  await page.locator('[data-meadow=machine]').tap();
  await expect(panel.locator('[data-nest]')).toHaveText('Lay star egg');
  expect(await meal(page)).toMatchObject({egglets:9,ready:0,eggs:[1,1,1]});
  expect(errors).toEqual([]);
});

test('the machine keeps both shells when switching eggs and reloading',async({page})=>{
  test.setTimeout(90000);
  const panel=await eggMachine(page,{stars:8,play:{egglets:12,ready:1,cracks:2}});
  const star=panel.getByRole('button',{name:/Free star egg/});
  await star.tap();
  await panel.getByRole('button',{name:'Bring first egg closer'}).tap();
  await panel.locator('[data-shell]').tap();
  await page.reload();
  await eggMachine(page);
  await expect(panel).toContainText('Silver egg · 2/3');
  await star.tap();
  await expect(panel).toContainText('Free star egg · 1/3');
  await panel.getByRole('button',{name:'Switch to nest egg'}).tap();
  await expect(panel).toContainText('Silver egg · 2/3');
  await star.tap();
  await panel.getByRole('button',{name:'Continue star egg'}).tap();
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('Star egg · 2/3');
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('Welcome, Mochi! · Star Buds');
  expect(await meal(page)).toMatchObject({egglets:12,ready:1,cracks:2,eggs:[0,0,0],starCracks:-1});
  await panel.getByRole('button',{name:'Furbling name'}).tap();
  await expect(page.locator('.cottageDialog')).toHaveAccessibleName(/Star Buds.*2\/3/);
  await expect(page.locator('#nickname')).toHaveValue('Mochi');
});

test('a reunion keeps a nickname, awards one gift and brings the friend onto the trail',async({page})=>{
  test.setTimeout(90000);
  const panel=await eggMachine(page,{village:{bag:{}},play:{eggs:[6,6,6],ready:1,cracks:2},pets:[{},{kind:6,name:'Rocky',away:true,clean:20}]});
  await panel.locator('[data-nest]').tap();
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('Welcome back, Rocky!');
  await expect(panel).toContainText('Reunion gift · +2 supplies');
  await panel.locator('[data-shell]').evaluate(button=>button.click());
  await panel.getByRole('button',{name:'Play together'}).tap();
  await expect(page.locator('.meadowPick')).toHaveText('Rocky');
  await expect(page.getByRole('img',{name:/Rocky/})).toHaveText('🫧');
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  expect(saved.village.bag.fruit).toBe(2);
  expect(saved.pets).toHaveLength(19);
  expect(saved.pets[saved.active]).toMatchObject({kind:6,name:'Rocky',away:false});
});

test('star eggs, the Egg Machine and Furbling name stay in the same World',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#home');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    stars:35,pets:[{},{},{},{},{}],play:{ready:1,cracks:2}
  })),worldKey);
  await page.reload();
  await page.goto('/#world');
  const meadow=page.locator('#meadow'),dialog=page.locator('.cottageDialog');
  await expect(meadow).toHaveAttribute('data-ready','true',{timeout:25000});
  const canvas=await meadow.locator('canvas').elementHandle();
  await shortcut(page,'cottages',true);
  await dialog.locator('[data-stars]').press('Enter');
  await dialog.locator('[data-machine=star]').press('Enter');
  const panel=meadow.locator('.hatchery');
  await expect(panel).toContainText('Free star egg!');
  await expect(panel.locator('[data-swap-egg]')).toHaveText('Switch to nest egg');
  await panel.getByRole('button',{name:'Lay star egg'}).press('Enter');
  for(let tap=0;tap<3;tap++)await panel.getByRole('button',{name:'Crack shell'}).press('Enter');
  await expect(panel).toContainText('Welcome, Pepper! · Sunbeams complete!');
  await panel.getByRole('button',{name:'Play together'}).press('Enter');
  await expect(meadow.locator('.meadowPick')).toHaveText('Pepper');
  await meadow.getByRole('button',{name:'Upgrade cottage for Pepper'}).press('Enter');
  await expect(dialog).toHaveAccessibleName(/Sunbeams/);
  await expect(dialog.locator('.upgradeHint')).toContainText('Free · 5 min');
  await dialog.getByRole('button',{name:'Start upgrade'}).press('Enter');
  await expect(meadow.locator('[data-cottage="7"]')).toBeInViewport();
  await expect(meadow.locator('[data-cottage="7"]')).toContainText('Building 3');
  await shortcut(page,'cottages',true);
  await dialog.locator('[data-house="0"]').tap();
  await expect(dialog.locator('.nestHint')).toContainText('2/3');
  await expect(dialog.locator('[data-tab=care],[data-room]')).toHaveCount(0);
  await dialog.locator('[data-machine]').tap();
  await panel.locator('[data-nest]').tap();
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('Welcome, Pebble!');
  await expect(panel).toContainText('Pip went home to rest.');
  await panel.getByRole('button',{name:'Furbling name'}).tap();
  await expect(dialog).toHaveAccessibleName(/Little Sprouts.*1\/3/);
  await expect(dialog.locator('input')).toBeFocused();
  await dialog.locator('input').fill('Rocky');
  await dialog.locator('input').press('Enter');
  await expect(meadow.locator('.meadowPick')).toHaveText('Rocky');
  await expect(page).toHaveURL(/#world$/);
  expect(await canvas.evaluate(el=>el.isConnected)).toBe(true);
  await page.reload();
  await expect(meadow.locator('.meadowPick')).toHaveText('Rocky');
  await meadow.getByRole('button',{name:'Upgrade cottage for Rocky'}).tap();
  await expect(dialog.locator('.upgradeHint')).toContainText('Free · 1 min');
});

test('sending Mochi home leaves Pip playing alone through a meal and flush',async({page})=>{
  test.setTimeout(90000);
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({stars:3,pets:[{},{}]})),worldKey);
  await page.goto('/#meadow');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  const panel=view.locator('.meadowToilet');
  const picker=view.locator('.meadowPick');
  await expect(picker).toBeEnabled();
  await shortcut(page,'cottages');
  const cottages=page.locator('.cottageDialog');
  await cottages.locator('[data-stars]').tap();
  await cottages.getByRole('button',{name:'Send home · Mochi'}).tap();
  await expect(cottages).toHaveCount(0);
  await expect(picker).toBeDisabled();
  await page.keyboard.press('n');
  await expect(picker).toHaveText('Pip');
  await page.keyboard.press('u');
  await page.keyboard.press('u');
  await expect(panel).toContainText('Hungry!');
  await panel.getByRole('button',{name:'Food Cannon'}).tap();
  await serve(page,'melon');
  await expect(view.locator('.meadowCounter')).toContainText('Press the tongue');
  await page.keyboard.press('Escape');
  await page.keyboard.press('u');
  await page.keyboard.press('u');
  await expect(panel).toContainText('Finish the Melon game');
  await panel.getByRole('button',{name:'Food Cannon'}).tap();
  await expect(view.locator('.meadowCounter')).toContainText('Press the tongue');
  await view.locator('[data-again]').tap();
  await serve(page,'apple');
  await view.locator('[data-toilet]').tap();
  await expect(panel).toContainText('Help Furbling go');
  await panel.locator('[data-use]').tap();
  await expect(panel).toContainText('Rainbow!');
  await panel.locator('[data-use]').tap();
  await expect(panel).toContainText('+2 Egglets');
  await expect(view.locator('output')).toHaveText('5');
  expect(await meal(page)).toMatchObject({meal:'',flush:false,egglets:5});
  await panel.getByRole('button',{name:'World',exact:true}).tap();
  await shortcut(page,'cottages');
  await cottages.locator('[data-stars]').tap();
  await expect(cottages.getByRole('button',{name:'Playing · Pip'})).toBeDisabled();
  await cottages.getByRole('button',{name:'Call out · Mochi'}).tap();
  await expect(cottages).toHaveCount(0);
  await expect(picker).toBeEnabled();
  await page.keyboard.press('n');
  await expect(picker).toHaveText('Mochi');
  await page.keyboard.press('n');
  await expect(picker).toHaveText('Pip');
  const save=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  expect(save.pets).toMatchObject([{name:'Pip',away:false},{name:'Mochi',away:false,hugs:0}]);
});

test('Music, the Rainbow Ridge keyboard and the Backpack share one piano',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/#music');
  await expect(page).toHaveURL(/#music$/);
  const view=page.locator('#meadow');
  const piano=page.locator('#piano');
  const keys=piano.locator('.key');
  await expect(piano).toBeVisible();
  await expect(page.locator('#entertainment')).toBeHidden();
  const supported=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
  test.skip(!supported,'Requires WebGL 2');
  await expect(piano).toHaveClass(/projected/,{timeout:25000});
  for (const [width,height] of [[320,568],[568,320],[540,390]]) {
    await page.setViewportSize({width,height});
    await expect(keys.first()).toBeInViewport({ratio:1});
    await expect(keys.last()).toBeInViewport({ratio:1});
    await keys.first().tap();
    await keys.last().tap();
    await expect(piano.locator('#replay')).toBeInViewport({ratio:1});
  }
  await expect(piano.locator('#melody')).toHaveText('Do · Do↑ · Do · Do↑ · Do · Do↑');
  await piano.locator('#replay').tap();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#world$/);
  await expect(piano).toBeHidden();
  await expect(piano.locator('#replay')).toHaveText('Play back');
  await expect(view.locator('strong')).toHaveText('Rainbow Ridge');
  const canvas=view.locator('canvas');
  await canvas.tap({position:{x:137,y:253}});
  await expect(piano).toHaveClass(/projected/);
  await page.keyboard.press('3');
  await expect(piano.locator('#melody')).toHaveText(/Do↑ · Mi$/);
  await canvas.tap({position:{x:25,y:135}});
  await expect(piano).toBeHidden();
  await page.keyboard.press('ArrowLeft');
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
  await shortcut(page,'piano');
  await expect(piano).toHaveClass(/projected/);
  await expect(piano.locator('#melody')).toHaveText(/Do↑ · Mi$/);
  await page.locator('#leavePiano').tap();
  await expect(view.locator('strong')).toHaveText('Rainbow Ridge');
  await expect(view.locator('#connect')).toBeVisible();
});

test('a full-motion Music link handles an early first animation timestamp',async({page})=>{
  test.setTimeout(60000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=callback=>{
      window.requestAnimationFrame=raf;
      return raf(()=>callback(1));
    };
  });
  await page.goto('/#music');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await expect(page.locator('#piano')).toHaveClass(/projected/,{timeout:25000});
  await page.keyboard.press('8');
  await expect(page.locator('#melody')).toHaveText('Do↑');
  await page.locator('#leavePiano').tap();
  await expect(page.locator('.meadowRoute strong')).toHaveText('Rainbow Ridge');
  expect(errors).toEqual([]);
});

test('Bluetooth errors appear above the piano without covering its controls',async({page})=>{
  test.setTimeout(60000);
  await page.addInitScript(()=>{
    let denied=true;
    Object.defineProperty(navigator,'bluetooth',{value:{
      async requestDevice(){
        if (!denied) throw new Error('Connection failed');
        denied=false;
        throw new DOMException('Denied','NotAllowedError');
      }
    }});
  });
  await page.goto('/#music');
  if(await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) {
    await expect(page.locator('#piano')).toHaveClass(/projected/,{timeout:25000});
  }
  const notice=page.locator('#notice');
  for(const [width,height,message] of [[320,568,'Bluetooth access was blocked'],[568,320,'We couldn’t connect']]){
    await page.setViewportSize({width,height});
    await page.locator('#connect').tap();
    await expect(notice).toContainText(message);
    await expect(notice).toBeInViewport({ratio:1});
    // A visible status element can still be underneath the full-screen canvas.
    expect(await notice.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el &&
        r.top>=document.querySelector('#connect').getBoundingClientRect().bottom &&
        r.bottom<=document.querySelector('#keys').getBoundingClientRect().top;
    })).toBe(true);
    await page.locator('.key').first().tap();
  }
  await expect(page.locator('#melody')).toHaveText('Do · Do');
});

test('another tab can save during piano replay and the updated trail opens at Rainbow Ridge',async({page,context})=>{
  test.setTimeout(60000);
  await page.goto('/#music');
  const supported=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
  const piano=page.locator('#piano');
  test.skip(!supported,'Requires WebGL 2');
  await expect(piano).toHaveClass(/projected/,{timeout:25000});
  const other=await context.newPage();
  await other.goto('/#home');
  await page.bringToFront();
  const canvas=await page.locator('#meadow canvas').elementHandle();
  await piano.evaluate(el=>{
    for(const key of el.querySelectorAll('.key')) key.click();
    el.querySelector('#replay').click();
  });
  await saveWash(other);
  await expect(page.locator('#stars')).toContainText('1');
  await expect(page).toHaveURL(/#music$/);
  await expect(piano).toBeVisible();
  await expect(page.locator('#replay')).toHaveText('Stop');
  expect(await canvas.evaluate(el=>el.isConnected)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#world$/);
  await expect(piano).toBeHidden();
  await expect(page.locator('#meadow output')).toHaveText('1');
  if(supported){
    await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:25000});
    await expect(page.locator('#meadow canvas')).toBeFocused();
    await expect(page.locator('.meadowRoute strong')).toHaveText('Rainbow Ridge');
  }
});

test('renaming a solo Furbling never creates a visiting double',async({page})=>{
  test.setTimeout(60000);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow'),picker=view.locator('.meadowPick');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  for(const name of ['Splash','Pip']){
    await shortcut(page,'cottages');
    const dialog=page.locator('.cottageDialog');
    await dialog.getByLabel('Furbling name').fill(name);
    await dialog.getByRole('button',{name:'Save & play'}).tap();
    // The dialog's close handler resumes trail keyboard controls.
    await expect(dialog).toHaveCount(0);
    await expect(picker).toHaveText(name);
    await expect(picker).toBeDisabled();
    await page.keyboard.press('n');
    await expect(picker).toHaveText(name);
    await page.keyboard.press('i');
    await expect(view.locator('.friendPanel h2')).toHaveText(name);
    await expect(view.locator('.friendType')).toHaveText('Bookworm');
    await page.keyboard.press('Escape');
  }
});

test('a resident Splash keeps the lifeguard spot after a rename',async({page})=>{
  test.setTimeout(60000);
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({
    play:{eggs:[6,6,6]},active:1,pets:[{kind:0},{kind:23,name:'Sandy'}]
  })),worldKey);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow'),picker=view.locator('.meadowPick');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(picker).toHaveText('Sandy');
  await page.keyboard.press('n');
  await expect(picker).toHaveText('Pip');
  await page.keyboard.press('n');
  await expect(picker).toHaveText('Sandy');
  await page.keyboard.press('i');
  await expect(view.locator('.friendType')).toHaveText('Lifeguard');
  await expect(view.locator('.friendPanel h2')).toHaveText('Sandy');
});

// Keep animation time deterministic even when software WebGL takes
// longer than a frame. Hold the clock steady between assertions.
async function openAnimatedWorld(page) {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame;
    window.trailTime=1000;
    window.requestAnimationFrame=cb=>raf(()=>cb(window.trailTime));
  });
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  return view;
}

async function advanceWorld(page,frames) {
  await page.evaluate(async frames=>{
    await new Promise(requestAnimationFrame);
    for(let i=0;i<frames;i++){
      window.trailTime+=100;
      await new Promise(requestAnimationFrame);
    }
  },frames);
}

test('Splash watches Pip read and plays catch without the hints covering their faces',async({page})=>{
  test.setTimeout(90000);
  // The extra row of tips appears above the basket guide when out of fruit.
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({
    stars:3,village:{bag:{}},play:{eggs:[6,6,6]},pets:[{kind:0},{kind:1},{kind:23}]
  })),worldKey);
  const view=await openAnimatedWorld(page);
  await advanceWorld(page,20);
  const speech=view.locator('.meadowSpeech');
  await expect(speech).toBeVisible();
  await expect(speech).toHaveText('Read it aloud!');
  await expect(speech).toHaveAccessibleName('Splash says “Read it aloud!”');
  const tips=view.locator('.trailActions');
  await expect(tips).toHaveCSS('opacity','0');
  await expect(view.locator('.trailGuide')).toBeVisible();
  await advanceWorld(page,21);
  await expect(speech).toBeHidden();
  await expect(tips).toHaveCSS('opacity','0');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(tips).toHaveCSS('opacity','1');
});

test('a Music lover invites friends to dance on the trail without earning another turn',async({page})=>{
  test.setTimeout(90000);
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({
    stars:15,active:3,pets:[{},{},{},{moves:{dance:3}}]
  })),worldKey);
  const view=await openAnimatedWorld(page);
  const progress=()=>page.evaluate(key=>localStorage.getItem(key),worldKey);
  const before=await progress();
  await advanceWorld(page,41);
  const speech=view.locator('.meadowSpeech');
  await expect(speech).toBeVisible();
  await expect(speech).toHaveAccessibleName('Sunny says “Dance party!”');
  expect(await progress()).toBe(before);
});

test('Skye carries the thought bubble and tap target through a leap',async({page})=>{
  test.setTimeout(90000);
  await page.addInitScript(key=>{
    localStorage.setItem(key,JSON.stringify({
      play:{eggs:[4,4,4]},active:1,pets:[{kind:0},{kind:17,food:20}]
    }));
  },worldKey);
  await page.setViewportSize({width:960,height:600});
  const view=await openAnimatedWorld(page);
  const thought=view.getByRole('img',{name:/Skye/});
  await expect(thought).toBeVisible();
  const before=await thought.boundingBox();
  await advanceWorld(page,19);
  const peak=await thought.boundingBox();
  expect(before.y-peak.y).toBeGreaterThan(15);
  // The raised antenna is above the standing tap circle.
  await page.touchscreen.tap(480,354);
  await expect(view.locator('.friendPanel h2')).toHaveText('Skye');
  await expect(view.locator('.friendPanel')).toBeVisible();
});

test('Pip hides for a friend, teaches three mysteries and saves unlocks and stars',async({page})=>{
  test.setTimeout(90000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:350,height:674});
  await enterWorld(page);
  const panel=page.locator('.storyGame');
  const control=name=>panel.locator('[data-story="'+name+'"]').first();
  const tap=name=>control(name).tap();
  const hide=async i=>{await tap('hide');await tap('spot'+i);};
  const ask=async()=>{for(const i of [0,1,2])await tap('clue'+i);};
  await page.locator('.storySign').tap();
  await expect(panel.locator('.pipField button')).toHaveCount(8);
  await expect(control('grove')).toBeDisabled();
  await expect(control('sneaky')).toBeDisabled();
  await expect(panel).not.toContainText('Pat head');
  const door=await control('spot6').getAttribute('aria-label');
  await hide(6);
  await expect(panel).toContainText('Your friend’s turn');
  await expect(control('spot6')).toHaveAttribute('aria-label',door);
  await expect(panel.locator('.picked')).toHaveCount(0);
  await tap('spot6');
  await expect(panel).toContainText('Get all three clues');
  await tap('clue0');
  await tap('hide');
  await tap('cancel');
  await expect(control('clue0')).toContainText('Down!');
  await tap('clue1');
  await tap('clue2');
  await expect(control('clue1')).toHaveText(door.includes('blue')?'Blue':'Pink');
  await expect(control('clue2')).toHaveText(door.includes('music')?'Whistle!':'Crunch!');
  await tap('spot0');
  await expect(panel).toContainText('One guess left');
  await expect(control('spot0')).toBeDisabled();
  await tap('spot6');
  await expect(panel).toContainText('You unlocked Echo Hill');
  await tap('grove');
  await expect(panel.locator('.pipField button')).toHaveCount(9);
  await hide(8);
  await tap('spot0');
  await expect(control('spot0')).toHaveText('4 hops');
  await tap('repeat');
  await expect(panel).toContainText('3 tries left');
  await tap('spot4');
  await expect(control('spot4')).toHaveText('2 hops');
  await expect(control('spot0')).toHaveText('4 hops');
  await tap('spot8');
  await expect(panel).toContainText('You unlocked Sneaky toot');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(page.locator('.meadowRoute strong')).toHaveText('Mushroom Grove');
  await page.reload();
  await worldReady(page);
  await page.keyboard.press('ArrowRight');
  await page.locator('.storySign[data-place=grove]').tap();
  await tap('sneaky');
  await hide(2);
  await ask();
  await expect(panel.locator('.backwards')).toHaveCount(1);
  const clues=await panel.locator('.storyChoices button').allTextContents();
  const bits=clues.map((s,i)=>[/Down/,/Pink/,/Whistle/][i].test(s)!==s.includes('Pffft!'));
  await expect(control('spot2')).toHaveAttribute('aria-label',
    ['Door 3',bits[0]?'down':'up',bits[1]?'pink':'blue',bits[2]?'music':'apple'].join(', '));
  await tap('spot2');
  await expect(panel).toContainText('Detective star');
  await tap('again');
  await expect(control('sneaky')).toContainText('★');
  await expect(panel.locator('.answered')).toHaveCount(0);
  await hide(7);
  await ask();
  await tap('spot1');
  await tap('spot2');
  await expect(panel).toHaveAttribute('data-phase','lost');
  await expect(panel.locator('.pipHere')).toHaveAttribute('data-story','spot7');
  await tap('grove');
  await hide(5);
  for(const i of [0,1,2,3])await tap('spot'+i);
  await expect(panel).toHaveAttribute('data-phase','lost');
  await expect(panel.locator('.pipHere')).toHaveAttribute('data-story','spot5');
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']).play.secrets)).toEqual(['orchard','grove','sneaky','tootStar']);
  expect(errors).toEqual([]);
});

test('both windmill flowers persist, unlock the duet and give Pip a noisy clue',async({page})=>{
  test.setTimeout(70000);
  await enterWorld(page);
  const panel=page.locator('.storyGame');
  const tap=name=>panel.locator('[data-story="'+name+'"]').tap();
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowLeft');
  await page.locator('.storySign[data-place=wind]').tap();
  await expect(panel).toContainText('Tap Whistle, then Toot');
  await tap('1');
  await expect(panel).toContainText('Apple Orchard');
  await expect(panel).toContainText('Tap Whistle to grow the other flower');
  await expect(panel.locator('[data-story=duet]')).toHaveCount(0);
  await tap('0');
  await expect(panel.locator('.storyChoices')).toContainText('Play duet');
  await tap('duet');
  const choice=async()=> (await panel.locator('p').innerText()).includes('Whistle')?'0':'1';
  await tap((await choice())==='0'?'1':'0');
  await expect(panel).toContainText('Oops');
  await tap('echo');
  await expect(panel).toContainText('1 of 3');
  await expect(panel).not.toContainText('Oops');
  for(let i=0;i<3;i++)await tap(await choice());
  await expect(panel).toHaveAttribute('data-phase','finale');
  await expect(panel).toContainText('You matched all three sounds');
  await tap('encore');
  await expect(panel.locator('p')).toContainText('Encore');
  await tap('leave');
  await page.reload();
  await worldReady(page);
  await page.locator('.storySign').tap();
  await expect(panel).toContainText('Toot flower');
  await tap('flower');
  await expect(panel).toContainText('Pip heard that toot!');
  await expect(panel.locator('.answered')).toHaveCount(0);
  await tap('clue0');
  await expect(panel.locator('.answered')).toHaveCount(1);
  await tap('leave');
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']).play.secrets.sort())).toEqual(['duet','toot','whistle']);
});
