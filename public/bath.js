import { bathStep, comfyDrop, drops } from './progress.js';
import { showActions } from './action-hints.js';

const steps = {
  shampoo:['head','Pat head','Just right! Pat Furby’s head to shampoo.','comfy',4],
  brush:['mouth','Brush teeth','Press Furby’s tongue to brush teeth.','shampoo',5],
  dry:['lift','Dry off','Lift Furby to dry off!','gargle',4]
};

function mixer(current) {
  return `<div class="mixer" role="group" aria-label="Shower temperature">
    <span aria-hidden="true">❄️</span>${drops.map(d=>`<button data-drop="${d}" aria-label="${d} water" aria-pressed="${current===d}">
      <svg viewBox="0 0 38 46" aria-hidden="true"><path d="M19 2Q36 20 36 28A17 16 0 1 1 2 28Q2 20 19 2Z"/>
      <path d="M10 27L13 21" stroke="white" stroke-width="5" stroke-linecap="round"/></svg></button>`).join('')}<span aria-hidden="true">☀️</span>
   </div>`;
}

export function bathControls(room,state,connection,light,store,station) {
  const pet=station.pet;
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
      shower:['Turn the dial on the left','Move antenna ← cooler · → warmer'+(pet.bath?' · tickle the tummy':'')],
      shampoo:['Rub the head or tap the pump','Pat Furby’s head · tickle the tummy'],
      brush:['Scrub across the mouth',
        'Press the tongue with a finger'+(suds<3?' · pat for more foam':'')+' · tickle the tummy'],
      dry:['Tap or lift the hairdryer','Lift, shake gently or tap a side or tummy'],
      clean:[]
    }[phase];
    if(phase==='shampoo' && !bag.shampoo)return showActions(hint,connection,'Get shampoo from the bottle at Dew flowers.');
    showActions(hint,connection,phase==='shampoo'?screen+' · Shampoo ×'+bag.shampoo:screen,physical);
  }
  function splash() {
    if(splashTimer)return;
    toy.respond('giggle',signal);
    station.extra('splash');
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
    station.show('dry','right','',target);
  }
  function react() {
    if (repeat) toy.respond(repeat,signal);
    const setting=phase==='shower'?drops.indexOf(pet.bath):target;
    station.show(phase==='dry'?'gargle':phase,room.dataset.water,repeat,setting);
    // The gargle can move the toy. Require a fresh input after it settles.
    if (phase==='dry') {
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
    let colour, buttons;
    hints();
    if (phase==='clean') {
      call.textContent = pet.name+' is squeaky clean!'+(result.stars?' +'+result.stars+' ★':'');
      colour = 4;
      repeat = 'whistle';
      buttons = '<button data-again>Wash again</button>';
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
    if(phase==='shampoo')call.textContent='Just right! Shampoo time!';
    if(phase==='brush')call.textContent='Time to brush teeth!';
    if (phase==='shampoo' && !bag.shampoo) {
      call.textContent='Out of shampoo!';
      repeat='';
      buttons='';
    }
    if (phase==='dry') buttons+='<button data-repeat>Gargle</button>';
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
      station.extra('foam',suds);
      call.textContent=suds===2?'More bubbles!':'Foam party!';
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
