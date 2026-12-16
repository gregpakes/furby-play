import { cinema } from './cinema.js';
import { countUsage } from './usage.js';
import { dictionary } from './dictionary.js';
import { personalities } from './personalities.js';
import { songPlayer } from './songs.js';
import { conversations } from './conversations.js';
import { world } from './world.js';
import { pianoSound, silence } from './sound.js';
import { actions, cafe, care, vocalInterval } from './furby.js';

const el = id => document.getElementById(id);
const lists = { play: actions, cafe, care };
const greetings = { play: 'Hi there!', cafe: 'Feed me!', care: 'Hug me!', songs:'Sing with me!', game: 'Ready?' };
const notes = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti', 'Do'];
const targets = {
  head: ['👋', 'Head', 'Pat my head'],
  tummy: ['🪶', 'Tummy', 'Tickle my tummy'],
  side: ['🤗', 'Side', 'Tickle my side'],
  antenna: ['💡', 'Antenna', 'Wiggle my antenna']
};
const touchWords = {
  heldTail: 'Tooooot!', inverted: 'Whoops!', rock: 'So cosy!', shake: 'Whoa!',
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

export function activities(connection, light, tones, restoreLight) {
  const toy = connection.toy;
  const words = el('words');
  let mode;
  let highlight;
  let playback;
  const sing = el('singAlong');
  const waiting = [];
  let singing;
  sing.onchange = stopMusic;
  const tune = [];
  let challenge = [];
  let round = 0;
  let sensors = false;
  let advance;
  const buttons = document.querySelectorAll('[data-mode]');

  function react(name) {
    const greeting = name==='hello' && personality.greet();
    words.textContent = greeting || lists[mode][name].words;
    if (!greeting) toy.play(name);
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

  function showWaiting() {
    el('stopSinging').hidden = !waiting.length;
    el('stopSinging').textContent = 'Stop · ' + waiting.length + ' waiting';
  }

  // Only Furby's voice is single-note. Keep the tablet responsive even while
  // the toy is catching up, including repeated taps on the same key.
  function queueVoice(perform) {
    waiting.push(perform);
    showWaiting();
    singNext();
  }

  async function singNext() {
    if (singing || !waiting.length) return;
    const run = new AbortController();
    singing = run;
    while (waiting.length && !run.signal.aborted) {
      const perform = waiting.shift();
      showWaiting();
      await perform(run.signal);
    }
    if (singing === run) singing = undefined;
  }

  function stopSinging() {
    singing?.abort();
    singing = undefined;
    waiting.length = 0;
    showWaiting();
  }

  function finishReplay() {
    playback = undefined;
    el('replay').textContent = 'Play back';
    el('keys').querySelector('.pressed')?.classList.remove('pressed');
  }

  function stopMusic() {
    stopSinging();
    songs.stop();
    if (playback) {
      clearTimeout(playback.timer);
      playback.cancel();
    }
    finishReplay();
  }
  const songs = songPlayer(connection,light,notes,tones,queueVoice,stopMusic);
  el('stopSinging').onclick = stopMusic;

  function sound(index) {
    const key = el('keys').children[index];
    el('keys').querySelector('.pressed')?.classList.remove('pressed');
    key.classList.add('pressed');
    island.pianoNote(index);
    if (sing.checked && connection.state === 'connected') {
      queueVoice(signal=>{
        light(index,signal);
        return toy.note(index,signal);
      });
    } else light(index);
  }

  notes.forEach((note, i) => {
    const key = document.createElement('button');
    key.className = 'key';
    key.style.setProperty('--tone', tones[i]);
    key.textContent = i===7 ? 'Do↑' : note;
    key.setAttribute('aria-label', i === 7 ? 'High Do' : note);
    function strike() {
      if (mode==='songs') return songs.join(i);
      if (playback) stopMusic();
      pianoSound([i]);
      tune.push(i);
      if (tune.length > 8) tune.shift();
      sound(i);
      showTune();
    }
    // The trusted click includes touch-up, when Safari allows media playback.
    key.onclick = strike;
    el('keys').append(key);
  });
  el('clear').onclick = () => {
    stopMusic();
    tune.length = 0;
    showTune();
  };
  el('replay').onclick = () => {
    if (playback) return stopMusic();
    // Replace the pending live notes, but let the one in Furby's speaker finish.
    waiting.length = 0;
    showWaiting();
    const interval = sing.checked && connection.state === 'connected' ? vocalInterval / 1000 : .48;
    playback = {cancel: pianoSound([...tune], interval)};
    let next = 0;
    el('replay').textContent = 'Stop';
    function step() {
      if (next >= tune.length) return finishReplay();
      sound(tune[next++]);
      playback.timer = setTimeout(step, interval * 1000);
    }
    step();
  };

  function hint() {
    if (round === challenge.length) return;
    el('hint').textContent = sensors
      ? 'Touch your Furby or tap the matching button.'
      : 'Tap the matching button below.';
  }

  function onTouch(pressed, side, antenna) {
    if (document.hidden || connection.state !== 'connected') return;
    if (el('backups').open || el('personalities').open) return;
    if (el('firstHello').open) {
      if (el('greet').hidden && pressed.includes('head')) {
        el('helloPrompt').textContent = 'You did it! We felt that head pat. You’re ready to play together.';
      }
      return;
    }
    const lastTouch = el('lastTouch');
    if (document.querySelector('dialog[open]')) {
      lastTouch.textContent = 'Detected ' + pressed.map(p => p === 'heldTail' ? 'held tail' : p).join(' + ');
      return;
    }
    if (mode==='home' || mode==='cinema' || mode==='furbish' || chat.touch(pressed)) return;
    const freePlay = island.visible ? island.onTrail : mode==='play';
    const styled = freePlay && personality.touch(pressed);
    if (island.touch(pressed,side,styled,antenna)) return;
    if (styled) {
      words.textContent = styled;
      return;
    }
    if (mode==='songs' && songs.playing) {
      if (pressed.includes('antenna')) songs.join();
      return;
    }
    const part = pressed.find(p => touchWords[p]);
    if (!part) return;
    if (mode === 'game' && round < challenge.length && targets[part]) {
      answer(pressed);
      return;
    }
    words.textContent = touchWords[part];
    toy.respond(part);
  }

  function listen(enabled) {
    if (enabled && !sensors) sensors = toy.watchTouches(onTouch, island.pose);
    if (!enabled && sensors) {
      toy.watchTouches(null);
      sensors = false;
    }
    el('touchHelp').textContent = sensors
      ? 'Gently tilt Furby, pull the tail or press the tongue with a finger. Look below for the detected movement. Release before trying again. Close this guide to hear reactions.'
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
        document.hidden || document.querySelector('dialog[open]')) return;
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

  function meadowMovies(visible) {
    el('entertainment').hidden=!visible;
    choose(visible?'cinema':'world');
  }
  function meadowLibrary(visible) {
    book.show(visible);
    if (visible) choose('furbish');
    else if (mode==='furbish') choose('world');
  }
  function meadowPiano(visible) {
    if (visible) choose('piano');
    else if (mode==='piano') choose('world');
  }
  const island = world(connection,light,meadowMovies,meadowLibrary,meadowPiano,()=>chat.sync());
  const movies = cinema(connection,island.gardenFriends);
  const book = dictionary(connection,island.vocabulary);
  const personality = personalities(connection,island,light,restoreLight,sync);
  const chat = conversations(connection,island,()=>mode,personality);

  // Opening a dialog stops World games and care. Let pairing switch them
  // to toy controls and offer the greeting on the next trip to Remote.
  let helloPending = false;
  function offerFirstHello() {
    helloPending = mode === 'game' || island.inActivity;
    if (!helloPending) el('firstHello').showModal();
  }

  function pause() {
    personality.stop();
    chat.stop();
    island.pause();
    movies.pause();
    book.cancel();
    stopMusic();
    silence();
    listen(false);
  }

  function sync() {
    const connected = connection.state === 'connected';
    if (!connected) helloPending = false;
    if (document.hidden) return pause();
    if (mode==='songs') {
      if (songs.playing && songs.connected!==connected) stopMusic();
      songs.sync();
    } else if (!connected) stopSinging();
    listen(connected);
    island.sync();
    movies.sync();
    book.sync();
    personality.sync();
    chat.sync();
    if (document.querySelector('dialog[open]')) {
      stopMusic();
      silence();
    }
  }

  // A tab can stay open across midnight. Count the next interaction or
  // return to the tab, never a timer firing in an idle game.
  let lastDay;
  function countMode() {
    if (!mode || document.hidden) return;
    lastDay = Math.floor(Date.now() / 86400000);
    countUsage(mode);
  }
  function checkDay() {
    if (lastDay !== Math.floor(Date.now() / 86400000)) countMode();
  }
  document.addEventListener('visibilitychange', countMode);
  document.addEventListener('pointerdown', checkDay);
  document.addEventListener('keydown', checkDay);

  function choose(next) {
    if (mode === next) return;
    stopMusic();
    silence();
    clearTimeout(advance);
    mode = next;
    countMode();
    connection.setActivity(mode);
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    words.textContent = greetings[mode] || '';
    el('actions').hidden = el('shuffle').hidden = !lists[mode];
    el('piano').hidden = mode !== 'piano';
    // Move the accessible keyboard with its audio handlers between the two activities.
    if (mode==='piano' || mode==='songs') el(mode).append(el('keys'));
    el('songs').hidden = mode !== 'songs';
    movies.show(mode==='cinema');
    el('remote').querySelector('[data-style-picker]').hidden = mode!=='play';
    el('switcher').hidden = mode === 'game';
    el('backGames').hidden = mode !== 'game';
    if (mode==='songs') songs.sync();
    el('game').hidden = mode !== 'game';
    if (lists[mode]) {
      el('actions').replaceChildren(...Object.entries(lists[mode]).map(([name, item]) =>
        tile(name, item.icon, item.label, () => react(name))));
    }
    if (mode === 'game') startGame();
  }

  const pages = el('primary').querySelectorAll('[data-page]');
  const defaults = {home:'home',remote:'play',world:'world',games:'games',entertainment:'songs'};
  function route() {
    const welcoming = document.body.classList.contains('welcoming');
    let hash = welcoming ? 'home' : location.hash.slice(1) || el('startScreen').value;
    if (hash==='friends') {
      hash='cottages';
      history.replaceState(null,'','#cottages');
    }
    const destination = ['care','trips','stickers','cottages'].includes(hash) ? hash : null;
    const piano = hash==='music' || hash==='piano';
    const library = hash==='library' || hash==='furbish';
    const page = hash==='movies' ? 'entertainment' :
      piano || library || destination || hash==='play' || hash==='meadow' ? 'world' :
      Object.hasOwn(defaults,hash) ? hash : 'home';
    el('worldMenu').close();
    for (const button of pages) {
      if (button.dataset.page===page) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
    chat.stop();
    personality.stop();
    el('home').hidden = page!=='home' || welcoming;
    document.body.classList.toggle('atHome', !el('home').hidden);
    document.body.classList.toggle('atRemote', page==='remote' || page==='games' || page==='entertainment');
    el('world').hidden = page!=='world' && page!=='games';
    el('world').setAttribute('aria-label',page==='games' ? 'Games' : 'Furby World');
    el('remote').hidden = page!=='remote';
    el('entertainment').hidden = page!=='entertainment';
    choose(hash==='movies' ? 'cinema' : defaults[page]);
    island.show(page==='games' ? 'games' : 'world', destination);
    if (library) island.openLibrary();
    if (piano) island.openPiano();
    if (page === 'remote' && helloPending) offerFirstHello();
    chat.sync();
    scrollToActivity();
  }
  function navigate(page) {
    const hash = '#'+page;
    if (location.hash!==hash) history.pushState(null,'',hash);
    route();
  }
  document.addEventListener('click',event=>{
    const button = event.target.closest('[data-page],[data-mode],[data-launch]');
    if (!button) return;
    const {page,mode,launch} = button.dataset;
    if (page || launch) return navigate(page || launch);
    if (mode==='game') {
      el('world').hidden = true;
      el('remote').hidden = false;
    }
    choose(mode);
    scrollToActivity();
  });
  function scrollToActivity() {
    window.scrollTo(0,0);
    // In landscape the persistent navigation can cover the player controls.
    if (mode==='cinema') el('cinema').querySelector('.screen').scrollIntoView({block:'nearest'});
  }
  return {route, sync, pause, stopMusic, navigate, offerFirstHello, openInventory:island.openInventory};
}
