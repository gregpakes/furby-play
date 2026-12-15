import { eggCost, makeEgg } from './egglets.js';
import { previewChime } from './sound.js';
import { startBath } from './bath.js';
import { showActions } from './action-hints.js';
import { residentArt } from './art.js';
import { hatchWait } from './sleep.js';
import { careStep, launchFood, recipes, treasures, nextEgg, nextFamily, familyCount, gardenFriends } from './progress.js';
import { foodSupply } from './village.js';

const titles = {cannon:'Food Cannon', toilet:'Toilet', eggs:'Egg nest', bath:'Cleaning station'};
const colours = [['#e1edff','#8295ce'],['#ffe27a','#d58428'],['#92ffff','#399bdb']];
const cues = {
  shake:['Gently shake Furby!', 'Shake', 'shakePlease', 'burp'],
  tail:['Pull Furby’s tail!', 'Pull tail', 'askTail', 'tail'],
  tummy:['Tickle Furby’s tummy!', 'Tickle', 'askBelly', 'spray'],
  mouth:['Fruit stuck! Press Furby’s tongue.', 'Press tongue', 'stuck', 'spit'],
  head:['Brain freeze! Pat Furby’s head.', 'Pat head', 'patPlease', 'better'],
  side:['Lift Furby above the toilet!', 'Help Furbling go', 'squeezePlease', 'strain'],
  tap:['Pat Furby’s head or tap the egg!', 'Tap egg', 'crack', 'crack']
};
const action = (key,label) => `<button class="doCare" data-do="${key}">${label}</button>`;
const link = (id,label=titles[id]) => `<button data-room="${id}">${label} ›</button>`;
const icon = id => `<img alt="" draggable="false" src="${id}.svg">`;
export const egg = (tier,cracks=0) => {
  const [fill,stroke] = colours[tier];
  return `<svg viewBox="0 0 120 144" aria-hidden="true">
    <path fill="${fill}" stroke="${stroke}" stroke-width="5" d="M60 4C18 4-32 138 60 138S102 4 60 4Z"/>
    <path fill="none" stroke="white" opacity=".8" stroke-width="9" d="M13 94L34 78 60 94 85 78 106 94"/>
    <path fill="white" d="M60 24 67 42 83 49 67 55 60 74 53 55 37 49 53 42Z"/>
    <g fill="white"><circle cx="38" cy="65" r="6"/><circle cx="77" cy="110" r="8"/></g>
    <path d="${['','M55 4 70 22 54 36 65 50','M55 4 70 22 54 36 65 50 40 70 63 80 48 103 78 121 70 137'][cracks]}" stroke="#553878" stroke-width="5" fill="none"/></svg>`;
};

export function stations(p,friend) {
  const hints = {bath:friend.bath?'Finish bath':'Bath time!', cannon:p.pending ? 'Finish snack' : 'Pick a treat',
    toilet:p.flush ? 'Flush now!' : p.meal ? 'Time to go!' : 'Feed me first',
    eggs:p.cracks >= 0 ? 'Tap to hatch!' : p.ready ? (p.ready>1 ? p.ready+' eggs ready' : 'Ready to lay!') : p.egglets>=eggCost ? 'Make an egg!' : p.egglets+'/'+eggCost+' Egglets'};
  return `<div class="stations">${Object.keys(titles).map(id=>
    `<button data-room="${id}">${id==='eggs'?egg(nextEgg(p)):icon({cannon:'launcher',toilet:'potty',bath:'bath'}[id])}
    <span>${titles[id]}<small>${hints[id]}</small></span></button>`).join('')}</div>`;
}

