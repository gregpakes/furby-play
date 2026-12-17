// One audio clock for live notes, chords and replay, independent of BLE writes.
let context;
const frequencies = [261.63,293.66,329.63,349.23,392,440,493.88,523.25];

function audioContext() {
  if (!context || context.state === 'closed') {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch { /* Older versions of Safari use the default audio route. */ }
    const Context = window.AudioContext || window.webkitAudioContext;
    context = new Context();
  }
  return context;
}
function audio() {
  const ctx = audioContext();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}

// A Bluetooth event or timer isn't a tap. Start the clock while the
// player is still interacting with the page, before any delayed cues.
export function enableSound() {
  try { return audio(); } catch { /* Media playback can still work. */ }
}

// A key tap can still be ringing after a new activity is selected.
const active = new Set();
let latest = 0;
export function silence() {
  latest++;
  for (const stop of active) stop();
  document.getElementById('audioHelp').hidden = true;
}
function result(id, playing) {
  if (id === latest) document.getElementById('audioHelp').hidden = playing;
}

document.getElementById('retrySound').onclick = () => {
  if (context && context.state !== 'running') {
    context.close?.()?.catch(() => {});
    context = undefined;
  }
  enableSound();
  pianoSound([0,4,7], .16);
};

// Short hammer attack, sustained fundamental and faster-decaying overtones.
export function music(notes, spacing = .48) {
  const id = ++latest;
  return synth(notes, spacing, id, () => media(notes, spacing, id, () => result(id,false)));
}

// A short, soft confirmation for screen play. The connected toy supplies
// its own reactions. Optional effects never interrupt play with a retry prompt.
const chimes = {collect:[4,7], build:[0,4,7], feed:[2,4], hatch:[0,2,4,7]};
export async function previewChime(connection,action) {
  if (connection.state!=='preview' || document.hidden) return;
  const id=latest;
  const start=performance.now();
  try {
    const ctx=audioContext();
    // WebKit often starts suspended on the first tap.
    if (ctx.state!=='running') await ctx.resume();
    if (id!==latest || performance.now()-start>250 || document.hidden || connection.state!=='preview') return;
    synth(chimes[action],.085,id,()=>{},true);
  } catch { /* The visual reward works even with audio blocked. */ }
}

function synth(notes, spacing, id, fallback, chime = false) {
  const voices = [];
  let output;
  try {
    const ctx = audio();
    // Use the media player immediately if resume() is blocked or still pending.
    if (ctx.state !== 'running') return fallback() || (() => {});
    const start = ctx.currentTime + .012;
    output = ctx.createGain();
    output.connect(ctx.destination);
    const partials = chime ? [[1,.055,.23],[2,.014,.115]] : [[1,.14,1.15],[2.001,.068,.62],[3.004,.032,.38],[4.009,.016,.21]];
    notes.forEach((n, i) => {
      const at = start + i * spacing;
      for (const [multiple, level, duration] of partials) {
        const tone = ctx.createOscillator();
        const env = ctx.createGain();
        tone.frequency.value = frequencies[n] * multiple;
        env.gain.setValueAtTime(0, at);
        env.gain.linearRampToValueAtTime(level, at + .006);
        env.gain.exponentialRampToValueAtTime(.0001, at + duration);
        tone.connect(env);
        env.connect(output);
        tone.start(at);
        tone.stop(at + duration);
        voices.push(tone);
      }
    });
    let stopMedia;
    const check = chime ? undefined : setTimeout(() => {
      // An interrupted Safari clock can also stay frozen while reporting running.
      if (ctx.currentTime > start) result(id,true);
      else {
        output.disconnect?.();
        if (!document.hidden && id === latest) stopMedia = fallback();
      }
    }, 450);
    function stop() {
      if (!active.delete(stop)) return;
      clearTimeout(check);
      stopMedia?.();
      const now = ctx.currentTime;
      output.gain.setValueAtTime(1, now);
      output.gain.linearRampToValueAtTime(0, now + .02);
      for (const tone of voices) tone.stop(now + .025);
    }
    active.add(stop);
    // The fundamental of the final note rings the longest.
    voices.at(-partials.length).onended = () => active.delete(stop);
    return stop;
  } catch {
    output?.disconnect?.();
    return fallback() || (() => {});
  }
}

// Safari can report a running Web Audio clock while its output is silent.
// Use the media player for piano taps, and render a whole replay as one WAV.
// All samples are generated locally. Nothing is fetched or recorded.
const rate = 22050;
const samples = new Map();
function sample(note) {
  if (samples.has(note)) return samples.get(note);
  const wave = new Float32Array(rate);
  for (let j = 0; j < wave.length; j++) {
    const t = j/rate;
    const phase = 2*Math.PI*frequencies[note]*t;
    wave[j] = Math.min(1,t*180,(1-t)*25) * (
      .38*Math.sin(phase)*Math.exp(-4.8*t) +
      .18*Math.sin(phase*2.001)*Math.exp(-8*t) +
      .08*Math.sin(phase*3.004)*Math.exp(-13*t) +
      .04*Math.sin(phase*4.009)*Math.exp(-20*t));
  }
  samples.set(note,wave);
  return wave;
}

export function pianoWave(notes, spacing) {
  const size = Math.round((notes.length-1)*spacing*rate) + rate;
  const mix = new Float32Array(size);
  notes.forEach((n,i) => {
    const offset = Math.round(i*spacing*rate);
    const wave = sample(n);
    for (let j=0;j<wave.length;j++) mix[offset+j] += wave[j];
  });
  return wave(mix, rate);
}

// Mono 16-bit PCM for both the piano and the World soundtrack.
export function wave(mix, rate) {
  const size = mix.length;
  const buffer = new ArrayBuffer(44 + size*2);
  const view = new DataView(buffer);
  function label(at,text) {
    for (let i=0;i<text.length;i++) view.setUint8(at+i,text.charCodeAt(i));
  }
  label(0,'RIFF');
  view.setUint32(4,buffer.byteLength-8,true);
  label(8,'WAVEfmt ');
  view.setUint32(16,16,true);
  view.setUint16(20,1,true);
  view.setUint16(22,1,true);
  view.setUint32(24,rate,true);
  view.setUint32(28,rate*2,true);
  view.setUint16(32,2,true);
  view.setUint16(34,16,true);
  label(36,'data');
  view.setUint32(40,size*2,true);
  for (let i=0;i<mix.length;i++) view.setInt16(44+i*2,mix[i]*32767,true);
  return buffer;
}

export function pianoSound(notes, spacing = .48) {
  const id = ++latest;
  return media(notes, spacing, id, () => synth(notes, spacing, id, () => result(id,false)));
}

function media(notes, spacing, id, fallback) {
  let player, url, stopped = false, stopFallback;
  function stop() {
    stopped = true;
    player?.pause();
    release();
    stopFallback?.();
  }
  function release() {
    active.delete(stop);
    if (url) URL.revokeObjectURL(url);
    url = null;
  }
  function backup() {
    release();
    if (!stopped) stopFallback = fallback();
  }
  try {
    url = URL.createObjectURL(new Blob([pianoWave(notes,spacing)],{type:'audio/wav'}));
    player = new Audio(url);
    active.add(stop);
    player.onended = release;
    player.onplaying = () => { if (!stopped) result(id,true); };
    player.play().catch(backup);
  } catch { backup(); }
  return stop;
}
