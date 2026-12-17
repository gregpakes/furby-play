import { theatre } from './theatre.js';
import { activities } from './activities.js';
import { colours } from './furby.js';
import { Connection, bluetoothAPI } from './connection.js';
import { diagnostics } from './diagnostics.js';
import { welcome } from './welcome.js';
import { worldMenu } from './world-menu.js';
import { updates, revision } from './whats-new.js';
import { setupCounting } from './usage.js';

const el = id => document.getElementById(id);
const dialog = el('connectGuide');
const report = diagnostics(dialog, ()=>connection.toy.linkSummary);
const connection = new Connection(render, report);
const words = el('words');
const support = el('support');
const tones = ['#ff5598', '#ff5157', '#ff9337', '#ffcf27', '#55d667', '#14cfcb', '#368aff', '#9a5aff'];
const palette = Object.keys(colours);
let selected;
const deviceInfo = document.createElement('button');
deviceInfo.textContent = 'Connected';
deviceInfo.setAttribute('aria-haspopup','dialog');
deviceInfo.onclick = help;

function render(state, remembered) {
  const live = state === 'connected';
  const waiting = connection.busy;
  const reconnecting = connection.reconnecting;
  const canReconnect = remembered && state !== 'permission';
  const canChoose = canReconnect && (!waiting || reconnecting);
  el('status').classList.toggle('live', live);
  el('connect').classList.toggle('live', live);
  el('status').classList.toggle('busy', waiting);
  el('status').replaceChildren(live ? deviceInfo : waiting ?
    (reconnecting ? 'Reconnecting…' : 'Connecting…') : 'Preview');
  el('help').textContent = live ? 'Connection & conversations' : 'How to connect';
  if (live && dialog.open && !el('diagnostics').open) dialog.close();
  el('connect').querySelector('span').textContent = live ? 'Disconnect' : waiting ? 'Cancel' :
    canReconnect ? 'Reconnect' : 'Connect Furby';
  el('chooseAnother').hidden = live || !canChoose;
  el('changeToy').hidden = !canChoose;
  el('forget').hidden = !remembered;
  const note = reconnecting ? 'Wake the Furby you last used.' : {
    permission: 'This browser needs permission again. Tap Connect Furby to choose your toy.',
    blocked: 'Bluetooth access was blocked. Open How to connect to check your permissions.',
    failed: 'We couldn’t connect. Wake Furby and close other apps using it. Tap How to connect for help.',
    cancelled: remembered ? 'No Furby selected. Tap Reconnect to use your previous Furby.' :
      'No Furby selected. You can still try the buttons here.'
  }[state];
  el('notice').hidden = !note;
  el('notice').textContent = note || '';
  if (dialog.open) updateHelp();
  syncWelcome();
  playArea.sync();
  syncTheatre();
  if (live) {
    words.textContent = 'Ready!';
    if (selected) connection.toy.colour(selected);
  }
}

function updateHelp() {
  const api = bluetoothAPI();
  const live = connection.state === 'connected';
  const reconnect = connection.remembered && connection.state !== 'permission';
  const standalone = navigator.standalone === true ||
    (navigator.maxTouchPoints > 1 && matchMedia('(display-mode: standalone)').matches);
  const { beacioInstalled, beacioExtension } = document.documentElement.dataset;
  const detected = !!navigator.beacio || beacioInstalled === 'true' || beacioExtension === 'true';
  const ready = window.isSecureContext && !!api;
  const showSetup = window.isSecureContext && !api && !standalone;
  el('setup').hidden = !showSetup;
  el('store').hidden = detected;
  el('shortcut').hidden = !window.isSecureContext || !!api || !standalone;
  el('pairing').hidden = !ready;
  el('homeHelp').hidden = !el('shortcut').hidden;
  el('firstPair').hidden = live || connection.busy;
  el('liveHelp').hidden = !live;
  el('retry').hidden = !showSetup && (!ready || connection.busy || live);
  el('pairLabel').textContent = reconnect ? 'Reconnect' : 'Connect Furby';
  el('retry').textContent = ready ? el('pairLabel').textContent : 'Reload page';
  el('title').textContent = live ? 'Playing with Furby' : showSetup ? 'Set up Safari on iPad' :
    !el('shortcut').hidden ? 'Open in Safari' : 'Connect your Furby';
  support.classList.toggle('available', ready && connection.state !== 'blocked');

  if (!window.isSecureContext) {
    support.textContent = 'Open https://furby-play.com in Safari to use Bluetooth.';
  } else if (ready) {
    support.textContent = live ? 'Furby is connected.' :
      connection.state === 'blocked' ? 'Bluetooth permission was denied. Check the settings below.' :
      connection.busy ? 'Waiting for Furby. Keep the toy awake and nearby.' :
      api === navigator.beacio ? 'beacio is ready to connect.' : 'Web Bluetooth is available.';
    el('remember').textContent = api.getDevices
      ? 'Wake Furby and use the same Safari profile to reconnect automatically. If you tapped Disconnect, tap Reconnect.'
      : 'This browser may ask you to choose Furby again when you reopen the page.';
  } else if (standalone) {
    support.textContent = 'This Home Screen web app can’t use beacio. Open the site in Safari to connect.';
  } else {
    support.textContent = detected
      ? 'beacio is detected, but Bluetooth access isn’t ready. Check its permission for this site.'
      : 'Web Bluetooth is unavailable in this tab. Already have beacio? Check steps 2 and 3.';
  }
}

