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
export function startGame(root, game, active, light, complete) {
  const [name, , hint] = clubs[game];
  const goal = {fishing:3,flying:4,diving:3,dance:3}[game];
  let score = 0;
  let closed = false;
  let input = () => {};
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
    timers.forEach(clearTimeout);
    timers.clear();
    cancelTune?.();
    root.onclick = null;
  }
  root.innerHTML = `<div class="gamebar"><button data-exit>‹ Games</button><h2>${name}</h2><b id="points"></b></div>
    <div class="board ${game}"><div id="call" role="status"></div><div id="stage"></div></div>
    <div id="controls"></div><p class="tip">${hint}</p>`;
  const find = id => root.querySelector('#'+id);
  const stage = find('stage');
  const call = text => { find('call').textContent = text; };
  const controls = find('controls');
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
    if (button) input(button.dataset.input);
  };

  if (game === 'fishing') {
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
    controls.innerHTML = ['Left','Middle','Right'].map((label,i) =>
      `<button data-input="${i}">${label}</button>`).join('');
    function steer() {
      pilot.style.left = (lane+.5)*100/3+'%';
      [...controls.children].forEach((button,i) => button.setAttribute('aria-pressed',String(i === lane)));
    }
    input = part => {
      if (part === 'left') lane = Math.max(0,lane-1);
      else if (part === 'right') lane = Math.min(2,lane+1);
      else if (['0','1','2'].includes(part)) lane = Number(part);
      else return;
      steer();
    };
    function drop() {
      target = (target + 1 + pick(2))%3;
      star.style.left = (target+.5)*100/3+'%';
      star.hidden = false;
      call('Catch the star!');
      later(() => {
        star.hidden = true;
        if (lane === target) {
          call('Star caught!');
          if (collect()) return;
        } else call('Try the next star!');
        later(drop,750);
      },3200);
    }
    steer();
    drop();
  }

  if (game === 'diving') {
    const pearls = new Set();
    while (pearls.size < goal) pearls.add(pick(6));
    controls.innerHTML = '<button data-input="left">←</button><button data-input="head">Dive!</button><button data-input="right">→</button>';
    let lane = 0;
    const opened = new Set();
    let showing = true;
    function paint() {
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
      later(() => { showing = false; paint(); call('Where were they?'); },3200);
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
          call('Bubble found!');
        } else {
          call('Just coral. Have another peek!');
          showing = true;
          later(reveal,900);
        }
      }
      paint();
    };
    reveal();
  }

  if (game === 'dance') {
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
  return {stop, touch(parts) {
    if (closed) return;
    const part = parts.find(p => (game === 'flying' || game === 'diving') && ['left','right'].includes(p));
    input(part || parts[0]);
  }};
}
