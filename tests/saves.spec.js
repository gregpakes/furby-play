import { readFile } from 'node:fs/promises';
import { test, expect, muteSpeakers } from './fixtures.js';

async function open(page) {
  page.on('dialog',dialog=>dialog.accept());
  await page.goto('/#play');
}
async function enable(page) {
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  await page.locator('#enableBackup').tap();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  const code = await page.locator('#recoveryCode').textContent();
  await page.locator('#closeSaves').tap();
  await expect(page.locator('#recoveryCode')).toBeEmpty();
  return code;
}
async function recover(page,code) {
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  await page.locator('#recovery').fill(code);
  await page.locator('#recover button').tap();
  await page.locator('#choices button').first().tap();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
}

test('opt-in encrypted cloud save restores after all local data is cleared',async({page})=>{
  const writes = [];
  page.on('request',req=>{
    if (req.url().endsWith('/api/save')) writes.push(req.postData());
  });
  await open(page);
  await page.locator('.name').tap();
  await page.locator('#nickname').fill('Moonflower');
  await page.locator('#naming button').tap();
  await page.goto('/#play');
  await page.locator('.careButtons [data-care=clean]').tap();
  expect(writes).toEqual([]);
  const code = await enable(page);
  expect(writes).toHaveLength(1);
  expect(writes[0]).not.toContain('Moonflower');
  expect(writes[0]).not.toContain(code);
  await page.locator('[data-care=food]').first().tap();
  await page.locator('[data-snack=apple]').tap();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await expect(page.locator('#stars')).toContainText('0');
  await recover(page,code);
  await expect(page.locator('.name')).toContainText('Moonflower');
  await expect(page.locator('#stars')).toContainText('2');
  await expect(page.locator('[data-room=toilet]')).toContainText('Next up · Toilet');
  await page.locator('#versions').tap();
  await expect(page.locator('#choices button')).toHaveCount(2);
  await expect(page.locator('#choices button').last()).toContainText('1 Furbling ·');
  await page.locator('#choices button').last().tap();
  await expect(page.locator('#stars')).toContainText('1');
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  await page.locator('#erase').tap();
  await expect(page.locator('#cloudState')).toHaveText('Local only');
  await page.locator('#recovery').fill(code);
  await page.locator('#recover button').tap();
  await expect(page.locator('#saveFeedback')).toContainText('No backup found');
  await expect(page.locator('#stars')).toContainText('1');
});

test('continuous play batches cloud updates and a pause saves the last change',async({page})=>{
  await open(page);
  await enable(page);
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now()+1000));
  const requests = [];
  page.on('request', req => {
    if (req.url().endsWith('/api/save')) requests.push(req.method());
  });
  const wash = () => page.evaluate(() => document.querySelector('.careButtons [data-care=clean]').click());
  const saved = () => expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  for (let i=0; i<8; i++) {
    if (i) await page.clock.fastForward(2000);
    await wash();
  }
  expect(await page.evaluate(() => JSON.parse(localStorage['furby.world.v4']).pets[0].hugs)).toBe(8);
  expect(requests).toEqual([]);
  await page.clock.fastForward(1000);
  await saved();
  expect(requests).toEqual(['PUT']);
  await wash();
  await page.clock.fastForward(3000);
  await saved();
  expect(requests).toEqual(['PUT','PUT']);
  expect(await page.evaluate(() => JSON.parse(localStorage['furby.backup.v4']).base === localStorage['furby.world.v4'])).toBe(true);
});

