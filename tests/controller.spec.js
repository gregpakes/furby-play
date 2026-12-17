import { theatreMedia } from '../public/theatre-media.js';
import { test, expect, enterWorld, worldReady, backpack } from './fixtures.js';
import { stops } from '../meadow/trail.js';

async function installBluetooth(page) {
  await page.addInitScript(() => {
    const calls = window.calls = { picks: 0, connects: [], writes: [], busy: false };
    function makeDevice(id) {
      const device = new EventTarget();
      device.id = id;
      device.name = 'Furby';
      device.gatt = {
        connected: false,
        async connect() {
          calls.connects.push(id);
          if (window.asleep) throw Error('out of range');
          this.connected = true;
          return this;
        },
        disconnect() {
          this.connected = false;
          device.dispatchEvent(new Event('gattserverdisconnected'));
        },
        async getPrimaryService(uuid) {
          if (uuid !== 'dab91435-b5a1-e29c-b041-bcd562613bde') throw Error('Unknown service');
          return {
            async getCharacteristic(uuid) {
              if (uuid === 'dab91382-b5a1-e29c-b041-bcd562613bde') {
                if(window.writeOnly)throw Error('Notifications unavailable');
                const listener = window.listener = new EventTarget();
                listener.startNotifications = async () => {};
                window.report = (data) => {
                  listener.value = new DataView(new Uint8Array(data).buffer);
                  listener.dispatchEvent(new Event('characteristicvaluechanged'));
                };
                return listener;
              }
              if (uuid !== 'dab91383-b5a1-e29c-b041-bcd562613bde') throw Error('Unknown characteristic');
              return {
                async writeValue(data) {
                  if (calls.busy || !device.gatt.connected) throw Error('Cannot write');
                  if (window.beforeWrite) await window.beforeWrite([...data]);
                  calls.busy = true;
                  await new Promise(resolve => setTimeout(resolve, 15));
                  calls.writes.push([...data]);
                  calls.busy = false;
                }
              };
            }
          };
        }
      };
      return device;
    }
    const toy = window.toy = makeDevice('our-toy');
    const other = window.other = makeDevice('another-toy');
    Object.defineProperty(navigator, 'bluetooth', { value: {
      async requestDevice(options) {
        calls.picks++;
        if (options.filters[0].name !== 'Furby') throw Error('Wrong filter');
        return window.pick ? window.pick() : toy;
      },
      async getDevices() {
        return localStorage.revoked ? [other] : [other, toy];
      }
    }});
  });
}

async function mockBluetooth(page) {
  await installBluetooth(page);
  await page.goto('/#remote');
  await page.getByRole('button', {name:'Connect Furby'}).tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  // The dialog's close handler refreshes the active screen. Let it finish
  // before a test opens World and sends the first sensor report.
  await page.locator('#firstHello').evaluate(dialog=>{
    dialog.addEventListener('close',()=>window.helloClosed=true,{once:true});
  });
  await page.locator('#startPlay').tap();
  await page.waitForFunction(()=>window.helloClosed);
}

test('first visit guides pairing, demonstrates both directions and skips the intro on return',async({page})=>{
  await installBluetooth(page);
  await page.goto('/');
  await expect(page.locator('#primary')).toBeHidden();
  await page.getByRole('button',{name:'Connect my Furby'}).tap();
  await expect(page.locator('#firstPair')).toContainText('2016 Furby Connect');
  expect(await page.evaluate(()=>calls.picks)).toBe(0);
  await page.locator('#retry').tap();
  const hello = page.getByRole('dialog',{name:'You’re connected!'});
  await expect(hello).toBeVisible();
  await expect(page.locator('#welcome')).toBeHidden();
  await expect(page.locator('#previewBanner')).toBeHidden();
  await hello.getByRole('button',{name:'Light up & say hi'}).tap();
  await expect.poll(()=>page.evaluate(()=>calls.writes.filter(b=>b[0]!==32))).toEqual([[20,0,0,255],[19,0,39,3,1,1]]);
  await page.evaluate(()=>report([33,0,16]));
  await expect(hello).toContainText('Now pat');
  await page.evaluate(()=>report([33,0,1]));
  await expect(hello).toContainText('You did it!');
  await hello.getByRole('button',{name:'Start playing'}).tap();
  await expect(page.locator('#home')).toBeVisible();
  await expect(page.locator('#palette [aria-label=Blue]')).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Connected');
  await expect(hello).toBeHidden();
  await expect(page.locator('#welcome')).toBeHidden();
  expect(await page.evaluate(()=>calls.picks)).toBe(0);
  await expect(page.locator('#home')).toBeVisible();
  await page.locator('#connect').tap();
  await expect(page.locator('#status')).toHaveText('Preview');
});

test('the welcome screen offers an iPad guide and remembers a playable preview',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'bluetooth',{value:undefined}));
  await page.goto('/');
  for (const [width,height] of [[1024,768],[768,1024],[390,844],[320,568]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('#getStarted')).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
  await page.locator('#welcomeHelp').tap();
  await expect(page.locator('#setup')).toBeVisible();
  await page.locator('#close').tap();
  await page.getByRole('button',{name:'Explore without a Furby'}).tap();
  await page.locator('#home [data-launch=remote]').tap();
  await expect(page.locator('#previewBanner')).toBeVisible();
  await page.locator('#tickle').tap();
  await expect(page.locator('#words')).toHaveText('Hee hee!');
  await page.reload();
  await expect(page.locator('#welcome')).toBeHidden();
  await page.locator('#previewHelp').tap();
  await expect(page.locator('#setup')).toBeVisible();
  await page.locator('#close').tap();
  await page.locator('#settingsButton').tap();
  await page.locator('#revisit').tap();
  await expect(page.locator('#welcome')).toBeVisible();
});

test('welcome and Home both open the full Movie Theatre without pairing',async({page})=>{
  await installBluetooth(page);
  await page.goto('/');
  const welcome = page.locator('#welcome');
  await expect(welcome.getByRole('heading',{name:'Bring your Furby Connect back to life!'})).toBeVisible();
  await expect(welcome).toContainText('2016 Furby Connect');
  await expect(welcome).toContainText('66 clips');
  await welcome.getByRole('link',{name:'Movie Theatre'}).tap();
  const theatre = page.getByRole('region',{name:'Movie Theatre'});
  await expect(theatre.locator('option:checked')).toHaveText('All 66 clips');
  await page.goBack();
  await expect(welcome).toBeVisible();
  await page.locator('#explore').tap();
  await page.getByRole('link',{name:'Movie Theatre'}).tap();
  await expect(theatre).toBeVisible();
  expect(await page.evaluate(()=>calls.picks)).toBe(0);
});

test('a remembered toy can revisit the introduction and reconnect without closing it',async({page})=>{
  await installBluetooth(page);
  await page.addInitScript(()=>localStorage.setItem('furby.device','our-toy'));
  await page.goto('/#welcome');
  await expect(page.getByRole('button',{name:'Disconnect'})).toBeVisible();
  await expect(page.locator('#welcome')).toBeVisible();
  await expect(page.locator('#firstHello')).toBeHidden();
  await expect(page.locator('#getStarted')).toBeHidden();
  await page.getByRole('link',{name:'Go to Home'}).tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.getByRole('link',{name:'About Furby Play'}).tap();
  await expect(page.locator('#welcomeTitle')).toBeFocused();
  await page.goBack();
  await page.locator('#settingsButton').tap();
  await page.getByRole('button',{name:'Welcome screen'}).tap();
  await expect(page.locator('#welcome')).toBeVisible();
  await page.getByRole('link',{name:'Go to Home'}).tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await page.evaluate(()=>[calls.picks,calls.connects])).toEqual([0,['our-toy']]);
});

test('the welcome link still offers Connect Furby when permission has expired',async({page})=>{
  await installBluetooth(page);
  await page.addInitScript(()=>{
    localStorage.setItem('furby.device','our-toy');
    localStorage.revoked = 'yes';
  });
  await page.goto('/#welcome');
  await expect(page.locator('#notice')).toContainText('permission again');
  await expect(page.locator('#welcome')).toBeVisible();
  await page.getByRole('button',{name:'Connect Furby'}).tap();
  await expect(page.getByRole('button',{name:'Disconnect'})).toBeVisible();
  await expect(page.locator('#welcome')).toBeVisible();
});

test('cancelling the picker keeps the welcome choices and saved worlds skip them',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'bluetooth',{value:{
    async requestDevice(){ throw new DOMException('Cancelled','NotFoundError'); }
  }}));
  await page.goto('/');
  await page.locator('#getStarted').tap();
  await page.locator('#retry').tap();
  await expect(page.locator('#notice')).toContainText('No Furby selected');
  await expect(page.locator('#getStarted')).toHaveText('Connect my Furby');
  await expect(page.locator('#explore')).toBeVisible();
  await page.evaluate(()=>localStorage.setItem('furby.world.v4',JSON.stringify({stars:4})));
  await page.reload();
  await page.locator('#home [data-launch=world]').tap();
  await expect(page.locator('#meadow output')).toHaveText('4');
  await expect(page.locator('#welcome')).toBeHidden();
});

test('exploring cancels a pending connection even if Bluetooth finishes late',async({page})=>{
  await installBluetooth(page);
  await page.goto('/');
  await page.evaluate(()=>{
    const connect = toy.gatt.connect.bind(toy.gatt);
    toy.gatt.connect = () => new Promise(resolve=>{
      window.finishConnection = () => resolve(connect());
    });
  });
  await page.locator('#getStarted').tap();
  await page.locator('#retry').tap();
  await page.waitForFunction(()=>!!window.finishConnection);
  await page.locator('#explore').tap();
  await page.evaluate(()=>finishConnection());
  await expect(page.locator('#status')).toHaveText('Preview');
  await expect(page.locator('#home')).toBeVisible();
  await expect(page.locator('#firstHello')).toBeHidden();
  expect(await page.evaluate(()=>[toy.gatt.connected,localStorage.getItem('furby.device')])).toEqual([false,null]);
  await page.reload();
  await page.locator('#home [data-launch=remote]').tap();
  expect(await page.evaluate(()=>calls.connects)).toEqual([]);
  await page.locator('#connect').tap();
  await expect(page.locator('#firstHello')).toBeVisible();
});

test('first pairing in Fishing restarts with the toy and saves the greeting for Remote',async({page})=>{
  await page.clock.install();
  await installBluetooth(page);
  await page.goto('/#games');
  await page.locator('[data-club=fishing]').tap();
  await expect(page.locator('#call')).toHaveText('Wait for a bite…');
  await page.locator('#connect').tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await expect(page.locator('#firstHello')).toBeHidden();
  await expect(page.locator('#hands')).toBeVisible();
  await page.clock.runFor(3200);
  await page.evaluate(()=>report([33,0,16]));
  await expect(page.locator('#call')).toContainText('Press my tongue');
  await page.locator('[data-page=remote]').tap();
  await expect(page.locator('#firstHello')).toBeVisible();
  await page.locator('#startPlay').tap();
  await page.locator('[data-page=remote]').tap();
  await expect(page.locator('#firstHello')).toBeHidden();
});

test('pairing in World keeps the trail open and disconnect clears the deferred greeting',async({page})=>{
  await installBluetooth(page);
  await enterWorld(page);
  await page.keyboard.press('i');
  await page.locator('#connect').tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await expect(page.locator('#firstHello')).toBeHidden();
  await page.locator('[data-care-bag]').tap();
  await page.locator('[data-destination=cannon]').tap();
  await page.locator('[data-treat=melon]').tap();
  await expect(page.locator('[data-meadow=fire]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('#connect').tap();
  await page.locator('#worldHome').tap();
  await page.locator('[data-launch=remote]').tap();
  await expect(page.locator('#previewBanner')).toBeVisible();
  await expect(page.locator('#firstHello')).toBeHidden();
  await page.locator('#connect').tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await expect(page.locator('#firstHello')).toBeHidden();
});

test('reopens with the right toy and no picker, even with identical names', async ({page}) => {
  await mockBluetooth(page);
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await page.evaluate(() => calls.picks)).toBe(0);
  expect(await page.evaluate(() => calls.connects)).toEqual(['our-toy']);
  await page.getByRole('button', {name:'Blue'}).tap();
  await page.getByRole('button', {name:'Say hi'}).tap();
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b => b[0] !== 32).slice(0, 2)))
    .toEqual([[20,0,0,255], [19,0,39,3,1,1]]);
});

test('connection diagnostics distinguish a missed reaction from a lost link across activities',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.clock.runFor(100);
  await page.evaluate(()=>{
    report([34,1,2]);
    window.attempts=0;
    window.beforeWrite=([command])=>{
      if (command===19 && ++attempts===1) throw Error('private bridge details');
    };
    Object.defineProperty(navigator,'clipboard',{value:{writeText:text=>window.copied=text}});
  });
  await page.locator('#hello').tap();
  await page.locator('[data-mode=cafe]').tap();
  await page.locator('#apple').tap();
  await page.clock.runFor(500);
  expect(await page.evaluate(()=>[attempts,calls.connects.length])).toEqual([2,1]);
  expect(await page.evaluate(()=>calls.writes.filter(b=>b[0]===19))).toEqual([[19,0,14,0,0,1]]);
  await page.locator('#status button').tap();
  await page.locator('#diagnostics summary').tap();
  const log=page.locator('#linkLog');
  await expect(log).toHaveValue(/play · Reaction failed/);
  await expect(log).toHaveValue(/play · Switching to cafe/);
  await expect(log).toHaveValue(/cafe · Reaction succeeded/);
  await expect(page.locator('#linkSummary')).toContainText(/Last reply \d+s ago/);
  await page.evaluate(()=>toy.gatt.disconnect());
  await expect(log).toHaveValue(/Browser reported a Bluetooth disconnect/);
  await expect(log).toHaveValue(/Retry in 1s/);
  await page.clock.runFor(1200);
  await expect(page.locator('#status')).toHaveText('Connected');
  await expect(log).toBeVisible();
  await page.locator('#copyLog').tap();
  const copied=await page.evaluate(()=>window.copied);
  expect(copied).toEqual(await log.inputValue());
  expect(copied).not.toMatch(/our-toy|private bridge details|34,1,2/);
  await page.locator('#clearLog').tap();
  await expect(log).toHaveValue('');
});

test('a slow write holds the queue without overlap, a stuck write eventually reconnects',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.clock.runFor(100);
  await page.evaluate(()=>{
    window.sent=[];
    window.beforeWrite=([command])=>{
      sent.push(command);
      if (command===19) return new Promise(resolve=>window.release=resolve);
    };
  });
  await page.locator('#hello').tap();
  await page.locator('[aria-label=Blue]').tap();
  await page.clock.runFor(4500);
  expect(await page.evaluate(()=>sent)).toEqual([19]);
  await page.evaluate(()=>release());
  await page.clock.runFor(100);
  expect(await page.evaluate(()=>sent)).toEqual([19,20,32]);
  await page.locator('#hello').tap();
  await page.clock.runFor(8100);
  await expect(page.locator('#status')).toHaveText('Reconnecting…');
  await page.clock.runFor(1100);
  await page.evaluate(()=>release());
  await page.clock.runFor(100);
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await page.evaluate(()=>calls.connects.length)).toBe(2);
  await page.locator('#status button').tap();
  await page.locator('#diagnostics summary').tap();
  await expect(page.locator('#linkLog')).toHaveValue(/Reaction stalled for 8s/);
});

test('a successful write resets the keepalive failure count before three consecutive failures',async({page})=>{
  await page.clock.install({time:new Date('2026-01-01T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await mockBluetooth(page);
  await page.evaluate(()=>{
    window.pings=0;
    window.beforeWrite=([cmd,mode])=>{
      if (cmd===32 && mode===6) {
        window.pings++;
        throw Error('Busy');
      }
    };
  });
  await page.clock.runFor(4100);
  expect(await page.evaluate(()=>pings)).toBe(2);
  await page.locator('#hello').tap();
  await page.clock.runFor(3500);
  expect(await page.evaluate(()=>calls.connects.length)).toBe(1);
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.clock.runFor(3000);
  await expect(page.locator('#status')).toHaveText('Reconnecting…');
  await page.clock.runFor(1300);
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await page.evaluate(()=>[calls.picks,calls.connects.length])).toEqual([1,2]);
});

test('retries after sleep and handles a missed disconnect when returning', async ({page}) => {
  await mockBluetooth(page);
  await page.evaluate(() => { window.asleep = true; toy.gatt.disconnect(); });
  await expect(page.locator('#status')).toHaveText('Reconnecting…');
  await expect.poll(() => page.evaluate(() => calls.connects.length)).toBe(2);
  await page.evaluate(() => { window.asleep = false; });
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.evaluate(() => {
    toy.gatt.connected = false;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => page.evaluate(() => calls.connects.length)).toBe(4);
  expect(await page.evaluate(() => calls.picks)).toBe(1);
});

test('choose another Furby interrupts retries and remembers the new toy on reload', async ({page}) => {
  await page.clock.install();
  await mockBluetooth(page);
  await page.locator('[data-page=home]').tap();
  await page.evaluate(() => {
    window.asleep = true;
    toy.gatt.disconnect();
    window.pick = () => new Promise(resolve => window.selectOther = () => resolve(other));
  });
  await page.clock.runFor(1100);
  await expect(page.locator('#status')).toHaveText('Reconnecting…');
  expect(await page.evaluate(() => calls.picks)).toBe(1);
  const choose = page.getByRole('button', {name:'Choose another Furby'});
  await expect(choose).toBeInViewport({ratio:1});
  await choose.tap();
  await expect(page.locator('#status')).toHaveText('Connecting…');
  await expect(choose).toBeHidden();
  await page.clock.runFor(3000);
  expect(await page.evaluate(() => calls.connects)).toEqual(['our-toy','our-toy']);
  await page.evaluate(() => { window.asleep = false; selectOther(); });
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await page.evaluate(() => [calls.picks, toy.gatt.connected, other.gatt.connected])).toEqual([2,false,true]);
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await page.evaluate(() => [calls.picks,calls.connects])).toEqual([0,['another-toy']]);
});

test('a late reconnect cannot replace the Furby chosen while it was pending', async ({page}) => {
  await mockBluetooth(page);
  await page.evaluate(() => {
    window.pick = () => other;
    const connect = toy.gatt.connect.bind(toy.gatt);
    toy.gatt.connect = () => new Promise(resolve => window.finish = () => resolve(connect()));
    toy.gatt.disconnect();
  });
  await page.waitForFunction(() => !!window.finish);
  await page.getByRole('button', {name:'Choose another Furby'}).tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.evaluate(() => finish());
  expect(await page.evaluate(() => [toy.gatt.connected,other.gatt.connected,localStorage['furby.device']]))
    .toEqual([false,true,'another-toy']);
});

test('a cancelled or failed switch keeps the previous Furby available for manual reconnect', async ({page}) => {
  await page.clock.install();
  await mockBluetooth(page);
  await page.evaluate(() => {
    window.pick = () => { throw new DOMException('Cancelled','NotFoundError'); };
  });
  await page.getByRole('button', {name:'Connected',exact:true}).tap();
  const choose = page.getByRole('button', {name:'Choose another Furby'});
  await choose.tap();
  await expect(page.locator('#notice')).toContainText('No Furby selected');
  await page.evaluate(() => {
    window.pick = () => other;
    window.asleep = true;
  });
  await choose.tap();
  await expect(page.locator('#notice')).toContainText('couldn’t connect');
  await page.evaluate(() => { window.asleep = false; window.dispatchEvent(new Event('pageshow')); });
  await page.clock.runFor(14000);
  expect(await page.evaluate(() => calls.connects)).toEqual(['our-toy','another-toy']);
  await page.getByRole('button', {name:'Reconnect',exact:true}).tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await page.evaluate(() => [calls.picks,toy.gatt.connected])).toEqual([3,true]);
});

test('manual disconnect persists, reconnect reuses permission, forget clears the saved choice', async ({page}) => {
  await mockBluetooth(page);
  await page.getByText('Disconnect', {exact:true}).tap();
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Preview');
  await page.getByText('Reconnect', {exact:true}).tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await page.evaluate(() => calls.picks)).toBe(0);
  await page.getByRole('button',{name:'Connected',exact:true}).tap();
  await page.locator('#forget').tap();
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Preview');
  await expect(page.locator('#connect')).toHaveText('Connect Furby');
  expect(await page.evaluate(() => localStorage.getItem('furby.device'))).toBeNull();
});

test('revoked permission does not silently select a different toy', async ({page}) => {
  await mockBluetooth(page);
  await page.evaluate(() => { localStorage.revoked = 'true'; });
  await page.reload();
  await expect(page.locator('#notice')).toContainText('permission');
  expect(await page.evaluate(() => calls.connects)).toEqual([]);
  await page.locator('#connect').tap();
  await expect(page.locator('#status')).toHaveText('Connected');
});

test('preview works without Bluetooth and provides iPad setup help', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'bluetooth', {value:undefined}));
  await page.goto('/#remote');
  await page.locator('#tickle').tap();
  await expect(page.locator('#words')).toHaveText('Hee hee!');
  await page.locator('#connect').tap();
  await expect(page.locator('#connectGuide')).toContainText('beacio');
  await page.locator('#close').tap();
  for (const [width, height] of [[768,1024], [1024,768], [390,844], [320,640]]) {
    await page.setViewportSize({width, height});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width >= 768) expect(await page.locator('#actions').evaluate(node => node.getBoundingClientRect().bottom)).toBeLessThan(height);
  }
});

