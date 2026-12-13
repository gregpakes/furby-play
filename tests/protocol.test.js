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
    const {signal} = new AbortController();
    assert.match((await remote.checkPacks(signal)).message,/can’t receive replies/);
    assert.equal(remote.playReaction(0,0,signal),undefined);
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

test('retries sensor setup and lights in order, dropping retries for cancelled lights',async t=>{
  const writes=[], states=[];
  const cancel = new AbortController();
  const writer = {writeValue(data){
    writes.push([...data]);
    if (writes.length===5) cancel.abort();
    if ([1,3,5].includes(writes.length)) throw Error('Busy');
    return Promise.resolve();
  }};
  const listener = new EventTarget();
  listener.startNotifications = async()=>{};
  const service = {getCharacteristic:async id=>id.startsWith('dab91383')?writer:listener};
  const device = new EventTarget();
  device.gatt = {connect:async()=>({getPrimaryService:async()=>service}),disconnect(){}};
  const toy = new Furby(state=>states.push(state));
  t.after(()=>toy.disconnect());
  await toy.connect(null,device);
  toy.watchTouches(()=>{});
  await Promise.all([toy.colour('Blue'),toy.colour('Red',cancel.signal),toy.play('hello')]);
  assert.deepEqual(writes,[[32,13],[32,13],[20,0,0,255],[20,0,0,255],[20,255,0,0],[19,0,39,3,1,1]]);
  assert.deepEqual(states,['connecting','connected']);
});

test('a pack check waits for the writer and ignores replies before dispatch',async()=>{
  const writes=[];
  const listener = new EventTarget();
  listener.startNotifications = async()=>{};
  const reply = bytes=>{
    listener.value = new DataView(Uint8Array.from(bytes).buffer);
    listener.dispatchEvent(new Event('characteristicvaluechanged'));
  };
  let release;
  const busy=new Promise(resolve=>{release=resolve;});
  const writer = {async writeValue(data){
    writes.push([...data]);
    if (data[0]===20) await busy;
    if (data[0]===114) reply([114,0,0,0,0,0,0,0,0]);
  }};
  const service = {getCharacteristic:async id=>id.startsWith('dab91383')?writer:listener};
  const device = new EventTarget();
  device.gatt = {connect:async()=>({getPrimaryService:async()=>service}),disconnect(){}};
  const toy = new Furby(()=>{});
  try {
    await toy.connect(null,device);
    const light=toy.colour(Object.keys(colours)[0]);
    const lookup=toy.checkPacks(new AbortController().signal);
    reply([114,0,0,0,1,0,0,0,1]);
    release();
    await light;
    assert.deepEqual((await lookup).slots,[]);
    assert.deepEqual(writes.slice(1),[[114]]);
  } finally {toy.disconnect();}
});
