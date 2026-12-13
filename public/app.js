import { actions, colours } from './furby.js';
import { Connection, bluetoothAPI } from './connection.js';

const el = id => document.getElementById(id);
const dialog = document.querySelector('dialog');
const connection = new Connection(render);
const words = el('words');
const support = el('support');
const icons = ['👋', '🪶', '🎶', '🍪', '🐱', '🫧'];
const tones = ['#ff5598', '#ff5157', '#ff9337', '#ffcf27', '#55d667', '#14cfcb', '#368aff', '#9a5aff'];
const names = Object.keys(actions);
let selected;

function render(state, remembered) {
  const live = state === 'connected';
  const waiting = connection.busy;
  el('status').classList.toggle('live', live);
  el('status').textContent = live ? 'Connected' : waiting ?
    (remembered ? 'Reconnecting…' : 'Connecting…') : 'Preview';
  el('connect').querySelector('span').textContent = live ? 'Disconnect' : waiting ? 'Cancel' :
    remembered && state !== 'permission' ? 'Reconnect' : 'Connect Furby';
  el('forget').hidden = !remembered;
  const note = {
    retrying: 'Wake Furby and keep it close. We’ll keep trying.',
    permission: 'This browser needs permission again. Tap Connect Furby to choose your toy.',
    failed: 'We couldn’t connect. Wake Furby, close any other apps using it and try again.',
    cancelled: 'No Furby selected. You can still try the buttons here.'
  }[state];
  el('notice').hidden = !note;
  el('notice').textContent = note || '';
  if (dialog.open) updateHelp();
  if (live) {
    words.textContent = 'Ready!';
    if (selected) connection.toy.colour(selected);
  }
}

function updateHelp() {
  const api = bluetoothAPI();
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
  el('retry').hidden = !showSetup && (!ready || connection.busy || connection.state === 'connected');
  el('retry').textContent = ready ? 'Connect Furby' : 'Reload page';

  if (!window.isSecureContext) {
    support.textContent = 'Open https://furby-play.com in Safari to use Bluetooth.';
  } else if (ready) {
    support.textContent = connection.state === 'connected' ? 'Furby is connected.' :
      api === navigator.beacio ? 'beacio is ready to connect.' : 'Web Bluetooth is available.';
    el('remember').textContent = api.getDevices
      ? 'Use the same tab or Safari profile to reconnect automatically. Disconnect pauses this until you tap Reconnect.'
      : 'This browser may ask you to choose Furby again when you reopen the page.';
  } else if (standalone) {
    support.textContent = 'This Home Screen web app can’t use the Safari extension.';
  } else {
    support.textContent = detected
      ? 'beacio is detected, but Bluetooth access isn’t ready. Check its permission for this site.'
      : 'Web Bluetooth is unavailable in this tab. If beacio is already installed, check its Safari permissions.';
  }
}

function help() {
  updateHelp();
  dialog.showModal();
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
el('retry').onclick = () => {
  if (!bluetoothAPI()) return location.reload();
  dialog.close();
  if (!connection.busy && connection.state !== 'connected') connection.pair();
};
el('help').onclick = help;
el('close').onclick = () => dialog.close();
el('forget').onclick = () => {
  connection.forget();
  dialog.close();
  words.textContent = 'Hi there!';
};

Object.keys(colours).forEach((name, i) => {
  const button = document.createElement('button');
  button.className = 'swatch';
  button.setAttribute('aria-label', name);
  button.setAttribute('aria-pressed', 'false');
  button.style.setProperty('--tone', tones[i]);
  button.onclick = () => {
    selected = name;
    document.documentElement.style.setProperty('--led', tones[i]);
    for (const other of el('palette').children) other.setAttribute('aria-pressed', String(other === button));
    words.textContent = name + '!';
    connection.toy.colour(name);
  };
  el('palette').append(button);
});

let highlight;
function play(name) {
  words.textContent = actions[name].words;
  connection.toy.play(name);
  clearTimeout(highlight);
  document.querySelector('.picked')?.classList.remove('picked');
  el(name).classList.add('picked');
  highlight = setTimeout(() => el(name).classList.remove('picked'), 650);
}
names.forEach((name, i) => {
  const button = document.createElement('button');
  button.className = 'action';
  button.id = name;
  const icon = document.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = icons[i];
  button.append(icon, actions[name].label);
  button.onclick = () => play(name);
  el('actions').append(button);
});
el('shuffle').onclick = () => play(names[Math.floor(Math.random() * names.length)]);
render('preview', connection.remembered);
connection.resume();