test('manual sync clears queued work and recent saves skip repeated resume checks',async({page})=>{
  await open(page);
  await enable(page);
  await page.clock.install();
  const requests = [];
  page.on('request', req => {
    if (req.url().endsWith('/api/save')) requests.push(req.method());
  });
  await page.locator('.careButtons [data-care=clean]').tap();
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  await page.locator('#syncSave').tap();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  const resume = async () => {
    await page.evaluate(() => {
      window.dispatchEvent(new Event('online'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.fastForward(4000);
  };
  await resume();
  expect(requests).toEqual(['PUT']);
  await page.locator('#syncSave').tap();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  expect(requests).toEqual(['PUT','GET']);
  await page.clock.fastForward(60000);
  await resume();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  expect(requests).toEqual(['PUT','GET','GET']);
});

test('hiding flushes local changes and a missing cloud copy does not trigger endless reads',async({page})=>{
  await open(page);
  await enable(page);
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now()+1000));
  const requests = [];
  await page.route('**/api/save', route => {
    const method = route.request().method();
    requests.push(method);
    return method === 'GET' ? route.fulfill({status:404}) : route.continue();
  });
  await page.evaluate(() => {
    document.querySelector('.careButtons [data-care=clean]').click();
    Object.defineProperty(document, 'hidden', {value:true, configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  expect(requests).toEqual(['PUT']);
  await page.clock.fastForward(61000);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.fastForward(100);
  await expect(page.locator('#saveFeedback')).toContainText('No backup found');
  await page.clock.fastForward(61000);
  await expect(page.locator('#saveFeedback')).toContainText('No backup found');
  expect(requests).toEqual(['PUT','GET']);
});

test('offline changes retry, and a conflicting tablet cannot replace newer progress',async({page,context,browser})=>{
  await open(page);
  const code = await enable(page);
  const second = await browser.newPage({hasTouch:true,baseURL:new URL(page.url()).origin});
  try {
    await muteSpeakers(second.context());
    await open(second);
    await recover(second,code);
    await second.locator('#closeSaves').tap();
    await context.setOffline(true);
    await page.locator('.careButtons [data-care=clean]').tap();
    await expect(page.locator('#cloudState')).toHaveText('Sync pending');
    await second.locator('.name').tap();
    await second.locator('#nickname').fill('Sprout');
    await second.locator('#naming button').tap();
    await expect(second.locator('.meadowPick')).toHaveText('Sprout');
    await expect(second.locator('#cloudState')).toHaveText('Cloud saved',{timeout:15000});
    await context.setOffline(false);
    await expect(page.locator('#cloudState')).toHaveText('Review saves');
    await expect(page.locator('#stars')).toContainText('1');
    await page.locator('#settingsButton').tap();
    await page.locator('#saveButton').tap();
    await page.locator('#choices button').first().tap();
    await expect(page.locator('.name')).toContainText('Sprout');
    await page.locator('#erase').tap();
    await expect(page.locator('#cloudState')).toHaveText('Local only');
  } finally {
    await context.setOffline(false);
    await second.close();
  }
});

test('a local file restores without a cloud account, bad files leave progress alone', async({page})=>{
  await open(page);
  await page.locator('.careButtons [data-care=clean]').tap();
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  const wait = page.waitForEvent('download');
  await page.locator('#exportSave').tap();
  const file = await (await wait).path();
  expect(JSON.parse(await readFile(file,'utf8')).version).toBe(4);
  await page.locator('#importSave').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await expect(page.locator('#saveFeedback')).toContainText('supported');
  await page.locator('#closeSaves').tap();
  await page.locator('.careButtons [data-care=food]').tap();
  await page.locator('[data-snack=apple]').tap();
  await expect(page.locator('#stars')).toContainText('2');
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  await page.locator('#importSave').setInputFiles(file);
  await page.locator('#choices button').first().tap();
  await expect(page.locator('#stars')).toContainText('1');
  await expect(page.locator('#cloudState')).toHaveText('Local only');
});

test('D1 keeps only the newest five versions and honours conditional writes',async({request})=>{
  const headers = {Authorization:'Bearer '+crypto.randomUUID().replaceAll('-','').repeat(2)};
  const put = async i=>request.put('/api/save',{headers:{...headers,'If-Match':String(i)},data:String(i).repeat(80)});
  expect((await request.get('/api/save')).status()).toBe(401);
  expect((await request.get('/api/save',{headers})).status()).toBe(404);
  for (let i=0;i<7;i++) expect((await put(i)).status()).toBe(200);
  expect((await put(6)).status()).toBe(409);
  const body = await (await request.get('/api/save',{headers})).json();
  expect(body.snapshots.map(s=>s[0])).toEqual(['6','5','4','3','2']);
  expect((await request.delete('/api/save',{headers:{...headers,'If-Match':'7'}})).status()).toBe(200);
});

test('touch-only garden play survives encrypted recovery with friends and dances intact',async({page})=>{
  await open(page);
  await page.evaluate(()=>{
    localStorage.setItem('furby.world.v4',JSON.stringify({stars:8,pets:[{},{},{}]}));
    window.dispatchEvent(new StorageEvent('storage',{key:'furby.world.v4'}));
  });
  await page.locator('.gardenFoot .openCottages').tap();
  await page.getByRole('button',{name:'Send home · Fin'}).tap();
  await page.locator('.worldTabs [data-tab=play]').tap();
  await page.locator('[data-pal="1"]').tap();
  await page.locator('[data-move=dance]').tap();
  await expect(page.locator('.palInfo')).toContainText('Pip ♡ 1');
  const code = await enable(page);
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await recover(page,code);
  await page.locator('#closeSaves').tap();
  await expect(page.locator('.buddy')).toHaveCount(2);
  await expect(page.locator('.name')).toContainText('Mochi');
  await expect(page.locator('.palInfo')).toContainText('Pip ♡ 1');
  await page.locator('.gardenFoot .openCottages').tap();
  await expect(page.locator('.friends')).toContainText('1 dance learned');
  await expect(page.getByRole('button',{name:'Call out · Fin'})).toBeVisible();
});

test('an unfinished bath survives cloud recovery and can be finished without a toy',async({page})=>{
  await open(page);
  await page.locator('[data-tab=care]').tap();
  await page.locator('[data-room=bath]').tap();
  await page.locator('[data-drop=mild]').tap();
  await page.locator('[data-bath=shampoo]').tap();
  const code=await enable(page);
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await recover(page,code);
  await page.locator('#closeSaves').tap();
  await page.locator('[data-tab=care]').tap();
  await page.locator('[data-room=bath]').tap();
  await expect(page.locator('.bath')).toHaveAttribute('data-phase','brush');
  await page.locator('[data-bath=brush]').tap();
  await page.locator('[data-bath=dry]').tap();
  await expect(page.locator('#stars')).toContainText('1');
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
});

test('Furbish practice earns a sticker and survives reload, file import and cloud recovery',async({page})=>{
  await open(page);
  const code = await enable(page);
  await page.locator('.worldTabs [data-tab=stickers]').tap();
  await page.locator('[data-page=library]').tap();
  await expect(page.locator('[data-example]')).toHaveCount(0);
  await page.locator('[data-filter=Practice]').tap();
  await expect(page.locator('#repeatWord')).toBeHidden();
  for(const [term,answer] of [['Noo-lah','Friend'],['May-may','Love'],['Noo-loo','Happy'],['Noo-lah','Friend']]){
    await expect(page.locator('#clue')).toHaveText(term);
    await page.locator('#meanings').getByRole('button',{name:answer,exact:true}).tap();
    if (await page.locator('#wordDots .known').count()===0) await page.locator('#nextWord').tap();
  }
  await expect(page.locator('#wordResult')).toContainText('New sticker');
  await expect(page.locator('#mastered')).toHaveText('1 of 12 mastered');
  await page.goto('/#play');
  await page.locator('.worldTabs [data-tab=stickers]').tap();
  await expect(page.locator('.earned')).toContainText('First word');
  const scores = ()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v4'])?.furbish);
  const expected = {'Noo-lah':2,'May-may':1,'Noo-loo':1};
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  const downloading=page.waitForEvent('download');
  await page.locator('#exportSave').tap();
  const file=await (await downloading).path();
  await page.reload();
  expect(await scores()).toEqual(expected);
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  await page.locator('#importSave').setInputFiles(file);
  await page.locator('#choices button').first().tap();
  expect(await scores()).toEqual(expected);
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await recover(page,code);
  expect(await scores()).toEqual(expected);
  await page.locator('#closeSaves').tap();
  await page.locator('.worldTabs [data-tab=stickers]').tap();
  await expect(page.locator('.earned')).toContainText('First word');
  await page.locator('[data-page=library]').tap();
  await expect(page.locator('#dictionary li').filter({hasText:'Noo-lah'}).first()).toContainText('✓ Mastered');
  await expect(page.locator('#dictionary li').filter({hasText:'May-may'}).first()).toContainText('1 of 2 correct');
});

test('personality choice and earlier surprises survive a file import and cloud restore',async({page})=>{
  await open(page);
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  const state={stars:0,pets:[{}],style:{id:'cat',found:['dj-0','cat-1']}};
  await page.locator('#importSave').setInputFiles({name:'styles.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:1,time:Date.now(),state}))});
  await page.locator('#choices button').first().tap();
  await page.locator('#closeSaves').tap();
  const picker=page.locator('#world [data-style-picker]');
  await expect(picker).toContainText('Cat');
  const code=await enable(page);
  await picker.tap();
  await expect(page.locator('#previewStyle')).toBeHidden();
  await page.locator('[data-style=dj]').tap();
  await expect(page.locator('#styleHint')).toContainText('Sleepy beats');
  await page.locator('#applyStyle').tap();
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await recover(page,code);
  await page.locator('#closeSaves').tap();
  await expect(picker).toContainText('DJ');
  await page.locator('[data-page=remote]').tap();
  await expect(page.locator('#remote [data-style-picker]')).toContainText('Tap the tummy twice');
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']).style))
    .toEqual({id:'dj',found:['dj-0','cat-1']});
});

test('a full village and a pending trip survive encrypted backup and recovery',async({page})=>{
  await open(page);
  await page.evaluate(()=>{
    const bonds={};
    for(let i=0;i<24;i++) for(let j=0;j<i;j++) bonds[j+'-'+i]=9999;
    const pets=Array.from({length:24},(_,kind)=>({kind,name:'Friend '+kind,trips:9,away:kind<18}));
    localStorage.setItem('furby.world.v4',JSON.stringify({
      stars:35,active:23,pets,play:{eggs:[6,6,6]},garden:{bonds},village:{levels:{dance:3}}
    }));
  });
  await page.reload();
  await page.goto('/#trips');
  await page.locator('[data-place=dance]').tap();
  await page.locator('[data-task=send]').tap();
  const code=await enable(page);
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await recover(page,code);
  await page.locator('#closeSaves').tap();
  await page.goto('/#play');
  await expect(page.locator('.name')).toContainText('Friend 23');
  await expect(page.locator('.buddy')).toHaveCount(6);
  await page.locator('[data-move=dance]').tap();
  await expect(page.locator('.bubble')).toContainText('Friend 23');
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('furby.world.v4')));
  expect(state.pets).toHaveLength(24);
  expect(state.village.trips.dance.helper).toBe(23);
  expect(state.village.levels.dance).toBe(3);
  expect(state.garden.bonds['0-23']).toBe(9999);
  expect(state.garden.learned[20]).toBe(1<<23);
  await expect(page.locator('#traitNews')).toBeEmpty();
  await page.locator('.gardenFoot .openCottages').tap();
  const explorers=page.locator('.traits summary').filter({hasText:'Explorer'});
  await expect(explorers).toHaveCount(6);
  for (let i=0;i<6;i++) {
    await page.locator('.family').nth(i).tap();
    await expect(explorers).toHaveCount(3);
    await page.locator('[data-all]').tap();
  }
  await expect(page.locator('.family.complete')).toHaveCount(6);
  await expect(page.locator('.familyAlbum')).toContainText('Friend 23');
  await expect(page.locator('.nestHint')).toHaveCount(0);
  await page.locator('.worldTabs [data-tab=stickers]').tap();
  await expect(page.locator('.earned').filter({hasText:'family'})).toHaveCount(6);
});

test('an older tab cannot replace a migrated village or re-link an unpaired backup',async({page,context})=>{
  const older=await context.newPage();
  await older.goto('/');
  await older.evaluate(()=>{
    localStorage.setItem('furby.world.v1',JSON.stringify({
      stars:8,pets:[{name:'Pip'},{name:'Dot'}],play:{eggs:[1,0,0]}
    }));
  });
  await open(page);
  await expect(page.locator('.buddy span')).toHaveText(['Pip','Dot']);
  await page.locator('.gardenFoot .openCottages').tap();
  await page.locator('[data-house="0"]').tap();
  await page.getByRole('button',{name:'Call out · Pebble'}).tap();
  await page.locator('[data-friend="2"]').tap();
  await page.locator('#nickname').fill('Rocky');
  await page.locator('#naming button').tap();
  await page.goto('/#trips');
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=send]').tap();
  const village=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('furby.world.v4')));
  const before=await village();
  expect(before.village.trips.tree.helper).toBe(2);
  // Simulate pre-village code saving another turn and changing its cloud link.
  await older.evaluate(()=>{
    localStorage.setItem('furby.world.v1',JSON.stringify({stars:8,pets:[{hugs:1},{}]}));
    localStorage.setItem('furby.backup.v1',JSON.stringify({revision:1,code:'0'.repeat(32),base:''}));
  });
  await expect(page.locator('.talent')).toContainText('Rocky');
  await page.reload();
  await page.goto('/#play');
  await expect(page.locator('.name')).toContainText('Rocky');
  await expect(page.locator('#cloudState')).toHaveText('Local only');
  expect(await village()).toEqual(before);
  await older.close();
});

test('a pending first backup survives the upgrade and syncs with the same recovery code',async({page})=>{
  const code=crypto.randomUUID().replaceAll('-','');
  await open(page);
  await page.evaluate(code=>{
    localStorage.setItem('furby.world.v1',JSON.stringify({stars:4,pets:[{name:'Fern'}]}));
    localStorage.setItem('furby.backup.v1',JSON.stringify({code,revision:0,base:''}));
  },code);
  await page.reload();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await recover(page,code);
  await expect(page.locator('.name')).toContainText('Fern');
  await expect(page.locator('#stars')).toContainText('4');
  await page.locator('#erase').tap();
  await expect(page.locator('#cloudState')).toHaveText('Local only');
});

test('a v1 to v3 backup history upgrades in place and rejects older clients',async({page,request})=>{
  // Use a single mixed history so all clients see the same revision.
  const code=crypto.randomUUID().replaceAll('-','');
  const digest=async tag=>Buffer.from(await crypto.subtle.digest('SHA-256',Buffer.from(tag+':'+code)));
  const headers={Authorization:'Bearer '+(await digest('access')).toString('hex')};
  const key=await crypto.subtle.importKey('raw',await digest('encrypt'),'AES-GCM',false,['encrypt']);
  const state={stars:3,pets:[{name:'Sprout'},{}],play:{eggs:[1,0,0]}};
  const oldHeaders=(version,revision)=>({...headers,'If-Match':String(revision),
    ...(version>1?{'X-Furby-Save-Version':String(version)}:{})});
  const snapshots={};
  for (const version of [1,2,3]) {
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const clear=Buffer.from(JSON.stringify({version,time:Date.now(),state}));
    const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,clear);
    const data=Buffer.concat([iv,Buffer.from(encrypted)]).toString('base64');
    snapshots[version]=data;
    const put=await request.put('/api/save',{headers:oldHeaders(version,version-1),data});
    expect(put.status()).toBe(200);
  }
  const read=async()=> (await request.get('/api/save',{headers})).json();

  await open(page);
  await page.evaluate(({state,code})=>{
    const base=JSON.stringify(state);
    localStorage.setItem('furby.world.v3',base);
    localStorage.setItem('furby.backup.v3',JSON.stringify({code,revision:3,base}));
  },{state,code});
  await page.reload();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  await expect(page.locator('.name')).toContainText('Sprout');
  expect(await page.evaluate(()=>localStorage.getItem('furby.backup.v3'))).toBeNull();
  await page.locator('.careButtons [data-care=clean]').tap();
  await page.goto('/#trips');
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=extra]').tap();
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  await page.locator('#syncSave').tap();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  const upgraded=await read();
  expect(upgraded.revision).toBe(4);
  expect(upgraded.snapshots.slice(1)).toEqual([snapshots[3],snapshots[2],snapshots[1]]);
  for (const version of [1,2,3]) {
    const headers=oldHeaders(version,upgraded.revision);
    expect((await request.put('/api/save',{headers,data:snapshots[version]})).status()).toBe(409);
    expect((await request.delete('/api/save',{headers})).status()).toBe(409);
  }

  await page.locator('#unlink').tap();
  await page.reload();
  await expect(page.locator('#cloudState')).toHaveText('Local only');
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  const restored=page.waitForResponse(res=>res.url().endsWith('/api/save') && res.request().method()==='GET');
  await recover(page,code);
  expect(await (await restored).json()).toEqual(upgraded);
  const saved=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  expect(saved.village.trips.tree).toMatchObject({helper:0,item:'juice'});
  expect(saved.play.egglets).toBe(3);
  await page.locator('#versions').tap();
  await expect(page.locator('#choices button')).toHaveCount(4);
  await page.locator('#choices button').last().tap();
  await expect(page.locator('#cloudState')).toHaveText('Cloud saved');
  await expect(page.locator('.helper option:checked')).toHaveText('Sprout');
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']).village.trips)).toEqual({});
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.backup.v4']).revision)).toBe(5);
  expect((await request.put('/api/save',{headers:oldHeaders(3,5),data:snapshots[3]})).status()).toBe(409);
  await page.locator('#erase').tap();
  await expect(page.locator('#cloudState')).toHaveText('Local only');
});

test('an older save file keeps the original supplies and an unfinished trip',async({page})=>{
  await open(page);
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  const state={stars:0,pets:[{}],village:{bag:{fruit:8,soap:4,medicine:2},trips:{tree:{helper:0,end:1}}}};
  await page.locator('#importSave').setInputFiles({name:'old-bag.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:2,time:Date.now(),state}))});
  await page.locator('#choices button').first().tap();
  await page.locator('#closeSaves').tap();
  await page.goto('/#trips');
  await page.locator('[data-place=tree]').tap();
  await page.locator('[data-task=collect]').tap();
  const saved=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  expect(saved.village.bag).toEqual({fruit:10,soap:4,medicine:2,juice:0,shampoo:0,balm:0});
});

test('a v3 tab cannot overwrite newly earned Egglets or an unfinished shell',async({page,context})=>{
  const older=await context.newPage();
  await older.goto('/');
  await older.evaluate(()=>{
    localStorage.setItem('furby.world.v2',JSON.stringify({pets:[{name:'Old'}]}));
    localStorage.setItem('furby.world.v3',JSON.stringify({
      stars:2,pets:[{name:'Fern'}],play:{ready:1,cracks:2}
    }));
  });
  await open(page);
  await expect(page.locator('.name')).toContainText('Fern');
  await page.locator('.careButtons [data-care=clean]').tap();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  expect((await saved()).play).toMatchObject({egglets:3,ready:1,cracks:2});
  // The pre-Egglet client saves only the fields it understands.
  await older.evaluate(()=>{
    const old=JSON.parse(localStorage['furby.world.v3']);
    old.pets[0].hugs=1;
    old.play={ready:0,cracks:-1};
    localStorage.setItem('furby.world.v3',JSON.stringify(old));
  });
  await page.reload();
  await page.locator('.careButtons [data-care=clean]').tap();
  expect((await saved()).play).toMatchObject({egglets:3,ready:1,cracks:2});
  await older.close();
});

test('a v3 file restores Egglets when present and preserves the waiting egg',async({page})=>{
  await open(page);
  await page.locator('#settingsButton').tap();
  await page.locator('#saveButton').tap();
  const state={stars:2,pets:[{name:'Pip'}],play:{egglets:7,ready:1,cracks:1}};
  await page.locator('#importSave').setInputFiles({name:'v3.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:3,time:Date.now(),state}))});
  await page.locator('#choices button').first().tap();
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']).play)).toMatchObject(state.play);
});

test('a v2 tab cannot strip new supplies or change an unfinished balm trip',async({page,context})=>{
  const older=await context.newPage();
  await older.goto('/');
  await older.evaluate(()=>{
    localStorage.setItem('furby.world.v1',JSON.stringify({stars:0,pets:[{name:'Old'}]}));
    localStorage.setItem('furby.world.v2',JSON.stringify({
      stars:0,pets:[{name:'Fern'}],village:{bag:{fruit:4,soap:3,medicine:2}}
    }));
  });
  await open(page);
  await expect(page.locator('.name')).toContainText('Fern');
  await page.clock.install();
  await page.goto('/#trips');
  for (const id of ['tree','bloom','gems']) {
    await page.locator('[data-place='+id+']').tap();
    await page.locator('[data-task=extra]').tap();
    if (id==='gems') break;
    await page.clock.fastForward(11000);
    await page.locator('[data-task=collect]').tap();
  }
  await older.evaluate(()=>{
    const world=JSON.parse(localStorage['furby.world.v2']);
    world.pets[0].hugs=1;
    localStorage.setItem('furby.world.v2',JSON.stringify(world));
  });
  await page.reload();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  expect((await saved()).village.trips.gems.item).toBe('balm');
  await page.clock.fastForward(11000);
  await page.locator('[data-place=gems]').tap();
  await page.locator('[data-task=collect]').tap();
  expect((await saved()).village.bag).toEqual({fruit:4,soap:3,medicine:2,juice:1,shampoo:1,balm:1});
  await older.close();
});
