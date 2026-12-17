import { findStyle } from './styles.js';
import { examples } from './furbish.js';
import { fetchPack, transferPack } from './pack-transfer.js';
import { inspectPacks, reactionFor, original } from './packs.js';

// Furby Connect (2016) GeneralPlus protocol, documented by Jeija/bluefluff.
const serviceId = 'dab91435-b5a1-e29c-b041-bcd562613bde';
const fileId = 'dab90758-b5a1-e29c-b041-bcd562613bde';
const writeId = 'dab91383-b5a1-e29c-b041-bcd562613bde';
const listenId = 'dab91382-b5a1-e29c-b041-bcd562613bde';

export const vocalInterval = 1800;

export function waitForCue(ms,signal) {
  if (signal.aborted || ms<=0) return;
  return new Promise(resolve=>{
    const timer = setTimeout(done,ms);
    function done() {
      clearTimeout(timer);
      signal.removeEventListener('abort',done);
      resolve();
    }
    signal.addEventListener('abort',done,{once:true});
  });
}

export const actions = {
  hello:  { icon: '👋', label: 'Say hi', words: 'Hey, hey!', code: [39, 3, 1, 1] },
  tickle: { icon: '🪶', label: 'Tickle', words: 'Hee hee!', code: [2, 0, 0, 2] },
  sing:   { icon: '🎶', label: 'Sing', words: 'La la la!', code: [17, 0, 0, 3] },
  snack:  { icon: '🍪', label: 'Snack', words: 'Crunch!', code: [14, 0, 0, 0] },
  meow:   { icon: '🐱', label: 'Meow', words: 'Meow!', code: [1, 3, 0, 12] },
  hiccup: { icon: '🫧', label: 'Hiccup', words: 'Hic!', code: [16, 0, 0, 0] }
};

export const colours = {
  Pink: [255, 0, 90], Red: [255, 0, 0], Orange: [255, 65, 0], Yellow: [255, 205, 0],
  Green: [0, 255, 35], Aqua: [0, 220, 255], Blue: [0, 0, 255], Purple: [145, 0, 255]
};

// These are built-in reactions. They don't overwrite the toy's mood or memory.
export const cafe = {
  apple:    { icon: '🍎', label: 'Apple', words: 'Crunch!', code: [14, 0, 0, 1] },
  pizza:    { icon: '🍕', label: 'Pizza', words: 'Pizza rap!', code: [24, 1, 5, 3] },
  chilli:   { icon: '🌶️', label: 'Chilli', words: 'Spicy!', code: [26, 0, 0, 0] },
  iceCream: { icon: '🍦', label: 'Ice cream', words: 'Brrr!', code: [56, 3, 10, 0] },
  juice:    { icon: '🧃', label: 'Juice', words: 'Slurp!', code: [56, 3, 13, 0] },
  cake:     { icon: '🍰', label: 'Cake', words: 'Yummy!', code: [15, 0, 1, 0] }
};

export const care = {
  shower:  { icon: '🚿', label: 'Shower', words: 'La la!', code: [56, 1, 1, 0] },
  brush:   { icon: '🪥', label: 'Brush teeth', words: 'Gargle!', code: [56, 1, 0, 0] },
  toilet:  { icon: '🚽', label: 'Toilet', words: 'Phew!', code: [56, 2, 2, 2] },
  hug:     { icon: '🧸', label: 'Cuddle', words: 'Hugs!', code: [12, 1, 0, 6] },
  lullaby: { icon: '🌙', label: 'Lullaby', words: 'Rock-a-bye', code: [12, 2, 1, 1] },
  sleepy:  { icon: '💤', label: 'Yawn', words: 'Zzz…', code: [12, 2, 0, 2] }
};

