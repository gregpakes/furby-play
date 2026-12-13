// Furby Connect (2016) GeneralPlus protocol, documented by Jeija/bluefluff.
const serviceId = 'dab91435-b5a1-e29c-b041-bcd562613bde';
const writeId = 'dab91383-b5a1-e29c-b041-bcd562613bde';
const listenId = 'dab91382-b5a1-e29c-b041-bcd562613bde';

export const actions = {
  hello:  { label: 'Say hi', words: 'Hey, hey!', code: [39, 3, 1, 1] },
  tickle: { label: 'Tickle', words: 'Hee hee!', code: [2, 0, 0, 2] },
  sing:   { label: 'Sing', words: 'La la la!', code: [17, 0, 0, 3] },
  snack:  { label: 'Snack', words: 'Crunch!', code: [14, 0, 0, 0] },
  meow:   { label: 'Meow', words: 'Meow!', code: [1, 3, 0, 12] },
  hiccup: { label: 'Hiccup', words: 'Hic!', code: [16, 0, 0, 0] }
};

export const colours = {
  Pink: [255, 0, 90], Red: [255, 0, 0], Orange: [255, 65, 0], Yellow: [255, 205, 0],
  Green: [0, 255, 35], Aqua: [0, 220, 255], Blue: [0, 0, 255], Purple: [145, 0, 255]
};

function timed(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Bluetooth timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export class Furby {
  #session;
  #onState;
  constructor(onState) { this.#onState = onState; }

  async connect(bluetooth, knownDevice) {
    if (this.#session) return;
    const session = { queue: Promise.resolve() };
    this.#session = session;
    if (!knownDevice) this.#onState('choosing');
    try {
      // Keep the picker inside the original tap for iPad browser bridges.
      const device = knownDevice ?? await bluetooth.requestDevice({
        filters: [{ name: 'Furby' }], optionalServices: [serviceId]
      });
      if (this.#session !== session) return;
      session.device = device;
      session.lost = () => this.#end(session, 'lost');
      device.addEventListener('gattserverdisconnected', session.lost);
      this.#onState('connecting');
      const connect = device.gatt.connect();
      connect.then(() => {
        if (this.#session !== session && this.#session?.device !== device) device.gatt.disconnect();
      }, () => {});
      const server = await timed(connect, 12000);
      if (this.#session !== session) return;
      const service = await timed(server.getPrimaryService(serviceId), 6000);
      if (this.#session !== session) return;
      const writer = await timed(service.getCharacteristic(writeId), 6000);
      if (this.#session !== session) return;
      // Sensor notifications are optional. The basic remote only needs writes.
      try {
        const listener = await timed(service.getCharacteristic(listenId), 3500);
        if (this.#session !== session) return;
        await timed(listener.startNotifications(), 3500);
      } catch { /* Some Web Bluetooth bridges only support writes. */ }
      if (this.#session !== session) return;
      session.writer = writer;
      session.timer = setInterval(() => this.#write([0x20, 0x06]), 3500);
      this.#onState('connected', device);
    } catch (error) {
      if (['NotAllowedError', 'SecurityError'].includes(error.name)) {
        this.#end(session, knownDevice ? 'permission' : 'blocked');
      } else {
        this.#end(session, error.name === 'NotFoundError' && !session.device ? 'cancelled' : 'failed');
      }
    }
  }

  colour(name) { return this.#write([0x14, ...colours[name]]); }
  play(name) { return this.#write([0x13, 0, ...actions[name].code]); }
  disconnect() { this.#end(this.#session, 'preview'); }

  #write(bytes) {
    const session = this.#session;
    if (!session?.writer) return;
    // BLE allows one GATT operation at a time. Discard stale taps on disconnect.
    session.queue = session.queue.then(async () => {
      if (session !== this.#session) return;
      const writer = session.writer;
      const send = writer.properties?.writeWithoutResponse && writer.writeValueWithoutResponse
        ? writer.writeValueWithoutResponse
        : writer.writeValueWithResponse || writer.writeValue;
      await timed(send.call(writer, new Uint8Array(bytes)), 4000);
    }).catch(() => this.#end(session, 'lost'));
    return session.queue;
  }

  #end(session, state) {
    if (!session || this.#session !== session) return;
    this.#session = undefined;
    clearInterval(session.timer);
    const device = session.device;
    if (device) {
      device.removeEventListener('gattserverdisconnected', session.lost);
      try { device.gatt.disconnect(); } catch { /* Already unavailable. */ }
    }
    this.#onState(state);
  }
}
