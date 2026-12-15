import { careStep,giveApple,launchFood,preference,recipes } from './progress.js';
import { foodSupply } from './village.js';
import { wipeGame } from './meadow-wipe.js';
import { showActions } from './action-hints.js';

const treats={apple:'Apple',...Object.fromEntries(Object.entries(recipes).map(([id,r])=>[id,r[1]]))};
const prompts={
  shake:['Shake side to side!', 'Shake', 'shakePlease', 'burp',5],
  tail:['Pull the tail!', 'Pull tail', 'askTail', 'tail',7],
  tummy:['Tickle the tummy!', 'Tickle', 'askBelly', 'spray',7],
  mouth:['Fruit stuck! Press the tongue.', 'Press tongue', 'stuck', 'spit',10],
  head:['Brain freeze! Pat the head.', 'Pat head', 'patPlease', 'better',7]
};
const bites={iceCream:'cold',soup:'steam',chilli:'spicy',juice:'slurp',fizz:'slurp'};
const mess={iceCream:'frost',soup:'steam',melon:'melon'};
const gestures={head:'Tap the forehead',mouth:'Tap the beak',tail:'Drag the tail',tummy:'Rub the belly',shake:'Swipe back and forth'};
export function counterArt(icon) {
  return `<div class="meadowCounter" hidden>
    <div class="smear"></div>
    <button data-meadow="exitCannon">${icon('left')} World</button>
    <p aria-live="polite"></p>
    <div class="meadowTray">
      ${Object.entries(treats).map(([id,label])=>`<button data-treat="${id}" aria-label="${label}" title="${label}">${icon(id)}</button>`).join('')}
    </div>
    <div class="belly"><span></span><meter min="0" max="100" aria-label="Fullness"></meter></div>
    <button data-meadow="fire" aria-label="Pull down to launch" hidden>${icon('right')}</button>
    <div class="counterChoices">
      <button data-again>Change food</button>
      <button data-help></button>
      <button data-toilet data-station="toilet">Toilet ${icon('right')}</button>
    </div>
    <div class="meadowDrag" hidden></div>
  </div>`;
}

