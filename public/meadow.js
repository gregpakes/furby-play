import { careFor, gardenFriends, preference } from './progress.js';
import { meadowAppearance } from './art.js';
import { enableSound } from './sound.js';
import { meadowSound } from './meadow-sound.js';
import { meadowToilet } from './meadow-toilet.js';

const paths={
  movies:'<path d="M2 6h20v14H2z" fill="#38d7ee"/><path d="m10 10 5 3-5 3z" fill="white"/><path d="m9 6-3-4m9 4 3-4"/>',
  restore:'<path d="M5 6h14M5 12h14M5 18h14"/>',
  heart:'<path fill="#ff5587" d="M12 21 3.7 12.4C-2 5.9 6.3 0 12 6.2 17.7 0 26 5.9 20.3 12.4Z"/>',
  iceCream:'<path fill="#f2a546" d="M6 10h12l-6 13z"/><path fill="#ff8bad" d="M6 8C6-1 18 0 18 8c6 3 1 8-2 5-2 3-6 3-8 0-4 3-7-3-2-5Z"/><circle cx="12" cy="3" r="2.2" fill="#ea3355"/>',
  chilli:'<path fill="#ff3e25" d="M2 20c9-3 8-9 11-13s10-1 8 4S14 22 2 20Z"/><path fill="#95d235" d="m13 7 4-2 3-4 1 1-1 4 2 4-4-2-2 2Z"/>',
  apple:'<path fill="#fb4055" d="M12 7C3 2-2 14 7 21c2 1 4-.5 5-.5s3 1.5 5 .5C26 14 21 2 12 7Z"/><path fill="#89d73c" d="M12 6Q12 0 19 1Q19 6 12 6"/><path d="m12 7-2-4M6 13l1-2"/>',
  bounce:'<path fill="#ffe4a1" d="M8 11q-6 12 4 11 10 1 4-11"/><path fill="#ff544d" d="M2 11C2-1 22-1 22 11c0 4-20 4-20 0Z"/><circle cx="8" cy="8" r="1.6" fill="white"/><circle cx="15" cy="6" r="1.9" fill="white"/>',
  find:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="white"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  star:'<path fill="#ffd32d" stroke="#ee902a" d="m12 1 3.6 6.4 7.1 1.5-5 5.5.9 7.1-6.6-3-6.6 3 .9-7.1-5-5.5 7.1-1.5Z"/>',
  left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
  call:'<path d="M2 13V9l14-6v16Zm3 2q0 6 6 6l-2-5m11-8q4 3 0 6"/>'
};
const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24">${paths[id]}</svg>`;
const control=(id,label)=>`<button data-meadow="${id}" aria-label="${label}" title="${label}">${icon(id)}</button>`;
const treats={apple:'Apple',iceCream:'Ice cream',chilli:'Chilli'};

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
    <div class="meadowToilet" hidden>
      <button data-leave>${icon('left')} Meadow</button>
      <div><p aria-live="polite"></p><button data-use></button></div>
    </div>
    <div class="meadowCounter" hidden>
      <button data-meadow="exitCannon">${icon('left')} Meadow</button>
      <div class="meadowTray">
        ${Object.entries(treats).map(([id,label])=>`<button data-treat="${id}" aria-label="${label}" title="${label}">${icon(id)}</button>`).join('')}
      </div>
      <button data-meadow="fire" hidden>Launch ↑</button>
      <div class="meadowDrag" hidden></div>
    </div>
    <div class="meadowHelp" hidden>
      <h2>3D Meadow</h2>
      <fieldset><legend>Camera distance</legend>
        <button data-view="close">Close</button>
        <button data-view="wide">Wide</button>
        <button data-view="far">Far</button>
      </fieldset>
      <p>Swipe to explore. Tap a cottage to walk up the hill or the grass to come back. Hug a friend with a tap or flick them into the air.</p>
      <p>Drag an apple from the tree or the apple button. Hover over a friend, then let go to feed them.</p>
      <p>Visit Food Cannon past the Toilet. Tap the cannon, drag in a treat and swipe up to launch it.</p>
      <p>After a meal, tap the Toilet above the jetty. Help Furby go, then flush to earn an egg.</p>
      <p>Tap the TV for Movie Theatre or a mushroom for a bounce. Try the windmill sails and the rainbow star too!</p>
      <p>Tap the name to switch friends, the target to find them or the horn to call everyone. Guests don’t earn stars.</p>
      <button data-meadow="sound"></button>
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
  const sound=meadowSound(enableSound,connection);
  const soundButton=panel.querySelector('[data-meadow=sound]');
  function showSound(){
    soundButton.setAttribute('aria-pressed',String(sound.enabled));
    soundButton.textContent='Meadow sounds '+(sound.enabled?'on':'off');
  }
  showSound();
  const events=new AbortController();
  const {signal}=events;
  let scene,toast,paused=false,watching=false,serving=false,loaded,firing=false;
  const loo=meadowToilet(root,state,connection,store,sound,(...args)=>scene.toilet(...args),signal);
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
    if (!scene || watching===value || serving || loo.active || (value && (paused || !panel.hidden))) return;
    watching=value;
    sound.pause(value || paused);
    swipe=null;
    dragged=false;
    document.body.classList.toggle('meadowMovies',value);
    cinema.classList.toggle('directEntry',scene.movies(value) && value);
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
  root.addEventListener('pointerdown',sound.start,{signal});
  root.addEventListener('click',sound.start,{signal,capture:true});
  function say(text,delay=2100) {
    clearTimeout(toast);
    hint.textContent=text;
    toast=setTimeout(()=>hint.textContent='',delay);
  }
  const counter=root.querySelector('.meadowCounter');
  const ghost=counter.querySelector('.meadowDrag');
  const fire=counter.querySelector('[data-meadow=fire]');
  const tray=counter.querySelector('.meadowTray');
  let drag;
  function clearTray() {
    loaded=drag=null;
    firing=false;
    ghost.hidden=fire.hidden=true;
    tray.hidden=false;
  }
  function cannon(value) {
    if(serving===value)return;
    serving=value;
    clearTray();
    counter.hidden=!value;
    root.classList.toggle('atCounter',value);
    scene.cannon(value);
    if(value){
      say('Food Cannon • Drag in a treat',4400);
      counter.querySelector('button').focus({preventScroll:true});
    } else {
      hint.textContent='';
      canvas.focus({preventScroll:true});
    }
  }
  function load(item) {
    if(!serving || firing || paused)return;
    loaded=item;
    scene.load(item);
    fire.hidden=false;
    hint.textContent='';
  }
  function launch() {
    if(!loaded || firing || paused)return;
    firing=true;
    fire.hidden=tray.hidden=true;
    scene.fire();
  }
  let suppressTap=false;
  tray.addEventListener('click',e=>{
    const item=e.target.closest('[data-treat]')?.dataset.treat;
    if(item && (!suppressTap || !e.detail))load(item);
  },{signal});
  root.addEventListener('pointerdown',e=>{
    if(!serving || firing || paused || !e.isPrimary || e.button!==0)return;
    const button=e.target.closest('[data-treat]');
    if(!button && (e.target!==canvas || !loaded))return;
    suppressTap=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,item:button?.dataset.treat};
    (button||canvas).setPointerCapture(e.pointerId);
  },{signal});
  root.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId || !drag.item)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
    if(ghost.hidden) {
      suppressTap=true;
      ghost.innerHTML=icon(drag.item);
      ghost.hidden=false;
      sound.cue('lift');
    }
    ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';
  },{signal});
  function endDrag(e){
    if(drag?.id!==e.pointerId)return;
    const {item,y}=drag;
    drag=null;
    ghost.hidden=true;
    if(e.type!=='pointerup')return;
    if(!item && y-e.clientY>30)launch();
    if(item && suppressTap) {
      const rect=canvas.getBoundingClientRect();
      if(Math.hypot(e.clientX-rect.width*.5,e.clientY-rect.height*.47)<Math.min(rect.width,rect.height)*.29)load(item);
    }
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(name,endDrag,{signal});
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
  function report(kind,index,item) {
    const {slot}=cast[index];
    const meal=kind==='meal';
    const taste=meal && slot!==undefined?preference(state.pets[slot],item):null;
    if(meal)clearTray();
    sound.cue(meal?(taste?.joy===0?'dislike':'apple'):kind,index);
    if (kind==='ripple'||kind==='land') return;
    const action={apple:'food',meal:'food',hug:'joy',splash:'clean'}[kind];
    let earned=0;
    if (action && slot!==undefined) {
      earned=careFor(state,action,kind==='apple'?'apple':item,slot);
      if(meal && !state.play.flush && state.play.meal==='snack' && item!=='apple')state.play.meal=item;
      store();
    }
    root.querySelector('output b').textContent=state.stars;
    const message={apple:'Yum!',meal:taste?.reply||'Yum!',bounce:'Wheee!',splash:'Splish splash!',hug:'Big hugs!'}[kind];
    say(message+(earned?' +'+earned+' ★':''));
    connection.toy.respond({apple:'mouth',meal:'mouth',hug:'head',bounce:'giggle',splash:'spray'}[kind],signal);
    return taste?.joy;
  }
  function locationChanged(title,index,length) {
    sound.location(index);
    root.querySelector('strong').textContent=title;
    root.querySelector('[data-meadow=left]').disabled=index===0;
    root.querySelector('[data-meadow=right]').disabled=index===length-1;
  }
  function help(show) {
    panel.hidden=!show;
    sound.pause(paused || show);
    scene?.pause(paused || show);
    if (show) panel.querySelector('[aria-pressed=true]').focus();
    else canvas.focus({preventScroll:true});
  }
  function action(id) {
    if(loo.active)return;
    if(serving) {
      if(id==='exitCannon')cannon(false);
      if(id==='fire')launch();
      return;
    }
    if (watching) return id==='exitMovies' && movies(false);
    if (id==='movies') return movies(true);
    if (id==='sound') {sound.toggle();showSound();return;}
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
    if (serving) cannon(false);
    if (loo.active) loo.close();
    sound.silence();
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
    if(loo.active) {
      if(e.key==='Escape')loo.close();
      return;
    }
    if(serving) {
      if(e.key==='Escape')cannon(false);
      if(e.key==='ArrowUp')launch();
      return;
    }
    if (watching) {
      if (e.key==='Escape' && cinema.querySelector('[data-close]').hidden) movies(false);
      return;
    }
    if (e.key==='Escape' && root.classList.contains('meadowClear')) return action('restore');
    if (e.key==='Escape' && !panel.hidden) return help(false);
    const id={ArrowLeft:'left',ArrowRight:'right',a:'apple',l:'cannon',u:'toilet',b:'bounce',p:'pond',f:'find',c:'call',h:'heart',t:'toss',n:'next'}[e.key];
    if (id && !e.repeat) {e.preventDefault();sound.start();action(id);}
  },{signal,capture:true});
  canvas.addEventListener('webglcontextlost',unavailable,{signal,once:true});
  canvas.addEventListener('pointerdown',()=>{if (scene) hint.textContent='';},{signal});
  controls.addEventListener('pointerdown',()=>{hint.textContent='';},{signal});
  import('./meadow.min.js').then(({start})=>{
    if (signal.aborted) return;
    scene=start(canvas,cast,{
      report,locationChanged,selectionChanged,view,openMovies:()=>movies(true),openCannon:()=>cannon(true),
      openToilet:loo.open,settled:loo.settled,
      fitMovies(frame){
        cinema.style.setProperty('--movie-width',frame.width+'px');
        cinema.style.setProperty('--movie-centre',frame.centre*100+'%');
      },
      appleButton:controls.querySelector('[data-meadow=apple]'),cue:sound.cue
    });
    if (!scene) return unavailable();
    root.dataset.ready='true';
    scene.pause(paused || !panel.hidden);
    say('Drag an apple to a friend',3600);
  }).catch(error=>{console.error(error);unavailable();});
  return {
    touch(parts) {
      if(paused)return;
      if(loo.active)return loo.touch(parts);
      if (parts.includes('mouth')) action('apple');
      else if (parts.includes('head')||parts.includes('tummy')) action('heart');
      else if (parts.includes('antenna')) action('bounce');
      else if (parts.includes('lift')) action('toss');
    },
    pause(value) {
      paused=value;
      sound.pause(value || !panel.hidden || watching);
      scene?.pause(value || !panel.hidden);
    },
    stop(){
      sound.silence();
      clearTimeout(toast);
      playing.disconnect();
      document.body.classList.remove('inMeadow','meadowMovies');
      cinema.classList.remove('directEntry');
      cinema.style.removeProperty('--movie-width');
      cinema.style.removeProperty('--movie-centre');
      events.abort();
      scene?.stop();
    }
  };
}
