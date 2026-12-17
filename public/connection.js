import { countConnection } from './connection-counts.js';
import { countUsage } from './usage.js';
import { Furby } from './furby.js';

const savedKey = 'furby.device';
const pausedKey = 'furby.paused';

// Read on demand. Safari may supply the extension after the page has loaded.
export function bluetoothAPI() {
  if (typeof navigator.beacio?.requestDevice === 'function') return navigator.beacio;
  if (typeof navigator.bluetooth?.requestDevice === 'function') return navigator.bluetooth;
}

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function save(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch { /* Private storage may be unavailable. Keep the live handle. */ }
}

// Only the browser can return a permitted BluetoothDevice. A saved ID lets
// us pick exactly the same toy, even when several are named "Furby".
export class Connection {
  #device;
  #timer;
  #generation = 0;
  #retryMs = 1000;
  #paused = !!read(pausedKey);
  #render;
  #report;
  #activity;
  state = 'preview';

  constructor(render, report = ()=>{}) {
    this.#render = render;
    this.#report = message=>report(this.#activity, message);
    this.toy = new Furby((state, device) => this.#changed(state, device), this.#report);
    document.addEventListener('visibilitychange', () => {
      if (this.state==='connected' || this.busy) this.#report(document.hidden ? 'Page hidden' : 'Page visible');
      if (document.hidden) clearTimeout(this.#timer);
      else this.resume();
    });
    window.addEventListener('pageshow', () => this.resume());
  }

  get remembered() { return !!(this.#device || read(savedKey)); }
  get busy() { return ['restoring', 'choosing', 'connecting', 'retrying'].includes(this.state); }
  get reconnecting() { return this.busy && this.remembered && !this.#paused; }

  setActivity(mode) {
    if (this.state==='connected') this.#report('Switching to '+mode);
    this.#activity = mode;
  }

  #show(state) {
    this.state = state;
    const message = {
      connecting: 'Connecting', connected: 'Connected', permission: 'Permission needed',
      blocked: 'Permission denied', cancelled: 'Picker cancelled', failed: 'Connection failed'
    }[state];
    if (message) this.#report(message);
    this.#render(state, this.remembered);
  }

  #changed(state, device) {
    if (state === 'permission') this.#device = undefined;
    if (state === 'connected') {
      this.#device = device;
      save(savedKey, device.id);
      this.#paused = false;
      save(pausedKey, null);
      // Reporting must never delay play or change Bluetooth retry behaviour.
      countUsage('connected');
      countConnection(device.id).catch(() => {});
      this.#retryMs = 1000;
    }
    if ((state === 'lost' || state === 'failed') && this.remembered && !this.#paused) {
      this.#report((state==='failed' ? 'Connection failed · ' : '')+
        (document.hidden ? 'Retry when visible' : 'Retry in '+this.#retryMs/1000+'s'));
      this.#show('retrying');
      clearTimeout(this.#timer);
      if (!document.hidden) this.#timer = setTimeout(() => this.resume(), this.#retryMs);
      this.#retryMs = Math.min(this.#retryMs * 2, 12000);
      return;
    }
    this.#show(state);
  }

  async resume() {
    if (this.#paused || document.hidden || !this.remembered ||
        ['choosing', 'connecting', 'restoring'].includes(this.state)) return;
    if (this.state === 'connected') {
      if (this.#device.gatt.connected === false) {
        this.toy.disconnect('Bluetooth disconnected while away');
      } else return;
    }
    clearTimeout(this.#timer);
    const generation = ++this.#generation;
    const bluetooth = bluetoothAPI();
    if (!this.#device) {
      if (!bluetooth?.getDevices) return this.#show('permission');
      this.#show('restoring');
      let timeout;
      try {
        const devices = await Promise.race([
          bluetooth.getDevices(),
          new Promise(resolve => { timeout = setTimeout(() => resolve([]), 7000); })
        ]);
        if (generation !== this.#generation) return;
        this.#device = devices.find(device => device.id === read(savedKey));
      } catch {
        if (generation !== this.#generation) return;
      } finally { clearTimeout(timeout); }
      if (!this.#device) return this.#show('permission');
    }
    return this.toy.connect(bluetooth, this.#device);
  }

  pair() {
    if (!this.remembered || this.state === 'permission') return this.choose();
    this.#paused = false;
    save(pausedKey, null);
    return this.resume();
  }

  choose() {
    // Stop any pending restore or retry, but keep the last successful choice.
    // Cancelling the picker or failing to connect must leave retries paused.
    if (this.remembered) this.pause();
    return this.toy.connect(bluetoothAPI());
  }

  pause() {
    this.#paused = true;
    ++this.#generation;
    clearTimeout(this.#timer);
    save(pausedKey, 'yes');
    this.toy.disconnect();
    this.#show('preview');
  }

  forget() {
    this.pause();
    const device = this.#device;
    this.#device = undefined;
    save(savedKey, null);
    this.#show('preview');
    if (device?.forget) Promise.resolve(device.forget()).catch(() => {});
  }
}