test('beacio becoming available updates help and waits for a tap before opening the picker', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'bluetooth', {value:undefined}));
  await page.goto('/#remote');
  await page.locator('#connect').tap();
  await expect(page.locator('#support')).toContainText('unavailable in this tab');
  await expect(page.locator('#setup')).toBeVisible();
  await page.evaluate(() => {
    window.picks = 0;
    Object.defineProperty(navigator, 'beacio', {value:{
      async requestDevice() {
        window.picks++;
        throw new DOMException('Cancelled', 'NotFoundError');
      }
    }});
    window.dispatchEvent(new Event('beacio:extension:ready'));
  });
  await expect(page.locator('#setup')).toBeHidden();
  await expect(page.locator('#support')).toContainText('beacio is ready');
  expect(await page.evaluate(() => window.picks)).toBe(0);
  await page.locator('#retry').tap();
  await expect(page.locator('#notice')).toContainText('No Furby selected');
  expect(await page.evaluate(() => window.picks)).toBe(1);
});

test('Home Screen web app without the extension explains how to switch to Safari', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'bluetooth', {value:undefined});
    Object.defineProperty(navigator, 'standalone', {value:true});
  });
  await page.goto('/#remote');
  await page.locator('#connect').tap();
  await expect(page.locator('#shortcut')).toContainText('Open as Web App');
  await expect(page.locator('#shortcut')).toBeVisible();
  await expect(page.getByRole('link', {name:'Open in Safari'})).toHaveAttribute('href', 'x-safari-https://furby-play.com/');
  await expect(page.locator('#setup')).toBeHidden();
});

test('an inactive extension shows permission guidance without an install link', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'bluetooth', {value:undefined}));
  await page.goto('/#remote');
  await page.evaluate(() => { document.documentElement.dataset.beacioInstalled = 'true'; });
  await page.locator('#connect').tap();
  await expect(page.locator('#support')).toContainText('beacio is detected');
  await expect(page.locator('#store')).toBeHidden();
  await expect(page.locator('#retry')).toHaveText('Reload page');
});

test('the guide describes the iPad permissions and bookmark before pairing', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'bluetooth', {value:undefined}));
  await page.goto('/#remote');
  await page.locator('#settingsButton').tap();
  await page.getByRole('button', {name:'How to connect'}).tap();
  await expect(page.locator('#setup')).toContainText('Other Websites');
  await expect(page.locator('#setup')).toContainText('Allow Extension');
  await page.getByText('Save to the iPad Home Screen').tap();
  await expect(page.locator('#homeHelp p')).toBeVisible();
  await expect(page.locator('#homeHelp p')).toContainText('Open as Web App');
  await expect(page.locator('#testLight')).toBeHidden();
});

test('the connected guide tests the real antenna command and returns to play', async ({page}) => {
  await mockBluetooth(page);
  await page.getByRole('button',{name:'Connected',exact:true}).tap();
  await expect(page.locator('#firstPair')).toBeHidden();
  await page.getByRole('button', {name:'Turn antenna blue'}).tap();
  await expect(page.locator('#connectGuide')).toBeHidden();
  await expect(page.getByRole('button', {name:'Blue'})).toHaveAttribute('aria-pressed','true');
  await expect.poll(() => page.evaluate(() => calls.writes)).toContainEqual([20,0,0,255]);
});

test('a refused Bluetooth prompt leads to the permission instructions', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'bluetooth', {value:{
    async requestDevice() { throw new DOMException('Denied', 'NotAllowedError'); }
  }}));
  await page.goto('/#remote');
  await page.locator('#settingsButton').tap();
  await page.locator('#help').tap();
  await expect(page.locator('#firstPair')).toContainText('green dot');
  await page.locator('#retry').tap();
  await expect(page.locator('#notice')).toContainText('Bluetooth access was blocked');
  await page.locator('#settingsButton').tap();
  await page.locator('#help').tap();
  await expect(page.locator('#trouble')).toHaveAttribute('open','');
  await expect(page.locator('#trouble')).toContainText('Privacy & Security');
});

async function openPiano(page) {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:540,height:390});
  await page.goto('/#music');
  await worldReady(page);
  await expect(page.locator('#piano')).toHaveClass(/projected/,{timeout:25000});
}

test('piano pairs each light with a note and stops replay on leaving the keyboard', async ({page}) => {
  await page.clock.install();
  await mockBluetooth(page);
  await openPiano(page);
  await expect(page.locator('#singAlong')).toBeChecked();
  await page.getByRole('button', {name:'Do', exact:true}).tap();
  await page.getByRole('button', {name:'High Do'}).tap();
  await expect(page.locator('#melody')).toHaveText('Do · Do↑');
  const pair = [[20,255,0,90],[19,0,71,0,0,0]];
  const expected = [...pair,[20,145,0,255],[19,0,71,0,0,7]];
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b => b[0]!==32))).toEqual(expected);
  await page.clock.runFor(2000);
  await page.locator('#replay').tap();
  await page.clock.runFor(100);
  await page.goBack();
  await page.locator('[data-page=remote]').tap();
  await page.locator('[data-mode=cafe]').tap();
  await page.clock.fastForward(1500);
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b => b[0]!==32))).toEqual([...expected,...pair]);
  await openPiano(page);
  await page.locator('#clear').tap();
  await expect(page.locator('#replay')).toBeDisabled();
});

for (const connected of [false,true]) test('Web Audio fallback schedules all eight pitches if the media player fails, connected = '+connected, async ({page}) => {
  await page.addInitScript(() => {
    window.Audio = class { play() { throw Error('No media output'); } pause() {} };
    window.played = []; window.times = [];
    window.AudioContext = class {
      currentTime = 0;
      state = 'running';
      createGain() {
        return {gain:{setValueAtTime(){}, linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){}}, connect(){}};
      }
      createOscillator() {
        return {frequency:{}, connect(g){return g;}, start(t){window.played.push(this.frequency.value); window.times.push(t);}, stop(){}};
      }
    };
  });
  if (connected) await mockBluetooth(page);
  else await page.goto('/#remote');
  await openPiano(page);
  if (connected) await page.locator('#singAlong').uncheck();
  for (const key of [7,0,1,2,3,4,5,6,7]) await page.locator('.key').nth(key).tap();
  await expect(page.locator('#melody')).toHaveText('Do · Re · Mi · Fa · Sol · La · Ti · Do↑');
  const scale = [261.63,293.66,329.63,349.23,392,440,493.88,523.25];
  const pitches = () => page.evaluate(() => played.filter((v,i)=>i%4===0));
  expect(await pitches()).toEqual([523.25,...scale]);
  await page.locator('#replay').tap();
  expect(await pitches()).toEqual([523.25,...scale,...scale]);
  const at = await page.evaluate(()=>times.filter((v,i)=>i%4===0).slice(9));
  at.forEach((t,i)=>expect(t).toBeCloseTo(.012+i*.48));
  if (connected) {
    await page.evaluate(()=>report([33,0,1]));
    await expect(page.locator('#replay')).toHaveText('Stop');
    expect(await page.evaluate(()=>calls.writes.filter(b=>b[0]===19))).toEqual([]);
  }
  await page.locator('#replay').tap();
  await expect(page.locator('#replay')).toHaveText('Play back');
});

test('café and care use distinct built-in reactions and preserve the original controls', async ({page}) => {
  await mockBluetooth(page);
  for (const mode of ['cafe','care','play']) {
    await page.locator('[data-mode='+mode+']').tap();
    await expect(page.locator('#actions button')).toHaveCount(6);
    if (mode === 'play') await page.locator('#hello').tap();
    else for (const button of await page.locator('#actions button').all()) await button.tap();
  }
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b => b[0]===19).map(b=>b.slice(2)))).toEqual([
    [14,0,0,1],[24,1,5,3],[26,0,0,0],[56,3,10,0],[56,3,13,0],[15,0,1,0],
    [56,1,1,0],[56,1,0,0],[56,2,2,2],[12,1,0,6],[12,2,1,1],[12,2,0,2],[39,3,1,1]
  ]);
});

test('Furby says scores new sensor presses and returns to physical play after five', async ({page}) => {
  await mockBluetooth(page);
  await page.goto('/#games');
  await page.locator('[data-mode=game]').tap();
  await expect.poll(() => page.evaluate(() => calls.writes)).toContainEqual([32,13]);
  const flags = {head:1, tummy:2, side:4, antenna:64};
  await page.evaluate(() => {report([0x22,0,255]); report([0x21]);});
  for (let turn=0;turn<5;turn++) {
    await expect(page.locator('#prompt')).toHaveText(/my/);
    const prompt = await page.locator('#prompt').innerText();
    const part = Object.keys(flags).find(key=>prompt.includes(key));
    const mask = flags[part];
    if (turn === 0) {
      await page.evaluate(() => report([33,0,79]));
    } else if (turn === 1) {
      // All four buttons are still held. A duplicate report must not score.
      await page.evaluate(() => report([33,0,79]));
      await expect(page.locator('#score')).toHaveText('1 / 5');
      await page.evaluate(m => {report([33,0,0]);report([33,0,m]);},mask);
    } else {
      await page.evaluate(m => {report([33,0,0]);report([33,0,m]);},mask);
    }
    await expect(page.locator('#score')).toHaveText((turn+1)+' / 5');
  }
  await expect(page.locator('#prompt')).toHaveText('Five stars!');
  await page.evaluate(() => {report([33,0,0]);report([33,0,16]);});
  await expect(page.locator('#words')).toHaveText('Toot!');
  await expect(page.locator('#score')).toHaveText('5 / 5');
  await page.locator('#again').tap();
  await expect(page.locator('#score')).toHaveText('0 / 5');
  await page.locator('[data-page=remote]').tap();
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b=>b[0]===32 && b[1]!==6))).toEqual([[32,13]]);
});

test('a child can play on screen and try again after a miss', async ({page}) => {
  await page.goto('/#remote');
  await page.goto('/#games');
  await page.locator('[data-mode=game]').tap();
  const prompt = await page.locator('#prompt').innerText();
  const ids = ['head','tummy','side','antenna'];
  await page.locator('#'+ids.find(id => !prompt.includes(id))).tap();
  await expect(page.locator('#words')).toHaveText('Try again!');
  await expect(page.locator('#score')).toHaveText('0 / 5');
  await page.locator('#'+ids.find(id => prompt.includes(id))).tap();
  await expect(page.locator('#score')).toHaveText('1 / 5');
});

test('tail and mouth respond once per physical press in normal play and other activities', async ({page}) => {
  await mockBluetooth(page);
  await expect.poll(() => page.evaluate(() => calls.writes)).toContainEqual([32,13]);
  const press = mask => page.evaluate(m => {report([33,0,0]);report([33,0,m]);report([33,0,m]);}, mask);
  await press(0x10);
  await expect(page.locator('#words')).toHaveText('Toot!');
  await press(0x20);
  await expect(page.locator('#words')).toHaveText('Nom nom!');
  await page.locator('[data-mode=cafe]').tap();
  await press(0x22);
  await page.goto('/#games');
  await page.locator('[data-mode=game]').tap();
  await press(0x10);
  await expect(page.locator('#score')).toHaveText('0 / 5');
  await page.locator('[data-page=remote]').tap();
  await page.locator('[data-mode=care]').tap();
  await press(0x01);
  await press(0x02);
  await press(0x08);
  await press(0x80);
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b=>b[0]===19).map(b=>b.slice(2)))).toEqual([
    [7,0,0,0],[14,0,0,0],[15,0,1,0],[7,0,0,1],[1,0,0,0],[2,0,0,2],[3,0,0,0],[6,3,0,0]
  ]);
});

test('touches pause when hidden and work again on return and after reconnect', async ({page}) => {
  await mockBluetooth(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {configurable:true, value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    report([33,0,16]);
  });
  await expect(page.locator('#words')).toHaveText('Ready!');
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    report([33,0,32]);
  });
  await expect(page.locator('#words')).toHaveText('Nom nom!');
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b=>b[0]===32 && b[1]!==6))).toEqual([[32,13],[32,14],[32,13]]);
  await page.locator('#connect').tap();
  await page.evaluate(() => report([33,0,16]));
  await expect(page.locator('#words')).toHaveText('Nom nom!');
  await page.locator('#connect').tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.evaluate(() => report([33,0,16]));
  await expect(page.locator('#words')).toHaveText('Toot!');
});

test('immersive home uses the toy, saves care and names, and returns to the same connection', async ({page}) => {
  test.setTimeout(60000);
  // Keep the walk to the tree inexpensive on software-rendered browsers.
  await page.setViewportSize({width:540,height:390});
  await mockBluetooth(page);
  await enterWorld(page);
  await expect(page.locator('.meadowPick')).toContainText('Pip');
  await page.evaluate(()=>report([33,0,32]));
  await expect(page.locator('#stars')).toContainText('1',{timeout:25000});
  expect((await getWorld(page)).village.bag.fruit).toBe(3);
  await page.keyboard.press('i');
  await page.locator('[data-care-bag]').tap();
  await page.locator('[data-supply=soap]').tap();
  await page.locator('[data-use=soap]').tap();
  await expect(page.locator('#stars')).toContainText('2');
  expect((await getWorld(page)).village.bag.soap).toBe(2);
  await page.keyboard.press('Escape');
  await page.locator('.friendPanel [data-return]').tap();
  await backpack(page,'cottages');
  await page.locator('#nickname').fill('<Test & me>');
  await page.locator('#naming button').tap();
  await page.reload();
  await expect(page.locator('.meadowPick')).toContainText('<Test & me>');
  await backpack(page,'daily');
  await expect(page.locator('.daily :disabled')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.locator('#worldHome').tap();
  await page.locator('[data-launch=remote]').tap();
  await expect(page.locator('#hello')).toBeVisible();
  expect(await page.evaluate(()=>calls.picks)).toBe(0);
});

test('fishing by tail, stars, hatch and sticker persist together', async ({page}) => {
  test.setTimeout(60000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:540,height:390});
  await page.clock.install();
  await mockBluetooth(page);

  await page.goto('/#games');
  await page.locator('[data-club=fishing]').tap();
  for(let i=0;i<3;i++){
    await page.clock.runFor(6000);
    await expect(page.locator('#call')).toHaveText('Pull my tail!');
    await expect(page.locator('#controls')).toBeHidden();
    await page.evaluate(()=>{report([33,0,0]);report([33,0,16]);report([33,0,16]);report([33,0,0]);});
    await expect(page.locator('#call')).toContainText('Press my tongue');
    await page.clock.runFor(300);
    await page.evaluate(()=>{report([33,0,32]);report([33,0,0]);});
    await page.clock.runFor(2200);
    if (i<2) await expect(page.locator('#points')).toHaveText((i+1)+' / 3');
  }
  await expect(page.locator('.victory')).toBeVisible();
  await expect(page.locator('.victory')).toContainText('+5 Fruit');
  const verbs = await page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b.slice(2)));
  expect(verbs).toEqual([[39,0,0,0],[24,1,0,0],[24,1,1,0],[24,1,1,2],
    [24,1,0,0],[24,1,1,0],[14,0,0,0],[24,1,0,0],[24,1,1,0],[24,1,1,2],[18,0,1,4]]);
  await expect(page.locator('.victory button')).toHaveText(['Play again','All games']);
  await page.locator('#primary [data-page=world]').tap();
  await worldReady(page);
  await backpack(page,'machine');
  const panel=page.locator('.hatchery');
  await expect(panel.locator('.screenHint')).toContainText('Lay star egg');
  await page.evaluate(()=>{report([33,0,0,0,1]);report([33,0,0,64,1]);});
  await expect(panel).toContainText('Star egg · 0/3');
  for(let tap=1;tap<=3;tap++){
    await page.evaluate(()=>{report([33,0,0]);report([33,0,1]);report([33,0,1]);});
    await expect(panel).toContainText(tap===3?'Welcome, Mochi!':'Star egg · '+tap+'/3');
  }
  await panel.getByRole('button',{name:'Play together'}).tap();
  await expect(page.locator('.meadowPick')).toHaveText('Mochi');
  await page.reload();
  await worldReady(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('.meadowPick')).toHaveText('Mochi');
  await backpack(page,'stickers');
  await expect(page.locator('.earned')).toHaveCount(2);
});

test('tilt to fly and press the head to dive', async ({page}) => {
  await page.clock.install();
  await mockBluetooth(page);

  await page.goto('/#games');
  await page.locator('[data-club=flying]').tap();
  const move = dir => page.evaluate(pose=>{
    report([33,0,0,0,1]); report([33,0,0,0,pose]);report([33,0,0,0,pose]);
  }, dir < 0 ? 64 : 128);
  const pilot = () => page.locator('.pilot').evaluate(e=>e.style.left);
  const pose = p => page.evaluate(mask=>report([33,0,0,0,mask]),p);
  const hold = async (mask,ms) => {
    await pose(mask);
    await page.clock.runFor(ms);
    await pose(mask);
  };
  for(let i=0;i<4;i++){
    const before = await pilot();
    // Sustained movement while the toy is speaking must never steer.
    await hold(1,200);
    await hold(64,300);
    await hold(128,300);
    expect(await pilot()).toBe(before);
    await page.clock.runFor(1550);
    const delta = await page.evaluate(()=> Math.round((parseFloat(document.querySelector('.fall').style.left) -
      parseFloat(document.querySelector('.pilot').style.left))*3/100));
    const direction = delta<0 ? 128 : 64;
    // One noisy sample, even after returning upright, should be ignored.
    await hold(1,200);
    await hold(direction,75);
    await pose(1);
    expect(await pilot()).toBe(before);
    for(let j=0;j<Math.abs(delta);j++) {
      await hold(1,200);
      await hold(direction,300);
      const step = await pilot();
      await hold(direction,250);
      await hold(direction===64 ? 128 : 64,300);
      expect(await pilot()).toBe(step);
    }
    await expect(page.locator('#heard')).toHaveText('✓ Lined up!');
    await page.clock.runFor(4675-1050*Math.abs(delta));
  }
  await expect(page.locator('.victory')).toBeVisible();
  await page.locator('.victory [data-page=games]').tap();
  await page.locator('[data-club=diving]').tap();
  const pearls = await page.locator('#stage button').evaluateAll(nodes=>nodes.flatMap((b,i)=>b.textContent==='🫧'?[i]:[]));
  await page.clock.runFor(3300);
  let lane = 0;
  for (const target of pearls) {
    while(lane < target){await move(1);lane++;}
    await page.evaluate(()=>{report([33,0,0]);report([33,0,1]);});
  }
  await expect(page.locator('.victory')).toBeVisible();
  await expect(page.locator('#stars')).toContainText('5');
});

test('dance can be completed without Bluetooth, and stops when leaving', async ({page})=>{
  await page.clock.install();
  await page.goto('/#remote');
  await page.goto('/#games');
  await page.locator('[data-club=dance]').tap();
  for (let round=2;round<=4;round++) {
    const sequence = [];
    await page.clock.runFor(round===2?50:1050);
    for(let i=0;i<round;i++){
      sequence.push(await page.locator('.lit').getAttribute('data-input'));
      await page.clock.runFor(860);
    }
    for(const step of sequence) await page.locator('[data-input='+step+']').tap();
  }
  await expect(page.locator('.victory')).toBeVisible();
  await page.locator('[data-club=dance]').tap();
  await page.locator('#settingsButton').tap();
  await page.locator('#help').tap();
  await page.locator('#close').tap();
  await expect(page.locator('.victory')).toContainText('Restart game');
  await page.locator('[data-page=remote]').tap();
  await page.clock.runFor(5000);
  await expect(page.locator('#hello')).toBeVisible();
});

test('a held tail fires once, release cancels it and short reports do not break the connection', async ({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.evaluate(()=>{report([33]);report([33,0,16]);report([33,0,0]);});
  await page.clock.runFor(1500);
  await expect(page.locator('#words')).toHaveText('Toot!');
  await page.evaluate(()=>report([33,0,16]));
  await page.clock.runFor(1500);
  await expect(page.locator('#words')).toHaveText('Tooooot!');
  await page.evaluate(()=>report([33,0,0,0,2]));
  await expect(page.locator('#words')).toHaveText('Whoops!');
});

test('private storage failure leaves care playable and tells the family', async ({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){ throw new Error('Private'); }}));
  await enterWorld(page,'care');
  await page.locator('.snacks summary').tap();
  await page.locator('[data-snack=apple]').tap();
  await expect(page.locator('.bagReply')).toContainText('My favourite!');
  await page.keyboard.press('Escape');
  await expect(page.locator('#saveWarning')).toBeVisible();
});

test('live Web Audio reaches a silent output during browser tests', async ({page}) => {
  await page.goto('/#remote');
  const gain = await page.evaluate(async () => {
    const ctx = new AudioContext();
    try {
      return ctx.destination.gain?.value;
    } finally {
      await ctx.close();
    }
  });
  expect(gain).toBe(0);
});

test('Web Audio renders eight audible and distinct fundamentals in replay order',async ({page})=>{
  await page.goto('/#remote');
  // Use the browser's real oscillator and gain implementations without a speaker.
  const levels = await page.evaluate(async ()=>{
    const rate = 44100;
    const ctx = new OfflineAudioContext(1,rate*5,rate);
    window.AudioContext = class {
      currentTime=0;
      state='running';
      destination=ctx.destination;
      createGain(){return ctx.createGain();}
      createOscillator(){return ctx.createOscillator();}
    };
    const {music} = await import('/sound.js');
    music([0,1,2,3,4,5,6,7]);
    const signal = (await ctx.startRendering()).getChannelData(0);
    const scale = [261.63,293.66,329.63,349.23,392,440,493.88,523.25];
    return scale.map((_,i)=>{
      const start = Math.round(rate*(i*.48+.036));
      const amplitudes = scale.map(f=>{
        let re=0, im=0;
        for(let j=0;j<4410;j++){
          const phase = 2*Math.PI*f*j/rate;
          re+=signal[start+j]*Math.cos(phase);
          im+=signal[start+j]*Math.sin(phase);
        }
        return Math.hypot(re,im)/4410;
      });
      return [amplitudes.indexOf(Math.max(...amplitudes)),amplitudes[i]];
    });
  });
  levels.forEach(([note,volume],i)=>{
    expect(note).toBe(i);
    expect(volume).toBeGreaterThan(.025);
  });
});

