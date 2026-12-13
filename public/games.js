import { music } from './sound.js';
import { petArt } from './art.js';

export const clubs = {
  fishing: ['Fishing', '🎣', 'Pull the tail or tap Reel when the float dips. Catch 3 fish.'],
  flying: ['Flying', '🛩️', 'Tilt left or right, or tap a lane. Catch 4 stars as they fall.'],
  diving: ['Diving', '🐚', 'Remember the bubbles. Tap each shell or tilt to steer and pat the head to dive.'],
  dance: ['Dance party', '🪩', 'Watch the steps, then copy them in order. Use Furby or tap the pads.']
};
const pick = n => Math.floor(Math.random() * n);
const pads = ['head','tummy','antenna'];
const steps = ['Pat head','Tickle tummy','Wiggle antenna'];

// Each game owns its timers. Navigation, backgrounding and the help sheet
// cancel them so no hidden game can send a command or award a second win.
export function startGame(root, game, active, setLight, connection, complete) {
  const [name, , hint] = clubs[game];
  const connected = connection.state === 'connected';
  const lifetime = new AbortController();
  const light = i => setLight(i, lifetime.signal);
  const react = action => {
    if (connected) connection.toy.respond(action, lifetime.signal);
  };
  const directions = {
    fishing:'Pull Furby’s tail when the light turns green. Then press its tongue with a finger to feed it.',
    flying:'Start upright. Hold a tilt for one step, then straighten up. Or tap Furby’s left or right side. Green locks on!',
    diving:'Tilt Furby to search. When its antenna glows green, pat its head to dive!',
    dance:'Listen to Furby. Rub its tummy, squeeze its sides or pull its tail when it asks.'
  };
  let assisted = !connected || !connection.toy.readsTouches;
  let expected;
  let repeat;
  const goal = {fishing:3,flying:4,diving:3,dance:3}[game];
  let score = 0;
  let closed = false;
  let input = () => {};
  let pose;
  let cancelTune;
  const timers = new Set();
  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!closed) fn();
    },ms);
    timers.add(id);
    return id;
  }
  function stop() {
    closed = true;
    lifetime.abort();
    timers.forEach(clearTimeout);
    timers.clear();
    cancelTune?.();
    root.onclick = null;
  }
  root.innerHTML = `<div class="gamebar"><button data-exit>‹ Games</button><h2>${name}</h2><b id="points"></b></div>
    <div class="board ${game}"><div id="call" role="status"></div><div id="stage"></div></div>
    <div id="hands" hidden><span id="heard" role="status"></span><button id="repeatCue" hidden>Hear again</button><button id="assist"></button></div>
    <div id="controls"></div><p class="tip">${connected ? directions[game] : hint}</p>`;
  const find = id => root.querySelector('#'+id);
  const stage = find('stage');
  const call = text => { find('call').textContent = text; };
  const controls = find('controls');
  function inputMode() {
    controls.hidden = !assisted;
    stage.inert = !assisted;
    find('hands').hidden = !connected;
    find('assist').hidden = !connection.toy.readsTouches;
    find('assist').textContent = assisted ? 'Use Furby only' : 'Show buttons';
    find('heard').textContent = !connection.toy.readsTouches ? 'No sensor link. Use the buttons.' :
      assisted ? 'Furby + buttons' : 'Playing with Furby';
  }
  // Replay the current spoken request without changing the score.
  function request(part,voice) {
    expected = part;
    repeat = voice;
    find('repeatCue').hidden = !voice;
    if (voice) react(voice);
  }
  find('repeatCue').onclick = () => { if (repeat) react(repeat); };
  find('assist').onclick = () => { assisted = !assisted; inputMode(); };
  inputMode();
  const points = () => { find('points').textContent = score + ' / ' + goal; };
  points();
  function collect() {
    score++;
    points();
    if (score === goal) {
      stop();
      complete();
      return true;
    }
    music([2,5],.13);
    light(score+2);
    return false;
  }
  root.onclick = event => {
    const button = event.target.closest('[data-input]');
    if (button && assisted) input(button.dataset.input);
  };

  if (connected && game === 'fishing') {
    stage.innerHTML = '<div class="float"></div><div class="fish">🐠</div><div class="waves"></div>';
    controls.innerHTML = '<button data-input="tail">Reel!</button><button data-input="mouth">Feed</button>';
    let phase;
    function cast() {
      phase = 'waiting';
      stage.classList.remove('caught');
      call('Listen for a bite…');
      light(6);
      later(() => {
        phase = 'tail';
        stage.classList.add('bite');
        call('Pull my tail!');
        light(4);
        request('tail','askTail');
        music([4]);
      },2200 + pick(700));
    }
    input = part => {
      if (phase === 'tail' && part === 'tail') {
        phase = 'mouth';
        stage.classList.replace('bite','caught');
        call('Feed me! Press my tongue');
        light(2);
        request('mouth','askFood');
        music([4,6],.14);
      } else if (phase === 'mouth' && part === 'mouth') {
        phase = 'eating';
        call('Nom nom!');
        request();
        react('eatCatch');
        light(0);
        later(() => { if (!collect()) cast(); },1900);
      } else if (phase === 'waiting' && part === 'tail') call('Release, then wait for green!');
    };
    react('look');
    cast();
  }

  if (!connected && game === 'fishing') {
    stage.innerHTML = '<div class="float">🔴</div><div class="fish">🐠</div><div class="waves"></div>';
    controls.innerHTML = '<button data-input="tail">Reel!</button>';
    let biting = false;
    let escape;
    function cast() {
      stage.className = '';
      call('Wait for a bite…');
      later(() => {
        biting = true;
        stage.className = 'bite';
        call('Reel now!');
        light(4);
        music([4]);
        escape = later(() => {
          call('It swam away! Try again.');
          biting = false;
          stage.className = '';
          later(cast,650);
        },3000);
      },1100+pick(1650));
    }
    input = part => {
      if (part !== 'tail') return;
      if (!biting) return call('Wait for the dip…');
      biting = false;
      clearTimeout(escape);
      timers.delete(escape);
      stage.className = 'caught';
      call('Got one!');
      if (!collect()) later(cast,850);
    };
    cast();
  }

  if (game === 'flying') {
    stage.innerHTML = `<div class="pilot">${petArt(active)}</div><div class="fall">⭐</div>`;
    const pilot = stage.firstElementChild;
    const star = stage.lastElementChild;
    let lane = 1;
    let target = 1;
    let locked = false;
    let ready = false;
    let candidate;
    let since = 0;
    // Flying uses the continuous pose stream. The toy can wobble while it
    // speaks, so accept only a sustained tilt following a stable neutral pose.
    pose = direction => {
      if (closed || star.hidden || locked) return;
      const now = performance.now();
      if (direction !== candidate) {
        candidate = direction;
        since = now;
        return;
      }
      if (direction === 'upright' && now - since >= 150) ready = true;
      if (!ready || !direction || direction === 'upright' || now - since < 230) return;
      ready = false;
      // Furby faces the player, so its own left is the player’s right.
      input(direction === 'left' ? 'right' : 'left');
    };
    controls.innerHTML = ['Left','Middle','Right'].map((label,i) =>
      `<button data-input="${i}">${label}</button>`).join('');
    function steer() {
      pilot.style.left = (lane+.5)*100/3+'%';
      [...controls.children].forEach((button,i) => button.setAttribute('aria-pressed',String(i === lane)));
    }
    input = part => {
      if (star.hidden || locked) return;
      if (part === 'left') lane = Math.max(0,lane-1);
      else if (part === 'right') lane = Math.min(2,lane+1);
      else if (['0','1','2'].includes(part)) lane = Number(part);
      else return;
      steer();
      if (connected) {
        locked = lane === target;
        find('heard').textContent = locked ? '✓ Lined up!' : 'One more step';
        light(locked ? 4 : [0,3,6][target]);
        if (locked) call('Hold tight!');
      }
    };
    function drop() {
      locked = ready = false;
      candidate = null;
      target = (lane + 1 + pick(2))%3;
      if (connected) {
        find('heard').textContent = 'Tilt or tap a side';
        light([0,3,6][target]);
      }
      star.style.left = (target+.5)*100/3+'%';
      star.hidden = false;
      call('Catch the star!');
      later(() => {
        star.hidden = true;
        if (lane === target) {
          call('Star caught!');
          if (collect()) return;
          react('cheer');
        } else {
          call('Try the next star!');
          react('giggle');
        }
        later(drop,connected ? 2300 : 750);
      },connected ? 5000 : 3200);
    }
    steer();
    if (connected) {
      star.hidden = true;
      star.classList.add('glide');
      call('Get ready for take-off!');
      react('plane');
      later(drop,2300);
    } else drop();
  }

  if (game === 'diving') {
    const pearls = new Set();
    while (pearls.size < goal) pearls.add(pick(6));
    controls.innerHTML = '<button data-input="left">←</button><button data-input="head">Dive!</button><button data-input="right">→</button>';
    let lane = 0;
    const opened = new Set();
    let showing = true;
    function paint() {
      if (connected && !showing) light(pearls.has(lane) && !opened.has(lane) ? 4 : 6);
      stage.innerHTML = Array.from({length:6},(_,i) => {
        const seen = showing || opened.has(i);
        const item = seen && pearls.has(i) ? '🫧' : opened.has(i) ? '🪸' : '🐚';
        return `<button data-input="${i}" aria-label="Shell ${i+1}" aria-pressed="${lane===i}">${item}</button>`;
      }).join('');
    }
    function reveal() {
      showing = true;
      paint();
      call('Remember the bubbles!');
      later(() => { showing = false; paint(); call(connected ? 'Find the green light!' : 'Where were they?'); },3200);
    }
    input = part => {
      if (showing) return;
      if (part === 'left' || part === 'right') {
        lane = (lane + (part === 'left' ? 5 : 1)) % 6;
      } else {
        if (/^[0-5]$/.test(part)) lane = Number(part);
        else if (part !== 'head') return;
        if (opened.has(lane)) return;
        opened.add(lane);
        if (pearls.has(lane)) {
          if (collect()) return;
          react('treasure');
          call('Bubble found!');
        } else {
          react('giggle');
          call('Just coral. Have another peek!');
          showing = true;
          later(reveal,900);
        }
      }
      paint();
    };
    react('look');
    reveal();
  }

  if (connected && game === 'dance') {
    // Furby calls the moves aloud. No screen or memorised colour key is needed.
    const moves = [
      ['tummy','Rub my tummy!', 'askBelly', 0],
      ['side','Squeeze my sides!', 'askSqueeze', 3],
      ['tail','Pull my tail!', 'askTail', 6]
    ];
    stage.innerHTML = `<div class="dancer">${petArt(active)}</div>`;
    controls.innerHTML = moves.map(([part,label]) =>
      `<button data-input="${part}">${label}</button>`).join('');
    const order = [0,1,2];
    function ask() {
      const i = order.splice(pick(order.length),1)[0];
      const [part,label,voice,colour] = moves[i];
      call(label);
      light(colour);
      request(part,voice);
      stage.classList.add('move'+i);
    }
    input = part => {
      if (!expected || part !== expected) return;
      request();
      call('Dance break!');
      stage.classList.remove('move0','move1','move2');
      stage.classList.add('groove');
      react('danceMove');
      light(4);
      cancelTune = music([0,2,4,2,0,4,5,7],.25);
      later(() => {
        stage.classList.remove('groove');
        if (collect()) return;
        react(score === 1 ? 'beatbox' : 'cheer');
        later(ask,2000);
      },2000);
    };
    call('Furby leads the dance!');
    light(7);
    react('invite');
    later(ask,2450);
  }

  if (!connected && game === 'dance') {
    const moves = [pick(3)];
    let next = 0;
    let watching;
    const notes = [0,2,4];
    stage.innerHTML = `<div class="dancer">${petArt(active)}</div>`;
    controls.innerHTML = steps.map((label,i) =>
      `<button data-input="${pads[i]}">${label}</button>`).join('');
    function flash(i) {
      const btn = controls.children[i];
      stage.className = 'move'+i;
      btn.classList.add('lit');
      light(i*3);
      later(() => { btn.classList.remove('lit'); stage.className = ''; },480);
    }
    function demo() {
      watching = true;
      next = 0;
      call('Watch me!');
      cancelTune = music(moves.map(i=>notes[i]),.86);
      moves.forEach((i,j) => later(() => { call(steps[i]); flash(i); },j*860));
      later(() => { watching = false; call('Your turn!'); },moves.length*860);
    }
    function extend() {
      moves.push((moves.at(-1)+1+pick(2))%3);
      demo();
    }
    input = part => {
      const i = pads.indexOf(part);
      if (watching || i < 0) return;
      if (moves[next] !== i) {
        watching = true;
        call('Let’s watch again!');
        later(demo,950);
        return;
      }
      flash(i);
      music([notes[i]]);
      next++;
      call('Nice! ' + next + ' / ' + moves.length);
      if (next === moves.length) {
        watching = true;
        if (!collect()) later(extend,1050);
      }
    };
    extend();
  }
  return {stop, connected, pose, touch(parts,side) {
    if (closed || !connected) return;
    if (game === 'flying') {
      if (side && parts.includes('side')) input(side);
      return;
    }
    const steering = game === 'diving';
    const direction = parts.find(p => p === 'left' || p === 'right');
    const part = parts.includes(expected) ? expected :
      steering && direction ? direction : parts.find(p => !['left','right','heldTail'].includes(p));
    if (!part) return;
    const label = {mouth:'Tongue', side:'Sides', tummy:'Tummy', tail:'Tail', head:'Head',
      left:'Left', right:'Right', antenna:'Antenna'}[part];
    if (label) find('heard').textContent = '✓ ' + label + ' detected';
    input(part);
  }};
}
