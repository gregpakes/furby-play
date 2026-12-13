import { actions, cafe, care } from './furby.js';

const el = id => document.getElementById(id);
const lists = { play: actions, cafe, care };
const greetings = { play: 'Hi there!', cafe: 'Feed me!', care: 'Hug me!', piano: 'La la la!', game: 'Ready?' };
const notes = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti', 'Do'];
const targets = {
  head: ['👋', 'Head', 'Pat my head'],
  tummy: ['🪶', 'Tummy', 'Tickle my tummy'],
  side: ['🤗', 'Side', 'Tickle my side'],
  antenna: ['💡', 'Antenna', 'Wiggle my antenna']
};
const touchWords = {
  mouth: 'Nom nom!', tail: 'Toot!', head: 'Purrr!',
  tummy: 'Hee hee!', side: 'Tickles!', antenna: 'Whee!'
};

function tile(name, icon, label, tap) {
  const button = document.createElement('button');
  button.className = 'action';
  button.id = name;
  const picture = document.createElement('span');
  picture.setAttribute('aria-hidden', 'true');
  picture.textContent = icon;
  button.append(picture, label);
  button.onclick = tap;
  return button;
}

// Give the keyboard a voice without the toy. Safari needs the first sound
// to start in a user gesture, so create the context on the first key press.
let audio;
function chime(index) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audio ??= new Context();
  if (audio.state !== 'running') audio.resume().catch(() => {});
  const time = audio.currentTime;
  const oscillator = audio.createOscillator();
  oscillator.frequency.value = [262, 294, 330, 349, 392, 440, 494, 523][index];
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(.15, time + .012);
  gain.gain.exponentialRampToValueAtTime(.0001, time + .55);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(time);
  oscillator.stop(time + .56);
}

