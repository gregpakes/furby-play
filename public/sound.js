// One audio clock for live notes, chords and replay, independent of BLE writes.
let context;
const frequencies = [261.63,293.66,329.63,349.23,392,440,493.88,523.25];

function audio() {
  if (!context || context.state === 'closed') {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch { /* Older versions of Safari use the default audio route. */ }
    const Context = window.AudioContext || window.webkitAudioContext;
    context = new Context();
  }
  if (context.state !== 'running') context.resume().catch(warn);
  return context;
}

// A touch can start before iPadOS grants user activation. Retry after
// touch-up and when entering an activity via a user gesture.
export function enableSound() {
  try { audio(); } catch { warn(); }
}

function warn() {
  document.getElementById('audioHelp').hidden = false;
}

// Short hammer attack, sustained fundamental and faster-decaying overtones.
export function music(notes, spacing = .48) {
  const voices = [];
  try {
    const ctx = audio();
    const start = ctx.currentTime + .012;
    const output = ctx.createGain();
    output.connect(ctx.destination);
    const partials = [[1,.14,1.15],[2.001,.068,.62],[3.004,.032,.38],[4.009,.016,.21]];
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
    setTimeout(() => {
      document.getElementById('audioHelp').hidden = ctx.state === 'running';
      if (ctx.state !== 'running') output.disconnect();
    }, 450);
    return () => {
      const now = ctx.currentTime;
      output.gain.setValueAtTime(1, now);
      output.gain.linearRampToValueAtTime(0, now + .02);
      for (const tone of voices) tone.stop(now + .025);
    };
  } catch {
    warn();
    return () => {};
  }
}
