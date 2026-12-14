import { petArt } from './art.js';
import { bathStep, comfyDrop, drops } from './progress.js';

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
const foam = `<g fill="white" stroke="#92cbe8" stroke-width="3">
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
const towel = `<g stroke="#8559c4" stroke-width="4" stroke-linejoin="round">
  <path d="M200 172Q222 142 328 169L358 289Q321 307 237 295L224 198H185Z" fill="#c0a2ff"/>
  <path d="M225 180L239 285" stroke="#fff" opacity=".65" stroke-linecap="round" stroke-width="8"/>
  <path d="M233 267Q287 277 352 264" stroke="#fff1b1" stroke-width="12" fill="none"/>
  <path d="M278 193L286 211L304 219L286 227L278 245L270 227L252 219L270 211Z" fill="#fff5ca"/>
 </g>`;

function picture(index,phase) {
  return `<svg viewBox="0 0 540 318" aria-hidden="true">
    <ellipse cx="268" cy="282" rx="236" ry="26" fill="#6494bf" opacity=".23"/>
    ${shower}
    <g class="bather"><svg x="166" y="3" width="208" height="206">${petArt(index)}</svg></g>
    ${phase==='brush'?brush:soap}
    <image href="bath.svg" x="110" y="164" width="320" height="144"/>
    ${phase==='shampoo'?foam:phase==='dry'?towel:''}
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
  let phase, repeat, dryingTimer, waitForLift;
  const call = room.querySelector('.careCall');
  const options = room.querySelector('.careOptions');
  const hint = room.querySelector('.careFoot span');

  function react() {
    if (repeat) toy.respond(repeat,signal);
    station?.show(phase==='dry'?'gargle':phase,room.dataset.water,repeat);
    // The gargle can move the toy. Require a fresh input after it settles.
    if (phase==='dry' && (toy.readsTouches || station)) {
      clearTimeout(dryingTimer);
      waitForLift = true;
      call.textContent = toy.readsTouches?'Gargling… wait for green!':'Gargling…';
      hint.textContent = '';
      if (toy.readsTouches) light(3,signal);
      dryingTimer = setTimeout(()=>{
        waitForLift = false;
        call.textContent = toy.readsTouches?steps.dry[2]:'Time to dry off!';
        hint.textContent = toy.readsTouches?'Or tap Furby’s tummy or either side.':'';
        if (toy.readsTouches) light(4,signal);
        station?.show('dry');
      },1600);
    }
  }
  function render(result) {
    clearTimeout(dryingTimer);
    phase = result?.done ? 'clean' : steps[pet.bath] ? pet.bath : 'shower';
    room.dataset.phase = phase;
    if (!station) room.querySelector('.props').innerHTML = picture(pet.kind,phase);
    let colour, buttons;
    hint.textContent = '';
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
      hint.textContent = toy.readsTouches?'Tap a drop or wiggle the antenna.':'Tap a drop to adjust the water.';
    } else {
      room.dataset.water = 'right';
      const [,label,title,voice,led] = steps[phase];
      call.textContent = toy.readsTouches?title:({shampoo:'Just right! Time for shampoo.',brush:'Time to brush teeth!',dry:'Time to dry off!'})[phase];
      colour = led;
      repeat = voice;
      buttons = `<button data-bath="${phase}">${toy.readsTouches?label:phase==='shampoo'?'Shampoo':label}</button>`;
      if (phase==='brush' && toy.readsTouches) hint.textContent = 'Use a finger only.';
    }
    if (station && phase==='dry') buttons+='<button data-repeat>Gargle</button>';
    else if (repeat && connection.state==='connected' && phase!=='clean') buttons+='<button data-repeat>Hear again</button>';
    const focused = options.contains(document.activeElement);
    options.innerHTML = buttons;
    if (focused) options.querySelector('[aria-pressed=true], [data-bath], [data-again], [data-page]')?.focus({preventScroll:true});
    if (phase!=='dry' || !toy.readsTouches) light(colour,signal);
    react();
  }
  function advance(key) {
    const result = bathStep(state,key,pet);
    if (!result) return;
    store();
    render(result);
  }
  function touch(parts) {
    if (signal.aborted || phase==='clean') return;
    if (phase==='shower') {
      if (!parts.includes('antenna')) return;
      const i = drops.indexOf(pet.bath);
      advance(drops[i+(i<target?1:-1)]);
      return;
    }
    if (phase==='dry' && waitForLift) return;
    const action = steps[phase][0];
    // Like the toilet and egg nest, accept a new grip without a pickup report.
    const grip = phase==='dry' && (parts.includes('side') || parts.includes('tummy'));
    if (parts.includes(action) || grip) advance(action);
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
  return {id:'bath',touch,connected:connection.state==='connected',stop(){
    clearTimeout(dryingTimer);
    lifetime.abort();
  }};
}
