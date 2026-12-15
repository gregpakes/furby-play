import { residentArt } from './art.js';
import { bathStep, comfyDrop, drops } from './progress.js';
import { showActions } from './action-hints.js';

const steps = {
  shampoo:['head','Pat head','Just right! Pat Furby’s head to shampoo.','comfy',4],
  brush:['mouth','Brush teeth','Press Furby’s tongue to brush teeth.','shampoo',5],
  dry:['lift','Dry off','Lift Furby to dry off!','gargle',4]
};

const shower = `<g stroke="#4276a5" stroke-linecap="round" stroke-width="5" fill="#a2dafa">
  <path d="M44 241V72Q44 -5 109 21L122 29" fill="none" stroke-width="22"/>
  <path d="M44 241V72Q44 -5 109 21L122 29" fill="none" stroke="#a2dafa" stroke-width="13"/>
  <g transform="translate(125 30) rotate(-35)">
    <path d="M-39 20Q-31 -16 0 -14Q31 -16 39 20Z"/>
    <path d="M-21 3L-11 -3" stroke="white" stroke-width="7"/>
    <rect x="-47" y="17" rx="9" width="94" height="16" fill="#eefaff"/>
    <path class="spray" d="M-34 44L-50 160M-11 44L-16 140M11 44L16 115M34 44L50 95" stroke-width="8" stroke-dasharray="8 19"/>
  </g>
  <circle cx="44" cy="169" r="20" fill="white"/>
  <path d="M23 169H65" stroke="#647cd2" stroke-width="14"/>
 </g>`;

const soap = `<g class="soap" stroke="#b0447c" stroke-width="4" stroke-linejoin="round">
  <path d="M450 144V116H478" fill="none" stroke-width="9" stroke-linecap="round"/>
  <rect x="430" y="130" width="40" height="27" rx="8" fill="#ffc774"/>
  <rect x="411" y="150" width="78" height="105" rx="28" fill="#ff9dbd"/>
  <path d="M424 181Q422 167 435 164" fill="none" stroke="white" stroke-linecap="round" stroke-width="7"/>
  <circle cx="450" cy="206" r="23" fill="#fff0da"/>
  <path d="M450 190L455 201 466 206 455 211 450 222 445 211 434 206 445 201Z" stroke="none" fill="#f69829"/>
 </g>`;
const foam = `<g class="foam" fill="white" stroke="#92cbe8" stroke-width="3">
  <path d="M202 73Q188 44 219 42Q222 17 251 26Q269 -1 291 25Q322 13 324 45Q355 56 333 77Q313 92 292 71Q268 91 247 72Q224 88 202 73Z"/>
  <circle cx="212" cy="16" r="10"/><circle cx="346" cy="31" r="13"/><circle cx="371" cy="6" r="6"/>
 </g>`;
const brush = `<g class="toothbrush" stroke-linejoin="round" stroke-width="4">
  <path d="M251 143V119H305V147" fill="#fff" stroke="#57a8c9"/>
  <path d="M262 121V133M275 121V133M288 121V133" stroke="#88ddea"/>
  <path d="M245 145Q245 138 256 138H465Q484 137 484 153T465 169L305 157H256Q245 157 245 145Z" stroke="#b94686" fill="#ff9ccb"/>
  <path d="M370 151L453 154" stroke="#ffedfc" stroke-width="7" stroke-linecap="round"/>
  <g fill="#fff" stroke="#86cfea" stroke-width="2"><circle cx="244" cy="128" r="11"/><circle cx="231" cy="112" r="6"/><circle cx="311" cy="122" r="9"/></g>
 </g>`;
const dryer = `<g class="dryer" stroke="#552896" stroke-width="4" stroke-linejoin="round">
  <path d="M431 119L446 201Q450 218 470 211Q480 209 476 192L459 110Z" fill="#9657ed"/>
  <path d="M386 81L455 61C536 51 543 158 461 154L386 127Z" fill="#ab6afa"/>
  <rect x="376" y="79" width="18" height="50" rx="7" fill="#50ede2"/>
  <circle cx="462" cy="106" r="34" fill="#50ede2"/>
  <g stroke-linecap="round" fill="none"><path d="M446 94V118M462 86V126M478 94V118"/>
    <path stroke="#fff" stroke-width="7" d="M366 88L334 80M362 104H315M366 120L334 130"/></g>
 </g>`;

