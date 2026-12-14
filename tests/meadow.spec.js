import {test,expect} from './fixtures.js';
import {worldKey} from '../public/progress.js';

test.use({viewport:{width:540,height:390},reducedMotion:'reduce'});

test('Village loads 3D on demand, pans independently and shares care progress',async({page})=>{
  test.setTimeout(60000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let loaded=false;
  page.on('request',req=>{if (req.url().endsWith('/meadow.min.js')) loaded=true;});
  await page.goto('/#world');
  const enter=page.getByRole('button',{name:'3D Meadow'});
  await expect(enter).toBeVisible();
  expect(loaded).toBe(false);
  const supported=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
  await enter.tap();
  const view=page.locator('#meadow');
  if (supported) {
    await expect(view).toHaveAttribute('data-ready','true',{timeout:12000});
    const picker=view.locator('.meadowPick');
    await expect(picker).toHaveText('Pip');
    await page.keyboard.press('n');
    await expect(picker).toContainText('Poppy · Guest');
    // Read the transient greeting in the same event turn, even if a
    // software-rendered frame takes longer than the message lasts.
    const greeting=await view.locator('[role=status]').evaluate(status=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'h'}));
      return status.textContent;
    });
    expect(greeting).toBe('Big hugs!');
    await page.keyboard.press('n');
    await page.keyboard.press('n');
    await expect(picker).toHaveText('Pip');
    await view.locator('[data-meadow=right]').tap();
    await expect(view.locator('strong')).toHaveText('Mushroom Grove');
    await view.locator('[data-meadow=find]').tap();
    await expect(view.locator('strong')).toHaveText('Apple Orchard');
    await view.locator('[data-meadow=help]').tap();
    await expect(view.locator('[data-view=wide]')).toHaveAttribute('aria-pressed','true');
    await page.keyboard.press('a');
    await expect(view.locator('.meadowHelp')).toBeVisible();
    await page.keyboard.press('Escape');
    await view.locator('[data-meadow=apple]').tap();
    await expect(view.locator('output')).toHaveText('1',{timeout:12000});
    const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
    expect(saved.today).toContain('food');
    expect(saved.pets).toHaveLength(1);
    expect(saved.pets[0].hugs).toBe(2);
    await view.locator('[data-meadow=help]').press('Enter');
    await view.locator('[data-view=far]').press('Enter');
    await expect(view.locator('.meadowHelp')).toBeHidden();
    expect(await page.evaluate(()=>localStorage.getItem('furby.meadow.view'))).toBe('far');
    await view.locator('[data-meadow=help]').press('Enter');
    await expect(view.locator('[data-view=far]')).toHaveAttribute('aria-pressed','true');
    await view.locator('[data-meadow=hide]').press('Enter');
    await expect(view.locator('button:visible')).toHaveCount(1);
    await view.getByRole('button',{name:'Show buttons'}).tap();
    await expect(view.locator('.meadowBar')).toBeVisible();
  } else {
    await expect(view.locator('[role=status]')).toContainText('WebGL 2');
  }
  expect(loaded).toBe(true);
  await view.locator('[data-page=world]').tap();
  await expect(view).toHaveCount(0);
  await expect(enter).toBeVisible();
  if (supported) await expect(page.locator('#stars')).toContainText('1');
  expect(errors).toEqual([]);
});

test('a browser without WebGL can return from a direct link to Village',async({page})=>{
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
  });
  await page.goto('/#meadow');
  await page.locator('#meadow canvas').tap();
  await expect(page.locator('#meadow [role=status]')).toContainText('WebGL 2');
  await expect(page.locator('.meadowActions')).toBeHidden();
  await page.locator('#meadow [data-page=world]').tap();
  await expect(page.locator('.habitat')).toBeVisible();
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
  await expect(view.locator('strong')).toHaveText('Movie Theatre');
  // Tap the physical screen in the middle of the landscape viewport.
  await view.locator('canvas').tap({position:{x:270,y:164}});
  await expect(room.locator('.bill')).toBeVisible();
  await expect(room.locator('[data-close]')).toBeHidden();
  await expect(view.locator('.meadowBar')).toBeHidden();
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
  await view.locator('[data-meadow=movies]').press('Enter');
  await expect(room.locator('.bill')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(room).toBeHidden();
  await expect(view.locator('.meadowBar')).toBeVisible();
});
