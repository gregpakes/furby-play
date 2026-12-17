import { test, expect, enterWorld, backpack } from './fixtures.js';

test.use({viewport:{width:540,height:390},reducedMotion:'reduce'});

const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('furby.world.v4')));
async function open(page,state={},route='world') {
  await page.addInitScript(state=>{
    if(!localStorage['furby.world.v4'])localStorage.setItem('furby.world.v4',JSON.stringify(state));
  },state);
  await enterWorld(page,route);
}

test('the backpack keeps the same scene and Home leaves World directly',async({page})=>{
  test.setTimeout(60000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:740,height:360});
  await page.goto('/#world');
  const menu=page.locator('#worldMenu');
  const canvas=await page.locator('#meadow canvas').elementHandle();
  if (await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) {
    await page.locator('#worldMenuButton').tap();
    await expect(menu).toHaveAccessibleName('Backpack');
    await expect(menu.locator('[data-launch],[data-page],a')).toHaveCount(0);
    await expect(menu.locator('[data-shortcut=movies]')).toBeInViewport({ratio:1});
    await menu.locator('[data-shortcut=heart]').tap();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/#world$/);
    await expect(page.locator('#primary')).toBeHidden();
    await page.locator('#worldMenuButton').tap();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  }
  expect(await canvas.evaluate(node=>node===document.querySelector('#meadow canvas'))).toBe(true);
  await page.getByRole('button',{name:'Home',exact:true}).tap();
  await expect(page.locator('#meadow')).toHaveCount(0);
  await expect(page.locator('#home')).toBeVisible();
  await page.locator('#settingsButton').tap();
  await expect(page.locator('#settings')).toBeVisible();
});

test('the Games menu names the selected friend and shows All games only during play',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('furby.world.v4',JSON.stringify({stars:3,active:1,pets:[{},{}]})));
  await page.goto('/#games');
  const title=page.getByRole('heading',{name:'Play with Mochi'});
  const back=page.getByRole('button',{name:/All games/});
  await expect(title).toBeVisible();
  await expect(back).toBeHidden();
  await page.locator('[data-club=fishing]').tap();
  await expect(title).toBeHidden();
  await back.tap();
  await expect(title).toBeVisible();
  await expect(back).toBeHidden();
});

test('old Play and Care links lead into the same World controls',async({page})=>{
  await open(page,{pets:[{sick:true}],village:{bag:{medicine:1,balm:2,soap:1}}},'play');
  await expect(page.locator('.garden,.habitat,.stations')).toHaveCount(0);
  await page.keyboard.press('i');
  await page.locator('[data-care-bag]').tap();
  await expect(page.locator('.requested')).toHaveAttribute('data-use','medicine');
  await page.locator('[data-supply=balm]').tap();
  await page.locator('[data-use=balm]').tap();
  await expect(page.locator('.bagReply')).toContainText('All better!');
  await page.locator('[data-supply=medicine]').tap();
  await expect(page.locator('[data-use=medicine]')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('.friendType')).not.toContainText('Poorly');
  await page.keyboard.press('Escape');
  await enterWorld(page,'care');
  await expect(page.locator('.journal')).toBeVisible();
  expect((await saved(page)).village.bag).toMatchObject({medicine:1,balm:1});
});