test('help shows the incoming tilt and tail signals without playing reactions',async ({page})=>{
  await mockBluetooth(page);
  await page.getByRole('button',{name:'Connected',exact:true}).tap();
  await page.evaluate(()=>report([33,0,0,0,64]));
  await expect(page.locator('#lastTouch')).toHaveText('Detected left');
  await page.evaluate(()=>report([33,0,16]));
  await expect(page.locator('#lastTouch')).toHaveText('Detected tail');
  await page.locator('#close').tap();
  expect(await page.evaluate(()=>calls.writes.filter(b=>b[0]===19))).toEqual([]);
});

test('the selected pet and its name stay current across two tabs',async ({page,context})=>{
  await enterWorld(page,'cottages');
  const other=await context.newPage();
  await enterWorld(other);
  await page.locator('#nickname').fill('Jelly');
  await page.locator('#naming button').tap();
  await expect(other.locator('.meadowPick')).toContainText('Jelly');
  await worldReady(other);
  await other.locator('#worldMenuButton').tap();
  await other.locator('[data-supply=soap]').tap();
  await other.locator('[data-use=soap]').tap();
  await expect(page.locator('#stars')).toContainText('1');
  await expect(page.locator('.meadowPick')).toContainText('Jelly');
});

test('connected Dance Party calls each move through Furby, dances and sings after physical play',async ({page})=>{
  await page.clock.install();
  await mockBluetooth(page);

  await page.goto('/#games');
  await page.locator('[data-club=dance]').tap();
  const calls = () => page.evaluate(()=>window.calls.writes.filter(b=>b[0]===19).map(b=>b.slice(2)));
  await page.clock.runFor(2600);
  expect((await calls())[0]).toEqual([17,3,0,1]);
  const instructions = {
    'Rub my tummy!':[2,[24,0,0,4]],
    'Pull my tail!':[16,[24,1,0,0]],
    'Squeeze my sides!':[4,[24,1,4,1]]
  };
  for(let i=0;i<3;i++) {
    const prompt = await page.locator('#call').textContent();
    const [mask,command] = instructions[prompt];
    expect((await calls()).at(-1)).toEqual(command);
    await expect(page.locator('#controls')).toBeHidden();
    await page.evaluate(m=>{report([33,0,1]);report([33,0,0]);report([33,0,m]);report([33,0,m]);report([33,0,0]);},mask);
    await page.clock.runFor(250);
    expect((await calls()).at(-1)).toEqual([18,0,0,i+1]);
    await page.clock.runFor(3900);
  }
  await expect(page.locator('.victory')).toBeVisible();
  expect((await calls()).at(-1)).toEqual([17,2,0,4]);
});

test('game follows Bluetooth pairing, keeps assistance optional and cancels future cues',async ({page})=>{
  await page.clock.install();
  await mockBluetooth(page);

  await page.goto('/#games');
  await page.locator('[data-club=fishing]').tap();
  await page.clock.runFor(3200);
  await page.locator('#assist').tap();
  await page.locator('[data-input=tail]').tap();
  await expect(page.locator('#call')).toContainText('Press my tongue');
  await page.locator('#connect').tap();
  await expect(page.locator('#hands')).toBeHidden();
  await page.locator('#connect').tap();
  await expect(page.locator('#hands')).toBeVisible();
  await page.clock.runFor(300);
  await page.locator('.worldTabs [data-page=games]').tap();
  const count = () => page.evaluate(()=>calls.writes.filter(b=>b[0]===19).length);
  const before = await count();
  await page.clock.runFor(5000);
  expect(await count()).toBe(before);
});

test('native piano media plays on tap and replay, with Furby vocals by default', async ({page})=>{
  await page.addInitScript(()=>{
    const Native = window.Audio;
    window.players = [];
    window.Audio = function(url) {
      const audio = new Native(url);
      players.push(audio);
      return audio;
    };
  });
  test.setTimeout(60000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:540,height:390});
  await mockBluetooth(page);
  await openPiano(page);
  for (const key of [0,4]) await page.locator('.key').nth(key).tap();
  await expect.poll(()=>page.evaluate(()=>players.length===2 && players.every(a=>a.currentTime>0))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).length)).toBe(2);
  await page.locator('#replay').tap();
  await expect.poll(()=>page.evaluate(()=>players[2]?.currentTime)).toBeGreaterThan(1.75);
  await expect.poll(()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).length),{timeout:6500}).toBe(4);
  expect(await page.evaluate(()=>players.every(player=>player.muted))).toBe(true);
  const voice = await page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b.slice(2)));
  expect(voice).toEqual([[71,0,0,0],[71,0,0,4],[71,0,0,0],[71,0,0,4]]);
  await expect(page.locator('#audioHelp')).toBeHidden();
});

test('a fast run including repeated keys waits for each Furby sequence to finish',async ({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await openPiano(page);
  // Rendering a piano frame must not advance the simulated toy clock.
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+1000)));
  const keyboard = await page.locator('#keys').boundingBox();
  const run = [0,1,1,2,3,4,5,6,7,7];
  await page.evaluate(notes=>{
    for (const i of notes) document.querySelectorAll('.key')[i].click();
  },run);
  const pitches = () => page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b[5]));
  await page.clock.runFor(120);
  await expect(page.locator('#melody')).toHaveText('Re · Mi · Fa · Sol · La · Ti · Do↑ · Do↑');
  await expect(page.locator('#stopSinging')).toContainText('9 waiting');
  expect(await page.locator('#keys').boundingBox()).toEqual(keyboard);
  expect(await pitches()).toEqual([0]);
  for(let i=1;i<run.length;i++){
    await page.evaluate(()=>{report([32,12]); report([32,6]); report([33,0,1]); report([33,0,0]);});
    await page.clock.runFor(200);
    expect(await pitches()).toEqual(run.slice(0,i));
    await page.evaluate(()=>{report([32,14]);report([32,14]);});
    await page.clock.runFor(600);
    expect(await pitches()).toEqual(run.slice(0,i));
    await page.clock.runFor(1100);
    expect(await pitches()).toEqual(run.slice(0,i+1));
  }
  await expect(page.locator('#stopSinging')).toBeHidden();
  expect(await page.evaluate(()=>calls.writes.filter(b=>b[0]===20).length)).toBe(run.length);
});

test('silent sensors use timed vocals and stopping drops pending notes',async ({page})=>{
  test.setTimeout(60000);
  await page.clock.install();
  await mockBluetooth(page);
  await openPiano(page);
  // Only the explicit advances below should count toward the next note.
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+1000)));
  const burst=()=>page.evaluate(()=>{for(const key of document.querySelectorAll('.key')) key.click();});
  const pitches=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b[5]));
  await burst();
  await page.clock.runFor(900);
  expect(await pitches()).toEqual([0]);
  await page.clock.runFor(550);
  expect(await pitches()).toEqual([0]);
  await page.clock.runFor(500);
  expect(await pitches()).toEqual([0,1]);
  await page.locator('#stopSinging').tap();
  await page.clock.runFor(2000);
  await expect(page.locator('#replay')).toBeEnabled();
  expect(await pitches()).toEqual([0,1]);
  await page.clock.resume();
  for (const selector of ['#clear','[data-page=remote]','#connect']) {
    if (await page.locator('#piano').isHidden()) await openPiano(page);
    await burst();
    await page.clock.runFor(120);
    if (selector==='[data-page=remote]') await page.goBack();
    await page.locator(selector).tap();
    await page.clock.runFor(2200);
    await expect(page.locator('#stopSinging')).toBeHidden();
  }
  expect(await pitches()).toEqual([0,1,0,0,0]);
});

test('Furby side taps can fly without any tilt, and lock the catch',async ({page})=>{
  await page.clock.install();
  await mockBluetooth(page);

  await page.goto('/#games');
  await page.locator('[data-club=flying]').tap();
  await page.clock.runFor(2500);
  const right = await page.locator('.fall').evaluate(el=>parseFloat(el.style.left)>50);
  await page.evaluate(right=>{
    report([33,0,right?4:8]);report([33,0,0]);report([33,0,right?8:4]);
  },right);
  await expect(page.locator('#heard')).toHaveText('✓ Lined up!');
  await page.clock.runFor(5000);
  await expect(page.locator('#points')).toHaveText('1 / 4');
});

test('an active voice extends the gap and replay respects the current note',async ({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await openPiano(page);
  await page.locator('.key').first().tap();
  await page.clock.runFor(100);
  await page.evaluate(()=>report([32,12]));
  await page.locator('#replay').tap();
  const count=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).length);
  await page.clock.runFor(2100);
  expect(await count()).toBe(1);
  await page.evaluate(()=>report([32,14]));
  await page.clock.runFor(400);
  expect(await count()).toBe(2);
});

test('settings groups saves, connection help and connected toy storage',async ({page})=>{
  await mockBluetooth(page);
  await page.locator('#settingsButton').tap();
  await expect(page.locator('#inside')).toBeVisible();

  const save = page.getByRole('button',{name:'Save & restore'});
  await expect(save).toBeInViewport();

  await expect(page.locator('#backups')).toBeHidden();
  await save.tap();
  await expect(page.getByRole('dialog',{name:'Save & restore'})).toBeVisible();
  await page.locator('#closeSaves').tap();
  await expect(page.locator('#backups')).toBeHidden();
  await page.locator('#connect').tap();
  await page.locator('#settingsButton').tap();
  await expect(page.locator('#inside')).toBeHidden();
  await expect(page.getByRole('button',{name:'How to connect'})).toBeVisible();
  await page.locator('#settings [data-close]').tap();
  await page.locator('#connect').tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.locator('#settingsButton').tap();
  await expect(page.locator('#help')).toHaveText('Connection & conversations');
});

test('World uses media when the audio clock is interrupted, including delayed game sounds', async ({page}) => {
  await page.addInitScript(() => {
    window.AudioContext = class {
      state = 'interrupted';
      resume() { return Promise.reject(new Error('Interrupted')); }
    };
    const Native = window.Audio;
    window.playedMedia = [];
    window.Audio = function(url) {
      const player = new Native(url);
      player.addEventListener('playing', () => playedMedia.push(player));
      return player;
    };
  });
  await page.goto('/#remote');
  expect(await page.evaluate(()=>playedMedia.length)).toBe(0);
  await page.goto('/#games');
  await page.locator('[data-club=dance]').tap();
  await expect.poll(()=>page.evaluate(()=>playedMedia[0]?.currentTime || 0)).toBeGreaterThan(0);
  await expect(page.locator('#audioHelp')).toBeHidden();
});

test('a tap restarts World audio after both routes fail and keeps progress intact', async ({page}) => {
  await page.addInitScript(() => {
    let attempts = 0;
    window.AudioContext = class {
      state = 'suspended';
      resume() { return new Promise(()=>{}); }
    };
    window.Audio = class {
      async play() {
        if (++attempts === 1) throw Error('Blocked');
        this.onplaying();
      }
      pause() {}
    };
  });
  await page.addInitScript(()=>localStorage.setItem('furby.world.v4',JSON.stringify({stars:1})));
  await page.goto('/#remote');
  await page.goto('/#games');
  await page.locator('[data-club=dance]').tap();
  await expect(page.locator('#audioHelp')).toBeVisible();
  await page.getByRole('button',{name:'Play sound'}).tap();
  await expect(page.locator('#audioHelp')).toBeHidden();
  await expect(page.locator('#stars')).toContainText('1');
});

test('dictionary works without Bluetooth and speaks only the requested name on the connected toy',async({page})=>{
  await mockBluetooth(page);
  const book=page.getByRole('region',{name:'Furbish dictionary'});
  const field=book.getByRole('searchbox');
  await page.goto('/#library');
  await field.fill('noo lah');
  await expect(book.getByText('Friend',{exact:true})).toBeVisible();
  await field.fill('ahbay');
  await book.getByRole('button',{name:'Hear Ah-Bay on Furby'}).tap();
  await expect.poll(()=>page.evaluate(()=>calls.writes)).toContainEqual([19,0,33,0,0,0]);
  await field.fill('Tay-Tah');
  await expect(book.getByText('Fire Weasel')).toBeVisible();
  await expect(book.locator('[data-recording]')).toHaveCount(0);

  await page.goto('/#remote');
  await expect(book).toBeHidden();

  await page.goto('/#library');
  await page.evaluate(()=>report([33,0,32]));
  await expect(page.locator('#stars')).toContainText('0');
  await field.fill('extra sprinkles');
  await book.getByRole('button',{name:'Hear Way-Toh on Furby'}).tap();
  await expect.poll(()=>page.evaluate(()=>calls.writes)).toContainEqual([19,0,33,0,0,128]);

  await page.goto('/#remote');
  await page.locator('#connect').tap();
  await page.goto('/#library');
  await expect(book.getByText('Way-Toh')).toBeVisible();
  await expect(book.locator('[data-recording]')).toHaveCount(0);
  await field.fill('');
  await book.getByRole('button',{name:'Names'}).tap();
  await expect(book.locator('li')).toHaveCount(130);
});

const packSlot = [115,12,...new TextEncoder().encode('TU022140'),7,104,30,131,238,15,213];
const packSummary = [114,0,0,16,0,0,0,16,0];
async function sendPackReply(page,data) {
  await page.evaluate(bytes=>report(bytes),data);
  await page.clock.runFor(80);
}

test('Inside Furby checks stored packs on request and only plays a chosen active reaction',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.goto('/#remote');
  await expect(page.locator('#remote')).toBeVisible();
  const writes=()=>page.evaluate(()=>calls.writes.filter(w=>w[0]!==32));
  await page.clock.runFor(150);
  expect(await writes()).toEqual([]);
  await page.locator('#settingsButton').tap();
  await page.locator('#inside').tap();
  await page.clock.runFor(80);
  expect(await writes()).toEqual([[114]]);
  await sendPackReply(page,[114,0,0,16,1,0,0,16,0]);
  await sendPackReply(page,packSlot); // late reply for a different slot
  await sendPackReply(page,[33,0,1,0,1]);
  expect(await writes()).toEqual([[114],[115,0]]);
  await sendPackReply(page,[115,0,...new TextEncoder().encode('TU022120'),6,237,46,253,175,180,232]);
  await sendPackReply(page,packSlot);
  await expect(page.locator('#packClips h3')).toHaveCount(5);
  await page.locator('#theatre summary').tap();
  await expect(page.locator('#theatre ul')).toContainText('TU022140 · Active');
  await expect(page.locator('#theatre ul')).toContainText('Believer');
  await expect(page.locator('#packClips')).not.toContainText('Believer');
  const play=page.getByRole('button',{name:'Best Song, reaction 2'});
  await play.tap();
  await page.clock.runFor(90);
  await expect(play).toBeDisabled();
  expect(await writes()).toEqual([[114],[115,0],[115,12],[19,0,75,0,0,4]]);
  await page.locator('#checkPacks').tap();
  await expect(play).toHaveCount(0);
  await sendPackReply(page,[114,0,0,0,0,0,0,0,0]);
  await expect(page.locator('#theatre')).toContainText('No downloaded packs');
  await page.locator('#theatre [data-close]').tap();
  await expect(page.locator('#remote')).toBeVisible();
});

test('Inside Furby stops on timeout, close and disconnection without replaying stale results',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.locator('#settingsButton').tap();
  await page.locator('#inside').tap();
  await page.clock.runFor(3200);
  await expect(page.locator('#theatre')).toContainText('No clear reply');
  await page.locator('#checkPacks').tap();
  await page.clock.runFor(100);
  await sendPackReply(page,packSummary);
  await page.locator('#theatre [data-close]').tap();
  await sendPackReply(page,packSlot);
  await page.locator('#settingsButton').tap();
  await page.locator('#inside').tap();
  await page.clock.runFor(100);
  await expect(page.locator('#packClips button')).toHaveCount(0);
  await sendPackReply(page,packSummary);
  await sendPackReply(page,packSlot);
  await expect(page.locator('#packClips h3')).toHaveCount(5);
  await page.evaluate(()=>toy.gatt.disconnect());
  await expect(page.locator('#theatre')).toBeHidden();
  await page.clock.runFor(2000);

  await page.locator('#settingsButton').tap();
  await page.locator('#inside').tap();
  await page.clock.runFor(100);
  await sendPackReply(page,packSummary);
  await sendPackReply(page,[...packSlot.slice(0,-1),0]);
  await expect(page.locator('#theatre')).toContainText('don’t match');
  await expect(page.locator('#packClips button')).toHaveCount(0);
  expect(await page.evaluate(()=>calls.writes.every(w=>[32,114,115].includes(w[0])))).toBeTruthy();
});

async function talkingToy(page,state={pets:[{}]}) {
  await page.clock.install();
  await mockBluetooth(page);
  await page.evaluate(state=>{
    localStorage.setItem('furby.world.v4',JSON.stringify(state));
    window.dispatchEvent(new StorageEvent('storage',{key:'furby.world.v4'}));
  },state);
  await page.locator('#status button').tap();
  await expect(page.locator('#chatty')).not.toBeChecked();
  await page.locator('#chatty').tap();
  // Wait for the browser's native dialog close event before advancing virtual time.
  await page.evaluate(()=>document.querySelector('#connectGuide').addEventListener('close',()=>window.chatClosed=true,{once:true}));
  await page.locator('#close').tap();
  await page.waitForFunction(()=>window.chatClosed);
  await page.clock.runFor(2200);
  await expect(page.locator('#words')).toHaveText('Hi, friend!');
}

const spoken=page=>page.evaluate(()=>calls.writes.filter(w=>w[0]===19).map(w=>w.slice(2)));
const getWorld=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('furby.world.v4')));

test('conversation switch is local, greets once, cancels on disconnect and stays off across reloads',async({page})=>{
  await talkingToy(page);
  expect(await spoken(page)).toEqual([[40,0,0,1]]);
  await page.clock.runFor(51000);
  await page.setViewportSize({width:320,height:568});
  const invite=page.locator('#words .invitation');
  await expect(invite).toContainText('Catch?');
  await expect(invite).toBeInViewport({ratio:1});
  const bubble=await invite.boundingBox();
  const furby=await page.locator('#remote .pet').boundingBox();
  expect(bubble.x).toBeGreaterThanOrEqual(furby.x+furby.width);
  await page.evaluate(()=>toy.gatt.disconnect());
  await expect(page.locator('.invitation')).toHaveCount(0);
  await page.clock.runFor(5000);
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await spoken(page)).toEqual([[40,0,0,1],[39,4,3,0]]);
  await page.locator('#status button').tap();
  await expect(page.locator('#chatty')).toBeChecked();
  await page.locator('#chatty').tap();
  await page.locator('#close').tap();
  await page.clock.runFor(160000);
  expect(await spoken(page)).toHaveLength(2);
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.clock.runFor(60000);
  expect(await spoken(page)).toEqual([]);
  await page.locator('#status button').tap();
  await expect(page.locator('#chatty')).not.toBeChecked();
});

test('a hungry friend thanks a fresh tongue press once, with no idle rewards or movement feedback',async({page})=>{
  await talkingToy(page,{pets:[{food:18}]});
  await enterWorld(page);
  const before=await getWorld(page);
  await page.clock.runFor(46500);
  await expect(page.locator('.invitation')).toContainText('Snack?');
  await page.evaluate(()=>{
    report([33,0,0,64,1]); report([33,0,0,8,1]); report([33,0,0,2,1]);
  });
  await page.clock.runFor(5000);
  await page.evaluate(()=>report([33,0,0,64,1]));
  expect((await getWorld(page)).pets[0].moves).toEqual(before.pets[0].moves);
  expect((await getWorld(page)).stars).toBe(before.stars);
  expect(await spoken(page)).toEqual([[40,0,0,1],[23,0,0,3]]);
  await page.evaluate(()=>{
    report([33,0,32,0,1]); report([33,0,32,0,1]); report([33,0,0,64,1]);
  });
  await page.clock.runFor(300);
  await expect(page.locator('#meadow [role=status]')).toContainText('Thank you!');
  expect((await getWorld(page)).pets[0]).toMatchObject({food:53,hugs:1,moves:{catch:0}});
  expect((await getWorld(page)).today).toEqual(['food']);
  expect(await spoken(page)).toEqual([[40,0,0,1],[23,0,0,3],[40,0,1,1]]);
  await page.clock.runFor(70000);
  await expect(page.locator('.invitation')).toHaveCount(0);
  await page.clock.runFor(15500);
  await expect(page.locator('.invitation')).toContainText('Catch?');
  await page.locator('.invitation').tap();
  await page.clock.runFor(1100);
  expect((await getWorld(page)).pets[0].moves.catch).toBe(1);
  expect((await spoken(page)).at(-1)).toEqual([39,4,6,3]);
});

test('switching with N clears the old snack invitation and the next tongue press feeds the selected friend',async({page})=>{
  await talkingToy(page,{stars:3,pets:[{food:18},{food:24}]});
  await enterWorld(page);
  await page.clock.runFor(46500);
  await expect(page.locator('.invitation')).toContainText('Snack?');
  await page.keyboard.press('n');
  await expect(page.locator('.meadowPick')).toHaveText('Mochi');
  await expect(page.locator('.invitation')).toHaveCount(0);
  await page.evaluate(()=>report([33,0,32]));
  await expect.poll(async()=>(await getWorld(page)).pets.map(p=>p.food)).toEqual([18,59]);
});

