import { petArt } from './art.js';
import { vocalInterval } from './furby.js';
import { enableSound, music, pianoSound } from './sound.js';

// One phrase per turn. Furby leads on the first pitch and the tablet fills
// the shorter notes. Indices are the same eight keys as the free piano.
const songs = [
  {title:'Twinkle Twinkle',icon:'⭐',pair:[0,4],
    score:[[0],[0],[4],[4],[5],[5],[4],'danceMove',[3],[3],[2],[2],[1],[1],[0],'danceMove']},
  {title:'Hot Cross Buns',icon:'🥐',pair:[3,1],
    score:[[2],[1],[0],'beatbox',[2],[1],[0],[0,0,0,0],[1,1,1,1],[2],[1],[0]]},
  {title:'Rainbow Hop',icon:'🌈',pair:[2,5],
    score:[[0,2,4,2],[4,5,4,2],[7,7],[7],'beatbox',[5,4,2,0],[2,4,5,6],[7],'danceMove']}
];
const breaks = {danceMove:'Dance!', beatbox:'Beatbox!'};
const soundKey = 'furby.songMusic';
const el = id=>document.getElementById(id);

function wait(ms,signal) {
  return new Promise(resolve=>{
    const timer = setTimeout(done,ms);
    function done() {
      clearTimeout(timer);
      signal.removeEventListener('abort',done);
      resolve();
    }
    signal.addEventListener('abort',done,{once:true});
  });
}

export function songPlayer(connection,light,notes,tones,enqueue,stopMusic) {
  const toy = connection.toy;
  const stage = el('songs').querySelector('.stage');
  const list = el('songList');
  const cue = el('songCue');
  const hint = el('songHint');
  const beats = el('songBeats');
  const button = el('perform');
  const accompany = el('accompany');
  const keys = el('keys');
  let selected, run, backing, keySound;
  try { accompany.checked = localStorage.getItem(soundKey)!=='off'; } catch { /* Keep the default. */ }

  function silence() {
    backing?.();
    keySound?.();
    backing = keySound = undefined;
  }
  accompany.onchange = ()=>{
    try { localStorage.setItem(soundKey,accompany.checked?'on':'off'); } catch { /* Session only. */ }
    if (accompany.checked) enableSound();
    else silence();
  };

  function sync() {
    el('songNote').textContent = connection.state==='connected'
      ? 'Furby may sing “Do” at every pitch.'
      : 'Preview · Connect Furby to hear the toy sing.';
  }

  function finish(complete) {
    silence();
    keys.querySelector('.pressed')?.classList.remove('pressed');
    stage.removeAttribute('data-beat');
    stage.classList.remove('joined');
    beats.querySelector('.now')?.classList.remove('now');
    if (complete) {
      cue.textContent = 'Bravo!';
      hint.textContent = run.hits ? 'You joined in on '+run.hits+' of '+selected.score.length+' beats!' : 'Ready for an encore?';
    } else {
      cue.textContent = selected.title;
      hint.textContent = 'Press Play, then tap the lit key.';
      for (const dot of beats.children) dot.className='';
    }
    button.textContent = complete?'Play again':'Play song';
    button.classList.remove('stopping');
    run = null;
  }

  function select(song) {
    if (song===selected) return;
    if (selected) stopMusic();
    selected = song;
    [...list.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(songs[i]===song)));
    stage.querySelectorAll('.performer').forEach((actor,i)=>actor.innerHTML=petArt(song.pair[i]));
    beats.replaceChildren(...song.score.map(step=>{
      const dot = document.createElement('span');
      dot.style.setProperty('--tone',Array.isArray(step)?tones[step[0]]:'#ffdf79');
      return dot;
    }));
    finish(false);
  }

  function showBeat(i,step) {
    const note = Array.isArray(step) ? step[0] : null;
    run.beat = {note,joined:false};
    stage.classList.remove('joined');
    stage.dataset.beat = note===null?step:i%2?'right':'left';
    keys.querySelector('.pressed')?.classList.remove('pressed');
    if (note!==null) keys.children[note].classList.add('pressed');
    if (i) beats.children[i-1].classList.remove('now');
    beats.children[i].classList.add('now','played');
    cue.textContent = note===null?breaks[step]:notes[note]+(note===7?'↑':'');
    const tap = note===null?'Tap any key':'Tap the lit key';
    hint.textContent = tap+(toy.readsTouches?' or wiggle the antenna!':'!');
    silence();
    if (accompany.checked) {
      const phrase = note===null ? (run.connected ? [] : [0,4,0,4]) : step;
      if (phrase.length) backing = music(phrase,vocalInterval/1000/phrase.length);
    }
  }

  async function perform(signal) {
    run = {connected:connection.state==='connected',hits:0};
    button.textContent = 'Stop';
    button.classList.add('stopping');
    cue.textContent = 'Ready…';
    hint.textContent = 'Listen for the first note.';
    if (run.connected && toy.vocalDelay) await wait(toy.vocalDelay,signal);
    for (const [i,step] of selected.score.entries()) {
      if (signal.aborted) return;
      const start = ()=>showBeat(i,step);
      const note = Array.isArray(step);
      light(note?step[0]:step==='danceMove'?7:5,signal);
      if (!run.connected) {
        start();
        await wait(vocalInterval,signal);
      } else if (note) await toy.note(step[0],signal,start);
      else await toy.musicBreak(step,signal,start);
    }
    if (!signal.aborted) finish(true);
  }

  function join(index) {
    const beat = run?.beat;
    if (index!==undefined && accompany.checked) {
      keySound?.();
      keySound = pianoSound([index]);
    }
    if (!beat || beat.joined || (index!==undefined && beat.note!==null && index!==beat.note)) return;
    beat.joined = true;
    run.hits++;
    stage.classList.add('joined');
    beats.querySelector('.now').classList.add('hit');
    hint.textContent = 'Great timing!';
  }

  for (const song of songs) {
    const choice = document.createElement('button');
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden','true');
    icon.textContent = song.icon;
    choice.append(icon,song.title);
    choice.onclick = ()=>select(song);
    list.append(choice);
  }
  select(songs[0]);
  button.onclick = ()=>{
    if (run) return stopMusic();
    if (accompany.checked) enableSound();
    finish(false);
    enqueue(perform);
  };
  return {join,sync,stop(){if(run) finish(false); else silence();},
    get playing(){return !!run;},get connected(){return run?.connected;}};
}
