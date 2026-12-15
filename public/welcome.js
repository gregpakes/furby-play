import { worldKey } from './progress.js';
import { landmark } from './landmarks.js';

const colours = [['#e1edff','#8295ce'],['#ffe27a','#d58428'],['#92ffff','#399bdb']];
const egg = (tier,cracks=0) => {
  const [fill,stroke] = colours[tier];
  return `<svg viewBox="0 0 120 144" aria-hidden="true">
    <path fill="${fill}" stroke="${stroke}" stroke-width="5" d="M60 4C18 4-32 138 60 138S102 4 60 4Z"/>
    <path fill="none" stroke="white" opacity=".8" stroke-width="9" d="M13 94L34 78 60 94 85 78 106 94"/>
    <path fill="white" d="M60 24 67 42 83 49 67 55 60 74 53 55 37 49 53 42Z"/>
    <g fill="white"><circle cx="38" cy="65" r="6"/><circle cx="77" cy="110" r="8"/></g>
    <path d="${['','M55 4 70 22 54 36 65 50','M55 4 70 22 54 36 65 50 40 70 63 80 48 103 78 121 70 137'][cracks]}" stroke="#553878" stroke-width="5" fill="none"/></svg>`;
};

const el = id => document.getElementById(id);
const key = 'furby.welcome';
const startKey = 'furby.startScreen';

export function welcome(connection, playArea, help, lightBlue) {
  const hello = el('firstHello');
  const start = el('startScreen');
  let visited, savedWorld, savedStart;
  try {
    visited = localStorage.getItem(key);
    savedWorld = localStorage.getItem(worldKey) !== null;
    savedStart = localStorage.getItem(startKey);
  } catch { /* Use this visit only. */ }
  // A player can arrive through a direct link and set a preference before
  // ever seeing the welcome screen. Honour it on the next plain launch.
  const hasStart = [...start.options].some(option=>option.value===savedStart);
  if (hasStart) start.value = savedStart;
  start.onchange = () => {
    try { localStorage.setItem(startKey,start.value); } catch { /* This visit only. */ }
  };
  let previouslyPaired = connection.remembered;
  const showWelcome = () => location.hash === '#welcome' ||
    (!location.hash && !visited && !savedWorld && !hasStart && !connection.remembered);
  let showing = showWelcome();

  el('welcomeEgg').innerHTML = egg(1);
  el('welcomeFishing').innerHTML = landmark('fishing');
  el('welcomeHelp').onclick = el('previewHelp').onclick = help;
  el('getStarted').onclick = () => connection.busy ? connection.pause() : help();
  el('revisit').onclick = () => { location.hash = 'welcome'; };
  el('explore').onclick = () => {
    if (connection.busy) connection.pause();
    leave('preview');
    display();
    el('home').querySelector('button').focus({preventScroll:true});
  };
  window.addEventListener('hashchange', () => {
    showing = showWelcome();
    display();
    playArea.route();
    if (showing) el('welcomeTitle').focus({preventScroll:true});
  });

  function leave(choice) {
    if (showing) {
      showing = false;
      if (location.hash === '#welcome') history.replaceState(null,'',location.pathname+location.search);
      display();
      playArea.route();
    }
    if (visited === 'connected' || choice === visited) return;
    visited = choice;
    try { localStorage.setItem(key, choice); } catch { /* Pairing still works. */ }
  }

  function display() {
    document.body.classList.toggle('welcoming', showing);
    el('previewBanner').hidden = showing || connection.busy || connection.state === 'connected';
    el('startChoices').hidden = connection.remembered;
    el('welcomeHome').hidden = !connection.remembered;
    el('welcomeHelp').hidden = connection.remembered;
    el('getStarted').querySelector('span').textContent = connection.busy ? 'Cancel connection' : 'Connect my Furby';
    el('welcomeHelp').disabled = connection.busy;
  }

  el('greet').onclick = () => {
    lightBlue();
    connection.toy.play('hello');
    el('helloPrompt').textContent = connection.toy.readsTouches
      ? 'Now pat the top of your Furby’s head. Watch for a reply here!'
      : 'This connection can’t read touches. You can still play using the buttons.';
    el('greet').hidden = true;
    el('startPlay').focus();
  };
  hello.addEventListener('close', playArea.sync);

  display();
  playArea.route();
  document.body.classList.remove('starting');
  return () => {
    if (connection.state === 'connected') {
      // Only a new pairing completes onboarding. Reconnecting in the
      // background must leave an explicitly opened welcome page in place.
      if (!previouslyPaired) {
        if (visited !== 'connected') playArea.offerFirstHello();
        leave('connected');
      }
    } else if (hello.open) hello.close();
    previouslyPaired = connection.remembered;
    display();
  };
}