test('two unanswered invitations stop until play resumes, even with trail animations',async({page})=>{
  await talkingToy(page,{pets:[{moves:{dance:3}}]});
  await enterWorld(page);
  await page.clock.runFor(47000);
  await expect(page.locator('.invitation')).toContainText('Dance?');
  await page.clock.runFor(90000);
  await expect(page.locator('.invitation')).toContainText('Cuddle?');
  await page.clock.runFor(185000);
  const state=await getWorld(page);
  expect(state.pets[0].moves).toEqual({dance:3,hug:0,catch:0});
  expect(state.stars).toBe(0);
  expect(await spoken(page)).toEqual([[40,0,0,1],[17,3,0,1],[45,0,0,2]]);
  await backpack(page,'dance');
  await page.clock.runFor(46000);
  await expect(page.locator('.invitation')).toContainText('Dance?');
});

test('conversations stay out of music, activities, care, dialogs and hidden tabs',async({page})=>{
  await talkingToy(page);
  const tap=s=>page.locator(s).first().tap();
  async function quiet() {
    await page.clock.runFor(94000);
    await expect(page.locator('.invitation')).toHaveCount(0);
    const requests=(await spoken(page)).filter(w=>['39,4,3,0','45,0,0,2','23,0,0,3'].includes(w.join(',')));
    expect(requests).toEqual([]);
  }
  await openPiano(page);
  await tap('.key');
  await tap('#replay');
  await quiet();
  await page.goBack();
  await page.goto('/#games');
  await tap('[data-mode=game]');
  await quiet();

  await page.goto('/#library');
  await quiet();

  await enterWorld(page,'care');
  await quiet();
  await tap('[data-destination=bath]');
  await quiet();
  await page.goto('/#games');
  await tap('[data-club=fishing]');
  await quiet();
  await enterWorld(page);
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await quiet();
  await page.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(46000);
  await expect(page.locator('.invitation')).toBeVisible();
});

test('conversation preference survives reload and a wobble cannot accept a dance invitation',async({page})=>{
  await talkingToy(page,{pets:[{moves:{dance:5}}]});
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Connected');
  await enterWorld(page);
  // Answer during the first second of the prompt, independent of 3D setup time.
  for(let i=0;i<55 && !await page.locator('.invitation').count();i++)await page.clock.runFor(1000);
  await expect(page.locator('.invitation')).toContainText('Dance?');
  await page.evaluate(()=>report([33,0,64,64,1]));
  await page.clock.runFor(2000);
  await page.evaluate(()=>report([33,0,64,0,1]));
  await expect(page.locator('.invitation')).toBeVisible();
  expect((await getWorld(page)).pets[0].moves.dance).toBe(5);
  await page.evaluate(()=>{report([33,0,0,0,1]);report([33,0,64,0,1]);});
  await page.clock.runFor(300);
  expect((await getWorld(page)).pets[0].moves.dance).toBe(6);
  expect(await spoken(page)).toEqual([[40,0,0,1],[17,3,0,1],[17,2,0,4]]);
});

test('sing-along sends repeated pitches, lights, beatbox and dance in order with iPad music muted',async ({page})=>{
  await page.clock.install();
  await page.addInitScript(()=>{
    window.AudioContext = window.Audio = class { constructor(){ window.heardTablet=true; } };
  });
  await mockBluetooth(page);
  await page.goto('/#entertainment');
  await page.locator('[data-mode=songs]').tap();
  await page.locator('#songList button').last().tap();
  await page.locator('#accompany').uncheck();
  const play=page.locator('#perform');
  await play.tap();
  await page.clock.runFor(120);
  await expect(page.locator('#songCue')).toHaveText('Do');
  await page.locator('.key').nth(1).tap();
  await expect(page.locator('#songBeats .hit')).toHaveCount(0);
  await page.locator('.key').first().tap();
  await page.evaluate(()=>report([33,0,64,0,1]));
  await page.clock.runFor(1850);
  await expect(page.locator('.key.pressed')).toHaveText('Sol');
  await page.evaluate(()=>report([33,0,64,0,1]));
  await expect(page.locator('#songBeats .hit')).toHaveCount(1);
  await page.evaluate(()=>{report([33,0,0,0,1]);report([33,0,64,0,1]);});
  await expect(page.locator('#songBeats .hit')).toHaveCount(2);
  await page.clock.runFor(5600);
  await expect(page.locator('#songCue')).toHaveText('Beatbox!');
  await page.clock.runFor(9300);
  await expect(play).toHaveText('Play again');
  await expect(page.locator('#songHint')).toContainText('2 of 9');
  const pitch=i=>[71,0,0,i];
  expect(await spoken(page)).toEqual([pitch(0),pitch(4),pitch(7),pitch(7),[18,0,1,5],
    pitch(5),pitch(2),pitch(7),[18,0,0,1]]);
  expect(await page.evaluate(()=>calls.writes.filter(b=>b[0]===20))).toHaveLength(9);
  expect(await page.evaluate(()=>!!window.heardTablet)).toBe(false);
  await play.tap();
  await page.clock.runFor(120);
  await play.tap();
  await page.clock.runFor(4000);
  expect((await spoken(page)).slice(9)).toEqual([pitch(0)]);
  await page.evaluate(()=>report([33,0,1,0,1]));
  await page.clock.runFor(100);
  expect(await spoken(page)).toHaveLength(11);
  await page.reload();
  await page.goto('/#entertainment');
  await page.locator('[data-mode=songs]').tap();
  await expect(page.locator('#accompany')).not.toBeChecked();
});

test('sing-along preview cuts tablet playback on mute and preserves the piano tune',async ({page})=>{
  await page.clock.install();
  await page.addInitScript(()=>{
    window.AudioContext=class {constructor(){throw Error('media only');}};
    window.players=[];
    window.Audio=class {
      async play(){players.push(this);this.onplaying();}
      pause(){this.paused=true;}
    };
  });
  await page.goto('/#remote');
  await openPiano(page);
  await page.locator('#singAlong').uncheck();
  await page.locator('.key').nth(2).tap();
  await page.locator('.key').last().tap();
  await page.goto('/#entertainment');
  // WebKit can resolve same-document navigation before the hashchange handler
  // has switched activities and silenced the piano.
  await expect(page.locator('#songs')).toBeVisible();
  expect(await page.evaluate(()=>players.every(player=>player.paused))).toBe(true);
  await expect(page.locator('#songNote')).toContainText('Preview');
  const active=()=>page.evaluate(()=>players.slice(2).filter(a=>!a.paused).length);
  await page.locator('.key').last().tap();
  expect(await active()).toBe(1);
  await page.locator('#perform').tap();
  await page.locator('.key').first().tap();
  expect(await active()).toBe(2);
  await page.locator('#accompany').uncheck();
  await page.clock.runFor(2000);
  expect(await active()).toBe(0);
  await page.locator('#accompany').check();
  await page.clock.runFor(1800);
  expect(await active()).toBe(1);
  await openPiano(page);
  await page.clock.runFor(5000);
  expect(await active()).toBe(0);
  await expect(page.locator('#melody')).toHaveText('Mi · Do↑');
  await expect(page.locator('#singAlong')).not.toBeChecked();
});

test('sing-along waits for the active sequence and cancels stale restarts',async ({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.goto('/#entertainment');
  await page.locator('[data-mode=songs]').tap();
  const play=page.locator('#perform');
  await play.tap();
  await page.clock.runFor(100);
  await page.evaluate(()=>report([32,12]));
  await page.clock.runFor(2000);
  expect(await spoken(page)).toEqual([[71,0,0,0]]);
  await page.evaluate(()=>report([32,14]));
  await page.clock.runFor(420);
  await expect(page.locator('#songBeats .played')).toHaveCount(2);
  await page.evaluate(()=>{
    const button=document.getElementById('perform');
    button.click();button.click();button.click();button.click();
  });
  await page.clock.runFor(700);
  expect(await spoken(page)).toHaveLength(2);
  await page.locator('#songList button').nth(1).tap();
  await play.tap();
  await page.clock.runFor(1100);
  expect(await spoken(page)).toEqual([[71,0,0,0],[71,0,0,0],[71,0,0,2]]);
  await play.tap();
  await page.clock.runFor(6000);
  expect(await spoken(page)).toHaveLength(3);
});

for (const exit of ['world','background','disconnect']) {
  test('sing-along cancels the upcoming dance and notes on '+exit,async ({page})=>{
    await page.clock.install();
    await mockBluetooth(page);
    await page.goto('/#entertainment');
    await page.locator('[data-mode=songs]').tap();
    await page.locator('#perform').tap();
    await page.clock.runFor(11400);
    expect(await spoken(page)).toHaveLength(7);
    if (exit==='world') await page.locator('#primary [data-page=world]').tap();
    if (exit==='background') await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{value:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    if (exit==='disconnect') await page.evaluate(()=>toy.gatt.disconnect());
    // Check the pending notes without rendering six seconds of World frames in software.
    if (exit==='world') await page.clock.fastForward(6000);
    else await page.clock.runFor(6000);
    expect(await spoken(page)).toHaveLength(7);
    await expect(page.locator('#perform')).toHaveText('Play song');
    await expect(page.locator('.key.pressed')).toHaveCount(0);
  });
}

async function openSpeakingLibrary(page) {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.install();
  await mockBluetooth(page);
  // A slow first WebGL frame must not consume the clue before the test
  // can answer it. Advance the toy clock only with runFor below.
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+500)));
  await page.goto('/#library');
}

test('Furbish examples play the requested line, not the name, and wait for the speaker',async({page})=>{
  await openSpeakingLibrary(page);
  const book=page.locator('#dictionary');
  await expect(book.locator('[data-example]')).toHaveCount(12);
  await book.getByRole('searchbox').fill('ah tah');
  const example=book.locator('[data-example="Ah-tah"]');
  await expect(book.getByText('The word said twice')).toBeVisible();
  await example.tap();
  await page.clock.runFor(100);
  await expect(example).toBeDisabled();
  const name=book.locator('[data-recording="8"]');
  await expect(name).toBeDisabled();
  expect(await spoken(page)).toEqual([[15,0,2,2]]);
  await page.evaluate(()=>report([32,12]));
  await page.clock.runFor(2700);
  await expect(name).toBeDisabled();
  await page.evaluate(()=>report([32,14]));
  await page.clock.runFor(420);
  await name.tap();
  await page.clock.runFor(100);
  expect(await spoken(page)).toEqual([[15,0,2,2],[33,0,0,8]]);
  await book.getByRole('searchbox').fill('I love you');
  await expect(book.locator('[data-example],[data-recording]')).toHaveCount(0);
});

test('Furbish practice replays, lets you retry and queues one praise after the clue',async({page})=>{
  await openSpeakingLibrary(page);
  await page.locator('[data-filter=Practice]').tap();
  await page.clock.runFor(100);
  const clue=[39,3,1,5];
  expect(await spoken(page)).toEqual([clue]);
  await expect(page.locator('#clue')).toHaveText('Listen…');
  await page.locator('#revealWord').tap();
  await expect(page.locator('#clue')).toHaveText('Noo-lah');
  await page.locator('#meanings button').filter({hasNotText:'Friend'}).first().tap();
  await expect(page.locator('#wordResult')).toContainText('Try again');
  await expect(page.locator('#wordDots .seen')).toHaveCount(0);
  await page.clock.runFor(2700);
  await page.locator('#repeatWord').tap();
  await page.clock.runFor(100);
  await page.getByRole('button',{name:'Friend',exact:true}).tap();
  await page.clock.runFor(1200);
  await expect(page.locator('#nextWord')).toBeDisabled();
  expect(await spoken(page)).toEqual([clue,clue]);
  await page.clock.runFor(1600);
  expect(await spoken(page)).toEqual([clue,clue,[39,1,9,0]]);
  await page.clock.runFor(2200);
  await page.locator('#nextWord').tap();
  await expect(page.locator('#clue')).toHaveText('May-may');
  await page.clock.runFor(100);
  expect(await spoken(page)).toEqual([clue,clue,[39,1,9,0],[1,3,0,11]]);
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']).furbish)).toEqual({'Noo-lah':1});
});

for(const exit of ['close','hidden','disconnect']) {
  test('Furbish practice drops pending praise on '+exit,async({page})=>{
    await openSpeakingLibrary(page);
    await page.locator('[data-filter=Practice]').tap();
    await page.clock.runFor(100);
    await page.getByRole('button',{name:'Friend',exact:true}).tap();
    if (exit==='close') await page.locator('#leaveLibrary').tap();
    if (exit==='hidden') await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{value:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    if (exit==='disconnect') {
      await page.evaluate(()=>{ window.asleep=true; toy.gatt.disconnect(); });
      await page.locator('#nextWord').tap();
      await expect(page.locator('#clue')).toHaveText('May-may');
      await expect(page.locator('#repeatWord')).toBeHidden();
    }
    await page.clock.runFor(6000);
    expect(await spoken(page)).toEqual([[39,3,1,5]]);
  });
}

async function selectStyle(page,id,area='#remote') {
  await page.locator(area+' [data-style-picker]').tap();
  await page.locator('[data-style="'+id+'"]').tap();
  await page.locator('#applyStyle').tap();
  await expect(page.locator('#personalities')).toBeHidden();
}
const styleTouch=(page,flag)=>page.evaluate(value=>{
  report([33,0,value,0,1]);report([33,0,0,0,1]);
},flag);

test('personality previews are temporary, only the latest plays, and Default restores ordinary play',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.locator('#remote [data-style-picker]').tap();
  await expect(page.locator('#styleChoices button')).toHaveCount(7);
  await page.locator('[data-style=pirate]').tap();
  await page.locator('#previewStyle').tap();
  await page.clock.runFor(110);
  expect(await spoken(page)).toEqual([[74,0,3,2]]);
  await page.locator('[data-style=cat]').tap();
  await page.locator('#previewStyle').tap();
  await page.locator('[data-style=popstar]').tap();
  await page.locator('#previewStyle').tap();
  await page.clock.runFor(3300);
  expect(await spoken(page)).toEqual([[74,0,3,2],[74,0,4,2]]);
  await page.locator('#closeStyles').tap();
  await expect(page.locator('#remote [data-style-picker]')).toContainText('Personality');
  expect(await getWorld(page)).toBeNull();
  await selectStyle(page,'dj');
  await page.clock.runFor(5000);
  expect(await spoken(page)).toHaveLength(2);
  await page.locator('#hello').tap();
  await page.clock.runFor(130);
  await styleTouch(page,1);
  await selectStyle(page,'default');
  await page.clock.runFor(4200);
  await page.locator('#hello').tap();
  await styleTouch(page,1);
  await page.clock.runFor(200);
  expect((await spoken(page)).slice(2)).toEqual([[74,0,0,0],[39,3,1,1],[1,0,0,0]]);
  expect((await getWorld(page)).style.id).toBe('default');
  expect(await page.evaluate(()=>calls.writes.every(b=>[19,20,32].includes(b[0])))).toBe(true);
});

test('personality discoveries require fresh touches, stay saved and keep World progress',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await selectStyle(page,'cat');
  await page.clock.runFor(50000);
  expect(await spoken(page)).toEqual([]);
  await page.evaluate(()=>{report([33,0,1,0,1]);report([33,0,1,0,1]);report([33,0,0,0,1]);});
  await page.clock.runFor(220);
  expect((await getWorld(page)).style.found).toEqual([]);
  expect(await spoken(page)).toEqual([[1,3,0,12]]);
  await styleTouch(page,2);
  await page.clock.runFor(2100);
  expect(await spoken(page)).toEqual([[1,3,0,12],[74,0,5,1]]);
  await expect(page.locator('#remote [data-style-picker]')).toContainText('Tap the head twice');
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Connected');
  await expect(page.locator('#remote [data-style-picker]')).toContainText('Tap the head twice');
  await enterWorld(page);
  await styleTouch(page,1);
  await page.clock.runFor(900);
  await styleTouch(page,1);
  await page.clock.runFor(2400);
  expect(await spoken(page)).toEqual([[1,3,0,12],[74,0,5,2]]);
  const saved=await getWorld(page);
  expect(saved.style).toEqual({id:'cat',found:['cat-0','cat-1']});
  expect(saved.pets[0].moves.hug).toBe(2);
  await page.locator('#worldHome').tap();
  await page.locator('[data-launch=remote]').tap();
  await expect(page.locator('#remote [data-style-picker]')).toContainText('Both surprises found');
  await selectStyle(page,'default');
  expect((await getWorld(page)).style.found).toEqual(['cat-0','cat-1']);
});

test('personality cancels queued clips across reconnect, games, piano and backgrounding',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await selectStyle(page,'ninja');
  await page.locator('#hello').tap();
  await page.clock.runFor(120);
  await styleTouch(page,1);
  await page.evaluate(()=>toy.gatt.disconnect());
  await page.clock.runFor(5400);
  await expect(page.locator('#status')).toHaveText('Connected');
  await styleTouch(page,2);
  await page.clock.runFor(200);
  expect(await spoken(page)).toEqual([[74,0,2,0],[18,0,1,8]]);
  await styleTouch(page,1);
  await openPiano(page);
  await page.locator('.key').first().tap();
  await styleTouch(page,1);
  await page.clock.runFor(4400);
  expect((await spoken(page)).slice(2)).toEqual([[71,0,0,0]]);
  await page.goBack();
  await page.goto('/#games');
  await page.locator('[data-mode=game]').tap();
  await styleTouch(page,1);
  await styleTouch(page,2);
  await page.clock.runFor(3000);
  expect(await spoken(page)).toHaveLength(3);
  await page.locator('[data-page=remote]').tap();
  await page.locator('#hello').tap();
  await page.clock.runFor(120);
  await styleTouch(page,1);
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(5200);
  expect((await spoken(page)).slice(3)).toEqual([[74,0,2,0]]);
});

test('personalities use the optional greeting without changing a conversation request',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await selectStyle(page,'princess');
  await page.locator('#status button').tap();
  await page.locator('#chatty').check();
  await page.locator('#close').tap();
  await page.clock.runFor(2400);
  expect(await spoken(page)).toEqual([[74,0,1,0]]);
  await page.clock.runFor(50000);
  await expect(page.locator('.invitation')).toContainText('Catch?');
  await styleTouch(page,2);
  await page.clock.runFor(200);
  expect((await spoken(page)).slice(1)).toEqual([[39,4,3,0],[39,4,6,3]]);
});

test('Inside Furby explains a partial TU011010 download and never plays or changes it',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.locator('#settingsButton').tap();
  await page.locator('#inside').tap();
  await page.clock.runFor(100);
  await sendPackReply(page,[114,0,0,16,0,0,0,0,0]);
  await sendPackReply(page,[115,12,...new TextEncoder().encode('TU011010'),2,164,164,182,27,246,227]);
  const panel=page.locator('#theatre');
  await expect(panel.locator('[role=status]')).toContainText('No pack is active');
  await expect(panel.locator('li')).toContainText('TU011010 · Stored');
  await expect(panel.locator('li')).toContainText('20% of the expected size');
  await expect(panel.locator('li')).toContainText('173,220 of 845,292 bytes · Checksum B61BF6E3');
  await expect(panel.locator('meter')).toHaveAttribute('value','173220');
  await expect(panel.locator('#packClips button')).toHaveCount(0);
  await expect(panel.locator('.packFoot')).toContainText('can’t resume');
  await page.locator('#checkPacks').tap();
  await page.clock.runFor(100);
  await sendPackReply(page,packSummary);
  await sendPackReply(page,packSlot);
  await expect(panel.locator('meter')).toHaveCount(0);
  await expect(panel.locator('.packFoot')).not.toContainText('can’t resume');
  await expect(page.locator('#packClips h3')).toHaveCount(5);
  expect(await page.evaluate(()=>calls.writes.filter(w=>w[0]!==32))).toEqual([[114],[115,12],[114],[115,12]]);
});

test('Inside Furby waits for explicit restore and rejects a bad file before any storage write',async({page})=>{
  let downloads=0;
  await page.route(theatreMedia+'tu011010.dlc',route=>{
    downloads++;
    return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},body:'incorrect file'});
  });
  await page.clock.install();
  await mockBluetooth(page);
  await page.locator('#settingsButton').tap();
  await page.locator('#inside').tap();
  await page.clock.runFor(100);
  await sendPackReply(page,[114,0,0,0,128,0,0,0,0]);
  await sendPackReply(page,[115,7,...new TextEncoder().encode('TU011010'),2,164,164,182,27,246,227]);
  await page.locator('#offerRestore').tap();
  await expect(page.locator('#restorePlan')).toContainText('fresh batteries');
  await page.locator('#cancelPlan').tap();
  expect(downloads).toBe(0);
  await page.locator('#offerRestore').tap();
  await page.locator('#startRestore').tap();
  await expect(page.locator('#theatre [role=status]')).toContainText('wrong size');
  expect(downloads).toBe(1);
  await expect(page.locator('#checkPacks')).toBeEnabled();
  expect(await page.evaluate(()=>calls.writes.filter(b=>b[0]!==32))).toEqual([[114],[115,7]]);
});

