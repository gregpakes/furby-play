import test from 'node:test';
import assert from 'node:assert/strict';
import { Furby, actions, colours } from '../public/furby.js';

test('serialises controls, using only built-in actions and antenna colours', async () => {
  const writes = [];
  let busy = false;
  const writer = {
    properties: { writeWithoutResponse: true },
    async writeValueWithoutResponse(data) {
      assert.equal(busy, false);
      busy = true;
      await new Promise(resolve => setTimeout(resolve, 1));
      writes.push([...data]);
      busy = false;
    }
  };
  const device = new EventTarget();
  const service = {getCharacteristic: async id => {
    if (!id.startsWith('dab91383')) throw Error('no notifications');
    return writer;
  }};
  device.gatt = { connect: async () => ({getPrimaryService: async () => service}), disconnect() {} };
  const remote = new Furby(() => {});
  try {
    await remote.connect(null, device);
    await Promise.all([
      ...Object.keys(actions).map(name => remote.play(name)),
      ...Object.keys(colours).map(name => remote.colour(name))
    ]);
    assert.deepEqual(writes.slice(0,6), [
      [19,0,39,3,1,1], [19,0,2,0,0,2], [19,0,17,0,0,3],
      [19,0,14,0,0,0], [19,0,1,3,0,12], [19,0,16,0,0,0]
    ]);
    assert.equal(writes.length,14);
    assert.ok(writes.slice(6).every(bytes => bytes.length === 4 && bytes[0] === 20));
  } finally { remote.disconnect(); }
});
