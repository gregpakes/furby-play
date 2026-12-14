import {test,expect} from './fixtures.js';
import {worldKey} from '../public/progress.js';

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
    await expect(view.locator('button:visible:not([data-cottage])')).toHaveCount(4);
    await expect(view.locator('[data-meadow=machine]')).toHaveText('0 Egglets');
    const picker=view.locator('.meadowPick');
    await expect(picker).toHaveText('Pip');
    await shortcut(page,'next');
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
    await shortcut(page,'right');
    await expect(view.locator('strong')).toHaveText('Mushroom Grove');
    await shortcut(page,'find');
    await expect(view.locator('strong')).toHaveText('Apple Orchard');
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
    expect(saved.pets[0].hugs).toBe(2);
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
  await page.locator('.careShortcut').tap();
  await expect(view).toHaveCount(0);
  await expect(enter).toBeVisible();
  if (supported) await expect(page.locator('#stars')).toContainText('1');
  expect(errors).toEqual([]);
});

test('World leaves the lower right free and keeps Hug and Bounce in the Backpack',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  // Run the ride at phone size to keep software-rendered frames inexpensive.
  for (const [width,height] of [[1024,768],[320,568]]) {
    await page.setViewportSize({width,height});
    await expect(view.locator('[data-meadow=apple]:visible,[data-meadow=heart]:visible,[data-meadow=bounce]:visible')).toHaveCount(0);
    expect(await page.evaluate(()=>document.elementFromPoint(innerWidth-40,innerHeight-40).matches('#meadow canvas'))).toBe(true);
  }
  await shortcut(page,'heart');
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).pets[0].hugs,worldKey)).toBe(1);
  await shortcut(page,'bounce');
  await expect(view.locator('strong')).toHaveText('Lily Pond',{timeout:45000});
});

test('a browser without WebGL can reach Play from a legacy link',async({page})=>{
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args);
    };
  });
  await page.goto('/#meadow');
  await page.locator('#meadow canvas').tap({position:{x:20,y:175}});
  await expect(page.locator('#meadow [role=status]')).toContainText('WebGL 2');
  await expect(page.locator('.meadowActions [data-meadow]:visible')).toHaveCount(0);
  await expect(page.locator('#worldMenuButton')).toBeHidden();
  await page.locator('#worldHome').tap();
  await page.locator('.careShortcut').tap();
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
  await shortcut(page,'movies',true);
  await expect(room.locator('.bill')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(room).toBeHidden();
  await expect(view.locator('.meadowBar')).toBeVisible();
});