test('a verified restored copy can be activated without downloading again and plays after rescan',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  const reportInventory=async active=>{
    await page.clock.runFor(100);
    await sendPackReply(page,[114,0,0,0,192,0,0,0,active?64:0]);
    await sendPackReply(page,[115,6,...new TextEncoder().encode('TU985678'),12,229,236,199,100,22,238]);
    await sendPackReply(page,[115,7,...new TextEncoder().encode('TU011010'),2,164,164,182,27,246,227]);
  };
  await page.locator('#settingsButton').tap();
  await page.locator('#inside').tap();
  await reportInventory(false);
  await expect(page.locator('#offerRestore')).toHaveText('Activate saved pack');
  await page.locator('#offerRestore').tap();
  await page.locator('#startRestore').tap();
  await reportInventory(false);
  const writes=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]!==32));
  expect((await writes()).at(-1)).toEqual([96,6]);
  await sendPackReply(page,[220,0]);
  expect((await writes()).at(-1)).toEqual([97]);
  await sendPackReply(page,[220,0]);
  await page.clock.runFor(700);
  await expect(page.locator('#packClips button')).toHaveCount(0);
  await reportInventory(true);
  await expect(page.locator('#theatre [role=status]')).toContainText('verified and active');
  await expect(page.locator('#packClips h3')).toHaveCount(5);
  await page.locator('#packClips button').first().tap();
  await page.clock.runFor(90);
  expect((await writes()).at(-1)).toEqual([19,0,75,0,0,2]);
  expect((await writes()).every(b=>[114,115,96,97,19].includes(b[0]))).toBe(true);
});

test('counts only successful Bluetooth pairings and skips acknowledged reconnects', async ({page}) => {
  const reports = [];
  // The rest of the suite shares one IP and can exhaust the registration limit.
  await page.route('**/api/connected', async route => {
    reports.push(route.request().postDataJSON());
    await route.fulfill({status:204});
  });
  await mockBluetooth(page);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('furby.counted'))).toBeTruthy();
  expect(reports).toEqual([{browser:expect.stringMatching(/^[a-f0-9]{64}$/), pairing:expect.stringMatching(/^[a-f0-9]{64}$/)}]);
  expect(reports[0].browser).not.toBe(reports[0].pairing);
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.getByRole('button',{name:'Connected',exact:true}).tap();
  await page.locator('#forget').tap();
  await page.evaluate(() => { toy.id = 'second toy'; });
  await page.locator('#connect').tap();
  await expect.poll(() => reports.length).toBe(2);
  expect(reports[1].browser).toBe(reports[0].browser);
  expect(reports[1].pairing).not.toBe(reports[0].pairing);
  await expect.poll(() => page.evaluate(() => localStorage['furby.counted'].split(' ')))
    .toEqual(reports.map(report => report.pairing));
  await page.evaluate(async () => {
    const {countConnection} = await import('/connection-counts.js');
    await countConnection('our-toy');
  });
  expect(reports).toHaveLength(2);
});

test('preview and failed connections send nothing and a missed report retries without blocking play', async ({page}) => {
  const reports = [];
  await page.route('**/api/connected', async route => {
    reports.push(route.request().postDataJSON());
    await route.fulfill({status:reports.length === 1 ? 503 : 204});
  });
  await mockBluetooth(page);
  await expect.poll(() => reports.length).toBe(1);
  await page.getByRole('button',{name:'Connected',exact:true}).tap();
  await page.locator('#forget').tap();
  await page.evaluate(() => { window.asleep = true; });
  await page.locator('#connect').tap();
  await expect(page.locator('#notice')).toContainText('couldn’t connect');
  expect(reports).toHaveLength(1);
  await page.evaluate(() => { window.asleep = false; });
  await page.locator('#connect').tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await expect.poll(() => reports.length).toBe(2);
  expect(reports[1]).toEqual(reports[0]);
});

test('privacy preferences skip reporting without blocking Bluetooth play', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', {value:true}));
  const reports = [];
  page.on('request', request => {
    if (/\/api\/(connected|usage)$/.test(request.url())) reports.push(request.url());
  });
  await mockBluetooth(page);
  await page.getByRole('button',{name:'Blue'}).tap();
  await expect.poll(() => page.evaluate(() => calls.writes.length)).toBeGreaterThan(0);
  expect(reports).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem('furby.countSeed'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('furby.dailyCounts'))).toBeNull();
  await expect(page.locator('#shareCounts')).toBeDisabled();
});

test('daily counts separate preview, feature use and connection success across reloads', async ({page}) => {
  const reports = [];
  await page.route('**/api/usage', async route => {
    const request = route.request();
    reports.push(request.postDataJSON());
    expect(request.headers().referer).toBeUndefined();
    expect(request.headers().cookie).toBeUndefined();
    await route.fulfill({status:204});
  });
  await installBluetooth(page);
  await page.context().addCookies([{name:'private',value:'ignored',url:'http://127.0.0.1'}]);
  await page.goto('/',{referer:'https://github.com/someone/private?secret=123'});
  await expect.poll(()=>reports).toEqual([{visit:'GitHub'}]);
  await page.locator('#explore').tap();
  await page.locator('[data-launch=remote]').tap();
  await expect.poll(()=>reports[1]).toEqual({active:true,feature:'play'});
  await page.getByRole('button',{name:'Café'}).tap();
  await page.getByRole('button',{name:'Reactions'}).tap();
  await expect.poll(()=>reports[2]).toEqual({feature:'cafe'});
  await page.evaluate(()=>{ window.asleep = true; });
  await page.locator('#connect').tap();
  await expect(page.locator('#notice')).toContainText('couldn’t connect');
  expect(reports).toHaveLength(3);
  await page.evaluate(()=>{ window.asleep = false; });
  await page.locator('#connect').tap();
  await expect.poll(()=>reports[3]).toEqual({connected:true});
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.getByRole('button',{name:'Routines'}).tap();
  await expect.poll(()=>reports.slice(4)).toEqual([{feature:'care'}]);
  await page.clock.setFixedTime(new Date(Date.now()+86400000));
  await page.getByRole('button',{name:'Brush teeth'}).tap();
  await expect.poll(()=>reports[5]).toEqual({visit:'Direct or unknown',active:true,feature:'care'});
});

test('switching off counts persists and stops both reports while play continues', async ({page}) => {
  await installBluetooth(page);
  const reports = [];
  await page.route(/\/api\/(connected|usage)$/, async route => {
    reports.push(route.request().postDataJSON());
    await route.fulfill({status:204});
  });
  await page.goto('/#home');
  await expect.poll(()=>reports.length).toBe(1);
  await page.locator('#settingsButton').tap();
  await page.getByLabel('Share anonymous counts').uncheck();
  await page.goto('/#remote');
  await page.reload();
  await expect(page.locator('#shareCounts')).not.toBeChecked();
  await page.locator('#connect').tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.locator('#startPlay').tap();
  await page.getByRole('button',{name:'Café'}).tap();
  await expect(page.locator('#apple')).toBeVisible();
  expect(reports).toEqual([{visit:'Direct or unknown'}]);
  expect(await page.evaluate(()=>localStorage.getItem('furby.countSeed'))).toBeNull();
});

// Give the real player a controllable media clock. No network or codec
// dependency in CI. Bluetooth still uses the normal notification and write path.
async function mockMovies(page) {
  await page.evaluate(()=>{
    window.moviesRequested = [];
    const originalFetch = window.fetch;
    window.fetch = async (url,options)=>{
      if (!String(url).endsWith('.mp4')) return originalFetch(url,options);
      moviesRequested.push([url,options.integrity]);
      return new Response('',{status:window.movieOffline ? 503 : 200});
    };
    const prototype = HTMLVideoElement.prototype;
    Object.defineProperties(prototype,{
      src:{writable:true}, currentTime:{writable:true,value:0}, paused:{writable:true,value:true}
    });
    prototype.load = ()=>{};
    prototype.play = async function(){ this.paused=false; this.dispatchEvent(new Event('playing')); };
    prototype.pause = function(){ this.paused=true; this.dispatchEvent(new Event('pause')); };
  });
}

test('Movie Theatre previews clips on demand, retries and closes on navigation',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#remote');
  await mockMovies(page);
  await expect(page.getByRole('button',{name:/Movie Theatre/})).toHaveCount(0);
  await page.goto('/#games');
  await expect(page.getByRole('button',{name:/Movie Theatre/})).toHaveCount(0);
  await page.goto('/#entertainment');
  await page.getByRole('button',{name:'Movie Theatre'}).tap();
  const panel=page.getByRole('region',{name:'Movie Theatre'});
  await expect(panel).toContainText('Video only');
  await expect(panel.getByRole('button',{name:'Furby packs'})).toBeVisible();
  await expect(panel.locator('[data-film=grandmadrummer] b')).toHaveText('Furby offline');
  await expect(panel.locator('.filmShelf option')).toHaveCount(18);
  await expect(panel.locator('.filmShelf span')).toHaveText('1 / 22');
  await expect(panel.locator('.posters button')).toHaveCount(3);
  expect(await page.evaluate(()=>moviesRequested)).toEqual([]);
  await page.evaluate(()=>{window.movieOffline=true;});
  await panel.getByRole('button',{name:'Play Grandma Drummer'}).tap();
  await expect(panel.getByRole('alert')).toContainText('retry');
  await page.evaluate(()=>{window.movieOffline=false;});
  const films=['grandmadrummer','cakebytheocean','justlikefire','catplayssoccergoalie','partyrock'];
  for (const [i,file] of films.entries()) {
    if (i) await panel.getByRole('button',{name:'Back to clips'}).tap();
    if (i===3) await panel.getByRole('button',{name:'More clips'}).tap();
    await expect(panel.locator('video')).toHaveCount(0);
    await panel.locator('.posters button').nth(i%3).tap();
    await expect(panel.locator('video[controls][playsinline]')).toBeVisible();
    const [url,integrity] = await page.evaluate(()=>moviesRequested.at(-1));
    expect(url).toBe(theatreMedia+file+'.mp4');
    expect(integrity).toMatch(/^sha256-.{44}$/);
  }
  await page.evaluate(()=>{location.hash='';});
  await expect(panel).toBeHidden();
  await expect(page.locator('video')).toHaveCount(0);
});

test('new clips keep video-only playback silent on the toy and use the original index on a partial shelf',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#entertainment');
  await page.getByRole('button',{name:'Movie Theatre'}).tap();
  await page.clock.runFor(100);
  await sendPackReply(page,[114,0,0,0,3,0,0,0,1]);
  await sendPackReply(page,[115,0,...new TextEncoder().encode('TU011090'),12,134,206,42,59,36,1]);
  await sendPackReply(page,[115,1,...new TextEncoder().encode('TU022120'),6,237,46,253,175,180,232]);
  const shelf=page.locator('.filmShelf select');
  await expect(shelf).toHaveValue('TU011090');
  await shelf.selectOption('new');
  await expect(page.locator('.filmShelf span')).toHaveText('1 / 11');
  await expect(page.locator('[data-film=boyweightlifter]')).toHaveClass(/withToy/);
  await shelf.selectOption('video-only');
  await expect(page.locator('.filmShelf span')).toHaveText('1 / 8');
  await expect(page.locator('.posters .withToy')).toHaveCount(0);
  await expect(page.locator('[data-film=believer] b')).toHaveText('Video only');
  expect(await page.evaluate(()=>moviesRequested)).toEqual([]);
  await page.getByRole('button',{name:'Play Believer · video only'}).tap();
  await expect(page.locator('.movieMode')).toHaveText('Video only · No Furby reactions');
  const player=page.locator('#cinema video');
  const finish=async()=>{
    await player.evaluate(v=>v.dispatchEvent(new Event('ended')));
    await page.clock.runFor(100);
  };
  await player.evaluate(v=>{v.currentTime=0.61;});
  await page.clock.runFor(100);
  await finish();
  const actions=()=>page.evaluate(()=>calls.writes.filter(b=>[19,80,96,97].includes(b[0])));
  expect(await actions()).toEqual([]);
  await shelf.selectOption('TU011090');
  await page.getByRole('button',{name:'Play Boy Weightlifter with Furby'}).tap();
  await player.evaluate(v=>{v.currentTime=1.45;});
  await page.clock.runFor(100);
  await finish();
  expect(await actions()).toEqual([[19,0,75,0,3,2],[19,0,75,0,3,6]]);
});

test('switching Entertainment tabs cancels songs, pending movies and playback',async({page})=>{
  await page.goto('/#entertainment');
  await mockMovies(page);
  const cinema = page.getByRole('button',{name:'Movie Theatre'});
  const clip = page.getByRole('button',{name:'Play Grandma Drummer'});
  await page.locator('[data-mode=songs]').tap();
  await page.locator('#perform').tap();
  await expect(page.locator('#perform')).toHaveText('Stop');
  await cinema.tap();
  await expect(page.locator('#perform')).toHaveText('Play song');
  await page.evaluate(()=>{
    const fetchMovie = window.fetch;
    window.fetch = (url,options)=>{
      if (!String(url).endsWith('.mp4')) return fetchMovie(url,options);
      window.fetch = fetchMovie;
      window.pendingMovie = options.signal;
      return new Promise((resolve,reject)=>options.signal.onabort=()=>reject(options.signal.reason));
    };
  });
  await clip.tap();
  await expect(page.locator('.loadingFilm')).toBeVisible();
  await page.locator('[data-mode=songs]').tap();
  expect(await page.evaluate(()=>pendingMovie.aborted)).toBe(true);
  await cinema.tap();
  await clip.tap();
  const video = page.locator('#cinema video');
  await expect(video).toBeVisible();
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(video).toHaveCount(0);
  await page.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(clip).toBeVisible();
  await clip.tap();
  await expect(video).toBeVisible();
  await page.locator('[data-mode=songs]').tap();
  await expect(video).toHaveCount(0);
  await expect(page.locator('#perform')).toHaveText('Play song');
});

// Two complete packs, one saved under a generated name.
async function movieInventory(page,active=1) {
  await page.clock.runFor(100);
  await sendPackReply(page,[114,0,0,0,3,0,0,0,active]);
  await sendPackReply(page,[115,0,...new TextEncoder().encode('TU010950'),12,93,100,204,167,3,94]);
  await sendPackReply(page,[115,1,...new TextEncoder().encode('TU985678'),12,229,236,199,100,22,238]);
}

test('an ambiguous pack activation failure ends the session without repeating the command',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.locator('#settingsButton').tap();
  await page.locator('#inside').tap();
  await movieInventory(page);
  await page.locator('#browsePacks').tap();
  await page.getByRole('button',{name:'Activate TU011010'}).tap();
  await page.evaluate(()=>{
    window.activationAttempts=[];
    window.beforeWrite=([command])=>{
      if (command===96 || command===97) {
        activationAttempts.push(command);
        throw Error('Lost acknowledgement');
      }
    };
  });
  await page.locator('#startRestore').tap();
  await movieInventory(page);
  await page.clock.runFor(500);
  await expect(page.locator('#status')).toHaveText('Reconnecting…');
  expect(await page.evaluate(()=>activationAttempts)).toEqual([96]);
});

test('movie pack library shows space, checks downloads and confirms stored switches',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.clock.install();
  await mockBluetooth(page);
  let downloads=0;
  await page.route(theatreMedia+'tu022140.dlc',route=>{
    downloads++;
    return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},body:'bad pack'});
  });
  await page.locator('#settingsButton').tap();
  await page.locator('#inside').tap();
  await movieInventory(page);
  const browse=page.locator('#browsePacks');
  await browse.tap();
  await expect(page.locator('#packList article')).toHaveCount(38);
  await expect(page.locator('#packSpace')).toContainText('12 of 14');
  await expect(page.locator('[data-pack=TU010950]')).toContainText('Active');
  await expect(page.locator('[data-pack=TU011010]')).toContainText('Stored');
  await expect(page.locator('[data-pack=TU022140]')).toContainText('485,406 bytes');
  await expect(page.locator('[data-pack=TU022140]')).toContainText('Gorilla');
  const download=page.getByRole('button',{name:'Download TU022140'});
  await download.tap();
  await expect(page.locator('#restorePlan')).toContainText('TU010950 stays stored');
  await page.locator('#cancelPlan').tap();
  expect(downloads).toBe(0);
  await page.getByRole('button',{name:'Activate TU011010'}).tap();
  const writes=()=>page.evaluate(()=>calls.writes.filter(b=>![32,114,115].includes(b[0])));
  expect(await writes()).toEqual([]);
  await page.locator('#startRestore').tap();
  await movieInventory(page);
  await sendPackReply(page,[220,0]);
  await sendPackReply(page,[220,0]);
  await page.clock.runFor(700);
  await movieInventory(page,2);
  await expect(page.locator('#theatre [role=status]')).toContainText('TU011010 is verified and active');
  expect(await writes()).toEqual([[96,1],[97]]);
  await browse.tap();
  await download.tap();
  await page.locator('#startRestore').tap();
  await expect(page.locator('#theatre [role=status]')).toContainText('wrong size');
  expect(downloads).toBe(1);
  expect(await writes()).toEqual([[96,1],[97]]);
});

// Exercise the World dialog without requiring WebGL or a second scan by the cinema.
test('Furby packs keeps the reading position through automatic Bluetooth retries',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.evaluate(()=>{
    window.asleep=true;
    toy.gatt.disconnect();
    document.getElementById('moviePacks').click();
  });
  const panel=page.locator('#theatre');
  await panel.getByRole('combobox').selectOption('toy');
  const body=panel.locator('.guide-body');
  await body.evaluate(el=>{el.scrollTop=1200;});
  await page.clock.runFor(3200);
  expect(await page.evaluate(()=>calls.connects.length)).toBeGreaterThanOrEqual(3);
  await expect(panel.locator('#packConnect')).toHaveText('Cancel');
  await expect(panel.locator('article:visible')).toHaveCount(23);
  expect(await body.evaluate(el=>el.scrollTop)).toBe(1200);
  await panel.locator('#packConnect').tap();
  await expect(panel.locator('#packConnect')).toHaveText('Reconnect');
});

test('Furby packs stays searchable after an unclear scan and unlocks only after a good retry',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.evaluate(()=>document.getElementById('moviePacks').click());
  const panel=page.locator('#theatre');
  const retry=panel.getByRole('button',{name:'Check again'});
  const filter=panel.getByRole('combobox');
  await page.clock.runFor(3200);
  await expect(panel.locator('[role=status]')).toContainText('No clear reply');
  await expect(retry).toBeInViewport();
  await expect(panel.locator('article:visible')).toHaveCount(38);
  await expect(panel.locator('#packList button')).toHaveCount(0);
  await panel.getByRole('searchbox').fill('Believer');
  await expect(panel.locator('[data-pack=TU022120]')).toBeVisible();
  await panel.getByRole('searchbox').clear();
  await retry.tap();
  await page.clock.runFor(100);
  await sendPackReply(page,packSummary);
  await sendPackReply(page,packSlot);
  await filter.selectOption('installed');
  await expect(panel.getByRole('button',{name:'Try reactions'})).toBeVisible();
  await retry.tap();
  await page.clock.runFor(100);
  await sendPackReply(page,packSummary);
  await sendPackReply(page,[115,12,...new TextEncoder().encode('TU011010'),2,164,164,182,27,246,227]);
  await expect(panel.locator('[role=status]')).toContainText('incomplete');
  await expect(panel.locator('summary')).toBeVisible();
  await expect(retry).toBeInViewport();
  await expect(filter).toHaveValue('');
  await expect(filter.locator('option:disabled')).toHaveCount(2);
  await expect(panel.locator('article:visible')).toHaveCount(38);
  await expect(panel.locator('#packList button, #packClips button')).toHaveCount(0);
  await expect(panel.locator('#packRestore')).toBeHidden();
  expect(await page.evaluate(()=>calls.writes.every(w=>[32,114,115].includes(w[0])))).toBeTruthy();
});

test('World Movie Theatre previews packs, pairs, confirms sending and returns to verified clips',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await installBluetooth(page);
  let downloads=0;
  await page.route(theatreMedia+'tu022140.dlc',route=>{
    downloads++;
    return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},body:'bad pack'});
  });
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:30000});
  await page.locator('#worldMenuButton').tap();
  await page.locator('[data-shortcut=movies]').tap();
  const shelf=page.locator('.filmShelf select');
  await shelf.selectOption({label:'31 new clips'});
  await expect(page.locator('[data-film=believer]')).toBeVisible();
  await shelf.selectOption('TU022140');
  await page.getByRole('button',{name:'Furby packs'}).tap();
  const panel=page.locator('#theatre');
  const cards=panel.locator('article');
  await expect(cards).toHaveCount(38);
  await expect(cards.first()).toContainText('Best Song');
  const search=panel.getByRole('searchbox');
  const filter=panel.getByRole('combobox');
  const visible=panel.locator('article:visible');
  await filter.selectOption('toy');
  await expect(visible).toHaveCount(23);
  await filter.selectOption('video');
  await expect(visible).toHaveCount(15);
  await search.fill('nunchucks');
  await expect(visible).toHaveCount(1);
  await expect(visible).toContainText('TU002560');
  await expect(visible).toContainText('1236 kB');
  await expect(visible).toContainText('With video');
  await search.fill('');
  await expect(panel.locator('[data-pack=TU011100]')).toContainText('With video · Boy Weightlifter · Pommel Mushroom');
  await expect(panel.locator('[data-pack=TU011100]')).toContainText('Reactions only · Make Some Noise · Starving');
  await filter.selectOption('');
  await expect(cards.locator('button')).toHaveCount(0);
  expect(await page.evaluate(()=>calls.picks)).toBe(0);
  // Simulate one complete stored copy. A fresh scan after closing the
  // library must also see the newly activated pack.
  await page.evaluate(()=>{
    let active=0;
    window.beforeWrite=([command])=>{
      if (command===114) report([114,0,0,0,1,0,0,0,active]);
      if (command===115) report([115,0,...new TextEncoder().encode('TU011010'),12,229,236,199,100,22,238]);
      if (command===97) active=1;
      if (command===96 || command===97) report([220,0]);
    };
  });
  await panel.getByRole('button',{name:'Connect Furby'}).tap();
  const send=cards.first().getByRole('button',{name:/Send to Furby/});
  await send.tap();
  await expect(panel.locator('#restorePlan')).toContainText('fresh batteries');
  await panel.getByRole('button',{name:'Cancel'}).tap();
  await expect(send).toBeFocused();
  expect(downloads).toBe(0);
  await send.tap();
  await panel.getByRole('button',{name:'Send & activate'}).tap();
  await expect(panel.locator('[role=status]')).toContainText('wrong size');
  const changes=()=>page.evaluate(()=>calls.writes.filter(b=>[80,96,97].includes(b[0])));
  expect(await changes()).toEqual([]);
  await panel.getByRole('button',{name:'Check again'}).tap();
  await panel.getByRole('button',{name:/Activate Grandma Drummer/}).tap();
  await panel.getByRole('button',{name:'Activate pack'}).tap();
  await expect(panel.locator('[role=status]')).toContainText('verified and active');
  expect(await changes()).toEqual([[96,0],[97]]);
  expect(downloads).toBe(1);
  await panel.getByRole('button',{name:'Show clips'}).tap();
  await expect(panel).toBeHidden();
  await expect(shelf).toHaveValue('TU011010');
  await expect(page.locator('.posters .withToy')).toHaveCount(3);
  await expect(page.locator('#cinema video')).toHaveCount(0);
  await page.locator('[data-meadow=exitMovies]').tap();
  await expect(page.locator('#moviePacks')).toBeHidden();
});

