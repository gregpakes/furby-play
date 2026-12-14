import { residentArt } from './art.js';

const moves = {
  tap:    ['👆','Tap','Hello, friend!','head'],
  stroke: ['🖐️','Stroke','That feels lovely…','comfy'],
  tickle: ['🪶','Tickle','Hee hee!','giggle'],
  cuddle: ['💗','Cuddle','Big hugs!','cuddle']
};

// Only decide on release. A hold can still become a drag or be cancelled.
// Keep the greatest excursion so a swipe back to the start isn't a tap.
export function trackTouch({clientX:x,clientY:y},start=performance.now()) {
  let across=0, vertical=0;
  function move(e) {
    across=Math.max(across,Math.abs(e.clientX-x));
    vertical=Math.max(vertical,Math.abs(e.clientY-y));
  }
  return {move, finish(e,now=performance.now()) {
    move(e);
    const ms=now-start;
    if (Math.max(across,vertical)<10) return ms>=650?'cuddle':'tap';
    if (across<16 || vertical>=across) return;
    return across*1000>=220*ms?'tickle':'stroke';
  }};
}

// A short rest after four rapid pokes. Other ways to comfort a friend
// stay available, and the count never crosses friends or enters the save.
export function pokeBreaks() {
  const history=new WeakMap();
  return (p,kind,now=performance.now())=>{
    const last=history.get(p);
    if (kind!=='tap') {
      history.delete(p);
      return false;
    }
    if (last?.until>now) return true;
    const count=last && now-last.time<600 ? last.count+1 : 1;
    const rest=count>=4;
    history.set(p,{time:now,count,until:rest?now+1800:0});
    return rest;
  };
}

export function petReaction(kind) {
  const [icon,,text,voice]=moves[kind];
  return {icon,text,voice};
}

export function petTouch(parts) {
  if (parts.includes('head')) return 'tap';
  if (parts.includes('tummy')) return 'tickle';
  if (parts.includes('side')) return 'cuddle';
}

export function listenForPetting(target,react,signal) {
  let touch;
  function cancel() {
    touch=null;
    target.classList.remove('pressing');
  }
  target.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return cancel();
    touch={id:e.pointerId,trace:trackTouch(e)};
    target.setPointerCapture(e.pointerId);
    target.classList.add('pressing');
  },{signal});
  target.addEventListener('pointermove',e=>{
    if (touch?.id===e.pointerId) touch.trace.move(e);
  },{signal});
  target.addEventListener('pointerup',e=>{
    if (touch?.id!==e.pointerId) return;
    const kind=touch.trace.finish(e);
    cancel();
    if (kind && target.contains(document.elementFromPoint(e.clientX,e.clientY))) react(kind);
  },{signal});
  target.addEventListener('pointercancel',cancel,{signal});
  target.addEventListener('lostpointercapture',cancel,{signal});
  target.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
  // Keyboard and assistive technology clicks have no pointer sequence.
  target.addEventListener('click',e=>{ if (!e.detail) react('tap'); },{signal});
  window.addEventListener('scroll',cancel,{signal});
  return cancel;
}

// Confidence belongs to this visit. The friend was already saved by the hatch.
export function startPetting(root,p,comfort,{host,reward,resting}) {
  const lifetime=new AbortController();
  const {signal}=lifetime;
  const hello=!!host;
  let hearts=0;
  root.innerHTML=`<section class="petPlay" aria-labelledby="petTitle">
    <div class="petHeader"><h2 id="petTitle"></h2>
      <button ${hello?'data-page="world"':'data-tab="play"'}>${hello?'Skip':'Back'}</button>
    </div>
    ${reward?.family?`<div class="familyPrize" role="status"><span>${reward.family.icon}</span>
      <div><strong>${reward.family.name} complete!</strong>See your reward in Stickers.</div></div>`:''}
    <div class="petMeadow">
      <div class="petGreeting" role="status">${hello?residentArt(host):''}<b></b></div>
      <button class="petTarget" type="button" aria-describedby="petHint">${residentArt(p)}<span aria-hidden="true"></span></button>
    </div>
    ${hello?`<div class="confidence" role="status"><span aria-hidden="true">♡ ♡ ♡</span> <b></b></div>`:''}
    <p class="petHint" id="petHint"></p>
    <div class="petMoves">${Object.entries(moves).map(([key,[icon,label]])=>
      `<button data-comfort="${key}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</div>
    ${reward?`<p class="eggReward"><span></span> ${reward.next}</p>`:''}
  </section>`;
  const find=selector=>root.querySelector(selector);
  const card=find('.petPlay');
  const target=find('.petTarget');
  const greeting=find('.petGreeting b');
  const hint=find('.petHint');
  find('#petTitle').textContent=hello?p.name+' hatched!':'Pet '+p.name;
  if (resting) find('#petTitle').append(' '+resting.name+' went home to rest.');
  target.setAttribute('aria-label','Pet '+p.name);
  greeting.textContent=hello?host.name+' says hi to '+p.name+'!':'Let’s play!';
  if (reward) find('.eggReward span').textContent=reward.label;
  const steps=[
    ['tap','Tap me to say hello!'],
    ['stroke','Slide slowly across me or tap Stroke.'],
    ['cuddle','Hold me for a hug or tap Cuddle.']
  ];
  function guide() {
    if (hello) {
      find('.confidence span').textContent=['♡ ♡ ♡','♥ ♡ ♡','♥ ♥ ♡','♥ ♥ ♥'][hearts];
      find('.confidence b').textContent=['Feeling shy','Warming up','Feeling brave','Ready to play!'][hearts];
      if (hearts===3) {
        find('.petHeader button').className='together';
        find('.together').textContent='Play together ›';
      }
    }
    const next=hello && steps[hearts];
    hint.textContent=next?next[1]:hello?'Swipe quickly to tickle me!':'Slide slowly to stroke, swipe quickly to tickle or hold for a cuddle.';
    find('.suggested')?.classList.remove('suggested');
    if (next) find('[data-comfort='+next[0]+']').classList.add('suggested');
  }
  function react(kind) {
    const result=comfort(kind);
    greeting.textContent=result.text;
    find('.petGreeting svg')?.remove();
    target.querySelector('span').textContent=result.icon;
    if (hello && !result.rest && hearts<3) hearts++;
    guide();
    const drawing=target.querySelector('svg');
    for (const animation of drawing.getAnimations()) animation.cancel();
    if (result.rest || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const poses={
      tap:['translateY(-10%) rotate(-7deg)','rotate(6deg)'],
      stroke:['rotate(12deg) scale(1.04,.94)'],
      tickle:['rotate(-6deg)','rotate(6deg)'],
      cuddle:['scale(1.12,.9)']
    };
    drawing.animate({transform:['none',...poses[kind],'none']},{
      duration:kind==='tickle'?180:kind==='tap'?550:1100,
      iterations:kind==='tickle'?4:1,easing:'ease-in-out'
    });
  }
  const cancel=listenForPetting(target,react,signal);
  for (const button of card.querySelectorAll('[data-comfort]')) {
    button.onclick=()=>react(button.dataset.comfort);
  }
  guide();
  card.scrollIntoView({block:'start'});
  return {
    touch(parts) {
      const kind=petTouch(parts);
      if (kind) react(kind);
    },
    cancel,stop:()=>lifetime.abort()
  };
}
