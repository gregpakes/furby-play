import { test, expect } from '@playwright/test';

async function mockBluetooth(page) {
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
    const other = makeDevice('another-toy');
    Object.defineProperty(navigator, 'bluetooth', { value: {
      async requestDevice(options) {
        calls.picks++;
        if (options.filters[0].name !== 'Furby') throw Error('Wrong filter');
        return toy;
      },
      async getDevices() {
        return localStorage.revoked ? [other] : [other, toy];
      }
    }});
  });
  await page.goto('/');
  await page.getByRole('button', {name:'Connect Furby'}).tap();
  await expect(page.locator('#status')).toHaveText('Connected');
}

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

test('manual disconnect persists, reconnect reuses permission, forget clears the saved choice', async ({page}) => {
  await mockBluetooth(page);
  await page.getByText('Disconnect', {exact:true}).tap();
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Preview');
  await page.getByText('Reconnect', {exact:true}).tap();
  await expect(page.locator('#status')).toHaveText('Connected');
  expect(await page.evaluate(() => calls.picks)).toBe(0);
  await page.locator('#help').tap();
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
  await page.goto('/');
  await page.locator('#tickle').tap();
  await expect(page.locator('#words')).toHaveText('Hee hee!');
  await page.locator('#connect').tap();
  await expect(page.locator('dialog')).toContainText('beacio');
  await page.locator('#close').tap();
  for (const [width, height] of [[768,1024], [1024,768], [390,844], [320,640]]) {
    await page.setViewportSize({width, height});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width >= 768) expect(await page.locator('#actions').evaluate(node => node.getBoundingClientRect().bottom)).toBeLessThan(height);
  }
});

test('beacio becoming available updates help and waits for a tap before opening the picker', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'bluetooth', {value:undefined}));
  await page.goto('/');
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
  await page.goto('/');
  await page.locator('#connect').tap();
  await expect(page.locator('#shortcut')).toContainText('Open as Web App');
  await expect(page.locator('#shortcut')).toBeVisible();
  await expect(page.getByRole('link', {name:'Open in Safari'})).toHaveAttribute('href', 'x-safari-https://furby-play.com/');
  await expect(page.locator('#setup')).toBeHidden();
});

test('an inactive extension shows permission guidance without an install link', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'bluetooth', {value:undefined}));
  await page.goto('/');
  await page.evaluate(() => { document.documentElement.dataset.beacioInstalled = 'true'; });
  await page.locator('#connect').tap();
  await expect(page.locator('#support')).toContainText('beacio is detected');
  await expect(page.locator('#store')).toBeHidden();
  await expect(page.locator('#retry')).toHaveText('Reload page');
});

test('the guide describes the iPad permissions and bookmark before pairing', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'bluetooth', {value:undefined}));
  await page.goto('/');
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
  await page.locator('#help').tap();
  await expect(page.locator('#firstPair')).toBeHidden();
  await page.getByRole('button', {name:'Turn antenna blue'}).tap();
  await expect(page.locator('dialog')).toBeHidden();
  await expect(page.getByRole('button', {name:'Blue'})).toHaveAttribute('aria-pressed','true');
  await expect.poll(() => page.evaluate(() => calls.writes)).toContainEqual([20,0,0,255]);
});

test('a refused Bluetooth prompt leads to the permission instructions', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'bluetooth', {value:{
    async requestDevice() { throw new DOMException('Denied', 'NotAllowedError'); }
  }}));
  await page.goto('/');
  await page.locator('#help').tap();
  await expect(page.locator('#firstPair')).toContainText('green dot');
  await page.locator('#retry').tap();
  await expect(page.locator('#notice')).toContainText('Bluetooth access was blocked');
  await page.locator('#help').tap();
  await expect(page.locator('#trouble')).toHaveAttribute('open','');
  await expect(page.locator('#trouble')).toContainText('Privacy & Security');
});

test('piano pairs each light with a note and stops replay on leaving the keyboard', async ({page}) => {
  await page.clock.install();
  await mockBluetooth(page);
  await page.getByRole('button', {name:'Piano', exact:true}).tap();
  await page.getByRole('button', {name:'Do', exact:true}).tap();
  await page.getByRole('button', {name:'High Do'}).tap();
  await expect(page.locator('#melody')).toHaveText('Do · Do↑');
  const pair = [[20,255,0,90],[19,0,71,0,0,0]];
  const expected = [...pair,[20,145,0,255],[19,0,71,0,0,7]];
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b => b[0]!==32))).toEqual(expected);
  await page.locator('#replay').tap();
  await page.locator('[data-mode=cafe]').tap();
  await page.clock.fastForward(1500);
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b => b[0]!==32))).toEqual([...expected,...pair]);
  await page.locator('[data-mode=piano]').tap();
  await page.locator('#clear').tap();
  await expect(page.locator('#replay')).toBeDisabled();
});

test('preview keyboard remembers eight notes and plays sound without Bluetooth', async ({page}) => {
  await page.addInitScript(() => {
    window.played = [];
    window.AudioContext = class {
      currentTime = 0;
      state = 'running';
      createGain() {
        return {gain:{setValueAtTime(){}, linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){}}, connect(){}};
      }
      createOscillator() {
        return {frequency:{}, connect(g){return g;}, start(){window.played.push(this.frequency.value);}, stop(){}};
      }
    };
  });
  await page.goto('/');
  await page.locator('[data-mode=piano]').tap();
  for (const key of [7,0,1,2,3,4,5,6,7]) await page.locator('.key').nth(key).tap();
  await expect(page.locator('#melody')).toHaveText('Do · Re · Mi · Fa · Sol · La · Ti · Do↑');
  expect(await page.evaluate(() => played)).toEqual([523,262,294,330,349,392,440,494,523]);
  await page.locator('#replay').tap();
  await expect.poll(() => page.evaluate(() => played.slice(9,11))).toEqual([262,294]);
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
  await page.locator('[data-mode=play]').tap();
  await expect.poll(() => page.evaluate(() => calls.writes.filter(b=>b[0]===32 && b[1]!==6))).toEqual([[32,13]]);
});

test('a child can play on screen and try again after a miss', async ({page}) => {
  await page.goto('/');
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
  await page.locator('[data-mode=game]').tap();
  await press(0x10);
  await expect(page.locator('#score')).toHaveText('0 / 5');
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