function picture(pet,phase) {
  return `<svg viewBox="0 0 540 318" aria-hidden="true">
    <ellipse cx="268" cy="282" rx="236" ry="26" fill="#6494bf" opacity=".23"/>
    ${shower}
    <g class="bather"><svg x="166" y="3" width="208" height="206">${residentArt(pet)}</svg></g>
    ${phase==='brush'?brush:phase==='dry'?dryer:soap}
    <image href="bath.svg" x="110" y="164" width="320" height="144"/>
    ${phase==='brush'?foam:''}
    <g class="bathSplash" fill="#8beaff" stroke="#fff" stroke-width="3">
      <circle cx="160" cy="133" r="12"/><circle cx="180" cy="111" r="7"/>
      <circle cx="380" cy="93" r="13"/><circle cx="358" cy="81" r="6"/>
    </g>
    ${phase==='clean'?'<path fill="#ffeb76" stroke="#ecad31" stroke-width="3" d="M135 54L146 84 173 94 146 104 135 134 124 104 97 94 124 84Z M397 16L408 46 435 56 408 66 397 96 386 66 359 56 386 46Z"/>':''}
   </svg>`;
}

function mixer(current) {
  return `<div class="mixer" role="group" aria-label="Shower temperature">
    <span aria-hidden="true">❄️</span>${drops.map(d=>`<button data-drop="${d}" aria-label="${d} water" aria-pressed="${current===d}">
      <svg viewBox="0 0 38 46" aria-hidden="true"><path d="M19 2Q36 20 36 28A17 16 0 1 1 2 28Q2 20 19 2Z"/>
      <path d="M10 27L13 21" stroke="white" stroke-width="5" stroke-linecap="round"/></svg></button>`).join('')}<span aria-hidden="true">☀️</span>
   </div>`;
}

export function startBath(root,state,connection,light,store) {
  root.innerHTML = `<section class="careRoom bath" aria-label="Cleaning station">
    <div class="careScene"><div class="careCall" role="status"></div><div class="props"></div></div>
    <div class="careOptions"></div>
    <div class="careFoot"><span></span> Keep the real Furby dry.</div></section>`;
  return bathControls(root.querySelector('.bath'),state,connection,light,store);
}