export function startCare(root, id, state, connection, light, store, welcome) {
  if (id==='bath') return startBath(root,state,connection,light,store);
  const p = state.play;
  const bag=state.village.bag;
  const toy = connection.toy;
  const lifetime = new AbortController();
  const {signal} = lifetime;
  let food = p.pending, phase = '', expected, repeat, timer, earn = 0;
  const tier = nextEgg(p);
  const family = nextFamily(p);
  let assist = !toy.readsTouches;
  let ignoreShakeUntil = 0;
  const find = selector => root.querySelector(selector);
  const speak = name => {
    if (name && !signal.aborted) toy.respond(name,signal);
  };
  function later(fn,ms) {
    clearTimeout(timer);
    timer = setTimeout(()=>{ if (!signal.aborted) fn(); },ms);
  }
  function commit(key) {
    earn = careStep(state,key);
    store();
  }

  root.innerHTML = `<section class="careRoom ${id}" aria-label="${titles[id]}">
    <div class="careScene"><div class="careCall" role="status"></div><div class="props"></div></div>
    <div class="careHints" aria-live="polite" hidden></div>
    <div class="careOptions"></div><div class="careFoot"></div></section>`;
  const room = find('.careRoom');
  const props = find('.props');
  const options = find('.careOptions');
  const foot = find('.careFoot');
  const hints = find('.careHints');
  function guide(){
    const moves={
      pick:['Tap or drag a treat to the cannon'],
      loaded:['Tap Launch or pull it down'],
      wipe:['Swipe across the patches or tap them'],
      squeeze:['Tap the toilet','Lift, tap the tummy or squeeze a side'],
      flush:['Tap Flush','Wiggle the antenna'],
      lay:['Tap the nest','Lift, tap the tummy or squeeze a side'],
      nest:['Tap the egg','Pat the head']
    }[phase];
    if(phase==='ask' && expected){
      const [,label]=cues[expected];
      showActions(hints,connection,assist?'Tap '+label:'Tap Show button, then '+label,cues[expected][0]);
    } else showActions(hints,connection,...(moves??[]));
  }
  const call = text => { find('.careCall').textContent = text; };
  function scene(next,title,art,buttons='',note='') {
    clearTimeout(timer);
    phase = next;
    expected = repeat = '';
    room.dataset.phase = phase;
    call(title);
    props.innerHTML = art;
    options.innerHTML = buttons;
    foot.innerHTML = note;
    guide();
  }
  function prompt(key,voice,delay=0) {
    expected = key;
    repeat = voice;
    // Ignore incidental movement from the toy eating or asking for a shake.
    if (key==='shake') ignoreShakeUntil = performance.now()+delay+1000;
    const send = () => speak(voice);
    if (delay) later(send,delay);
    else send();
    controls();
  }
  function controls() {
    guide();
    const label = phase==='lay' ? 'Lay egg' : cues[expected][1];
    options.innerHTML = (assist && expected !== 'tap' ? action('help',label) : '') +
      (repeat && connection.state==='connected' ? action('repeat','Hear again') : '') +
      (toy.readsTouches && expected !== 'tap' && expected !== 'side' ? `<button data-do="assist">${assist?'Use Furby only':'Show button'}</button>` : '') +
      (phase === 'ask' ? '<button data-do="change">Change food</button>' : '');
  }
  const buddy = () => `<div class="guest">${residentArt(state.pets[state.active])}</div>`;
  const launcher = () => `<div class="launcher">${icon('launcher')}</div>${buddy()}
    ${food?`<div class="projectile">${recipes[food][0]}</div>`:''}`;
  const shelf = () => Object.entries(recipes).map(([key,[symbol,label]])=>{
    const item=foodSupply(key);
    return `<button data-dish="${key}" aria-pressed="${key===food}" ${bag[item]?'':'disabled'}><span>${symbol}</span>${label}<small>${item} ×${bag[item]}</small></button>`;
  }).join('');
  function pick(key='') {
    if(key && !bag[foodSupply(key)])return;
    food = key;
    scene(key?'loaded':'pick',key ? recipes[key][1]+' loaded!' : 'Pick a treat for your Furbling!',launcher(),
      `<div class="tray">${shelf()}</div>`,key?'Launch uses 1 '+foodSupply(key):'<button data-go="tree">Restock at the Orchard ›</button>');
    if (key) {
      props.insertAdjacentHTML('beforeend',action('launch','Launch! ↓'));
      light(3,signal);
      speak('loaded');
    }
  }
  function launch() {
    if (phase!=='loaded') return;
    if (!launchFood(state,food)) return pick();
    store();
    scene('flight','Here it comes!',launcher());
    light(2,signal);
    later(()=>{
      speak(({iceCream:'cold',soup:'steam',chilli:'spicy',juice:'slurp',fizz:'slurp'})[food] || 'munch');
      challenge(1600);
    },750);
  }
  function challenge(delay=0) {
    const key = recipes[food][2][p.step];
    if (key==='wipe') {
      const [symbol,what] = {iceCream:['❄️','frost'],melon:['🍉','melon'],soup:['☁️','steam']}[food];
      scene('wipe','Wipe away the '+what+'!',buddy()+`<div class="splat">${Array.from({length:6},(_,i)=>
        `<button data-spot="${i}" aria-label="Clear patch ${i+1}">${symbol}</button>`).join('')}</div>`,
        '');
      light(5,signal);
    } else {
      scene('ask',cues[key][0],buddy()+`<div class="snackBadge">${recipes[food][0]}</div>`,'',
        key==='mouth' ? 'Use a finger only. Keep real food away from Furby.' : 'Watch the antenna and follow the request.');
      light(6,signal);
      prompt(key,cues[key][2],delay);
    }
  }
  function finishStep(key) {
    commit(key);
    const response = key==='wipe' ? 'wiped' : food==='chilli' ? 'spit' : cues[key][3];
    speak(response);
    if (p.pending) return challenge(1500);
    light(4,signal);
    previewChime(connection,'feed');
    scene('fed',recipes[food][3]+' +'+earn+' ★',buddy()+sparkles(),
      link('toilet',p.flush?'Time to flush':'Go to the toilet')+action('again','Another treat'),
      'A full tummy! Visit the toilet for more Egglets.');
  }
  function clearSpot(spot) {
    if (!spot || phase!=='wipe' || spot.disabled) return;
    spot.disabled = true;
    const left = props.querySelectorAll('[data-spot]:enabled').length;
    if (!left) finishStep('wipe');
    else call('Keep wiping! '+left+' left');
  }
  function sparkles() { return '<div class="sparkles" aria-hidden="true">✦　✧　✦</div>'; }
  function potty() {
    const surprise = recipes[p.meal]?.slice(4) || ['🌈','Rainbow'];
    const seat = `<div class="seat">${icon('potty')}</div>`;
    if (!p.meal) {
      scene('empty',p.pending?'Finish the '+recipes[p.pending][1]+' game!':'I need a snack first!',seat,link('cannon'),
        p.pending?'Return to the Food Cannon and follow the prompt.':'Pick a treat, tap Launch and finish the game.');
    } else if (p.flush) {
      scene('flush',surprise[1]+'!',seat+`<div class="surprise">${surprise[0]}</div>`,
        action('flush','Flush!'));
      light(5,signal);
    } else {
      const target = `<button class="seat" data-do="picture" aria-label="Tap toilet">${icon('potty')}</button>`;
      scene('squeeze',toy.readsTouches ? cues.side[0] : 'Tap the toilet!',target,'',
        'Keep Furby off the glass.');
      light(7,signal);
      speak('toiletTime');
      prompt('side','squeezePlease',1700);
    }
  }
  function flush() {
    if (!p.flush) return;
    commit('flush');
    clearTimeout(timer);
    speak('flush');
    light(4,signal);
    scene('flushed','All clean! +'+earn+' ★',`<div class="seat">${icon('potty')}</div>`+sparkles(),
      link('eggs',p.ready?'Back to the nest':'Egg Machine')+link('cannon'),
      `Toilet surprises · ${p.found.length}/7 <div class="prizes">${Object.entries(recipes).map(([k,r])=>p.found.includes(k)?r[4]:'○').join(' ')}</div>`);
  }
  function nest() {
    const held = p.cracks>=0;
    const nestArt = `<div class="basket">${icon('nest')}</div>`;
    const counts = `<div class="eggCounts">${treasures.map((t,i)=>`<span>${egg(i)}${t} × ${p.eggs[i]}</span>`).join('')}</div>`;
    if (!p.ready) {
      scene('empty','Egg Machine · '+p.egglets+'/'+eggCost+' Egglets',nestArt,
        (p.egglets>=eggCost?action('redeem','Make an egg · '+eggCost+' Egglets'):'')+(p.meal?link('toilet'):link('cannon')),
        'Win games, collect trips or finish care to earn Egglets.'+counts);
    } else if (!held) {
      const target = `<button class="basket" data-do="picture" aria-label="Tap nest">${icon('nest')}</button>`;
      scene('lay',toy.readsTouches ? 'Lift Furby to lay an egg!' : 'Tap the nest!',target,'',
        counts);
      light(0,signal);
      speak('lay');
      prompt('side','squeezePlease',1700);
    } else {
      scene('nest',treasures[tier]+' egg · '+p.cracks+'/3',
        `<button class="shell" data-do="crack" aria-label="Tap egg">${egg(tier,p.cracks)}</button>`+nestArt,'',
        counts);
      light([7,3,5][tier],signal);
      prompt('tap',null);
    }
  }
  function crack() {
    if (phase!=='nest') return;
    const count=state.pets.length;
    const before=gardenFriends(state);
    const finalTap=p.cracks===2;
    commit('crack');
    if (finalTap && !earn) {
      foot.textContent=hatchWait;
      return;
    }
    if (p.cracks >= 0) {
      speak('crack');
      nest();
      return;
    }
    speak(['silverEgg','goldEgg','diamondEgg'][tier]);
    light(4,signal);
    const resting=before.find(i=>state.pets[i].away);
    const baby = state.pets[state.active];
    previewChime(connection,'hatch');
    const next=p.ready ? link('eggs','Next egg') : link('cannon','Play again');
    if (state.pets.length>count) {
      phase='hatched';
      const complete=familyCount(state,family)===family.kinds.length;
      const label=treasures[tier]+(p.eggs[tier]===1?' sticker':'')+' · +'+earn+' ★';
      return welcome({label,next,family:complete?family:null},resting);
    }
    scene('hatched',baby.name+' hatched! +'+earn+' ★',
      `<div class="baby">${residentArt(baby)}</div><div class="basket">${icon('nest')}</div>`+sparkles(),
      '<button data-page="world">Play together</button>'+next,
      `${treasures[tier]} · Back with your Furblings! Reunion gift · +2 supplies`);
    if (resting!==undefined) foot.append(' '+state.pets[resting].name+' went home to rest.');
  }
  function touch(parts) {
    if (signal.aborted) return;
    if (phase==='flush' && parts.includes('antenna')) return flush();
    if (phase==='nest' && parts.includes('head')) return crack();
    const helpSqueeze = expected==='side' && (parts.includes('tummy') || parts.includes('lift'));
    if (!expected || (!helpSqueeze && !parts.includes(expected))) return;
    if (expected==='shake' && performance.now()<ignoreShakeUntil) return;
    if (phase==='ask') finishStep(expected);
    else if (phase==='squeeze') {
      commit('squeeze');
      speak('strain');
      potty();
      later(()=>speak('finished'),1600);
    } else if (phase==='lay') {
      commit('lay');
      speak('laid');
      nest();
    }
  }
  room.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.dish) pick(d.dish);
    if (d.spot !== undefined) clearSpot(button);
    switch (d.do) {
      case 'redeem':
        if (phase==='empty' && makeEgg(p)) {
          store();
          nest();
          call('Egg ready! '+p.egglets+' Egglets left · '+(toy.readsTouches?'Lift Furby to lay an egg!':'Tap the nest!'));
        }
        break;
      case 'repeat':
        clearTimeout(timer);
        if (expected==='shake') ignoreShakeUntil = performance.now()+1000;
        speak(repeat);
        break;
      case 'assist': assist = !assist; controls(); break;
      case 'picture': touch(['side']); break;
      case 'help': ignoreShakeUntil = 0; touch([expected]); break;
      case 'launch': launch(); break;
      case 'again': pick(); break;
      case 'change': p.pending = ''; p.step = 0; store(); pick(); break;
      case 'flush': flush(); break;
      case 'crack': crack(); break;
    }
  },{signal});

  let drag;
  room.addEventListener('pointerdown',e=>{
    const target = e.target.closest('[data-dish],[data-do=launch],.splat');
    if (!target || target.disabled || !e.isPrimary) return;
    target.setPointerCapture(e.pointerId);
    drag = {target,x:e.clientX,y:e.clientY};
    if (target.classList.contains('splat')) clearSpot(e.target.closest('[data-spot]'));
  },{signal});
  room.addEventListener('pointermove',e=>{
    if (!drag || !e.isPrimary) return;
    const {target,x,y} = drag;
    if (target.classList.contains('splat')) {
      clearSpot(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-spot]'));
    } else if (target.dataset.dish) {
      target.style.transform = `translate(${e.clientX-x}px,${e.clientY-y}px)`;
      target.style.zIndex = 4;
    } else {
      target.style.transform = `translateY(${Math.max(0,Math.min(48,e.clientY-y))}px)`;
    }
  },{signal});
  function release(e) {
    if (!drag || !e.isPrimary) return;
    const {target,x,y} = drag;
    drag = null;
    target.style.transform = target.style.zIndex = '';
    if (e.type==='pointercancel') return;
    if (target.dataset.dish && Math.hypot(e.clientX-x,e.clientY-y)>12) pick(target.dataset.dish);
    if (target.dataset.do==='launch' && e.clientY-y>24) launch();
  }
  room.addEventListener('pointerup',release,{signal});
  room.addEventListener('pointercancel',release,{signal});
  if (id==='cannon') {
    if (p.flush && !food) scene('full','Time to flush first!',buddy(),link('toilet'));
    else if (food) challenge();
    else pick();
  } else if (id==='toilet') potty();
  else nest();
  return {id, touch, connected:connection.state==='connected', stop(){
    clearTimeout(timer);
    lifetime.abort();
  }};
}