test('drag an apple from the tree and use the separate Food Cannon',async({page})=>{
  test.setTimeout(110000);
  await page.goto('/#meadow');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  const care=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.pets[0].hugs??0,worldKey);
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
  await expect(view.locator('output')).toHaveText('1');
  // Poppy is a guest. Feeding her should not update Pip's save.
  await drag(apple,206,272);
  await expect(view.locator('.meadowPick')).toContainText('Poppy');
  await expect(view.locator('[role=status]')).toHaveText('Yum!');
  expect(await care()).toBe(2);
  await page.keyboard.press('n');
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
  await drag(lever,lever.x,lever.y+200);
  await expect(counter).toContainText('Pull the tail!');
  expect(await care()).toBe(2);
  // A head pat doesn't complete the tail challenge.
  await view.locator('canvas').tap({position:{x:271,y:122}});
  await expect(counter).toHaveAttribute('data-phase','ask');
  await drag({x:179,y:238},95,266);
  await expect.poll(care,{timeout:10000}).toBe(3);
  await expect(view.locator('output')).toHaveText('2');
  await counter.locator('[data-again]').tap();
  await view.locator('[data-treat=apple]').tap();
  await view.locator('[data-meadow=fire]').tap();
  await expect.poll(care,{timeout:10000}).toBe(5);
  await page.keyboard.press('Escape');
  await expect(counter).toBeHidden();
  await expect(view.locator('strong')).toHaveText('Food Cannon');
  await shortcut(page,'help');
  await view.locator('[data-meadow=sound]').tap();
  await expect(view.locator('[data-meadow=sound]')).toHaveAttribute('aria-pressed','false');
  expect(await page.evaluate(()=>localStorage.getItem('furby.meadow.sound'))).toBe('off');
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
  await expect(panel).toContainText('Help Furby go');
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

test('shake, tickle, change food and guest turns respect the shared Care save',async({page})=>{
  test.setTimeout(90000);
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
  // Switch to a guest and travel back within one frame.
  await page.evaluate(()=>{
    for (const key of ['Escape','n','l']) window.dispatchEvent(new KeyboardEvent('keydown',{key}));
  });
  await expect(page.locator('.meadowPick')).toContainText('Guest');
  await expect(page.locator('#meadow strong')).toHaveText('Food Cannon');
  await page.keyboard.press('l');
  await expect(counter).toBeVisible();
  await serve(page,'beans');
  await counter.getByRole('button',{name:'Pull tail'}).tap();
  await expect(counter).toContainText('Poooot!');
  expect(await meal(page)).toMatchObject({pending:'melon',step:0,meal:'juice'});
  await expect(page.locator('#meadow output')).toHaveText('3');
});

test('phone cottage signs, visits and a seventh player stay in sync with an existing save',async({page})=>{
  test.setTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#play');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
    stars:24,play:{eggs:[2,0,0]},pets:[{},{kind:9,name:'Nimbus'},{kind:1},{kind:2},{kind:3},{kind:4},{kind:6,away:true}]
  })),worldKey);
  await page.reload();
  await page.goto('/#world');
  const meadow=page.locator('#meadow');
  const sign=meadow.locator('[data-cottage="0"]');
  const clouds=meadow.locator('[data-cottage="1"]');
  const dialog=page.locator('.cottageDialog');
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  await expect(meadow).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(sign).toBeInViewport({ratio:1});
  await expect(sign).toHaveAccessibleName(/Little Sprouts.*1 at home/);
  await expect(clouds).toContainText('0 at home');
  await sign.press('Enter');
  await expect(dialog).toHaveAccessibleName(/Little Sprouts.*1\/3/);
  await expect(dialog.locator('.missing')).toHaveCount(2);
  await dialog.locator('[data-walk]').press('Enter');
  await expect(dialog).toBeHidden();
  expect((await saved()).pets[6].away).toBe(true);
  await sign.tap();
  await dialog.getByRole('button',{name:'Call out · Pebble'}).tap();
  await expect(meadow.locator('[role=status]')).toContainText('Nimbus went home to rest');
  await expect(sign).toContainText('0 at home');
  await expect(clouds).toContainText('1 at home');
  await sign.press('Enter');
  await dialog.locator('[data-friend="6"]').press('Enter');
  await expect(dialog.locator('input')).toBeFocused();
  await dialog.locator('input').fill('Pebbles');
  await dialog.locator('input').press('Enter');
  await expect(meadow.locator('.meadowPick')).toHaveText('Pebbles');
  await page.reload();
  await expect(meadow).toHaveAttribute('data-ready','true',{timeout:20000});
  await expect(sign).toContainText('0 at home');
  await expect(clouds).toContainText('1 at home');
  await expect(meadow.locator('.meadowPick')).toHaveText('Pebbles');
  // The 3D door itself opens the same controls as the keyboard sign.
  await meadow.locator('canvas').tap({position:{x:226,y:254}});
  await dialog.getByRole('button',{name:'Send home · Pebbles'}).tap();
  await expect(sign).toContainText('1 at home');
  await expect(meadow.locator('.meadowPick')).toHaveText('Pip');
  await shortcut(page,'cottages',true);
  await dialog.locator('[data-house="5"]').press('Enter');
  await expect(dialog.locator('.missing b')).toHaveText(['Silver egg','Gold egg','Diamond egg']);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect((await saved()).pets.filter(p=>!p.away)).toHaveLength(5);
  expect(errors).toEqual([]);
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

test('earn and hatch a first egg without leaving the same 3D World',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow'),machine=view.locator('.hatchery');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const canvas=await view.locator(':scope > canvas').elementHandle();
  await shortcut(page,'next');
  await expect(view.locator('.meadowPick')).toContainText('Guest');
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
  await view.getByRole('button',{name:'Help Furby go'}).tap();
  await view.getByRole('button',{name:'Flush'}).tap();
  await expect(view.locator('.meadowToilet')).toContainText('+4 Egglets');
  await view.locator('.meadowToilet').getByRole('button',{name:'Egg Machine'}).tap();
  await expect(machine).toContainText('10 Egglets');
  await machine.locator('[data-spin]').tap();
  await machine.getByRole('button',{name:/Lay egg/}).tap();
  for(let tap=0;tap<3;tap++)await machine.locator('[data-shell]').tap();
  await expect(machine).toContainText('Welcome, Pebble!');
  await machine.getByRole('button',{name:'Play together'}).tap();
  await expect(view.locator('.meadowPick')).toHaveText('Pebble');
  await expect(view.locator('[data-meadow=machine]')).toHaveText('0 Egglets');
  expect(await canvas.evaluate(node=>node.isConnected)).toBe(true);
  await expect(page).toHaveURL(/#world$/);
  expect(await meal(page)).toMatchObject({egglets:0,ready:0,eggs:[1,0,0]});
});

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