// Care and Meadow share one pending dish and recipe step. Guests can play
// the same gestures with their own meal and the shared bag.
export function meadowCannon(root,state,connection,store,sound,light,scene,signal) {
  const panel=root.querySelector('.meadowCounter');
  const get=s=>panel.querySelector(s);
  const tip=get('p'),tray=get('.meadowTray'),ghost=get('.meadowDrag'),belly=get('.belly');
  const fire=get('[data-meadow=fire]'),again=get('[data-again]'),help=get('[data-help]'),toilet=get('[data-toilet]');
  const canvas=root.querySelector('canvas'),toy=connection.toy;
  const bag=state.village.bag;
  const wipe=wipeGame(get('.smear'),()=>advance('wipe'),sound,signal);
  let phase='',dish,friend,pet,taste,expected,drag,paused=false,play,timer,ignoreUntil,travel,startBalance;
  const speak=move=>toy.respond(move,signal);
  function hints(){
    if(phase==='ask')showActions(tip,connection,gestures[expected],prompts[expected][0]);
    else if(phase==='pick')showActions(tip,connection,'Fruit ×'+bag.fruit+' · Juice ×'+bag.juice+
      (!bag.fruit || !bag.juice?' · Restock in Apple Orchard':pet?' · Pick a treat':' · Guests use supplies too'));
    else if(phase==='loaded')showActions(tip,connection,treats[dish]+' costs 1 '+foodSupply(dish)+' · Tap or pull down the red handle');
    else if(phase==='wipe')showActions(tip,connection,'Wipe away the '+mess[dish]+'!');
    else tip.classList.remove('actionHints');
  }
  function change(next,text='',button='',onLeave) {
    clearTimeout(timer);
    phase=panel.dataset.phase=next;
    drag=null;
    ghost.hidden=true;
    wipe.clear();
    tip.textContent=text;
    tip.hidden=!text;
    hints();
    tray.hidden=phase!=='pick';
    fire.hidden=true;
    again.hidden=!['loaded','ask','wipe','done'].includes(phase);
    again.textContent=phase==='done'?'Another treat':'Change food';
    help.hidden=!button;
    help.textContent=button;
    toilet.hidden=phase!=='done' && phase!=='full';
    belly.hidden=!pet || !['pick','loaded','flight','done'].includes(phase);
    if(pet){
      get('meter').value=pet.food;
      get('.belly span').textContent=pet.food>=100?'Full!':friend.name;
    }
    scene().cannon(phase,dish,taste?.joy,expected,onLeave);
  }
  function open(member) {
    friend=member;
    pet=state.pets[member.slot];
    play=member.guestPlay??state.play;
    root.classList.add('atCounter');
    panel.hidden=false;
    expected=taste=null;
    dish=play.pending;
    if(dish) {
      startBalance=state.play.egglets;
      taste=pet?preference(pet,dish):null;
      challenge();
    } else if(play.flush)change('full','Time to flush first!');
    else pick();
    get('[data-meadow=exitCannon]').focus({preventScroll:true});
  }
  function close(next) {
    if(!phase)return;
    panel.hidden=true;
    root.classList.remove('atCounter');
    canvas.focus({preventScroll:true});
    change('','','',next);
  }
  function pick() {
    if(play.pending) {
      play.pending='';
      play.step=0;
      if(pet)store();
    }
    dish=expected=taste=null;
    for(const button of tray.querySelectorAll('[data-treat]')){
      const item=foodSupply(button.dataset.treat);
      button.disabled=!bag[item];
      button.setAttribute('aria-description','Uses 1 '+item+' · '+bag[item]+' left');
    }
    startBalance=state.play.egglets;
    change('pick');
  }
  function load(food) {
    if(phase!=='pick' || paused || !bag[foodSupply(food)])return;
    dish=food;
    taste=pet?preference(pet,dish):null;
    change('loaded');
    sound.cue(taste?.joy===0?'dislike':taste?.joy===25?'hungry':'pick');
    light(3,signal);
    speak('loaded');
  }
  function launch() {
    if(phase!=='loaded' || paused || fire.hidden)return;
    if(dish!=='apple'){
      if(!launchFood(state,dish,play))return pick();
      store();
    }
    change('flight');
    light(2,signal);
    sound.cue('pop');
  }
  function served() {
    if(phase!=='flight')return;
    if(play.pending){
      speak(bites[dish]||'munch');
      sound.cue(dish);
      return challenge(1450);
    }
    const earned=giveApple(state,friend);
    if(earned===false)return pick();
    store();
    speak('munch');
    sound.cue(dish);
    finish(earned);
  }
  function ask(delay) {
    const [,,voice,,seconds]=prompts[expected];
    // Avoid counting incidental movement while the toy is swallowing.
    ignoreUntil=performance.now()+delay+950;
    timer=setTimeout(()=>{
      if(paused)return;
      speak(voice);
      // Repeat a missed cue once, with no penalty or lost meal.
      timer=setTimeout(()=>{if(!paused)speak(voice);},seconds*1000);
    },delay);
  }
  function challenge(delay=0) {
    expected=recipes[dish][2][play.step];
    if(expected==='wipe') {
      change('wipe','','Wipe');
      light(5,signal);
      wipe.start(dish);
    } else {
      change('ask','',prompts[expected][1]);
      light(6,signal);
      if(toy.readsTouches)ask(delay);
    }
  }
  function advance(action) {
    if(paused || !['ask','wipe'].includes(phase) || expected!==action)return;
    const response=action==='wipe'?'wiped':dish==='chilli'?'spit':prompts[action][3];
    speak(response);
    sound.cue(response);
    let earned=0;
    if(pet) {
      earned=careStep(state,action);
      store();
    } else if(++play.step===recipes[dish][2].length) {
      play.meal=dish;
      play.pending='';
      play.step=0;
    }
    if(play.pending)challenge(1200);
    else finish(earned);
  }
  function finish(earned) {
    root.querySelector('output b').textContent=state.stars;
    expected=null;
    const reaction=recipes[dish]?.[3]??'Yum!';
    const opinion=taste?' '+taste.reply:'';
    const gain=pet?play.egglets-startBalance:0;
    const reward=gain?' +'+gain+' Egglets · '+play.egglets+' total':'';
    change('done',reaction+opinion+reward+(earned?' · +'+earned+' ★':''));
    light(4,signal);
  }
  get('[data-meadow=exitCannon]').addEventListener('click',()=>close(),{signal});
  again.addEventListener('click',pick,{signal});
  help.addEventListener('click',()=>phase==='wipe'?wipe.assist():advance(expected),{signal});
  let dragged=false;
  panel.addEventListener('click',e=>{
    if(dragged && e.detail)return;
    const id=e.target.closest('[data-treat]')?.dataset.treat;
    if(id)load(id);
    if(fire.contains(e.target))launch();
  },{signal});
  root.addEventListener('pointerdown',e=>{
    if(!phase || paused || !e.isPrimary || e.button!==0)return;
    dragged=false;
    const food=e.target.closest('[data-treat]');
    const handle=fire.contains(e.target);
    const game=e.target===canvas && phase==='ask';
    if(food?.disabled || (!food && !handle && !game))return;
    const {width,height}=canvas.getBoundingClientRect();
    const unit=Math.min(width,height);
    const x=(e.clientX-width/2)/unit,y=(e.clientY-height/2)/unit;
    if(game && (Math.abs(x)>.34 || Math.abs(y)>.29))return;
    if(game)e.preventDefault();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,food,handle,unit,width,height,dx:x,dy:y,last:0,direction:0,turns:0};
    (food||e.target).setPointerCapture(e.pointerId);
  },{signal});
  root.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(Math.hypot(dx,dy)<7 && !dragged)return;
    dragged=true;
    if(d.food) {
      if(ghost.hidden){ghost.innerHTML=d.food.innerHTML;ghost.hidden=false;}
      ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';
    } else if(d.handle) {
      const amount=Math.min(1,Math.max(0,dy/travel));
      if(Math.floor(amount*7)!==d.last)sound.cue('ratchet');
      d.last=Math.floor(amount*7);
      scene().counterDrag(amount);
    } else {
      const motion=expected==='tail'?Math.hypot(dx,dy):dx;
      scene().counterDrag(Math.min(1,Math.max(-1,motion/(.19*d.unit))));
      const direction=Math.sign(dx-d.last);
      if(Math.abs(dx-d.last)>.063*d.unit) {
        if(d.direction && d.direction!==direction)d.turns++;
        d.direction=direction;
        d.last=dx;
      }
    }
  },{signal});
  function release(e) {
    if(!drag || drag.id!==e.pointerId)return;
    const d=drag;
    drag=null;
    ghost.hidden=true;
    if(!d.food)scene().counterDrag(0);
    if(e.type!=='pointerup' || paused)return;
    if(d.food) {
      if(dragged && Math.hypot(e.clientX-d.width/2,e.clientY-d.height*.47)<d.unit*.29)load(d.food.dataset.treat);
    } else if(d.handle) {
      if(e.clientY-d.y>travel*.72)launch();
    } else {
      const distance=Math.hypot(e.clientX-d.x,e.clientY-d.y)/d.unit;
      const hit={
        head:d.dy<-.052,mouth:Math.hypot(d.dx,d.dy)<.122,
        tail:distance>.095 && d.dx<.03 && d.dy>-.06,
        tummy:d.dy>0 && distance>.064,shake:d.turns>=1
      };
      if(hit[expected])advance(expected);
    }
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(name,release,{signal});
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  return {open,close,served,launch,get active(){return !!phase;},
    leverPosition(y,range,reach){
      fire.hidden=false;
      fire.style.top=(100*y).toFixed(2)+'%';
      if(!drag && !reach)travel=Math.max(36,range*window.innerHeight);
    },
    pause(value){
      paused=value;
      if(!paused)hints();
      clearTimeout(timer);
      if(drag && !drag.food)scene().counterDrag(0);
      drag=null;
      ghost.hidden=true;
      if(!paused && phase==='ask' && toy.readsTouches)ask(0);
    },
    touch(parts){
      if(phase==='ask' && parts.includes(expected) && (expected!=='shake'||performance.now()>=ignoreUntil))advance(expected);
    }
  };
}
