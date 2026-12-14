import { careFor, gardenFriends } from './progress.js';
import { meadowAppearance } from './art.js';
import { enableSound, previewChime } from './sound.js';

const paths={
  movies:'<path d="M2 6h20v14H2z" fill="#38d7ee"/><path d="m10 10 5 3-5 3z" fill="white"/><path d="m9 6-3-4m9 4 3-4"/>',
  restore:'<path d="M5 6h14M5 12h14M5 18h14"/>',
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

export function meadow(island,state,connection,store,showMovies) {
  const slots=gardenFriends(state).filter(i=>i!==state.active);
  const cast=[state.active,...slots].map(slot=>{
    const {name,kind}=state.pets[slot];
    return {name,slot,...meadowAppearance(kind)};
  });
  // Day visitors keep a new meadow lively without adding pets to the save.
  if (cast.length<2) cast.push({name:'Poppy',coat:'#ff95bd',accent:'#cb3879',style:1});
  if (cast.length<3) cast.push({name:'Splash',coat:'#79dfff',accent:'#2971ce',style:2});
  island.innerHTML=`<section id="meadow" aria-label="3D Meadow">
    <canvas aria-label="Swipe to explore. Tap the path to walk or fling your friend." tabindex="0"></canvas>
    <div class="meadowBar">
      <button data-page="world">${icon('left')} Village</button>
      <div class="meadowRoute">${control('left','Previous place')}<strong></strong>${control('right','Next place')}</div>
      <output>${icon('star')}<b>${state.stars}</b></output>
    </div>
    <button class="meadowPick" data-meadow="next"><span></span>${icon('right')}</button>
    <div class="meadowActions">
      <div>${control('find','Find friend')}${control('call','Call everyone here')}</div>
      <div>${control('apple','Pick an apple')}${control('bounce','Bounce on a mushroom')}${control('heart','Give a hug')}</div>
    </div>
    <p role="status">Growing the meadow…</p>
    <div class="meadowHelp" hidden>
      <h2>3D Meadow</h2>
      <fieldset><legend>Camera distance</legend>
        <button data-view="close">Close</button>
        <button data-view="wide">Wide</button>
        <button data-view="far">Far</button>
      </fieldset>
      <p>Swipe to explore. Tap the path to walk. Hug a friend with a tap or flick them into the air.</p>
      <p>Tap the TV for Movie Theatre, the apple tree for a snack or a mushroom for a bounce. Try the windmill sails and the rainbow star too!</p>
      <p>Tap the name to switch friends, the target to find them or the horn to call everyone. Guests don’t earn stars.</p>
      <div class="meadowOptions">
        <button data-meadow="hide">Hide buttons</button>
        <button data-meadow="close">Let’s play!</button>
      </div>
    </div>
    ${control('movies','Movie Theatre')}
    <button data-meadow="exitMovies">${icon('left')} Meadow</button>
    ${control('restore','Show buttons')}
    <button data-meadow="help" aria-label="How to play in the meadow">?</button>
  </section>`;
  const root=island.firstElementChild;
  const canvas=root.querySelector('canvas');
  const hint=root.querySelector('[role=status]');
  const panel=root.querySelector('.meadowHelp');
  const controls=root.querySelector('.meadowActions');
  const events=new AbortController();
  const {signal}=events;
  let scene,toast,paused=false,watching=false;
  const cinema=document.getElementById('cinema');
  const playing=new MutationObserver(()=>scene?.playing(cinema.classList.contains('dancing')));
  const bill=cinema.querySelector('.bill');
  let swipe,dragged=false;
  bill.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    dragged=false;
    if(!watching || e.target.closest('select'))return;
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
  },{signal});
  bill.addEventListener('pointermove',e=>{
    if(swipe?.id!==e.pointerId || dragged)return;
    if(Math.abs(e.clientX-swipe.x)>10){
      dragged=true;
      bill.setPointerCapture(e.pointerId);
    }
  },{signal});
  bill.addEventListener('pointercancel',()=>{swipe=null;},{signal});
  bill.addEventListener('pointerup',e=>{
    if(swipe?.id!==e.pointerId)return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
    swipe=null;
    if(Math.abs(dx)<Math.max(32,bill.clientWidth*.105,Math.abs(dy)*1.4))return;
    dragged=true;
    bill.querySelector(dx<0?'.nextFilm':'.prevFilm').click();
  },{signal});
  // A browser can send a final click to the same poster after pointerup,
  // including when a swipe was against the first or last page.
  bill.addEventListener('click',e=>{
    if(watching && dragged && e.detail){
      e.preventDefault();
      e.stopPropagation();
    }
  },{capture:true,signal});
  function movies(value) {
    if (!scene || watching===value || (value && (paused || !panel.hidden))) return;
    watching=value;
    swipe=null;
    dragged=false;
    document.body.classList.toggle('meadowMovies',value);
    scene.movies(value);
    hint.textContent='';
    showMovies(value);
    if (value) {
      playing.observe(cinema,{attributes:true,attributeFilter:['class']});
      root.querySelector('[data-meadow=exitMovies]').focus({preventScroll:true});
    } else {
      playing.disconnect();
      scene.playing(false);
      canvas.focus({preventScroll:true});
    }
  }
  const views=panel.querySelectorAll('[data-view]');
  const viewKey='furby.meadow.view';
  let view='wide';
  try {
    const saved=localStorage.getItem(viewKey);
    if ([...views].some(button=>button.dataset.view===saved)) view=saved;
  } catch { /* Preferences can stay in memory. */ }
  function showView() {
    for (const button of views) button.setAttribute('aria-pressed',String(button.dataset.view===view));
  }
  showView();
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
  const picker=root.querySelector('.meadowPick');
  function selectionChanged(i) {
    const {slot,name}=cast[i];
    const label=name+(slot===undefined?' · Guest':'');
    picker.querySelector('span').textContent=label;
    picker.setAttribute('aria-label',label+' · Switch friend');
    if (slot!==undefined && slot!==state.active) {
      state.active=slot;
      store();
    }
  }
  selectionChanged(0);
  function report(kind,index) {
    if (kind==='ripple'||kind==='land') return;
    const action={apple:'food',hug:'joy',splash:'clean'}[kind];
    const {slot}=cast[index];
    let earned=0;
    if (action && slot!==undefined) {
      earned=careFor(state,action,kind==='apple'?'apple':undefined,slot);
      store();
    }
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
    if (show) panel.querySelector('[aria-pressed=true]').focus();
    else canvas.focus({preventScroll:true});
  }
  function action(id) {
    if (watching) return id==='exitMovies' && movies(false);
    if (id==='movies') return movies(true);
    if (id==='restore' || id==='hide') {
      root.classList.toggle('meadowClear',id==='hide');
      if (id==='hide') {hint.textContent='';help(false);}
      else canvas.focus({preventScroll:true});
      return;
    }
    if (id==='help'||id==='close') return help(panel.hidden);
    if (!panel.hidden || !scene || paused) return;
    hint.textContent='';
    scene.action(id==='heart'?'hug':id);
  }
  function unavailable() {
    if (signal.aborted) return;
    clearTimeout(toast);
    if (watching) movies(false);
    scene?.stop();
    scene=null;
    delete root.dataset.ready;
    root.classList.remove('meadowClear');
    controls.hidden=true;
    picker.hidden=true;
    panel.hidden=true;
    root.querySelector('.meadowRoute').hidden=true;
    root.querySelector('[data-meadow=help]').hidden=true;
    root.querySelector('[data-meadow=movies]').hidden=true;
    hint.textContent='3D Meadow needs WebGL 2. Return to Village to keep playing.';
  }
  root.onclick=e=>{
    const next=e.target.closest('[data-view]')?.dataset.view;
    if (next) {
      view=next;
      showView();
      try { localStorage.setItem(viewKey,view); } catch { /* Storage may be blocked. */ }
      scene?.setView(view);
      help(false);
      return;
    }
    const id=e.target.closest('[data-meadow]')?.dataset.meadow;
    if(id) action(id);
  };
  window.addEventListener('keydown',e=>{
    if (paused || e.metaKey || e.ctrlKey || e.altKey) return;
    if (watching) {
      if (e.key==='Escape' && cinema.querySelector('[data-close]').hidden) movies(false);
      return;
    }
    if (e.key==='Escape' && root.classList.contains('meadowClear')) return action('restore');
    if (e.key==='Escape' && !panel.hidden) return help(false);
    const id={ArrowLeft:'left',ArrowRight:'right',a:'apple',b:'bounce',p:'pond',f:'find',c:'call',h:'heart',t:'toss',n:'next'}[e.key];
    if (id && !e.repeat) {e.preventDefault();enablePreview();action(id);}
  },{signal,capture:true});
  canvas.addEventListener('webglcontextlost',unavailable,{signal,once:true});
  canvas.addEventListener('pointerdown',()=>{if (scene) hint.textContent='';},{signal});
  import('./meadow.min.js').then(({start})=>{
    if (signal.aborted) return;
    scene=start(canvas,cast,report,locationChanged,selectionChanged,view,()=>movies(true),frame=>{
      cinema.style.setProperty('--movie-width',frame.width+'px');
      cinema.style.setProperty('--movie-centre',frame.centre*100+'%');
    });
    if (!scene) return unavailable();
    root.dataset.ready='true';
    scene.pause(paused || !panel.hidden);
    say('Swipe to explore • Flick a friend to fly',4000);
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
      playing.disconnect();
      document.body.classList.remove('inMeadow','meadowMovies');
      cinema.style.removeProperty('--movie-width');
      cinema.style.removeProperty('--movie-centre');
      events.abort();
      scene?.stop();
    }
  };
}