export function activities(connection, light, tones) {
  const toy = connection.toy;
  const words = el('words');
  let mode;
  let highlight;
  let playback;
  const tune = [];
  let challenge = [];
  let round = 0;
  let sensors = false;
  let advance;
  const buttons = document.querySelectorAll('[data-mode]');

  function react(name) {
    words.textContent = lists[mode][name].words;
    toy.play(name);
    clearTimeout(highlight);
    el('actions').querySelector('.picked')?.classList.remove('picked');
    const button = el(name);
    button.classList.add('picked');
    highlight = setTimeout(() => button.classList.remove('picked'), 650);
  }

  el('shuffle').onclick = () => {
    const names = Object.keys(lists[mode]);
    react(names[Math.floor(Math.random() * names.length)]);
  };

  function showTune() {
    el('melody').textContent = tune.length
      ? tune.map(i => i === 7 ? 'Do↑' : notes[i]).join(' · ')
      : 'Tap notes to make a tune';
    el('replay').disabled = el('clear').disabled = !tune.length;
  }

  function stopMusic() {
    clearTimeout(playback);
    playback = undefined;
    el('replay').textContent = 'Play back';
    el('keys').querySelector('.pressed')?.classList.remove('pressed');
  }

  function sound(index) {
    const key = el('keys').children[index];
    el('keys').querySelector('.pressed')?.classList.remove('pressed');
    key.classList.add('pressed');
    words.textContent = notes[index] + '!';
    light(index);
    if (connection.state === 'connected') toy.note(index);
    else chime(index);
  }

  notes.forEach((note, i) => {
    const key = document.createElement('button');
    key.className = 'key';
    key.style.setProperty('--tone', tones[i]);
    key.textContent = note;
    key.setAttribute('aria-label', i === 7 ? 'High Do' : note);
    key.onclick = () => {
      stopMusic();
      tune.push(i);
      if (tune.length > 8) tune.shift();
      sound(i);
      showTune();
    };
    el('keys').append(key);
  });
  el('clear').onclick = () => {
    stopMusic();
    tune.length = 0;
    showTune();
    words.textContent = greetings.piano;
  };
  el('replay').onclick = () => {
    if (playback) return stopMusic();
    let next = 0;
    el('replay').textContent = 'Stop';
    function step() {
      if (next >= tune.length) return stopMusic();
      sound(tune[next++]);
      playback = setTimeout(step, connection.state === 'connected' ? 950 : 500);
    }
    step();
  };

  function hint() {
    if (round === challenge.length) return;
    el('hint').textContent = sensors
      ? 'Touch your Furby or tap the matching button.'
      : 'Tap the matching button below.';
  }

  function onTouch(pressed) {
    if (document.hidden || connection.state !== 'connected') return;
    const part = pressed[0];
    if (mode === 'game' && round < challenge.length && targets[part]) {
      answer(pressed);
      return;
    }
    stopMusic();
    words.textContent = touchWords[part];
    toy.respond(part);
  }

  function listen(enabled) {
    if (enabled && !sensors) sensors = toy.watchTouches(onTouch);
    if (!enabled && sensors) {
      toy.watchTouches(null);
      sensors = false;
    }
    el('touchHelp').textContent = sensors
      ? 'Gently pull the tail or press the tongue with a finger. Look for “Toot!” or “Nom nom!” in the speech bubble. Release before trying again.'
      : 'This connection can’t read touches. Try reconnecting, or tap Disconnect to play with Furby on its own.';
    hint();
  }

  function ask() {
    advance = undefined;
    el('prompt').textContent = targets[challenge[round]][2] + '!';
    words.textContent = 'Your turn!';
    hint();
  }

  function startGame() {
    // Include every gesture once, then a bonus round. Avoid repeats.
    clearTimeout(advance);
    challenge = [];
    const parts = Object.keys(targets);
    while (parts.length) {
      challenge.push(...parts.splice(Math.floor(Math.random() * parts.length), 1));
    }
    challenge.push(challenge[Math.floor(Math.random() * 3)]);
    round = 0;
    el('targets').hidden = false;
    el('again').hidden = true;
    el('score').textContent = '0 / 5';
    ask();
    sync();
  }

  function answer(pressed) {
    if (mode !== 'game' || advance || round === challenge.length ||
        document.hidden || document.querySelector('dialog').open) return;
    if (!pressed.includes(challenge[round])) {
      words.textContent = 'Try again!';
      return;
    }
    round++;
    el('score').textContent = round + ' / 5';
    light((round + 2) % tones.length);
    if (round === challenge.length) {
      el('prompt').textContent = 'Five stars!';
      el('hint').textContent = 'You got them all!';
      words.textContent = 'Woohoo!';
      el('targets').hidden = true;
      el('again').hidden = false;
      toy.play('tickle');
    } else {
      el('prompt').textContent = 'Great job!';
      words.textContent = 'Yay!';
      advance = setTimeout(ask, 750);
    }
  }
  for (const [part, [icon, label]] of Object.entries(targets)) {
    el('targets').append(tile(part, icon, label, () => answer([part])));
  }
  el('again').onclick = startGame;

  function pause() {
    stopMusic();
    listen(false);
  }

  function sync() {
    if (document.hidden) return pause();
    const connected = connection.state === 'connected';
    listen(connected);
    if (document.querySelector('dialog').open || !connected) stopMusic();
  }

  function choose(next) {
    if (mode === next) return;
    stopMusic();
    clearTimeout(advance);
    mode = next;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    words.textContent = greetings[mode];
    el('actions').hidden = el('shuffle').hidden = !lists[mode];
    el('piano').hidden = mode !== 'piano';
    el('game').hidden = mode !== 'game';
    if (lists[mode]) {
      el('actions').replaceChildren(...Object.entries(lists[mode]).map(([name, item]) =>
        tile(name, item.icon, item.label, () => react(name))));
    }
    if (mode === 'game') startGame();
  }
  for (const button of buttons) button.onclick = () => choose(button.dataset.mode);
  choose('play');
  return { sync, pause, stopMusic };
}