// Share the mixer, toy prompts, lift guard and save transitions with World.
// Only Care paints the SVG. World supplies a seated actor and preview sounds.
export function bathControls(room,state,connection,light,store,station) {
  const pet=station?.pet ?? state.pets[state.active];
  const {toy} = connection;
  const target = drops.indexOf(comfyDrop(pet.kind));
  const lifetime = new AbortController();
  const {signal} = lifetime;
  let phase, repeat, dryingTimer, waitForLift, paused=false;
  const call = room.querySelector('.careCall');
  const options = room.querySelector('.careOptions');
  const hint = room.querySelector('.careFoot span');
  const bag=state.village.bag;
  let suds=0,splashTimer;
  function hints() {
    const [screen,physical]={
      shower:[station?'Turn the dial on the left':'Tap a coloured drop','Move antenna ← cooler · → warmer'+(pet.bath?' · tickle the tummy':'')],
      shampoo:[station?'Rub the head or tap the pump':toy.readsTouches?'Tap Pat head':'Tap Shampoo','Pat Furby’s head · tickle the tummy'],
      brush:[station?'Scrub across the mouth':'Tap Brush teeth',
        'Press the tongue with a finger'+(suds<3?' · pat for more foam':'')+' · tickle the tummy'],
      dry:[station?'Tap or lift the hairdryer':'Tap Dry off','Lift, shake gently or tap a side or tummy'],
      clean:[]
    }[phase];
    if(phase==='shampoo' && !bag.shampoo)return showActions(hint,connection,'Get shampoo from the bottle at Dew flowers.');
    showActions(hint,connection,phase==='shampoo'?screen+' · Shampoo ×'+bag.shampoo:screen,physical);
  }
  function splash() {
    if(splashTimer)return;
    toy.respond('giggle',signal);
    station?.extra('splash');
    room.classList.add('splashing');
    splashTimer=setTimeout(()=>{
      room.classList.remove('splashing');
      splashTimer=undefined;
    },850);
  }

  function readyToDry() {
    dryingTimer=undefined;
    // World suspends touch reports in the background. Wait for them to
    // resume before choosing the prompt and unlocking the lift.
    if (paused) return;
    waitForLift=false;
    call.textContent = toy.readsTouches?'Green! Lift Furby to dry off!':'Time to dry off!';
    hints();
    if (toy.readsTouches) light(4,signal);
    station?.show('dry','right','',target);
  }
  function react() {
    if (repeat) toy.respond(repeat,signal);
    const setting=phase==='shower'?drops.indexOf(pet.bath):target;
    station?.show(phase==='dry'?'gargle':phase,room.dataset.water,repeat,setting);
    // The gargle can move the toy. Require a fresh input after it settles.
    if (phase==='dry' && (toy.readsTouches || station)) {
      clearTimeout(dryingTimer);
      waitForLift = true;
      call.textContent = toy.readsTouches?'Gargling… wait for green!':'Gargling…';
      showActions(hint,connection);
      if (toy.readsTouches) light(3,signal);
      dryingTimer = setTimeout(readyToDry,1600);
    }
  }
  function render(result) {
    clearTimeout(dryingTimer);
    waitForLift=false;
    phase = result?.done ? 'clean' : steps[pet.bath] ? pet.bath : 'shower';
    suds=phase==='brush'?1:0;
    room.dataset.suds=suds;
    clearTimeout(splashTimer);
    splashTimer=undefined;
    room.classList.remove('splashing');
    room.dataset.phase = phase;
    if (!station) room.querySelector('.props').innerHTML = picture(pet,phase);
    let colour, buttons;
    hints();
    if (phase==='clean') {
      call.textContent = pet.name+' is squeaky clean!'+(result.stars?' +'+result.stars+' ★':'');
      colour = 4;
      repeat = 'whistle';
      buttons = station?'<button data-again>Wash again</button>':'<button data-page="world">World</button><button data-room="bath">Wash again</button>';
    } else if (phase==='shower') {
      const setting = drops.indexOf(pet.bath);
      const cold = setting<target;
      room.dataset.water = setting<0?'off':cold?'cold':'hot';
      call.textContent = setting<0?'Pick a shower temperature!' : cold?'Brrr! Try warmer.':'Too hot! Try cooler.';
      buttons = mixer(pet.bath);
      colour = setting<0?5:cold?6:1;
      repeat = setting<0?'':cold?'cold':'steam';
    } else {
      room.dataset.water = 'right';
      const [,label,title,voice,led] = steps[phase];
      call.textContent = toy.readsTouches?title:({shampoo:'Just right! Time for shampoo.',brush:'Time to brush teeth!',dry:'Time to dry off!'})[phase];
      colour = led;
      repeat = voice;
      buttons = `<button data-bath="${phase}">${toy.readsTouches?label:phase==='shampoo'?'Shampoo':label}</button>`;
    }
    if (station) {
      if(phase==='shampoo')call.textContent='Just right! Shampoo time!';
      if(phase==='brush')call.textContent='Time to brush teeth!';
    }
    if (phase==='shampoo' && !bag.shampoo) {
      call.textContent='Out of shampoo!';
      repeat='';
      buttons=station?'':'<button data-go="bloom">Go to Dew flowers ›</button>';
    }
    if (station && phase==='dry') buttons+='<button data-repeat>Gargle</button>';
    else if (repeat && connection.state==='connected' && phase!=='clean') buttons+='<button data-repeat>Hear again</button>';
    const focused = options.contains(document.activeElement);
    options.innerHTML = buttons;
    if (focused) (options.querySelector('[aria-pressed=true]') ?? options.querySelector('button'))?.focus({preventScroll:true});
    if (phase!=='dry' || !toy.readsTouches) light(colour,signal);
    react();
  }
  function advance(key) {
    const result = bathStep(state,key,pet);
    if (!result) return;
    store();
    render(result);
  }
  function touch(parts,antenna=0) {
    if (signal.aborted || paused || phase==='clean') return;
    if (phase==='shower') {
      if (!parts.includes('antenna')) {
        if(pet.bath && parts.includes('tummy'))splash();
        return;
      }
      const i = drops.indexOf(pet.bath);
      const next=antenna?(i<0?2:i)+antenna:i+(i<target?1:-1);
      if(drops[next])advance(drops[next]);
      return;
    }
    if (phase==='dry' && waitForLift) return;
    const action = steps[phase][0];
    // Like the toilet and egg nest, accept a new grip without a pickup report.
    const grip = phase==='dry' && ['side','tummy','shake'].some(part=>parts.includes(part));
    if (parts.includes(action) || grip) return advance(action);
    if (phase==='brush' && parts.includes('head') && suds<3) {
      room.dataset.suds=++suds;
      toy.respond('shampoo',signal);
      station?.extra('foam',suds);
      if(station)call.textContent=suds===2?'More bubbles!':'Foam party!';
      hints();
    } else if (parts.includes('tummy')) splash();
  }
  room.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.drop) advance(d.drop);
    else if (d.bath && d.bath===phase) advance(steps[phase][0]);
    else if ('repeat' in d) react();
    else if ('again' in d && phase==='clean') render();
  },{signal});
  render();
  function gesture(step,setting) {
    if (signal.aborted || step!==phase || step==='clean' || (step==='dry' && waitForLift)) return;
    advance(step==='shower'?drops[setting]:steps[step][0]);
  }
  function pause(value) {
    paused=value;
    if (!paused && waitForLift && dryingTimer===undefined) readyToDry();
  }
  return {id:'bath',touch,gesture,pause,connected:connection.state==='connected',stop(){
    clearTimeout(dryingTimer);
    clearTimeout(splashTimer);
    room.classList.remove('splashing');
    lifetime.abort();
  }};
}