test('World can activate a renamed reactions-only pack and play it without a video',async({page})=>{
  test.setTimeout(90000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:30000});
  await page.evaluate(()=>{
    let active=1;
    window.beforeWrite=([command,index])=>{
      if (command===114) report([114,0,0,0,3,0,0,0,active]);
      if (command===115 && index===0) report([115,0,...new TextEncoder().encode('TU011010'),12,229,236,199,100,22,238]);
      if (command===115 && index===1) report([115,1,...new TextEncoder().encode('TU981234'),6,237,46,253,175,180,232]);
      if (command===97) active=2;
      if (command===96 || command===97) report([220,0]);
    };
  });
  await page.locator('[data-meadow=movies]').tap();
  await page.locator('#moviePacks').tap();
  const panel=page.locator('#theatre');
  const large=panel.locator('[data-pack=TU002560]');
  await expect(large).toContainText('Needs a free 2 MB slot');
  await expect(large.locator('button')).toHaveCount(0);
  await panel.getByRole('combobox').selectOption('installed');
  await expect(panel.locator('article:visible')).toHaveCount(2);
  await panel.getByRole('searchbox').fill('tu022120');
  await panel.getByRole('button',{name:/Activate Dog Hand/}).tap();
  await expect(panel.locator('#restorePlan')).toContainText('TU011010 stays stored');
  await expect(panel.locator('#restorePlan')).toContainText('no synced video');
  await expect(panel.locator('#packClips button:visible')).toHaveCount(0);
  await panel.locator('#startRestore').tap();
  await panel.getByRole('button',{name:'Try reactions'}).tap();
  await panel.getByRole('button',{name:'Believer, reaction 2'}).tap();
  await expect.poll(()=>page.evaluate(()=>calls.writes.filter(b=>[80,96,97,19].includes(b[0]))))
    .toEqual([[96,1],[97],[19,0,75,0,2,4]]);
  await panel.locator('#browsePacks').tap();
  await expect(panel.locator('[data-pack=TU022120]')).toContainText('Active');
  await panel.locator('[data-close]').tap();
  await expect(page.locator('.filmShelf select')).toHaveValue('TU011010');
  await expect(page.locator('.posters .switchPack')).toHaveCount(3);
  await expect(page.locator('#cinema video')).toHaveCount(0);
});

test('On Furby survives a rescan but never overrides Show clips or a newer shelf choice',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.goto('/#movies');
  await movieInventory(page);
  const shelf = page.locator('.filmShelf select');
  const panel = page.locator('#theatre');
  const packs = page.getByRole('button',{name:'Furby packs'});
  const mode = page.locator('.movieMode');
  await shelf.selectOption('installed');
  await packs.tap();
  await movieInventory(page);
  await panel.locator('[data-close]').tap();
  await expect(mode).toContainText('Checking');
  await movieInventory(page);
  await expect(shelf).toHaveValue('installed');

  await packs.tap();
  await movieInventory(page);
  await panel.getByRole('button',{name:'Show clips'}).tap();
  await expect(mode).toContainText('Checking');
  await movieInventory(page);
  await expect(shelf).toHaveValue('TU010950');
  await expect(page.locator('.filmShelf span')).toHaveText('1 / 2');
  await expect(page.locator('[data-film=dogsteals]')).toBeVisible();

  await shelf.selectOption('installed');
  await page.evaluate(()=>toy.gatt.disconnect());
  await shelf.selectOption('video-only');
  await page.clock.runFor(1200);
  await movieInventory(page);
  await expect(shelf.locator('[value=installed]')).toHaveCount(1);
  await expect(shelf).toHaveValue('video-only');
});

test('Movie Theatre keeps shared tracks, then switches stored packs before the opening cue',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#entertainment');
  await page.locator('[data-mode=cinema]').tap();
  await movieInventory(page);
  const shelf = page.locator('.filmShelf select');
  await expect(page.locator('.movieMode')).toHaveText('TU010950 active · 2 packs installed');
  await expect(shelf.locator('[value=TU010950]')).toContainText('Active · TU010950');
  await expect(shelf.locator('[value=TU011010]')).toContainText('Installed · TU011010');
  await shelf.selectOption({label:'On Furby · 8 clips'});
  await expect(page.locator('.filmShelf span')).toHaveText('1 / 3');
  await expect(page.locator('.posters b')).toHaveText(['Furby reacts','Furby reacts','Switch pack']);
  await shelf.selectOption('TU011010');
  const writes=()=>page.evaluate(()=>calls.writes.filter(b=>![32,114,115].includes(b[0])));
  await expect(page.locator('.withToy')).toHaveCount(3);
  await page.getByRole('button',{name:'Play Cake by the Ocean with Furby'}).tap();
  await expect(page.locator('.movieMode')).toHaveText('Furby reacts · TU010950');
  await page.locator('video').evaluate(v=>{v.currentTime=.49;});
  await page.clock.runFor(100);
  expect(await writes()).toEqual([[19,0,75,0,4,3]]);
  await page.locator('#cinema [data-close]').tap();
  const fire = page.getByRole('button',{name:/Play Just Like Fire with Furby/});
  await fire.tap();
  await expect(page.locator('.movieSwitch')).toContainText('TU010950 will stay stored');
  await page.locator('.movieSwitch').getByRole('button',{name:'Cancel'}).tap();
  await expect(fire).toBeVisible();
  expect(await writes()).toEqual([[19,0,75,0,4,3]]);
  await fire.tap();
  await page.getByRole('button',{name:'Switch & play'}).tap();
  await expect(page.locator('.loadingFilm')).toContainText('Switching Furby');
  await movieInventory(page);
  await expect(page.locator('video')).toHaveCount(0);
  expect((await writes()).at(-1)).toEqual([96,1]);
  await sendPackReply(page,[220,0]);
  await sendPackReply(page,[220,0]);
  await page.clock.runFor(700);
  await expect(page.locator('video')).toHaveCount(0);
  await movieInventory(page,2);
  await expect(page.locator('video')).toBeVisible();
  await expect(page.locator('.movieMode')).toHaveText('Furby reacts · TU011010');
  expect(await writes()).toEqual([[19,0,75,0,4,3],[96,1],[97],[19,0,75,0,2,3]]);
  await page.locator('#cinema [data-close]').tap();
  await page.locator('.filmShelf select').selectOption('TU010950');
  await page.locator('[data-film=dogsteals]').tap();
  await page.getByRole('button',{name:'Switch & play'}).tap();
  await expect(page.locator('.loadingFilm')).toContainText('Switching Furby');
  await movieInventory(page,2);
  expect((await writes()).at(-1)).toEqual([96,0]);
  await sendPackReply(page,[220,0]);
  await sendPackReply(page,[220,0]);
  await page.clock.runFor(700);
  await movieInventory(page,1);
  await page.locator('video').evaluate(v=>{v.currentTime=.46;});
  await page.clock.runFor(100);
  expect((await writes()).slice(-3)).toEqual([[96,0],[97],[19,0,75,0,0,2]]);
});

test('Movie Theatre cancels a pending switch and refuses a changed inventory',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#entertainment');
  await page.locator('[data-mode=cinema]').tap();
  await movieInventory(page);
  await page.locator('.filmShelf select').selectOption('TU011010');
  const film=page.locator('[data-film=justlikefire]');
  await film.tap();
  await page.getByRole('button',{name:'Switch & play'}).tap();
  await expect(page.locator('.loadingFilm')).toContainText('Switching Furby');
  await page.clock.runFor(100);
  await page.locator('#cinema [data-close]').tap();
  await movieInventory(page);
  await expect(film).toHaveClass(/switchPack/);
  await film.tap();
  await page.getByRole('button',{name:'Switch & play'}).tap();
  await expect(page.locator('.loadingFilm')).toContainText('Switching Furby');
  await page.clock.runFor(100);
  await sendPackReply(page,packSummary);
  await sendPackReply(page,packSlot);
  await expect(page.locator('video')).toHaveCount(0);
  await expect(page.locator('.movieError')).toContainText('switch packs');
  expect(await page.evaluate(()=>calls.writes.filter(b=>![32,114,115].includes(b[0])))).toEqual([]);
});

test('Movie Theatre keeps the opening reaction when the download beats the pack check',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#entertainment');
  // Keep the three-second scan deadline under test control while WebKit renders.
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+1000)));
  await page.getByRole('button',{name:'Movie Theatre'}).tap();
  await page.clock.runFor(100);
  await page.getByRole('button',{name:'Play Just Like Fire'}).tap();
  await expect(page.locator('.loadingFilm')).toContainText('Checking');
  expect(await page.evaluate(()=>moviesRequested.length)).toBe(1);
  const reactions=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19));
  expect(await reactions()).toEqual([]);
  await sendPackReply(page,[114,0,0,0,64,0,0,0,64]);
  await sendPackReply(page,[115,6,...new TextEncoder().encode('TU011010'),12,229,236,199,100,22,238]);
  await expect(page.locator('#cinema video')).toBeVisible();
  expect(await reactions()).toEqual([[19,0,75,0,2,3]]);
});

test('Movie Theatre can cancel during a scan and falls back to video if Furby never replies',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#entertainment');
  await page.getByRole('button',{name:'Movie Theatre'}).tap();
  await page.clock.runFor(100);
  await page.getByRole('button',{name:'Play Just Like Fire'}).tap();
  await expect(page.locator('.loadingFilm')).toContainText('Checking');
  await page.getByRole('button',{name:'Back to clips'}).tap();
  await page.getByRole('button',{name:'Play Grandma Drummer'}).tap();
  await expect(page.locator('.loadingFilm')).toContainText('Checking');
  await page.clock.runFor(3100);
  await expect(page.locator('#cinema video')).toHaveAttribute('aria-label','Grandma Drummer');
  await expect(page.locator('.movieMode')).toContainText('Video only');
  expect(await page.evaluate(()=>calls.writes.filter(b=>b[0]===19))).toEqual([]);
});

test('a reconnected Furby joins the current movie at the next cue after a fresh scan',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#entertainment');
  await page.getByRole('button',{name:'Movie Theatre'}).tap();
  await page.clock.runFor(100);
  await sendPackReply(page,[114,0,0,0,64,0,0,0,64]);
  await sendPackReply(page,[115,6,...new TextEncoder().encode('TU011010'),12,229,236,199,100,22,238]);
  await page.getByRole('button',{name:'Play Cake by the Ocean with Furby'}).tap();
  await page.evaluate(()=>toy.gatt.disconnect());
  await page.locator('video').evaluate(v=>{v.currentTime=0.6;});
  await page.clock.runFor(1200);
  await expect(page.locator('.movieMode')).toContainText('Checking');
  await sendPackReply(page,packSummary);
  await sendPackReply(page,[115,12,...new TextEncoder().encode('TU010950'),12,93,100,204,167,3,94]);
  const reactions=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19));
  await page.locator('video').evaluate(v=>{v.currentTime=16.34;});
  await page.clock.runFor(100);
  expect(await reactions()).toEqual([]);
  await page.locator('video').evaluate(v=>{v.currentTime=16.59;});
  await page.clock.runFor(100);
  expect(await reactions()).toEqual([[19,0,75,0,4,4]]);
});

test('Movie Theatre follows a restored TU011010 and cancels on pause, seek and clip change',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#entertainment');
  await page.getByRole('button',{name:'Movie Theatre'}).tap();
  await page.clock.runFor(100);
  await sendPackReply(page,[114,0,0,0,64,0,0,0,64]);
  await sendPackReply(page,[115,6,...new TextEncoder().encode('TU985678'),12,229,236,199,100,22,238]);
  await expect(page.locator('.movieMode')).toHaveText('TU011010 active · 1 pack installed');
  const reactions=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19));
  const player=page.locator('#cinema video');
  const at=async time=>{
    await player.evaluate((v,t)=>{v.currentTime=t;},time);
    await page.clock.runFor(100);
  };
  await page.getByRole('button',{name:'Play Grandma Drummer'}).tap();
  await at(1.03);
  await expect(page.locator('#cinema')).toHaveClass(/dancing/);
  await at(1.14);
  expect(await reactions()).toEqual([[19,0,75,0,0,2]]);
  await player.evaluate(v=>v.pause());
  await at(10.98);
  await expect(page.locator('#cinema')).not.toHaveClass(/dancing/);
  expect(await reactions()).toHaveLength(1);
  await player.evaluate(v=>{
    v.dispatchEvent(new Event('seeking'));
    v.currentTime=15;
    v.dispatchEvent(new Event('seeked'));
    return v.play();
  });
  await at(16);
  await player.evaluate(v=>{
    v.pause();
    v.dispatchEvent(new Event('ended'));
    v.dispatchEvent(new Event('ended'));
  });
  await page.clock.runFor(90);
  expect(await reactions()).toEqual([[19,0,75,0,0,2],[19,0,75,0,0,4],[19,0,75,0,0,6]]);
  await expect(page.locator('.bill')).toBeVisible();
  await page.getByRole('button',{name:'Play Just Like Fire'}).tap();
  await expect(player).toHaveAttribute('aria-label','Just Like Fire');
  await page.clock.runFor(100);
  expect((await reactions()).at(-1)).toEqual([19,0,75,0,2,3]);
  await page.evaluate(()=>{window.asleep=true; toy.gatt.disconnect();});
  await expect(page.locator('.movieMode')).toContainText('Video only');
  await at(11.9);
  await page.locator('#cinema [data-close]').tap();
  await expect(player).toHaveCount(0);
  await expect(page.locator('.bill')).toBeVisible();
  await page.locator('[data-mode=songs]').tap();
  await expect(page.locator('#cinema')).toBeHidden();
  expect(await reactions()).toHaveLength(4);
});

test('Movie Theatre offers a missing pack and Watch only leaves Furby untouched',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#entertainment');
  await page.getByRole('button',{name:'Movie Theatre'}).tap();
  await page.clock.runFor(100);
  await sendPackReply(page,packSummary);
  await sendPackReply(page,packSlot);
  await expect(page.locator('.filmShelf select')).toHaveValue('TU022140');
  await page.locator('.filmShelf select').selectOption('TU011010');
  await expect(page.locator('.withToy')).toHaveCount(0);
  await expect(page.locator('.movieMode')).toContainText('TU022140 active');
  await expect(page.locator('.filmShelf option:checked')).toContainText('Not installed · TU011010');
  await expect(page.locator('[data-film=grandmadrummer] b')).toHaveText('Install pack');
  await page.getByRole('button',{name:'Play Grandma Drummer'}).tap();
  await expect(page.locator('.movieSwitch')).toContainText('TU011010 to react to Grandma Drummer');
  expect(await page.evaluate(()=>moviesRequested)).toEqual([]);
  await page.getByRole('button',{name:'Watch only'}).tap();
  await expect(page.locator('.movieMode')).toHaveText('Video only · No Furby reactions');
  await page.locator('video').evaluate(v=>{v.currentTime=1.08;});
  await page.clock.runFor(100);
  expect(await page.evaluate(()=>calls.writes.filter(b=>b[0]!==32))).toEqual([[114],[115,12]]);
  // A reconnect with a matching active pack must honour this viewing choice.
  await page.evaluate(()=>toy.gatt.disconnect());
  await page.clock.runFor(1200);
  await movieInventory(page,2);
  await page.locator('video').evaluate(v=>{v.currentTime=1.15;});
  await page.clock.runFor(100);
  await expect(page.locator('.movieMode')).toHaveText('Video only · No Furby reactions');
  expect(await page.evaluate(()=>calls.writes.filter(b=>![32,114,115].includes(b[0])))).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.locator('video')).toHaveCount(0);
  await expect(page.locator('[data-film=grandmadrummer] b')).toHaveText('Furby reacts');
});

test('Install pack reviews the chosen shared track after a fresh scan, with no automatic transfer',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  const downloads = [];
  await page.route(theatreMedia+'*.dlc',route=>{
    downloads.push(route.request().url());
    return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},body:'bad pack'});
  });
  await page.goto('/#movies');
  const empty = [114,0,0,0,0,0,0,0,0];
  await page.clock.runFor(100);
  await sendPackReply(page,empty);
  await expect(page.locator('.movieMode')).toHaveText('No packs installed on Furby');
  await page.locator('.filmShelf select').selectOption('TU010950');
  await page.locator('.nextFilm').tap();
  await page.getByRole('button',{name:/Play Grandma Drummer/}).tap();
  await expect(page.locator('.movieSwitch')).toContainText('TU010950 to react to Grandma Drummer');
  await page.getByRole('button',{name:'Install pack'}).tap();
  const panel = page.locator('#theatre');
  await expect(panel.locator('#restorePlan')).toBeHidden();
  await page.clock.runFor(100);
  await sendPackReply(page,empty);
  await expect(panel.locator('#restorePlan')).toContainText('Send TU010950 to Furby?');
  await expect(panel.locator('#startRestore')).toHaveText('Send & activate');
  await panel.getByRole('button',{name:'Cancel'}).tap();
  await expect(panel.locator('article').first()).toHaveAttribute('data-pack','TU010950');
  await expect(panel.locator('article').first().locator('button')).toBeFocused();
  expect(await page.evaluate(()=>moviesRequested)).toEqual([]);
  expect(downloads).toEqual([]);
  await panel.locator('article').first().locator('button').tap();
  await panel.getByRole('button',{name:'Send & activate'}).tap();
  await expect(panel.locator('[role=status]')).toContainText('wrong size');
  expect(downloads).toEqual([theatreMedia+'tu010950.dlc']);
  expect(await page.evaluate(()=>calls.writes.filter(b=>b[0]!==32))).toEqual([[114],[114]]);
});

test('closing Install pack restores keyboard focus across the rescan without stealing it back',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await page.goto('/#movies');
  await movieInventory(page);
  const shelf = page.locator('.filmShelf select');
  await shelf.selectOption('TU011090');
  const poster = page.locator('[data-film=wedonttalkanymore]');
  const panel = page.locator('#theatre');
  for (const action of ['dismiss','move focus','show clips']) {
    await poster.press('Enter');
    await page.locator('#installPack').press('Enter');
    await movieInventory(page);
    await expect(panel.locator('#cancelPlan')).toBeFocused();
    if (action==='show clips') {
      await panel.locator('#cancelPlan').press('Enter');
      await panel.getByRole('button',{name:'Show clips'}).press('Enter');
    } else await page.keyboard.press('Escape');
    await expect(page.locator('.movieMode')).toContainText('Checking');
    await expect(action==='show clips' ? shelf : poster).toBeFocused();
    if (action==='move focus') await shelf.focus();
    await movieInventory(page);
    await expect(page.locator('.movieMode')).toContainText('TU010950 active');
    await expect(action==='dismiss' ? poster : shelf).toBeFocused();
  }
});

test('Movie Theatre rechecks capacity before setup and skips prompts for packs that cannot fit',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#movies');
  await page.clock.runFor(100);
  await page.locator('.filmShelf select').selectOption('TU002560');
  const clip = page.locator('[data-film=nunchucks]');
  await clip.tap();
  await expect(page.locator('.loadingFilm')).toContainText('Checking');
  await sendPackReply(page,[114,0,0,0,0,0,0,0,0]);
  await page.getByRole('button',{name:'Install pack'}).tap();
  await movieInventory(page);
  const panel = page.locator('#theatre');
  await expect(panel.locator('#restorePlan')).toBeHidden();
  await expect(panel.locator('article').first()).toContainText('Needs a free 2 MB slot');
  await panel.locator('[data-close]').tap();
  // The dialog's asynchronous close event starts a separate cinema scan.
  await expect(clip.locator('b')).toHaveText('Checking…');
  await movieInventory(page);
  await expect(clip.locator('b')).toHaveText('No space');
  await clip.tap();
  await expect(page.locator('#cinema video')).toBeVisible();
  await expect(page.locator('.movieMode')).toHaveText('Video only · No space for a pack');
  expect(await page.evaluate(()=>calls.writes.filter(b=>![32,114,115].includes(b[0])))).toEqual([]);
});

