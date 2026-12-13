import { actions, colours } from './furby.js';
import { Connection } from './connection.js';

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
  if (live) {
    words.textContent = 'Ready!';
    if (selected) connection.toy.colour(selected);
  }
}

function help() {
  if (!window.isSecureContext) {
    support.textContent = 'Open the secure HTTPS link for this page to use Bluetooth.';
  } else if (!navigator.bluetooth?.requestDevice) {
    support.textContent = 'This browser needs Web Bluetooth. You can preview the buttons while you set it up.';
  } else if (!navigator.bluetooth.getDevices) {
    support.textContent = 'This browser may ask you to select Furby again after you close the page.';
  } else {
    support.textContent = 'After the first connection, we’ll look for the same Furby automatically whenever you open this page. Disconnect pauses this until you tap Reconnect.';
  }
  dialog.showModal();
}

el('connect').onclick = () => {
  if (connection.busy || connection.state === 'connected') connection.pause();
  else if (!navigator.bluetooth?.requestDevice) help();
  else connection.pair();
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
