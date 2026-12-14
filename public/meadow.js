import { careFor, friends } from './progress.js';
import { enableSound, previewChime } from './sound.js';

const paths={
  heart:'<path fill="#ff5587" d="M12 21 3.7 12.4C-2 5.9 6.3 0 12 6.2 17.7 0 26 5.9 20.3 12.4Z"/>',
  apple:'<path fill="#fb4055" d="M12 7C3 2-2 14 7 21c2 1 4-.5 5-.5s3 1.5 5 .5C26 14 21 2 12 7Z"/><path fill="#89d73c" d="M12 6Q12 0 19 1Q19 6 12 6"/><path d="m12 7-2-4M6 13l1-2"/>',
  bounce:'<path fill="#ffe4a1" d="M8 11q-6 12 4 11 10 1 4-11"/><path fill="#ff544d" d="M2 11C2-1 22-1 22 11c0 4-20 4-20 0Z"/><circle cx="8" cy="8" r="1.6" fill="white"/><circle cx="15" cy="6" r="1.9" fill="white"/>',
  find:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="white"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  star:'<path fill="#ffd32d" stroke="#ee902a" d="m12 1 3.6 6.4 7.1 1.5-5 5.5.9 7.1-6.6-3-6.6 3 .9-7.1-5-5.5 7.1-1.5Z"/>',
  left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
  call:'<path d="M2 13V9l14-6v16Zm3 2q0 6 6 6l-2-5m11-8q4 3 0 6"/>'
};
const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24">${paths[id]}</svg>`;
const control=(id,label)=>`<button data-meadow="${id}" aria-label="${label}" title="${label}">${icon(id)}</button>`;

export function meadow(island,state,connection,store) {
  const pet=state.pets[state.active];
  island.innerHTML=`<section id="meadow" aria-label="3D Meadow">
    <canvas aria-label="Swipe to explore. Tap the path to walk or fling your friend." tabindex="0"></canvas>
    <div class="meadowBar">
      <button data-page="world">${icon('left')} Village</button>
      <div class="meadowRoute">${control('left','Previous place')}<strong></strong>${control('right','Next place')}</div>
      <output>${icon('star')}<b>${state.stars}</b></output>
    </div>
    <div class="meadowActions">
      <div>${control('find','Find friend')}${control('call','Call friend here')}</div>
      <div>${control('apple','Pick an apple')}${control('bounce','Bounce on a mushroom')}${control('heart','Give a hug')}</div>
    </div>
    <p role="status">Growing the meadow…</p>
    <div class="meadowHelp" hidden>
      <h2>3D Meadow</h2>
      <p>Swipe to explore. Tap the ground to walk or pick up your friend and flick them sideways.</p>
      <p>Tap the apple tree for a snack, a mushroom for a bounce or the pond for a splash.</p>
      <p>Use the target to find your friend or the horn to call them over.</p>
      <button data-meadow="close">Let’s play!</button>
    </div>
    <button data-meadow="help" aria-label="How to play in the meadow">?</button>
  </section>`;
  const root=island.firstElementChild;
  const canvas=root.querySelector('canvas');
  const hint=root.querySelector('[role=status]');
  const panel=root.querySelector('.meadowHelp');
  const controls=root.querySelector('.meadowActions');
  const events=new AbortController();
  const {signal}=events;
  let scene,toast,paused=false;
  document.body.classList.add('inMeadow');
  function enablePreview() {
    if (connection.state==='preview') enableSound();
  }
  root.addEventListener('pointerdown',enablePreview,{signal,once:true});
  function say(text,delay=2100) {
    clearTimeout(toast);
    hint.textContent=text;
    toast=setTimeout(()=>hint.textContent='',delay);
  }
  function report(kind) {
    if (kind==='ripple'||kind==='land') return;
    const action={apple:'food',hug:'joy',splash:'clean'}[kind];
    const earned=action?careFor(state,action,kind==='apple'?'apple':undefined):0;
    if (action) store();
    root.querySelector('output b').textContent=state.stars;
    const message={apple:'Yum!',bounce:'Wheee!',splash:'Splish splash!',hug:'Big hugs!'}[kind];
    say(message+(earned?' +'+earned+' ★':''));
    previewChime(connection,kind==='apple'?'feed':'collect');
    connection.toy.respond({apple:'mouth',hug:'head',bounce:'giggle',splash:'spray'}[kind],signal);
  }
  function locationChanged(title,index,length) {
    root.querySelector('strong').textContent=title;
    root.querySelector('[data-meadow=left]').disabled=index===0;
    root.querySelector('[data-meadow=right]').disabled=index===length-1;
  }
  function help(show) {
    panel.hidden=!show;
    scene?.pause(paused || show);
    if (show) panel.querySelector('button').focus();
    else canvas.focus({preventScroll:true});
  }
  function action(id) {
    if (id==='help'||id==='close') return help(panel.hidden);
    if (!panel.hidden || !scene || paused) return;
    hint.textContent='';
    scene.action(id==='heart'?'hug':id);
  }
  function unavailable() {
    if (signal.aborted) return;
    clearTimeout(toast);
    scene?.stop();
    scene=null;
    delete root.dataset.ready;
    controls.hidden=true;
    panel.hidden=true;
    root.querySelector('.meadowRoute').hidden=true;
    root.querySelector('[data-meadow=help]').hidden=true;
    hint.textContent='3D Meadow needs WebGL 2. Return to Village to keep playing.';
  }
  root.onclick=e=>{
    const id=e.target.closest('[data-meadow]')?.dataset.meadow;
    if(id) action(id);
  };
  window.addEventListener('keydown',e=>{
    if (paused || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key==='Escape' && !panel.hidden) return help(false);
    const id={ArrowLeft:'left',ArrowRight:'right',a:'apple',b:'bounce',p:'pond',f:'find',c:'call',h:'heart',t:'toss'}[e.key];
    if (id && !e.repeat) {e.preventDefault();enablePreview();action(id);}
  },{signal});
  canvas.addEventListener('webglcontextlost',unavailable,{signal,once:true});
  canvas.addEventListener('pointerdown',()=>{if (scene) hint.textContent='';},{signal});
  import('./meadow.min.js').then(({start})=>{
    if (signal.aborted) return;
    scene=start(canvas,friends[pet.kind].slice(4),report,locationChanged);
    if (!scene) return unavailable();
    root.dataset.ready='true';
    scene.pause(paused || !panel.hidden);
    say('Swipe to explore • Flick '+pet.name+' to fly',4600);
  }).catch(error=>{console.error(error);unavailable();});
  return {
    touch(parts) {
      if (parts.includes('mouth')) action('apple');
      else if (parts.includes('head')||parts.includes('tummy')) action('heart');
      else if (parts.includes('antenna')) action('bounce');
      else if (parts.includes('lift')) action('toss');
    },
    pause(value) {paused=value;scene?.pause(value || !panel.hidden);},
    stop(){
      clearTimeout(toast);
      document.body.classList.remove('inMeadow');
      events.abort();
      scene?.stop();
    }
  };
}
