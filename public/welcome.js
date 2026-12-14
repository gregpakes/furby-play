import { egg } from './care.js';
import { worldKey } from './progress.js';
import { landmark } from './landmarks.js';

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
  const previouslyPaired = connection.remembered;
  const firstVisit = !location.hash && !visited && !savedWorld && !hasStart;
  let showing = !connection.remembered && (firstVisit || location.hash === '#welcome');

  el('welcomeEgg').innerHTML = egg(1);
  el('welcomeFishing').innerHTML = landmark('fishing');
  el('welcomeHelp').onclick = el('previewHelp').onclick = help;
  el('getStarted').onclick = () => connection.busy ? connection.pause() : help();
  el('revisit').onclick = () => {
    showing = true;
    display();
    playArea.navigate('welcome');
    el('getStarted').focus();
  };
  el('explore').onclick = () => {
    if (connection.busy) connection.pause();
    leave('preview');
    display();
    el('home').querySelector('button').focus({preventScroll:true});
  };
  window.addEventListener('hashchange', () => {
    showing = location.hash === '#welcome' && !connection.remembered;
    display();
    playArea.route();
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
    el('revisit').hidden = connection.remembered || connection.busy;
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
      if (!previouslyPaired && visited !== 'connected') playArea.offerFirstHello();
      leave('connected');
    } else if (hello.open) hello.close();
    display();
  };
}