test('Daily goals reset at midnight and lead to care and Fishing on the trail',async({page})=>{
  await page.clock.install({time:new Date(2026,8,2,23,59,30)});
  await open(page);
  await backpack(page,'daily');
  await page.locator('.daily [data-section=care]').first().tap();
  await page.locator('.snacks summary').tap();
  await page.locator('[data-snack=apple]').tap();
  await expect(page.locator('.bagReply')).toContainText('My favourite!');
  await page.locator('[data-section=daily]').tap();
  await expect(page.locator('.daily :disabled')).toHaveCount(1);
  await page.clock.fastForward(31000);
  await expect(page.locator('.daily :disabled')).toHaveCount(0);
  await page.locator('.daily [data-source=fishing]').tap();
  await expect(page.locator('.trailSign')).toContainText('Fishing');
  await expect(page.locator('.journal')).toHaveCount(0);
  await expect(page.locator('#meadow')).toBeVisible();
  await expect(page).toHaveURL(/#world$/);
});

test('a sleeping companion can browse the journal without spending supplies or starting a daily goal',async({page})=>{
  const now=Date.now();
  await page.clock.setFixedTime(now);
  await open(page,{stars:3,pets:[{},{sleep:{until:now+40000}}]});
  await page.keyboard.press('n');
  await expect(page.locator('.meadowPick')).toContainText('Mochi · 💤');
  const before=await saved(page);
  for(const [section,selector] of [['stickers','nav [data-section=care]'],['daily','.daily [data-section=care]'],['daily','.daily [data-source=fishing]']]) {
    await backpack(page,section);
    await page.locator(selector).first().tap();
    await expect(page.locator('.journal')).toHaveCount(0);
    await expect(page.locator('#meadow [role=status]')).toContainText('Wake Mochi first');
  }
  await expect(page.locator('.trailSign')).toBeHidden();
  await expect(page.locator('.meadowPick')).toContainText('Mochi · 💤');
  expect(await saved(page)).toEqual(before);
});

test('an old Care link cannot open the bag for a sleeping resident',async({page})=>{
  await open(page,{pets:[{sleep:{until:Date.now()+40000}}]},'care');
  await expect(page.locator('.journal')).toHaveCount(0);
  await expect(page.locator('.meadowPick')).toContainText('💤');
  await page.locator('#worldMenuButton').tap();
  await expect(page.locator('.inventory [data-use]')).toBeDisabled();
  await expect(page.locator('.inventory [data-snack]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await backpack(page,'daily');
  await page.locator('.daily [data-source=fishing]').tap();
  await expect(page.locator('#meadow [role=status]')).toContainText('Wake Pip first');
  await expect(page.locator('.trailSign')).toBeHidden();
});

test('an empty Inventory can send a friend for their preferred treatment on a phone',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.clock.install();
  await open(page,{village:{bag:{}},stars:3,pets:[{},{sick:true}],active:1},'care');
  await expect(page.locator('.bagReply')).toContainText('Itchy fur');
  await expect(page.locator('.inventory [data-supply]')).toHaveCount(6);
  for(const item of ['fruit','juice','soap','shampoo','medicine','balm']){
    await page.locator('[data-supply='+item+']').tap();
    await expect(page.locator('[data-use='+item+']')).toBeDisabled();
    await expect(page.locator('[data-restock='+item+']')).toBeEnabled();
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.locator('[data-restock=balm]').tap();
  const sign=page.locator('.trailSign');
  await expect(sign).toContainText('Get balm');
  await sign.tap();
  await page.clock.fastForward(11000);
  await sign.tap();
  await page.locator('#worldMenuButton').tap();
  await expect(page.locator('.requested')).toHaveAttribute('data-use','balm');
  await page.locator('[data-use=balm]').tap();
  const s=await saved(page);
  expect(s.pets[1].sick).toBe(false);
  expect(s.village.bag.balm).toBe(4);
  expect(s.today).toEqual([]);
});

test('the Backpack shares bonds, moves, traits and learned dances with Cottages',async({page})=>{
  await open(page,{stars:8,pets:[{},{},{}]});
  const canvas=await page.locator('#meadow canvas').elementHandle();
  for(const key of ['catch','catch','catch','dance','group'])await backpack(page,key);
  const s=await saved(page);
  expect(s.pets[0].moves).toEqual({catch:3,hug:1,dance:1});
  expect(s.garden.bonds).toEqual({'0-1':5,'0-2':2});
  expect(s.garden.learned[1]).toBe(1);
  expect(s.pets[2].hugs).toBe(1);
  expect(await canvas.evaluate(node=>node===document.querySelector('#meadow canvas'))).toBe(true);
  await backpack(page,'cottages');
  await expect(page.locator('.traits summary').first()).toContainText('Ball star');
  await page.locator('[data-visit="1"]').tap();
  await backpack(page,'dance');
  const next=await saved(page);
  expect(next.garden.bonds).toEqual({'0-1':5,'0-2':3});
  expect(next.pets[1].away).toBe(true);
});

test('another food meets the request without spending the preferred item or paying twice',async({page})=>{
  await open(page,{pets:[{food:12}],village:{bag:{fruit:1,juice:2}}},'care');
  await expect(page.locator('.bagReply')).toHaveText('Fruit, please!');
  await expect(page.locator('[data-supply=fruit]')).toHaveAccessibleName(/Favourite/);
  const juice=page.locator('[data-supply=juice]');
  await juice.dblclick();
  await expect(juice.locator('b')).toHaveText('2');
  await page.locator('[data-use=juice]').dblclick();
  await expect(page.locator('[data-use=juice]')).toBeDisabled();
  await expect(juice.locator('b')).toHaveText('1');
  await expect(page.locator('.bagReply')).toHaveText('I like that! +1 ★');
  const s=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  expect(s.village.bag).toMatchObject({fruit:1,juice:1});
  expect(s.pets[0]).toMatchObject({food:100,hugs:1});
  expect(s.today).toEqual(['food']);
});

test('two quick taps on shampoo cannot spend another supply',async({page})=>{
  await page.setViewportSize({width:375,height:667});
  await open(page,{pets:[{clean:12}],village:{bag:{juice:1,shampoo:1}}},'care');
  const button=page.locator('[data-use=shampoo]');
  await expect(page.locator('[data-supply=shampoo]')).toHaveAttribute('aria-pressed','true');
  await button.dblclick();
  const s=await saved(page);
  expect(s.village.bag).toMatchObject({shampoo:0,juice:1});
  expect(s.today).toEqual(['clean']);
  expect(s.stars).toBe(1);
  expect(s.play.meal).toBe('');
});

test('selecting juice straight after shampoo allows a second tap on Use',async({page})=>{
  await page.setViewportSize({width:375,height:667});
  await open(page,{pets:[{clean:12}],village:{bag:{juice:1,shampoo:1}}},'care');
  await page.locator('.inventory').evaluate(panel=>{
    const tap=selector=>panel.querySelector(selector).dispatchEvent(
      new MouseEvent('click',{bubbles:true,detail:1,clientX:100,clientY:100}));
    tap('[data-use=shampoo]');
    tap('[data-supply=juice]');
    tap('[data-use=juice]');
  });
  expect((await saved(page)).today).toEqual(['clean','food']);
});

test('old Friends links open Cottages, including full houses, the last player and star eggs',async({page})=>{
  await open(page,{stars:3,play:{eggs:[1,1,1]}},'friends');
  await expect(page).toHaveURL(/#cottages$/);
  await expect(page.locator('[data-tab=friends]')).toHaveCount(0);
  await page.locator('[data-house="0"]').press('Enter');
  await expect(page.locator('#gardenCount')).toContainText('3 at home');
  await expect(page.locator('.residents [data-visit]')).toHaveText(['Call out','Call out','Call out']);
  await page.locator('[data-all]').press('Enter');
  await page.getByRole('button',{name:/Star Furblings/}).press('Enter');
  await expect(page.locator('[data-visit="0"]')).toBeDisabled();
  await expect(page.locator('[data-hatch]')).toHaveCount(0);
  await page.locator('[data-machine=star]').press('Enter');
  await expect(page.getByRole('button',{name:'Lay star egg'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.meadowPick')).toHaveText('Pip');
});