// A connected toy reports physical inputs to the controller. Each line lists
// alternate built-in responses to rotate through on successive presses.
const responses = {
  mouth:  [[14,0,0,0], [15,0,1,0], [14,0,0,3], [56,3,1,0]],
  tail:   [[7,0,0,0], [7,0,0,1], [7,0,0,4]],
  head:   [[1,0,0,0], [1,2,1,2], [1,3,0,8]],
  tummy:  [[2,0,0,2], [2,0,0,6], [2,0,0,0]],
  side:   [[3,0,0,0], [4,0,0,3]],
  antenna:[[6,3,0,0], [6,3,0,1]],
  heldTail: [[19,0,0,0], [19,0,0,3]],
  inverted: [[10,0,0,1]],
  shake: [[9,0,0,0]],
  rock: [[12,0,0,0]],
  dance: [[18,0,1,2]],
  // Built-in requests and responses from inputs 6, 17, 18, 24 and 39.
  greet: [[40,0,0,1]],
  askHug: [[45,0,0,2]],
  askCatch: [[39,4,3,0]],
  thanks: [[40,0,1,1]],
  cuddle: [[12,1,0,6]],
  invite: [[17,3,0,1]],
  askTail: [[24,1,0,0]],
  askBelly: [[24,0,0,4]],
  askSqueeze: [[24,1,4,1]],
  askFood: [[24,1,1,0]],
  eatCatch: [[24,1,1,2], [14,0,0,0]],
  danceMove: [[18,0,0,1], [18,0,0,2], [18,0,0,3]],
  beatbox: [[18,0,1,5]],
  cheer: [[18,0,1,4]],
  catchBall: [[39,4,6,3],[39,4,6,2],[39,4,6,5]],
  giggle: [[18,0,1,6]],
  // World game directions and discoveries from the community action list.
  // Use the specific variants so the voice agrees with the clue.
  up: [[55,2,17,0]], down: [[55,2,18,0]],
  crunch: [cafe.apple.code],
  secret: [[41,0,2,0]], found: [[55,2,15,0]], rainbowEyes: [[55,2,2,3]],
  toot: [[7,0,0,0],[7,0,0,1],[7,0,0,4]],
  encore: [[17,2,0,4]],
  plane: [[6,3,0,5]],
  look: [[39,0,0,0]],
  treasure: [[39,0,4,1]],
  hungry: [[23,0,0,3]],
  poorly: [[22,0,0,2]],
  // Built-in voice groups identified in 2.2.2's Furby interaction settings.
  loaded: [[37,0,5,0]], munch: [[56,3,0,0]], slurp: [[56,3,0,4]],
  shakePlease: [[65,0,5,0]], burp: [[16,0,2,0],[16,0,2,1]],
  stuck: [[56,2,1,1]], spit: [[56,3,14,0]], wiped: [[34,0,0,2]],
  askShower: [[56,0,0,0],[56,0,0,1]],
  cold: [[56,1,3,0],[56,1,3,1]], patPlease: [[65,0,2,0]], better: [[72,10,6,0]],
  comfy: [[56,1,4,0],[56,1,4,1],[56,1,4,2],[56,1,4,3]],
  shampoo: [[56,1,1,0],[56,1,1,1]], gargle: [[56,1,0,0]], whistle: [[56,1,1,2]],
  steam: [[56,1,2,0]], spicy: [[56,3,11,0]], spray: [[39,1,3,0]],
  squeezePlease: [[65,0,1,0]], toiletTime: [[56,0,1,0]], strain: [[56,2,0,0]],
  finished: [[56,2,2,0]], flush: [[56,2,3,0]],
  lay: [[42,0,4,0]], laid: [[42,1,0,0]], crack: [[39,0,3,0],[39,0,3,1]],
  silverEgg: [[39,0,4,0]], goldEgg: [[39,3,7,0]], diamondEgg: [[39,3,8,0]]
};
const reactions = { ...actions, ...cafe, ...care };

export function touches(data) {
  if (!data || data.byteLength < 3 || data.getUint8(0) !== 0x21) return null;
  const flags = data.getUint8(2);
  const active = [];
  // Prioritise the two switches over incidental contact while holding Furby.
  if (flags & 0x20) active.push('mouth');
  if (flags & 0x10) active.push('tail');
  if (flags & 1) active.push('head');
  if (flags & 2) active.push('tummy');
  if (flags & 12) active.push('side');
  if ((data.getUint8(1) & 3) || (flags & 192)) active.push('antenna');
  if (data.byteLength >= 5) {
    const pose = data.getUint8(4);
    if (pose & 0x44) active.push('left');
    if (pose & 0x88) active.push('right');
    if (pose & 2) active.push('inverted');
    // Motion bits inferred from Inputs_2 in the expansion metadata.
    if (data.getUint8(3) & 8) active.push('rock');
    if (data.getUint8(3) & 2) active.push('shake');
    if (data.getUint8(3) & 0x40) active.push('lift');
  }
  return active;
}

