import { colours, waitForCue } from './furby.js';
import { styles, findStyle, hint, matchSecret, styleLabel } from './styles.js';
import { worldKey } from './progress.js';

const el = id=>document.getElementById(id);

export function personalities(connection,island,light,restoreLight,sync) {
  const toy = connection.toy;
  const dialog = el('personalities');
  const panel = el('styleChoices');
  const remote = document.querySelector('#remote [data-style-picker]');
  const preview = el('previewStyle');
  const status = el('styleStatus');
  const active = ()=>findStyle(island.style.id);
  const connected = ()=>connection.state==='connected';
  let candidate, speech, previous, lit = false;

  function stop() {
    speech?.abort();
    speech = previous = undefined;
    if (lit && connected()) restoreLight();
    lit = false;
  }

  // Furby can finish a clip already playing. Keep only the most recent
  // requested follow-up and never send it into another screen or session.
  async function play(style,cue,sample=false,parent) {
    if (!connected() || document.hidden) return;
    speech?.abort();
    const run = speech = new AbortController();
    const cancel = ()=>run.abort();
    parent?.addEventListener('abort',cancel,{once:true});
    try {
      await waitForCue(toy.vocalDelay,run.signal);
      if (run.signal.aborted || !connected() || document.hidden) return;
      if (sample) {
        lit = true;
        toy.colour(style.colour,run.signal);
        status.textContent = 'Playing '+style.name+' on Furby…';
      } else light(Object.keys(colours).indexOf(style.colour),run.signal);
      await toy.personality(style.id,cue,run.signal);
      if (sample && !run.signal.aborted) status.textContent = 'Choose a personality or try another preview.';
    } finally {
      parent?.removeEventListener('abort',cancel);
      if (speech===run) speech = undefined;
    }
  }

  function greet(signal) {
    const style = active();
    if (style===styles[0]) return;
    previous = undefined;
    play(style,'greeting',false,signal);
    return style.greeting[0];
  }

  function touch(parts) {
    const style = active();
    if (style===styles[0]) return;
    const contacts = parts.filter(p=>['head','tummy','side','tail','mouth','antenna'].includes(p));
    const part = contacts[0];
    if (contacts.length!==1 || (part!=='head' && part!=='tummy')) {
      if (contacts.length) stop();
      return;
    }
    const time = performance.now();
    const secret = matchSecret(style,previous,part,time);
    if (secret<0) {
      previous = {part,time,id:style.id};
      play(style,part);
      return style[part][0];
    }
    previous = undefined;
    const key = style.id+'-'+secret;
    if (!island.style.found.includes(key)) {
      island.setStyle(style.id,key);
      refresh();
    }
    play(style,secret);
    return '✨ '+style.secrets[secret][0];
  }

  function refresh() {
    remote.textContent = styleLabel(island.style);
    remote.setAttribute('aria-live','polite');
    if (dialog.open) select(candidate);
  }
  function select(style) {
    candidate = style;
    const {found} = island.style;
    for (const button of panel.children) {
      const choice = findStyle(button.dataset.style);
      button.setAttribute('aria-pressed',String(choice===style));
      button.classList.toggle('chosen',choice===active());
      const count = choice.secrets.filter((_,i)=>found.includes(choice.id+'-'+i)).length;
      button.querySelector('small').textContent = choice===styles[0] ? 'Original reactions' : '✨ '+count+'/2';
    }
    el('styleIcon').textContent = style.icon;
    el('styleGreeting').textContent = style.greeting[0];
    el('styleDescription').textContent = style===styles[0] ? 'Furby’s usual voice and lights.' :
      style.colour+' light · Head pat · '+style.head[0];
    const discoveries = style.secrets.filter((_,i)=>found.includes(style.id+'-'+i)).map(s=>s[0]);
    el('styleHint').textContent = style===styles[0] ? 'Your discoveries stay saved when you switch.' :
      (discoveries.length ? '✨ '+discoveries.join(' · ')+' · ' : '')+hint(style,found);
    el('applyStyle').textContent = (style===active()?'Keep ':'Choose ')+style.name;
    preview.hidden = !connected();
    status.textContent = !connected() ? 'Connect Furby to hear a preview.' :
      'Preview a dream. Try head and tummy taps in Reactions or the village.';
  }

  for (const style of styles) {
    const button = document.createElement('button');
    button.dataset.style = style.id;
    button.innerHTML = '<span aria-hidden="true">'+style.icon+'</span>'+style.name+'<small></small>';
    button.onclick = ()=>select(style);
    panel.append(button);
  }
  document.addEventListener('click',event=>{
    if (!event.target.closest('[data-style-picker]')) return;
    select(active());
    dialog.showModal();
    sync();
    dialog.querySelector('.guide-body').scrollTop = 0;
  });
  preview.onclick = ()=>{
    status.textContent = 'Waiting for Furby…';
    play(candidate,'greeting',true);
  };
  el('applyStyle').onclick = ()=>{
    if (candidate!==active()) {
      island.setStyle(candidate.id);
      refresh();
      el('words').textContent = candidate===styles[0]?'Hi there!':candidate.icon+' '+candidate.name;
    }
    dialog.close();
  };
  el('closeStyles').onclick = ()=>dialog.close();
  dialog.oncancel = stop;
  dialog.onclose = sync;
  window.addEventListener('click',event=>{if(event.target.closest('button')) stop();},true);
  window.addEventListener('hashchange',()=>{stop();dialog.close();refresh();});
  window.addEventListener('storage',event=>{
    if (event.key===worldKey) {stop();refresh();}
  });
  el('backups').addEventListener('close',refresh);
  refresh();
  return {greet,touch,stop,sync(){
    if (!connected() || document.hidden || document.querySelector('dialog[open]:not(#personalities)')) stop();
    if (dialog.open) select(candidate);
  }};
}