test('a circular turn pays once, a cancelled turn costs nothing and Care can finish the shell',async({page})=>{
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
  await page.goto('/#care');
  await page.locator('[data-room=eggs]').tap();
  await expect(page.locator('.careCall')).toContainText('2/3');
  await page.locator('[data-do=crack]').tap();
  await expect(page.locator('#petTitle')).toContainText('Pebble hatched');
  expect(await meal(page)).toMatchObject({egglets:3,ready:1,cracks:-1,eggs:[1,0,0]});
});

test('an existing shell hatches on the trail without funds and survives leaving the reveal',async({page})=>{
  test.setTimeout(90000);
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
  // The interrupted reveal uses full motion. Return to the usual instant
  // navigation before checking the empty nest from the orchard.
  await page.emulateMedia({reducedMotion:'reduce'});
  await eggMachine(page);
  await expect(panel.locator('[data-nest]')).toBeHidden();
  expect(await meal(page)).toMatchObject({egglets:9,ready:0,eggs:[1,1,1]});
});

test('a reunion keeps a nickname, awards one gift and brings the friend onto the trail',async({page})=>{
  test.setTimeout(90000);
  const panel=await eggMachine(page,{play:{eggs:[6,6,6],ready:1,cracks:2},pets:[{},{kind:6,name:'Rocky',away:true}]});
  await panel.locator('[data-nest]').tap();
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('Welcome back, Rocky!');
  await expect(panel).toContainText('Reunion gift · +2 supplies');
  await panel.locator('[data-shell]').evaluate(button=>button.click());
  await panel.getByRole('button',{name:'Play together'}).tap();
  await expect(page.locator('.meadowPick')).toHaveText('Rocky');
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),worldKey);
  expect(saved.village.bag.fruit).toBe(2);
  expect(saved.pets).toHaveLength(19);
  expect(saved.pets[saved.active]).toMatchObject({kind:6,name:'Rocky',away:false});
});

test('star eggs, the Egg Machine and Pet name stay in the same World',async({page})=>{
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
  await dialog.locator('[data-hatch]').press('Enter');
  await expect(meadow.locator('.meadowPick')).toHaveText('Pepper');
  await meadow.locator('[data-cottage="0"]').tap();
  await expect(dialog.locator('.nestHint')).toContainText('2/3');
  await expect(dialog.locator('[data-tab=care],[data-room]')).toHaveCount(0);
  await dialog.locator('[data-machine]').tap();
  const panel=meadow.locator('.hatchery');
  await panel.locator('[data-nest]').tap();
  await panel.locator('[data-shell]').tap();
  await expect(panel).toContainText('Welcome, Pebble!');
  await expect(panel).toContainText('Pip went home to rest.');
  await panel.locator('[data-rename]').tap();
  await expect(dialog).toHaveAccessibleName(/Little Sprouts.*1\/3/);
  await expect(dialog.locator('input')).toBeFocused();
  await dialog.locator('input').fill('Rocky');
  await dialog.locator('input').press('Enter');
  await expect(meadow.locator('.meadowPick')).toHaveText('Rocky');
  await expect(page).toHaveURL(/#world$/);
  expect(await canvas.evaluate(el=>el.isConnected)).toBe(true);
  await page.reload();
  await expect(meadow.locator('.meadowPick')).toHaveText('Rocky');
});

test('a guest can eat, return to the Toilet and flush without using a saved meal',async({page})=>{
  test.setTimeout(90000);
  await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({play:{meal:'chilli',flush:true,egglets:7}})),worldKey);
  await page.goto('/#meadow');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  const panel=view.locator('.meadowToilet');
  await page.keyboard.press('n');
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
  await expect(panel).toContainText('Help Furby go');
  await panel.locator('[data-use]').tap();
  await expect(panel).toContainText('Rainbow!');
  await panel.locator('[data-use]').tap();
  await expect(panel).toContainText('All clean!');
  await expect(view.locator('output')).toHaveText('0');
  await panel.getByRole('button',{name:'Back to World'}).tap();
  await expect(panel).toBeHidden();
  expect(await meal(page)).toMatchObject({meal:'chilli',flush:true,egglets:7});
});