class BluetoothTimeout extends Error {}

function timed(promise, ms, halfway) {
  let timer;
  const warning = halfway && setTimeout(halfway,ms/2);
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new BluetoothTimeout('Bluetooth timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    clearTimeout(timer);
    clearTimeout(warning);
  });
}

function commandName(bytes, file) {
  if (file) return 'Pack data';
  if (bytes[0]===0x20) return bytes[1]===6 ? 'Keepalive' : 'Sensor stream';
  if (bytes[0]===0x14) return 'Light';
  if (bytes[0]===0x13) return 'Reaction';
  return bytes[0]===0x72 || bytes[0]===0x73 ? 'Pack check' : 'Pack change';
}

export class Furby {
  #session;
  #onState;
  #report;
  constructor(onState, report = ()=>{}) {
    this.#onState = onState;
    this.#report = report;
  }

  get linkSummary() {
    const session = this.#session;
    if (!session?.writer) return '';
    const now = performance.now();
    const age = time => time===undefined ? 'none' : Math.floor((now-time)/1000)+'s ago';
    return 'Last successful write '+age(session.written)+' · Last reply '+
      (session.listener ? age(session.received) : 'unavailable');
  }

  async connect(bluetooth, knownDevice) {
    if (this.#session) return;
    const session = { queue: Promise.resolve(), failures: 0 };
    this.#session = session;
    if (!knownDevice) this.#onState('choosing');
    try {
      // Keep the picker inside the original tap for iPad browser bridges.
      const device = knownDevice ?? await bluetooth.requestDevice({
        filters: [{ name: 'Furby' }], optionalServices: [serviceId]
      });
      if (this.#session !== session) return;
      session.device = device;
      session.lost = () => this.#end(session, 'lost', 'Browser reported a Bluetooth disconnect');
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
        if (this.#session !== session) return;
        if (listener.addEventListener) {
          session.listener = listener;
          session.read = event => {
            if (this.#session !== session) return;
            const data = event.target.value;
            if (data?.byteLength) session.received = performance.now();
            if (data?.byteLength && [0x24,0xdc].includes(data.getUint8(0))) {
              session.transfer?.report?.(data);
              return;
            }
            if (data?.byteLength && [0x72,0x73].includes(data.getUint8(0))) {
              session.packReply?.(data);
              return;
            }
            if (data?.byteLength >= 2 && data.getUint8(0) === 0x20) {
              session.noteStatus?.(data.getUint8(1));
              return;
            }
            if (!session.onTouch) return;
            const current = touches(data);
            if (!current) return;
            if (data.byteLength >= 5) {
              const left = current.includes('left');
              const right = current.includes('right');
              const upright = data.getUint8(4) & 1;
              const pose = left !== right ? (left ? 'left' : 'right') :
                upright && !left && !current.includes('inverted') ? 'upright' : null;
              session.onPose?.(pose);
            }
            const pressed = current.filter(part => !session.held.includes(part));
            // A child may already be holding one side when asked for a squeeze.
            // Count a new contact on the opposite side, never a release or held report.
            const sides = data.getUint8(2) & 12;
            const added = sides & ~session.sides;
            session.sides = sides;
            if (added && !pressed.includes('side')) pressed.push('side');
            if (!current.includes('tail')) clearTimeout(session.tailTimer);
            if (pressed.includes('tail')) {
              session.tailTimer = setTimeout(() => {
                if (this.#session === session && session.held.includes('tail')) session.onTouch?.(['heldTail']);
              }, 1350);
            }
            session.held = current;
            if (pressed.length) {
              // Keep the generic antenna contact for other games. The shower
              // also uses the horizontal direction of a fresh wiggle.
              const horizontal=data.getUint8(1)&3;
              session.onTouch(pressed, added === 4 ? 'right' : added === 8 ? 'left' : null,
                horizontal===2?-1:horizontal===1?1:0);
            }
          };
          listener.addEventListener('characteristicvaluechanged', session.read);
        }
      } catch { /* Some Web Bluetooth bridges only support writes. */ }
      if (this.#session !== session) return;
      session.service = service;
      session.writer = writer;
      session.timer = setInterval(async () => {
        if (this.#session!==session || session.pinging || session.transfer) return;
        session.pinging = true;
        await this.#write([0x20, 0x06]);
        session.pinging = false;
      }, 3500);
      this.#onState('connected', device);
    } catch (error) {
      if (['NotAllowedError', 'SecurityError'].includes(error.name)) {
        this.#end(session, knownDevice ? 'permission' : 'blocked');
      } else {
        this.#end(session, error.name === 'NotFoundError' && !session.device ? 'cancelled' : 'failed');
      }
    }
  }

  async checkPacks(signal) {
    const session = this.#session;
    if (!session?.listener) return {message:'This connection can’t receive replies. Reconnect in Safari and try again.'};
    // Closing a transfer and reopening the theatre can happen in the same turn.
    if (session.restoring) await session.restoring.done;
    if (session!==this.#session || !session.writer || signal.aborted || session.packReply || session.restoring) return;
    session.playable = session.offer = null;
    const result = await this.#scan(session,signal);
    if (signal.aborted || session!==this.#session) return;
    if (result.id) session.playable = {id:result.id,signal};
    if (result.library) session.offer = {result,signal};
    return result;
  }

  async #scan(session,signal,transfer) {
    // A single outstanding request. Ignore unrelated reports and stale slots.
    const read = index => new Promise(resolve=>{
      if (signal.aborted || session!==this.#session) return resolve(null);
      const request = index===undefined ? [0x72] : [0x73,index];
      const finish = data=>{
        clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
        session.packReply = null;
        resolve(data);
      };
      const cancel = ()=>finish(null);
      let timer;
      signal.addEventListener('abort',cancel,{once:true});
      session.packReply = data=>{
        if (!data) return cancel();
        if (timer===undefined || data.getUint8(0)!==request[0]) return;
        if (index!==undefined && (data.byteLength<2 || data.getUint8(1)!==index)) return;
        finish(data);
      };
      // Don't accept a reply or start its timeout while waiting behind another write.
      const timeout = transfer ? 10000 : index===undefined ? 3000 : 7000;
      this.#write(request,signal,()=>{ timer=setTimeout(cancel,timeout); },transfer);
    });
    const result = await inspectPacks(read);
    // A notification can arrive before the corresponding GATT write resolves.
    await session.queue;
    return result;
  }

  // The caller must request the exact operation offered by this scan.
  // A movie can ask for activation but can never turn it into a download.
  async changePack(id,kind,lifetime,progress,cancelSignal=lifetime) {
    const session = this.#session;
    const initial = session?.offer?.result;
    const option = initial?.library.find(item=>item.id===id);
    if (!option?.kind || option.kind!==kind || session.offer.signal!==lifetime ||
        lifetime.aborted || cancelSignal.aborted || session.restoring)
      throw Error('Check the stored packs again before continuing.');
    session.offer = session.playable = null;
    const job = session.restoring = new AbortController();
    let finish;
    job.done = new Promise(resolve=>{finish=resolve;});
    const {signal} = job;
    const cancel = ()=>job.abort();
    lifetime.addEventListener('abort',cancel,{once:true});
    cancelSignal.addEventListener('abort',cancel,{once:true});
    let started=false;
    try {
      let bytes, file;
      if (kind==='upload') {
        progress('Downloading and checking '+id+'…');
        const partial = id===original && initial.restore?.kind==='upload'
          ? initial.slots.find(s=>s.index===initial.restore.index).pack : undefined;
        bytes = await fetchPack(id,signal,partial);
      }
      if (signal.aborted) throw Error('Pack change stopped.');
      // Reserve the GATT queue only after the network step. Playback, sensor
      // setup and idle keepalives must not interleave with the file stream.
      const transfer = session.transfer = {signal};
      await session.queue;
      if (signal.aborted) throw Error('Pack change stopped.');
      if (bytes) {
        try {
          file = await timed(session.service.getCharacteristic(fileId),6000);
          if (!file || file===session.writer || !(file.writeValue || file.writeValueWithResponse || file.writeValueWithoutResponse))
            throw Error();
        } catch {
          throw Error('This Bluetooth connection can’t send pack files. Reconnect in Safari and try again.');
        }
      }
      transfer.scan = ()=>this.#scan(session,signal,transfer);
      transfer.command = data=>this.#write(data,signal,()=>{ started=true; },transfer);
      transfer.chunk = data=>this.#write(data,signal,null,transfer,file);
      const result = await transferPack(transfer,initial,id,bytes,progress);
      if (signal.aborted || session!==this.#session) throw Error('Pack change stopped.');
      session.playable = {id:result.id,signal:lifetime};
      session.offer = {result,signal:lifetime};
      return result;
    } catch (error) {
      // A partial stream has no safe retry offset. End this connection
      // before allowing ordinary commands, and never resume automatically.
      if (session!==this.#session) throw Error('Bluetooth disconnected. Check again when Furby reconnects.');
      if (started) this.#end(session,'lost','Pack change interrupted');
      throw error;
    } finally {
      lifetime.removeEventListener('abort',cancel);
      cancelSignal.removeEventListener('abort',cancel);
      session.transfer = session.restoring = undefined;
      finish();
    }
  }

  playReaction(clip,part,signal,pending = signal) {
    const active = this.#session?.playable;
    if (!active || active.signal!==signal || signal.aborted) return;
    const bytes = reactionFor(active.id,clip,part);
    // A movie can cancel queued cues without invalidating its pack scan.
    if (bytes) return this.#write(bytes,pending);
  }

  colour(name, signal) { return this.#write([0x14, ...colours[name]], signal); }
  lightOff(signal) { return this.#write([0x14, 0, 0, 0], signal); }
  play(name, signal) { return this.#write([0x13, 0, ...reactions[name].code], signal); }
  personality(id,cue,signal) {
    const style = findStyle(id);
    if (style.id==='default') return this.#speak(actions.hello.code,signal,2000);
    if (cue==='head' || cue==='tummy') return this.#speak(style[cue][1],signal,1900);
    if (cue!=='greeting' && cue!==0 && cue!==1) return;
    const clip = cue==='greeting' ? style.greeting : style.secrets[cue];
    if (clip) return this.#speak([74,0,style.group,clip[1]],signal,3200);
  }
  sayName(index, signal) {
    if (Number.isInteger(index) && index >= 0 && index < 129) {
      return this.#speak([33,0,0,index],signal,vocalInterval);
    }
  }
  sayWord(term, signal) {
    const example = examples.find(e=>e.term===term);
    if (example) return this.#speak(example.code,signal,2600);
  }
  praise(signal) {
    return this.#speak([39,1,9,0],signal,2000);
  }
  #speak(code,signal,interval) {
    return this.#perform(start=>this.#write([0x13,0,...code],signal,start),signal,null,interval);
  }
  respond(part, signal, onSend) {
    const session = this.#session;
    if (!session?.writer || !responses[part]) return;
    session.counts ??= {};
    const index = session.counts[part] ?? 0;
    session.counts[part] = (index + 1) % responses[part].length;
    return this.#write([0x13, 0, ...responses[part][index]], signal, onSend);
  }
  // A stopped performance may still have a note in the toy's speaker.
  get vocalDelay() {
    return Math.max(0,(this.#session?.vocalUntil || 0)-performance.now());
  }
  note(index, signal, onSend) {
    if (!Number.isInteger(index) || index < 0 || index > 7) return;
    return this.#perform(start=>this.#write([0x13,0,71,0,0,index],signal,start),signal,onSend);
  }
  musicBreak(move, signal, onSend) {
    if (move!=='danceMove' && move!=='beatbox') return;
    return this.#perform(start=>this.respond(move,signal,start),signal,onSend);
  }
  storyCue(name,signal,onSend) {
    return this.#perform(start=>this.respond(name,signal,start),signal,onSend);
  }
  // Music and spoken lines share the same sequence notifications. A late
  // SequenceEnded from an earlier action must never shorten the minimum gap.
  async #perform(send,signal,onSend,interval=vocalInterval) {
    const session = this.#session;
    if (!session?.writer || signal.aborted) return;
    await send(()=>{
      session.vocalUntil = performance.now()+interval;
      onSend?.();
    });
    if (session !== this.#session || signal.aborted) return;
    await new Promise(resolve => {
      const start = performance.now();
      let timer = setTimeout(finish, interval);
      function finish() {
        clearTimeout(timer);
        session.noteStatus = undefined;
        signal.removeEventListener('abort', finish);
        resolve();
      }
      session.noteStatus = status => {
        if (![0x07,0x0c,0x0e].includes(status)) return;
        const elapsed = performance.now() - start;
        const remaining = status === 0x0e ? Math.max(interval - elapsed,300) : 3500 - elapsed;
        clearTimeout(timer);
        const delay = Math.min(remaining,3500 - elapsed);
        session.vocalUntil = performance.now()+delay;
        timer = setTimeout(finish, delay);
      };
      signal.addEventListener('abort', finish, {once:true});
    });
  }
  // A pickup can arrive before the Toilet opens. Read the latest contact
  // without replaying it as a new squeeze or a second lift in another game.
  get holding() {
    return !!this.#session?.held?.some(part=>part==='lift' || part==='side' || part==='tummy');
  }
  get readsTouches() { return !!this.#session?.onTouch; }
  watchTouches(onTouch, onPose) {
    const session = this.#session;
    if (!session?.listener || !session.writer) return false;
    if (!!onTouch !== !!session.onTouch) this.#write([0x20, onTouch ? 0x0d : 0x0e]);
    clearTimeout(session.tailTimer);
    session.held = [];
    session.sides = 0;
    session.onTouch = onTouch;
    session.onPose = onPose;
    return true;
  }
  disconnect(reason = 'Disconnected by player') { this.#end(this.#session, 'preview', reason); }

  #write(bytes, signal, onSend, transfer, target) {
    const session = this.#session;
    if (!session?.writer || signal?.aborted || session.transfer!==transfer) return;
    // BLE allows one GATT operation at a time. Discard stale taps on disconnect.
    session.queue = session.queue.then(async () => {
      if (session !== this.#session || signal?.aborted) return;
      const writer = target || session.writer;
      const send = writer.properties?.writeWithoutResponse && writer.writeValueWithoutResponse
        ? writer.writeValueWithoutResponse
        : writer.writeValueWithResponse || writer.writeValue || writer.writeValueWithoutResponse;
      onSend?.();
      const name = commandName(bytes,target);
      // Repeat only idempotent commands. A rejected reaction may already
      // have played, and a file chunk may already have been appended.
      const sensors = bytes[0]===0x20 && bytes[1]!==6;
      let attempts = 1;
      if (!transfer && (bytes[0]===0x20 || bytes[0]===0x14)) attempts = sensors ? 3 : 2;
      const deadline = transfer ? 4000 : 8000;
      for (let attempt=0; attempt<attempts; attempt++) {
        if (session!==this.#session || signal?.aborted) return;
        if (attempt && sensors && !!session.onTouch!==(bytes[1]===0x0d)) return;
        // A timer cannot cancel a GATT write. Hold the queue while the same
        // operation gets another four seconds to settle before giving up.
        let delayed = false;
        const warn = transfer ? undefined : ()=>{
          delayed = true;
          if (session===this.#session) this.#report(name+' still pending after 4s');
        };
        try {
          await timed(send.call(writer,new Uint8Array(bytes)),deadline,warn);
        } catch (error) {
          if (session!==this.#session) return;
          if (error instanceof BluetoothTimeout)
            return this.#end(session,'lost',name+' stalled for '+deadline/1000+'s');
          if (transfer) return this.#end(session,'lost',name+' failed during pack change');
          if (session.device.gatt.connected===false)
            return this.#end(session,'lost',name+' failed with Bluetooth disconnected');
          this.#report(name+' failed ('+(++session.failures)+'/3)');
          if (session.failures>=3) return this.#end(session,'lost','Three consecutive write failures');
          // Leave a brief gap before the next command, even if it is
          // already waiting in the queue.
          await new Promise(resolve=>setTimeout(resolve,250));
          continue;
        }
        if (session!==this.#session) return;
        session.written = performance.now();
        if (delayed || session.failures) this.#report(name+' succeeded · Writes recovered');
        session.failures = 0;
        return;
      }
    }).catch(() => this.#end(session,'lost','Command queue error'));
    return session.queue;
  }

  #end(session, state, reason) {
    if (!session || this.#session !== session) return;
    if (reason) this.#report([reason,this.linkSummary].filter(Boolean).join(' · '));
    this.#session = undefined;
    session.restoring?.abort();
    session.packReply?.(null);
    clearInterval(session.timer);
    clearTimeout(session.tailTimer);
    session.listener?.removeEventListener('characteristicvaluechanged', session.read);
    const device = session.device;
    if (device) {
      device.removeEventListener('gattserverdisconnected', session.lost);
      try { device.gatt.disconnect(); } catch { /* Already unavailable. */ }
    }
    this.#onState(state);
  }
}