test('browsing a different pack uses the active pack timing and sub-index for shared clips',async({page})=>{
  await page.clock.install();
  await mockBluetooth(page);
  await mockMovies(page);
  await page.goto('/#entertainment');
  await page.getByRole('button',{name:'Movie Theatre'}).tap();
  await page.clock.runFor(100);
  await sendPackReply(page,packSummary);
  await sendPackReply(page,[115,12,...new TextEncoder().encode('TU010950'),12,93,100,204,167,3,94]);
  const shelf=page.locator('.filmShelf select');
  await expect(shelf).toHaveValue('TU010950');
  await expect(page.getByRole('button',{name:'Play The Sign with Furby'})).toBeVisible();
  await shelf.selectOption('TU011010');
  await expect(page.locator('.withToy')).toHaveCount(2);
  await page.getByRole('button',{name:'Play Cake by the Ocean with Furby'}).tap();
  const at=async seconds=>{
    await page.locator('video').evaluate((v,t)=>{v.currentTime=t;},seconds);
    await page.clock.runFor(100);
  };
  const reactions=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19));
  await at(.24);
  expect(await reactions()).toEqual([]);
  await at(.49);
  expect(await reactions()).toEqual([[19,0,75,0,4,3]]);
});

test('a conversation opens the right gift in World and never collects it for you',async({page})=>{
  await talkingToy(page);
  await page.evaluate(()=>{
    localStorage.setItem('furby.world.v4',JSON.stringify({village:{trips:{tree:{helper:0,end:1}}}}));
    window.dispatchEvent(new StorageEvent('storage',{key:'furby.world.v4'}));
  });
  await enterWorld(page);
  await page.clock.runFor(46000);
  await expect(page.locator('.invitation')).toHaveText('Pip found a gift!');
  await page.locator('.invitation').tap();
  await expect(page.locator('.trailSign')).toContainText('Collect gifts');
  expect((await getWorld(page)).village.trips.tree.helper).toBe(0);
  await page.goto('/#games');
  await page.clock.fastForward(94000);
  expect((await spoken(page)).filter(a=>a.join()==='39,0,4,1')).toHaveLength(1);
});

test('the shared Inventory cares for the selected resident and keeps sleeping friends safe',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:740,height:360});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.setFixedTime(Date.now());
  await mockBluetooth(page);
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  await page.evaluate(()=>{
    localStorage.setItem('furby.world.v4',JSON.stringify({stars:3,pets:[{food:42,sleep:{until:Date.now()+40000}},{sick:true,food:10}],
      village:{bag:{fruit:2,medicine:1,shampoo:1}}}));
    window.dispatchEvent(new StorageEvent('storage',{key:'furby.world.v4'}));
  });
  await page.locator('#primary [data-page=world]').tap();
  const view=page.locator('#meadow'), menu=page.locator('#worldMenu');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const canvas=await view.locator('canvas').elementHandle();
  await page.keyboard.press('n');
  await page.locator('#worldMenuButton').tap();
  const panel=menu.locator('.inventory');
  await expect(panel.locator('.supplyFriend')).toContainText('Mochi');
  await expect(panel.locator('.supplyFriend')).toContainText('Itchy fur');
  await expect(panel.locator('[data-use=medicine]')).toBeEnabled();
  await panel.locator('[data-use=medicine]').tap();
  await expect(panel).toContainText('All better!');
  await expect(panel.locator('[data-use=medicine]')).toBeDisabled();
  await panel.locator('[data-supply=fruit]').tap();
  await expect(panel.locator('[data-supply=fruit] b')).toHaveText('2');
  await panel.locator('[data-use=fruit]').dblclick();
  await expect(panel.locator('[data-supply=fruit] b')).toHaveText('1');
  await expect(panel.locator('[data-use=fruit]')).toBeDisabled();
  await expect(menu.locator('.packFriend>span')).toHaveText('4');
  await expect(menu.locator('[data-shortcut=machine]')).toContainText('5 Egglets');
  await expect.poll(()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b.slice(2))))
    .toEqual([[72,10,6,0],[14,0,0,1]]);
  await page.keyboard.press('Escape');
  // The Backpack's close handler removes Inventory and resumes trail shortcuts.
  await expect(panel).toHaveCount(0);
  await expect(page).toHaveURL(/#world$/);
  expect(await canvas.evaluate(node=>node===document.querySelector('#meadow canvas'))).toBe(true);
  const saved=await getWorld(page);
  expect(saved.pets[0].food).toBe(42);
  expect(saved.pets[1]).toMatchObject({sick:false,food:100});
  expect(saved.today).toEqual(['food']);
  await page.keyboard.press('n');
  await page.locator('#worldMenuButton').tap();
  await expect(panel).toContainText('Pip');
  await expect(panel).toContainText('Wake me first!');
  await panel.locator('[data-supply=shampoo]').tap();
  await expect(panel.locator('[data-use=shampoo]')).toBeDisabled();
  await expect(panel.locator('[data-restock=shampoo]')).toBeEnabled();
  expect(await getWorld(page)).toEqual({...saved,active:0});
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await page.keyboard.press('n');
  await expect(view.locator('.meadowPick')).toHaveText('Mochi');
  await enterWorld(page,'care');
  await expect(page.locator('.inventory')).toHaveCount(1);
  await expect(page.locator('.journal [data-supply=fruit] b')).toHaveText('1');
  await expect(page.locator('.journal [data-supply=medicine] b')).toHaveText('0');
});

test('connected care plays one matching prompt per supply and accepts a different treatment',async({page})=>{
  await mockBluetooth(page);
  await page.evaluate(()=>{
    localStorage.setItem('furby.world.v4',JSON.stringify({pets:[{sick:true}],
      village:{bag:{juice:2,shampoo:2,balm:2}}}));
    window.dispatchEvent(new StorageEvent('storage',{key:'furby.world.v4'}));
  });
  await enterWorld(page,'care');
  await expect(page.locator('.bagReply')).toContainText('Sneezes');
  await expect(page.locator('.requested')).toHaveAttribute('data-use','balm');
  for (const item of ['juice','shampoo','balm']) {
    await page.locator('[data-supply='+item+']').tap();
    await page.locator('[data-use='+item+']').tap();
  }
  await expect.poll(()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b.slice(2))))
    .toEqual([[56,3,13,0],[56,1,1,0],[72,10,6,0]]);
  const s=await getWorld(page);
  expect(s.village.bag).toMatchObject({juice:1,shampoo:1,balm:1});
  expect(s.pets[0].sick).toBe(false);
  expect(s.today).toEqual(['food','clean']);
});

test('a connected head pat gives the active friend a hug in World',async({page})=>{
  await page.setViewportSize({width:540,height:390});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) {
    await expect(page.locator('#meadow [role=status]')).toContainText('WebGL 2');
    return;
  }
  await expect(page.locator('#meadow')).toHaveAttribute('data-ready','true',{timeout:12000});
  await page.evaluate(()=>{report([33,0,0]);report([33,0,1]);});
  await expect(page.locator('#meadow [role=status]')).toHaveText('Big hugs!');
});

test('World sensor reactions follow the selected Furbling without echoing motion',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:540,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>localStorage.setItem('furby.world.v4',JSON.stringify({stars:3,pets:[{},{}]})));
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  const status=view.locator('[role=status]');
  const messages=await status.evaluate(node=>{
    const results=[];
    for (const [flags,motion,pose] of [
      [2,0,1],[2,0,1],[4,0,1],[0,0,4],[0,0,8],[0,0,2],[0,8,1],[0,2,1],[20,0,1]
    ]) {
      report([33,0,flags,motion,pose]);
      results.push(node.textContent);
    }
    report([33,0,0]);
    return results;
  });
  expect(messages).toEqual(['Pip giggles!','Pip giggles!','Pip snuggles up!',
    'Pip leans left!','Pip leans right!','Pip goes upside down!',
    'Pip feels sleepy…','Pip wobbles!','Pip toots!']);
  const saved=await getWorld(page);
  expect(saved.pets[0].hugs).toBe(1);
  await page.keyboard.press('n');
  expect(await status.evaluate(node=>{
    report([33,0,2]);
    return node.textContent;
  })).toBe('Mochi giggles!');
  expect(await getWorld(page)).toMatchObject({active:1,pets:[saved.pets[0],{hugs:1}]});
  await page.keyboard.press('n');
  await page.locator('#worldMenuButton').tap();
  await page.locator('#worldMenu [data-shortcut=help]').tap();
  await expect(view.locator('.meadowHelp')).toBeVisible();
  expect(await status.evaluate(node=>{
    report([33,0,16]);
    report([33,0,0]);
    return node.textContent;
  })).toBe('');
  await expect.poll(()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b[2])))
    .toEqual([2,3,7,2]);
});

test('a distant friend is back in view on the first frame of a sensor reaction',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:540,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.keyboard.press('l');
  await expect(view.locator('.meadowRoute strong')).toHaveText('Food Cannon');
  const motion=await page.evaluateHandle(()=>matchMedia('(prefers-reduced-motion: reduce)'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(query=>!query.matches,motion);
  // With a normal pan the entire giggle would finish off screen.
  expect(await view.evaluate(async root=>{
    report([33,0,2]);
    const message=root.querySelector('[role=status]').textContent;
    await new Promise(requestAnimationFrame);
    return [message,root.querySelector('.meadowRoute strong').textContent];
  })).toEqual(['Pip giggles!','Apple Orchard']);
});

test('a tail pull reels in World Fishing and goes back to the trail after leaving',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:540,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.install();
  await mockBluetooth(page);
  await page.evaluate(()=>{
    localStorage['furby.world.v4']=JSON.stringify({pets:[{}],village:{levels:{fishing:2}}});
  });
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Connected');
  await page.goto('/#world');
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const guide=page.locator('.trailGuide');
  await expect(guide).toContainText('Go fishing',{timeout:20000});
  await page.clock.pauseAt(new Date(Date.now()+120000));
  await guide.locator('button').tap();
  const pull=()=>page.evaluate(()=>{report([33,0,16]);report([33,0,0]);});
  await page.clock.fastForward(2700);
  await pull();
  await expect(guide).toContainText('Wait for the fish');
  await page.clock.fastForward(1800);
  await pull();
  await expect(guide).toContainText('1/3 fish');
  await page.keyboard.press('Escape');
  await pull();
  await expect(page.locator('#meadow [role=status]')).toHaveText('Pip toots!');
});

test('a held tail only extends a pull accepted for the same friend on the trail',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:540,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.install();
  await page.addInitScript(()=>localStorage.setItem('furby.world.v4',JSON.stringify({stars:3,pets:[{},{}]})));
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  // Keep the short-lived reaction visible even on slow WebGL frames.
  await page.clock.pauseAt(new Date(Date.now()+120000));
  async function hold(before,after) {
    await view.evaluate((root,[before,after])=>{
      const click=id=>root.querySelector('[data-meadow='+id+']').click();
      if(before)click(before);
      report([33,0,16]);
      if(after)click(after);
    },[before,after]);
    await page.clock.fastForward(1450);
    return view.evaluate(root=>{
      report([33,0,0]);
      return root.querySelector('[role=status]').textContent;
    });
  }
  expect(await hold(null,'next')).toBe('');
  expect(await hold('help','close')).toBe('');
  expect(await hold()).toBe('Mochi lets out a long toot!');
  await page.clock.resume();
  await expect.poll(()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b[2])))
    .toEqual([7,7,19]);
});

test('connected pickup, squeeze and antenna touches are separate steps in the Meadow Toilet',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:540,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>localStorage.setItem('furby.world.v4',JSON.stringify({play:{meal:'snack'}})));
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  const panel=view.locator('.meadowToilet');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.keyboard.press('u');
  await expect(view.locator('strong')).toHaveText('Toilet');
  await page.keyboard.press('u');
  await expect(panel).toContainText('Lift Furby');
  await expect(panel.locator('.screenHint')).toContainText('Tap the bowl');
  await page.evaluate(()=>{report([33,0,0,0,1]);report([33,0,4,64,1]);});
  await expect(panel).toContainText('squeeze a side');
  await page.evaluate(()=>{report([33,0,0]);report([33,0,4]);});
  await expect(panel).toContainText('Rainbow!');
  await expect(panel.locator('.toyHint')).toContainText('Wiggle the antenna');
  await page.evaluate(()=>{report([33,0,0]);report([33,1,0]);});
  await expect(panel).toContainText('2 Egglets');
  await expect(view.locator('output')).toHaveText('1');
});

test('the Meadow Cannon asks for a tail pull and accepts only the matching toy input',async({page})=>{
  test.setTimeout(65000);
  await page.setViewportSize({width:540,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  const counter=view.locator('.meadowCounter');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.keyboard.press('l');
  await expect(view.locator('strong')).toHaveText('Food Cannon');
  await page.keyboard.press('l');
  await view.locator('[data-treat=chilli]').tap();
  await view.locator('[data-meadow=fire]').tap();
  await expect(counter).toContainText('Pull the tail!');
  await expect(counter.locator('.screenHint')).toContainText('Drag the tail');
  await expect(counter.locator('.toyHint')).toContainText('Pull the tail!');
  const voices=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b.slice(2)));
  await expect.poll(voices).toContainEqual([24,1,0,0]);
  expect(await voices()).toEqual(expect.arrayContaining([[37,0,5,0],[56,3,11,0]]));
  await page.evaluate(()=>{report([33,0,0]);report([33,0,1]);});
  await expect(counter).toHaveAttribute('data-phase','ask');
  await page.evaluate(()=>{report([33,0,0]);report([33,0,16]);report([33,0,16]);});
  await expect(counter).toContainText('Fire out!');
  await expect.poll(voices).toContainEqual([56,3,14,0]);
  await expect(view.locator('output')).toHaveText('2');
});

test('Connect Furby pairs on the trail and stays paired when returning Home',async({page})=>{
  // This round trip starts the 3D world twice on software-rendered browsers.
  test.setTimeout(60000);
  await installBluetooth(page);
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#world');
  const connect=page.locator('#meadow #connect');
  const scene=await page.locator('#meadow canvas').elementHandle();
  await expect(page.locator('#meadow [data-page]')).toHaveCount(1);
  await expect(connect).toHaveAccessibleName('Connect Furby');
  await expect(connect).toBeInViewport({ratio:1});
  await connect.tap();
  await page.locator('#startPlay').tap();
  await expect(connect).toHaveAccessibleName('Disconnect');
  expect(await scene.evaluate(node=>node.isConnected)).toBe(true);
  await page.locator('#worldHome').tap();
  await expect(page.locator('header #connect')).toHaveText('Disconnect');
  await page.locator('#home [data-launch=world]').tap();
  await connect.tap();
  await expect(connect).toHaveAccessibleName('Reconnect');
  await connect.tap();
  await expect(connect).toHaveAccessibleName('Disconnect');
  await page.locator('#worldHome').tap();
  await page.locator('#home [data-launch=remote]').tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  await expect(page.locator('#connect')).toHaveCount(1);
});

test('Meadow shower accepts fresh toy reports and buttons when a report is missed',async({page})=>{
  test.setTimeout(80000);
  await page.setViewportSize({width:568,height:320});
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow'),bath=view.locator('.meadowBath');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('w');
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
  await page.keyboard.press('w');
  await expect(bath).toContainText('antenna');
  await bath.locator('[data-buttons]').tap();
  await bath.locator('[data-drop=cold]').tap();
  await page.evaluate(()=>{report([33,0,0]);report([33,0,64]);report([33,0,64]);});
  await expect(bath.locator('[data-drop=cool]')).toHaveAttribute('aria-pressed','true');
  await page.evaluate(()=>{report([33,0,0]);report([33,0,64]);});
  await expect(bath).toContainText('Pat Furby');
  await bath.locator('[data-bath=shampoo]').tap();
  await expect(bath).toContainText('tongue');
  await page.evaluate(()=>{report([33,0,32]);report([33,0,32]);report([33,0,0,64,1]);});
  await expect(bath).toContainText('Lift Furby');
  await page.evaluate(()=>report([33,0,0,64,1]));
  await expect(bath).toHaveAttribute('data-phase','dry');
  await page.evaluate(()=>{
    for(let i=0;i<2;i++){report([33,0,0,0,1]);report([33,0,0,64,1]);}
  });
  await expect(bath).toContainText('squeaky clean');
  await expect(view.locator('output')).toHaveText('1');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('furby.world.v4')).pets[0].hugs)).toBe(1);
});

test('Meadow shower restores the green lift cue after hiding during the gargle',async({page})=>{
  test.setTimeout(80000);
  await page.clock.install();
  await page.setViewportSize({width:568,height:320});
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow'),bath=view.locator('.meadowBath');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('w');
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
  await page.keyboard.press('w');
  await bath.locator('[data-buttons]').tap();
  await bath.locator('[data-drop=mild]').tap();
  await bath.locator('[data-bath=shampoo]').tap();
  const hide=hidden=>page.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  const light=()=>page.evaluate(()=>calls.writes.findLast(w=>w[0]===20));
  await bath.locator('[data-bath=brush]').tap();
  await hide(true);
  await page.clock.fastForward(2000);
  await expect.poll(light).toEqual([20,255,205,0]);
  await expect(bath).toContainText('Gargling');
  await hide(false);
  await expect(bath).toContainText('Lift Furby');
  await expect.poll(light).toEqual([20,0,255,35]);
  await page.evaluate(()=>{report([33,0,0,0,1]);report([33,0,0,64,1]);});
  await expect(bath).toContainText('squeaky clean');
});

test('World friend panel sends one reaction for each gesture and fresh toy touch',async({page})=>{
  test.setTimeout(80000);
  await page.setViewportSize({width:540,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>localStorage.setItem('furby.world.v4',JSON.stringify({village:{bag:{fruit:1}}})));
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow'),card=view.locator('.friendPanel');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const reactions=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]===19).map(b=>b.slice(2)));
  const before=(await reactions()).length;
  await view.locator('canvas').tap({position:{x:270,y:270}});
  await expect(card).toContainText('tickle the tummy');
  await expect(card.getByRole('meter',{name:'Happiness'})).toHaveJSProperty('value',65);
  expect((await reactions()).length).toBe(before);
  const target=card.locator('.friendTarget');
  const box=await target.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x-62,y);
  await page.mouse.down();
  await page.mouse.move(x+62,y);
  await page.mouse.up();
  await expect(card).toContainText('Hee hee!');
  await card.getByRole('button',{name:'Stroke'}).tap();
  await card.getByRole('button',{name:'Cuddle'}).tap();
  for (const bit of [1,2,4]) {
    await page.evaluate(bit=>{report([33,0,0]);report([33,0,bit]);report([33,0,bit]);},bit);
  }
  await expect.poll(async()=>(await reactions()).slice(before)).toEqual([
    [2,0,0,2],[56,1,4,0],[12,1,0,6],[1,0,0,0],[2,0,0,2],[12,1,0,6]
  ]);
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']).pets[0].hugs)).toBe(6);
  const tongue=()=>page.evaluate(()=>{report([33,0,0]);report([33,0,32]);});
  await tongue();
  await expect(card.getByRole('button',{name:/Feed apple/})).toBeDisabled();
  const fed=await getWorld(page);
  expect(fed.village.bag.fruit).toBe(0);
  expect(fed.pets[0].food).toBe(90);
  await tongue();
  expect(await getWorld(page)).toEqual(fed);
  await expect.poll(async()=>(await reactions()).slice(before+6)).toEqual([[14,0,0,1]]);
});

test('the shower reads antenna direction, extra pats, a tickle and a fresh shake after green',async({page})=>{
  test.setTimeout(80000);
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.goto('/#world');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow'),bath=view.locator('.meadowBath');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await expect(view.locator('.trailActions .toyHint')).toContainText('Press the tongue');
  await page.keyboard.press('w');
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
  await page.keyboard.press('w');
  const hint=bath.locator('.toyHint');
  await expect(hint).toContainText('← cooler');
  await expect(bath.locator('.screenHint')).toContainText('dial');
  const send=(contact=0,antenna=0,motion=0)=>page.evaluate(([c,a,m])=>{
    report([33,0,0,0,1]);
    report([33,a,c,m,1]);
    report([33,a,c,m,1]);
  },[contact,antenna,motion]);
  await send(0,2);
  await expect(bath).toHaveAttribute('data-water','cold');
  expect((await getWorld(page)).pets[0].bath).toBe('cool');
  await send(0,2);
  expect((await getWorld(page)).pets[0].bath).toBe('cold');
  await send(0,1);
  expect((await getWorld(page)).pets[0].bath).toBe('cool');
  await send(0,1);
  await expect(hint).toContainText('head');
  await send(1);
  await expect(bath).toHaveAttribute('data-suds','1');
  await expect(hint).toContainText('pat for more foam');
  const before=await getWorld(page);
  await send(1);
  await expect(bath).toHaveAttribute('data-suds','2');
  await send(1);
  await expect(bath).toHaveAttribute('data-suds','3');
  await expect(hint).not.toContainText('more foam');
  await send(2);
  await expect(bath).toHaveClass(/splashing/);
  await expect.poll(()=>spoken(page)).toContainEqual([18,0,1,6]);
  expect(await getWorld(page)).toEqual(before);
  expect((await spoken(page)).filter(w=>w[1]===1 && w[2]===3)).toEqual([[56,1,3,0],[56,1,3,1],[56,1,3,0]]);
  await send(32);
  await send(0,0,2);
  await expect(bath).toContainText('Gargling');
  await expect(hint).toContainText('shake gently');
  await page.evaluate(()=>report([33,0,0,2,1]));
  await expect(bath).toHaveAttribute('data-phase','dry');
  await send(0,0,2);
  await expect(bath).toContainText('squeaky clean');
  expect((await getWorld(page)).stars).toBe(1);
});

