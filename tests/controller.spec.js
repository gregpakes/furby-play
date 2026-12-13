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
                return { async startNotifications() {} };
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
  await expect.poll(() => page.evaluate(() => calls.writes.slice(0, 2)))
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