function help() {
  updateHelp();
  el('trouble').open = ['blocked', 'failed', 'retrying'].includes(connection.state);
  el('homeHelp').open = false;
  el('lastTouch').textContent = '';
  dialog.showModal();
  playArea.sync();
  dialog.querySelector('.guide-body').scrollTop = 0;
}

// Extension permission can change while the setup screen is open. Never
// open a device picker from these events. It needs a deliberate user tap.
function refreshAccess() {
  if (dialog.open) updateHelp();
  if (bluetoothAPI()?.getDevices && connection.state === 'permission') connection.resume();
}
window.addEventListener('beacio:extension:ready', refreshAccess);
window.addEventListener('focus', refreshAccess);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && dialog.open) updateHelp();
});

el('connect').onclick = () => {
  if (connection.busy || connection.state === 'connected') connection.pause();
  else if (!bluetoothAPI()) help();
  else connection.pair();
};
el('chooseAnother').onclick = el('changeToy').querySelector('button').onclick = () => {
  if (!bluetoothAPI()) return help();
  dialog.close();
  connection.choose();
};
el('retry').onclick = () => {
  if (!bluetoothAPI()) return location.reload();
  dialog.close();
  if (!connection.busy && connection.state !== 'connected') connection.pair();
};
el('help').onclick = help;
el('testLight').onclick = () => {
  if (connection.state !== 'connected') return;
  dialog.close();
  playArea.navigate('remote');
  el('palette').querySelector('[aria-label="Blue"]').click();
};
el('close').onclick = () => dialog.close();
el('forget').onclick = () => {
  connection.forget();
  dialog.close();
  words.textContent = 'Hi there!';
};

function light(index, signal) {
  selected = palette[index];
  document.documentElement.style.setProperty('--led', tones[index]);
  for (const button of el('palette').children) {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-label') === selected));
  }
  connection.toy.colour(selected, signal);
}

palette.forEach((name, i) => {
  const button = document.createElement('button');
  button.className = 'swatch';
  button.setAttribute('aria-label', name);
  button.setAttribute('aria-pressed', 'false');
  button.style.setProperty('--tone', tones[i]);
  button.onclick = () => {
    playArea.stopMusic();
    light(i);
    words.textContent = name + '!';
  };
  el('palette').append(button);
});

const playArea = activities(connection, light, tones, ()=>connection.toy.colour(selected || palette[0]));
const syncWelcome = welcome(connection, playArea, help, () => light(palette.indexOf('Blue')));
const syncTheatre = theatre(connection,playArea.sync);
const settings = el('settings');
setupCounting(el('shareCounts'));
el('settingsButton').onclick = () => {
  settings.showModal();
  playArea.sync();
};
settings.addEventListener('click', event => {
  if (event.target.closest('button')) settings.close();
}, true);
settings.addEventListener('close', playArea.sync);
const whatsNew = el('whatsNew');
const notes = whatsNew.querySelector('.guide-body');
notes.innerHTML = updates;
// Keep the previous read marker until the first new entry lands.
const latest = notes.querySelector('h4')?.textContent;
const edition = revision || (latest && notes.querySelector('time').dateTime + '/' + latest);
const newsKey = 'furby.whatsNew.seen';
const newsButton = el('whatsNewButton');
let seen;
try { seen = localStorage.getItem(newsKey); } catch { /* This visit only. */ }
newsButton.toggleAttribute('data-unread', !!edition && edition !== seen);
for (const button of document.querySelectorAll('[aria-controls="whatsNew"]')) {
  button.onclick = () => {
    whatsNew.showModal();
    notes.scrollTop = 0;
    if (newsButton.hasAttribute('data-unread')) {
      newsButton.removeAttribute('data-unread');
      try { localStorage.setItem(newsKey, edition); } catch { /* This visit only. */ }
    }
    playArea.sync();
  };
}
whatsNew.addEventListener('close', () => {
  playArea.sync();
  // The trail shortcut disappears once read, so return focus to the scene.
  newsButton.closest('#meadow')?.querySelector('canvas').focus({preventScroll:true});
});
worldMenu(playArea);
dialog.addEventListener('close', playArea.sync);
document.addEventListener('visibilitychange', playArea.sync);
window.addEventListener('pagehide', playArea.pause);
window.addEventListener('pageshow', playArea.sync);
render('preview', connection.remembered);
connection.resume();