test('a dirty friend asks for a shower in World and a head pat opens the bath without a reward',async({page})=>{
  await talkingToy(page,{pets:[{clean:25}]});
  await enterWorld(page);
  await page.clock.runFor(46500);
  await expect(page.locator('.invitation')).toHaveText('Shower? Pat my head');
  expect(await spoken(page)).toContainEqual([56,0,0,0]);
  await page.evaluate(()=>report([33,0,1]));
  await expect(page.locator('.meadowBath')).toHaveAttribute('data-phase','shower');
  expect((await getWorld(page)).pets[0].clean).toBe(25);
  await expect(page.locator('.meadowBath .toyHint')).toContainText('antenna');
});

test('shower requests are spaced per dirty friend and alternate between built-in voices',async({page})=>{
  test.setTimeout(80000);
  await page.addInitScript(()=>localStorage.setItem('furby.world.v4',JSON.stringify({stars:3,pets:[{clean:20},{clean:22}]})));
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.goto('/#world');
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow'),card=view.locator('.friendPanel');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  const pat=()=>card.getByRole('button',{name:'Pat',exact:true}).tap();
  await page.keyboard.press('i');
  await pat();
  await expect(card).toContainText('Shower please!');
  await pat();
  await expect(card).toContainText('Hello, friend!');
  await expect.poll(()=>spoken(page)).toContainEqual([56,0,0,0]);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await page.keyboard.press('i');
  await pat();
  await expect.poll(()=>spoken(page)).toContainEqual([56,0,0,1]);
  expect((await spoken(page)).filter(w=>w[0]===56 && w[1]===0)).toHaveLength(2);
});

for(const [egg,stars,ready,name] of [['Star',3,0,'Mochi'],['Silver',0,1,'Pebble']]){
  test(`connected Egg Machine hatches a ${egg} egg while Pip sleeps`,async({page})=>{
    test.setTimeout(60000);
    const now=Date.now(),sleep={until:now+40000};
    await page.clock.setFixedTime(now);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.addInitScript(seed=>localStorage.setItem('furby.world.v4',JSON.stringify(seed)),
      {stars,play:{ready},pets:[{energy:12,sleep}]});
    await mockBluetooth(page);
    await page.locator('#primary [data-page=world]').tap();
    await worldReady(page);
    await expect(page.locator('.meadowPick')).toContainText('💤');
    await page.locator('[data-meadow=machine]').tap();
    const panel=page.locator('.hatchery');
    await expect(panel.locator('.toyHint')).toContainText('Lift Furby');
    await page.evaluate(()=>{report([33,0,0,0,1]);report([33,0,0,64,1]);});
    await expect(panel).toContainText(egg+' egg · 0/3');
    for(let tap=1;tap<=3;tap++){
      await page.evaluate(()=>{report([33,0,0]);report([33,0,1]);report([33,0,1]);});
      await expect(panel).toContainText(tap===3?'Welcome, '+name+'!':egg+' egg · '+tap+'/3');
    }
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('furby.world.v4')));
    expect(saved.pets).toMatchObject([{name:'Pip',energy:12,sleep},{name}]);
  });
}

test('connected Egg Machine accepts one lift and three fresh pats then opens the naming form',async({page})=>{
  test.setTimeout(75000);
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>localStorage.setItem('furby.world.v4',JSON.stringify({play:{egglets:10}})));
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'Requires WebGL 2');
  const view=page.locator('#meadow'),panel=view.locator('.hatchery');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:25000});
  await page.keyboard.press('e');
  await expect(view.locator('strong')).toHaveText('Egg Machine');
  await page.keyboard.press('e');
  await panel.locator('[data-spin]').press('Enter');
  await expect(panel.locator('.screenHint')).toContainText('Lay egg');
  await expect(panel).toContainText('Lift Furby');
  await page.evaluate(()=>{report([33,0,0,0,1]);report([33,0,0,64,1]);});
  await expect(panel).toContainText('0/3');
  await expect(panel.locator('.toyHint')).toContainText('Pat Furby');
  const pat=()=>page.evaluate(()=>{report([33,0,0]);report([33,0,1]);report([33,0,1]);});
  await pat();
  await expect(panel).toContainText('1/3');
  await pat();
  await pat();
  await expect(panel).toContainText('Welcome, Pebble!');
  await panel.locator('[data-rename]').tap();
  await expect(page.locator('#nickname')).toHaveValue('Pebble');
});

test('the World Toilet recognises an existing pickup or a fresh grip and still waits for a separate squeeze',async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:540,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>localStorage.setItem('furby.world.v4',JSON.stringify({play:{meal:'snack'}})));
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return;
  const view=page.locator('#meadow');
  const panel=view.locator('.meadowToilet');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.keyboard.press('u');
  await page.keyboard.press('u');
  await expect(panel).toContainText('Lift Furby');
  await page.evaluate(()=>report([33,0,0,64,1]));
  await expect(panel).toContainText('squeeze a side');
  await page.keyboard.press('Escape');
  await page.keyboard.press('u');
  await expect(panel).toContainText('squeeze a side');
  await page.evaluate(()=>report([33,0,0,0,1]));
  await page.keyboard.press('Escape');
  await page.keyboard.press('u');
  await expect(panel).toContainText('Lift Furby');
  await page.evaluate(()=>{report([33,0,4,0,1]);report([33,0,4,0,1]);});
  await expect(panel).toContainText('squeeze a side');
  await page.evaluate(()=>report([33,0,12,0,1]));
  await expect(panel).toContainText('Rainbow!');
});

async function readyForToiletTrip(page) {
  await page.setViewportSize({width:390,height:320});
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  if (!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) return null;
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.keyboard.press('l');
  await page.keyboard.press('l');
  await view.locator('[data-treat=apple]').tap();
  await view.locator('[data-meadow=fire]').tap();
  await expect(view.locator('[data-toilet]')).toBeVisible();

  // Animate only the trip under test, starting with a fully open counter.
  // WebKit updates existing media queries on the next frame.
  const motion=await page.evaluateHandle(()=>matchMedia('(prefers-reduced-motion: reduce)'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(query=>!query.matches,motion);
  return view;
}

test('a pickup leaving the Food Cannon survives Find Furbling on the way to the Toilet',async({page})=>{
  test.setTimeout(90000);
  const view=await readyForToiletTrip(page);
  if (!view) return;
  // The toy reports a short pulse while the camera is still pulling back.
  await view.locator('[data-toilet]').evaluate(button=>{
    button.click();
    report([33,0,0,64,1]);
    report([33,0,0,0,1]);
  });
  await expect(view.locator('strong')).toHaveText('Toilet',{timeout:30000});
  await expect(view.locator('.meadowToilet')).toBeHidden();
  await page.keyboard.press('f');
  await expect(view.locator('.meadowToilet')).toBeVisible({timeout:30000});
  await expect(view.locator('.meadowToilet')).toContainText('squeeze a side');
  await page.evaluate(()=>report([33,0,4,0,1]));
  await expect(view.locator('.meadowToilet')).toContainText('Rainbow!',{timeout:10000});
});

test('Escape cancels the next destination while the camera leaves the Food Cannon',async({page})=>{
  test.setTimeout(60000);
  const view=await readyForToiletTrip(page);
  if (!view) return;
  await view.locator('[data-toilet]').evaluate(button=>{
    button.click();
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
  });
  // Once the exit walk finishes, a head pat should reach the trail again.
  // An uncancelled transfer suppresses these inputs until the Toilet opens.
  await expect.poll(()=>view.locator('[role=status]').evaluate(status=>{
    report([33,0,0]);
    report([33,0,1]);
    return status.textContent;
  }),{timeout:15000}).toContain('Big hugs!');
  await expect(view.locator('strong')).toHaveText('Food Cannon');
  await expect(view.locator('.meadowToilet')).toBeHidden();
});

async function connectedRainbow(page,width,stop='Rainbow Ridge') {
  test.setTimeout(120000);
  await page.setViewportSize({width,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  test.skip(!await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),'World requires WebGL 2');
  const view=page.locator('#meadow');
  await expect(view).toHaveAttribute('data-ready','true',{timeout:45000});
  const steps=stops.findIndex(([,title])=>title===stop)-stops.findIndex(([x])=>x===0);
  for(let i=0;i<steps;i++)await page.keyboard.press('ArrowRight');
  await expect(view.locator('strong')).toHaveText(stop);
  const writes=()=>page.evaluate(()=>calls.writes.filter(b=>b[0]!==32));
  await page.evaluate(()=>{
    calls.writes=[];
    window.pitches=[];
    const create=AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator=function(){
      const source=create.call(this);
      const set=source.frequency.setValueAtTime.bind(source.frequency);
      source.frequency.setValueAtTime=(hz,t)=>{
        pitches.push(hz);
        return set(hz,t);
      };
      return source;
    };
  });
  return {view,writes};
}

test('a connected rainbow sweep plays every pitch from the Cleaning Station view',async({page})=>{
  const {view,writes}=await connectedRainbow(page,844,'Cleaning Station');
  // The left side of the arch is visible before the camera reaches the ridge.
  await page.mouse.move(673,109);
  await page.mouse.down();
  await page.mouse.move(696,129);
  await page.mouse.up();
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
  await expect.poll(writes,{timeout:15000}).toContainEqual([20,145,0,255]);
  expect(await page.evaluate(()=>pitches.filter(f=>f<=1046.5))).toEqual([523.25,587.33,659.25,784,880,1046.5]);
});

test('leaving Rainbow Ridge drops singing queued behind a slow antenna write',async({page})=>{
  const {view,writes}=await connectedRainbow(page,540);
  await page.evaluate(()=>{
    window.beforeWrite=([command])=>{
      if(command===20)return new Promise(resolve=>{window.releaseLight=resolve;});
    };
  });
  await page.mouse.click(337,128);
  await page.waitForFunction(()=>!!window.releaseLight);
  await page.keyboard.press('ArrowLeft');
  await expect(view.locator('strong')).toHaveText('Cleaning Station');
  // A head pat goes through the same GATT queue, after any lingering notes.
  await page.evaluate(()=>{
    window.beforeWrite=undefined;
    releaseLight();
    report([33,0,0]);
    report([33,0,1]);
  });
  await expect.poll(writes,{timeout:15000}).toContainEqual([19,0,1,0,0,0]);
  expect((await writes()).some(b=>b[0]===19 && b[2]===71)).toBe(false);
});

test('Rainbow Ridge plays a sweep, lights a connected antenna and reacts to a party and slide',async({page})=>{
  const {view,writes}=await connectedRainbow(page,540);
  // In Wide, the crown of the arch is directly above the star.
  await page.mouse.move(337,128);
  await page.mouse.down();
  await expect.poll(writes,{timeout:15000}).toContainEqual([20,255,0,90]);
  await expect.poll(writes,{timeout:15000}).toContainEqual([19,0,71,0,0,0]);
  await page.mouse.move(337,158);
  await page.mouse.up();
  await expect.poll(writes,{timeout:15000}).toContainEqual([20,145,0,255]);
  expect(await page.evaluate(()=>pitches.filter(f=>f<=1046.5))).toEqual([523.25,587.33,659.25,784,880,1046.5]);
  // Even if a slow frame lets the first note finish, one move cannot queue five voices.
  expect((await writes()).filter(b=>b[2]===71).length).toBeLessThanOrEqual(2);
  await page.mouse.move(338,184);
  await page.mouse.down();
  await expect.poll(writes,{timeout:15000}).toContainEqual([19,0,18,0,0,1]);
  await page.mouse.up();
  await expect.poll(writes,{timeout:15000}).toContainEqual([20,255,0,90]);
  await page.mouse.move(359,279);
  await page.mouse.down();
  await page.mouse.move(337,128);
  await page.mouse.up();
  await expect.poll(writes,{timeout:15000}).toContainEqual([19,0,18,0,1,6]);
  await expect(view.locator('output')).toHaveText('0');
  await expect(view.locator('strong')).toHaveText('Rainbow Ridge');
});

test('trail games keep spoken clues and usable screen instructions without touch reports',async({page})=>{
  test.setTimeout(60000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>window.writeOnly=true);
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  await worldReady(page);
  const panel=page.locator('.storyGame');
  await page.locator('.storySign').tap();
  await expect(panel).toContainText('Tap Floor, Colour and Picture');
  await expect(panel.locator('.storyChoices span')).toHaveCount(0);
  await panel.getByRole('button',{name:'Floor?',exact:true}).tap();
  await page.waitForFunction(()=>calls.writes.some(w=>w[0]===19 && w[2]===55 && [17,18].includes(w[4])));
  await expect(panel.locator('[data-story=clue0]')).toHaveText(/Up!|Down!/);
  await page.keyboard.press('Escape');
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowLeft');
  await page.locator('.storySign[data-place=wind]').tap();
  await panel.getByRole('button',{name:'Whistle'}).tap();
  await expect(panel).toContainText('Tap Toot');
  await panel.getByRole('button',{name:'Toot'}).tap();
  await expect(panel).toContainText('Tap Play duet');
  await panel.getByRole('button',{name:'Play duet'}).tap();
  await expect(panel).toContainText('tap the matching sound');
  await expect(panel.locator('.storyChoices span')).toHaveCount(0);
});

test('physical detective clues queue, a wiggle points and only the tongue spends a guess',async({page})=>{
  test.setTimeout(75000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  await worldReady(page);
  const panel=page.locator('.storyGame');
  const press=mask=>page.evaluate(m=>{report([33,0,0]);report([33,0,m]);report([33,0,m]);},mask);
  const heard=code=>page.waitForFunction(c=>calls.writes.some(row=>row.join()===c.join()),code);
  await page.locator('.storySign').tap();
  await expect(panel).toContainText('Pat head');
  await panel.locator('[data-story=hide]').tap();
  // Pick the blue apple upstairs to check all three cues against the artwork.
  const target=panel.getByRole('button',{name:/Door .*up, blue, apple/});
  const chosen=Number((await target.getAttribute('data-story')).slice(4));
  await target.tap();
  await expect(panel).toContainText('Pass Furby to your friend');
  await page.evaluate(()=>calls.writes.length=0);
  await press(1);
  await press(4);
  await press(2);
  await heard([19,0,55,2,17,0]);
  await heard([20,0,0,255]);
  await heard([19,0,39,0,0,0]);
  await heard([19,0,14,0,0,1]);
  await expect(panel.locator('.answered')).toHaveCount(3);
  await press(64);
  await press(32);
  await expect(panel.locator('.picked,.pipField button:disabled')).toHaveCount(0);
  await page.waitForTimeout(1400);
  for(let i=0;i<=chosen;i++)await press(64);
  await expect(target).toHaveClass(/picked/);
  await press(32);
  await expect(panel).toHaveAttribute('data-phase','found');
  await heard([19,0,55,2,15,0]);
  await page.waitForFunction(()=>calls.writes.some(w=>w[0]===19 && w[2]===18 && w[4]===0));
  await press(2);
  await heard([19,0,55,2,2,3]);
  await press(1);
  await expect(panel).toHaveAttribute('data-phase','seek');
  await press(1);
  // Leave a gap. Furby should ask for the missing squeeze exactly once.
  await heard([19,0,24,1,4,1]);
  await press(4);
  await page.evaluate(()=>toy.gatt.disconnect());
  await expect(panel.locator('.storyChoices span')).toHaveCount(0);
  await panel.locator('[data-story=clue0]').tap();
  await expect(panel.locator('.answered')).toHaveCount(1);
  await page.keyboard.press('Escape');
  const save=await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']));
  expect(save.play.secrets).toEqual(['orchard','treeStar']);
  expect(save.pets[0].hugs).toBe(0);
});

test('Echo Hill counts flashes and Sneaky toot keeps its joke with the right clue',async({page})=>{
  test.setTimeout(75000);
  await page.addInitScript(()=>localStorage['furby.world.v4']=JSON.stringify({play:{secrets:['orchard','grove']}}));
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  await worldReady(page);
  const panel=page.locator('.storyGame');
  const tap=id=>panel.locator('[data-story="'+id+'"]').first().tap();
  const press=mask=>page.evaluate(m=>{report([33,0,0]);report([33,0,m]);report([33,0,m]);},mask);
  const lights=()=>page.evaluate(()=>calls.writes.filter(w=>w[0]===20));
  async function finishHiding(){
    // The hide animation sends its own purple light and secret before play.
    await page.waitForFunction(()=>calls.writes.some(w=>w.join()==='19,0,41,0,2,0'));
    await page.evaluate(()=>calls.writes.length=0);
  }
  await page.locator('.storySign').tap();
  await tap('grove');
  await tap('hide');
  await tap('spot8');
  await finishHiding();
  await tap('spot0');
  const flash=[[20,255,205,0],[20,0,0,0]];
  await expect.poll(lights,{timeout:12000}).toEqual([[20,0,0,0],...flash,...flash,...flash,...flash]);
  await expect(panel.locator('.pipLights i')).toHaveCount(4);
  await press(1);
  await expect.poll(async()=>(await lights()).length).toBeGreaterThan(9);
  await expect(panel).toContainText('3 tries left');
  await tap('sneaky');
  await tap('hide');
  await page.evaluate(()=>calls.writes.length=0);
  await panel.getByRole('button',{name:/Door .*down, pink, music/}).tap();
  await finishHiding();
  for(const mask of [1,4,2])await press(mask);
  await expect(panel.locator('.answered')).toHaveCount(3,{timeout:20000});
  await page.waitForFunction(()=>calls.writes.filter(w=>w[0]===19).length>=4);
  const responses=await page.evaluate(()=>calls.writes.filter(w=>w[0]===19));
  expect(responses).toHaveLength(4);
  const flip=Number((await panel.locator('.backwards').getAttribute('data-story')).slice(-1));
  expect(responses.splice(flip+1,1)[0][2]).toBe(7);
  expect(responses).toEqual([[19,0,55,2,flip===0?17:18,0],[19,0,39,0,0,0],
    flip===2?[19,0,14,0,0,1]:[19,0,56,1,1,2]]);
  expect(await lights()).toEqual([[20,255,205,0],flip===1?[20,0,0,255]:[20,255,0,90],[20,0,255,35]]);
  await tap('spot0');
  await expect(panel).toContainText('One guess left');
  await page.waitForFunction(()=>calls.writes.some(w=>w.join()==='19,0,18,0,1,6'));
  await press(1);
  await press(4);
  await tap('leave');
  const before=await page.evaluate(()=>calls.writes.filter(w=>w[0]===19));
  await page.waitForTimeout(2100);
  expect(await page.evaluate(()=>calls.writes.filter(w=>w[0]===19))).toEqual(before);
});

test('physical winds invite a duet, ignore held contacts and cancel pending music on exit',async({page})=>{
  test.setTimeout(75000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await mockBluetooth(page);
  await page.locator('#primary [data-page=world]').tap();
  await worldReady(page);
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowLeft');
  await page.locator('.storySign[data-place=wind]').tap();
  const panel=page.locator('.storyGame');
  const press=mask=>page.evaluate(m=>{report([33,0,0]);report([33,0,m]);report([33,0,m]);},mask);
  const heard=code=>page.waitForFunction(c=>calls.writes.some(row=>row.join()===c.join()),code);
  await press(1);
  await heard([19,0,56,1,1,2]);
  await expect(panel).toContainText('Gently pull the tail');
  await press(16);
  await heard([19,0,7,0,0,0]);
  await heard([19,0,24,1,4,1]);
  await expect(panel).toContainText('Squeeze Furby’s side');
  // Answer each new sound from the toy, without looking up the move in the UI.
  await page.evaluate(()=>calls.writes.length=0);
  await press(4);
  await expect(panel).toHaveAttribute('data-phase','duet');
  for(let i=0;i<3;i++){
    await expect(panel).toContainText((i+1)+' of 3');
    const cue=await page.waitForFunction(n=>calls.writes.filter(w=>w[0]===19)[n],i);
    const bytes=await cue.jsonValue();
    if(bytes[2]===7)expect(bytes.slice(0,5)).toEqual([19,0,7,0,0]);
    else expect(bytes).toEqual([19,0,56,1,1,2]);
    await press(bytes[2]===7?16:1);
  }
  await heard([19,0,55,2,2,3]);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await page.waitForTimeout(2100);
  const writes=await page.evaluate(()=>calls.writes.filter(w=>w[0]===19));
  expect(writes).toHaveLength(4);
  expect(writes.at(-1)).toEqual([19,0,55,2,2,3]);
  expect(await page.evaluate(()=>JSON.parse(localStorage['furby.world.v4']).play.secrets)).toEqual(['whistle','toot','duet']);

  // The flower still works on a square tablet, without revealing the answer.
  await page.setViewportSize({width:900,height:880});
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight');
  await page.locator('.storySign[data-place=orchard]').tap();
  await page.evaluate(()=>calls.writes.length=0);
  await press(1);
  await expect(panel.locator('[data-story=clue0]')).toHaveClass(/answered/);
  const title=await panel.locator('h2').boundingBox();
  const show=await panel.getByRole('button',{name:'Hide Pip'}).boundingBox();
  expect(title.x+title.width).toBeLessThan(show.x);
  await press(16);
  await expect(panel).toContainText('Pip heard that toot');
  await heard([19,0,18,0,1,6]);
  const sounds=await page.evaluate(()=>calls.writes.filter(w=>w[0]===19));
  expect(sounds.at(-2).slice(0,5)).toEqual([19,0,7,0,0]);
});
