import { eggCost, makeEgg, maxEggs, rates } from './egglets.js';
import { careStep, nextEgg, nextFamily, familyCount, treasures } from './progress.js';

export function hatcheryArt(icon) {
  return `<section class="hatchery" aria-label="Egg Machine" hidden>
    <button data-exit-eggs>${icon('left')} World</button>
    <div class="eggBalance"><span></span><progress aria-label="Next egg" max="${eggCost}"></progress></div>
    <button data-wheel aria-label="Drag the crank in a circle"></button>
    <button data-basket aria-label="Bring first egg closer"></button>
    <button data-shell aria-label="Tap egg"></button>
    <div class="eggChoices">
      <p aria-live="polite"></p>
      <div><button data-spin>Turn crank</button>
      <button data-station="bounce">Bounce +${rates.splash}</button>
      <button data-earn></button><button data-nest></button>
      <button data-rename>Pet name</button></div>
    </div>
  </section>`;
}

export function meadowEggs(root,state,connection,store,sound,light,scene,welcome,rename,signal) {
  const panel=root.querySelector('.hatchery'),toy=connection.toy;
  const get=s=>panel.querySelector(s);
  const wheel=get('[data-wheel]'),spin=get('[data-spin]'),nest=get('[data-nest]'),shell=get('[data-shell]');
  const basket=get('[data-basket]'),back=get('[data-exit-eggs]'),hint=get('p'),play=state.play;
  const tau=2*Math.PI;
  let phase='',drag,paused=false;
  const contents=()=>({tier:nextEgg(play),count:play.ready,marks:play.cracks});
  function show(next,message,data=contents()) {
    phase=panel.dataset.phase=next;
    drag=null;
    const idle=phase==='idle',ready=phase==='ready',close=phase==='shell',done=phase==='welcome';
    const label=play.ready+' ready';
    hint.textContent=message;
    get('.eggBalance span').textContent=play.egglets+' Egglets · '+eggCost+' per egg';
    get('progress').value=play.egglets;
    const low=idle && play.egglets<eggCost && play.ready<maxEggs;
    const earn=get('[data-earn]');
    earn.hidden=!low;
    const toilet=play.flush || (play.meal && !play.pending);
    earn.dataset.station=toilet?'toilet':'cannon';
    earn.textContent=toilet?'Toilet':'Food Cannon';
    get('[data-station=bounce]').hidden=!low || !!play.ready;
    spin.hidden=!idle || low;
    spin.disabled=play.egglets<eggCost || play.ready>=maxEggs;
    // The first frame projects the crank onto the screen. Until then the
    // button would capture drags at the origin or its previous position.
    wheel.hidden=true;
    shell.hidden=!close;
    basket.hidden=!(play.ready && (idle || ready));
    get('[data-rename]').hidden=!done;
    nest.hidden=!(close || done || ((idle || ready) && play.ready));
    nest.textContent=done?'Play together':close?'Crack shell':(play.cracks<0?'Lay egg':'Continue')+' · '+label;
    scene().eggs(phase,data);
  }
  function invite() {
    if(!play.ready)return;
    if(play.cracks<0) {
      toy.respond('lay',signal);
      light(0,signal);
    }
  }
  function open() {
    panel.hidden=false;
    root.classList.add('atEggs');
    show('idle',play.ready>=maxEggs?'Nest full! Hatch an egg first.':
      play.egglets<eggCost?(play.ready?'Hatch your egg or earn more Egglets.':
        'Bounce into Lily Pond or finish a Food Cannon challenge and flush.'):
      'Drag the red handle in a circle or tap Turn crank.');
    if(play.ready && play.cracks>=0)hint.textContent+=' '+treasures[nextEgg(play)]+' egg · '+play.cracks+'/3.';
    if(play.ready && toy.readsTouches && play.cracks<0)hint.textContent+=' Lift Furby to lay an egg.';
    invite();
    sound.cue('open');
    back.focus({preventScroll:true});
  }
  function close(next) {
    phase='';
    drag=null;
    panel.hidden=true;
    root.classList.remove('atEggs');
    root.querySelector('canvas').focus({preventScroll:true});
    scene().eggs('',contents(),next);
  }
  function dispense(turn=0) {
    if(paused || phase!=='idle' || !makeEgg(play))return;
    store();
    show('roll','Here comes your egg!',{...contents(),turn});
    sound.cue('spin');
    back.focus({preventScroll:true});
  }
  function settled() {
    if(phase!=='roll')return;
    sound.cue('prize');
    show('ready','Egg ready! '+(play.cracks>=0?'Finish your cracked shell first.':
      toy.readsTouches?'Lift Furby or tap Lay egg.':'Tap Lay egg to bring it closer.'));
    invite();
    nest.focus({preventScroll:true});
  }
  function useNest() {
    if(paused)return;
    if(phase==='welcome')return close();
    if(!play.ready || !['idle','ready','shell'].includes(phase))return;
    const data=contents(),family=nextFamily(play),before=state.pets.length;
    const cracking=phase==='shell';
    if(cracking || play.cracks<0) {
      const earned=careStep(state,cracking?'crack':'lay');
      store();
      if(earned) {
        const name=state.pets[state.active].name;
        const reunion=before===state.pets.length;
        const award=reunion?'Reunion gift · +2 supplies':familyCount(state,family)===family.kinds.length?family.name+' complete!':family.name;
        const resting=welcome();
        show('welcome',(reunion?'Welcome back, ':'Welcome, ')+name+'! +'+earned+' ★ · '+award+resting,data);
        sound.cue('shine');
        toy.respond(['silverEgg','goldEgg','diamondEgg'][data.tier],signal);
        light(4,signal);
        back.focus({preventScroll:true});
        return;
      }
      toy.respond(cracking?'crack':'laid',signal);
    }
    sound.cue(cracking?'ratchet':'lift');
    light([7,3,5][data.tier],signal);
    show('shell',treasures[data.tier]+' egg · '+play.cracks+'/3 · '+(toy.readsTouches?'Pat Furby’s head or tap the shell.':'Tap the shell!'));
    nest.focus({preventScroll:true});
  }
  get('[data-rename]').addEventListener('click',()=>{close();rename();},{signal});
  back.addEventListener('click',()=>close(),{signal});
  spin.addEventListener('click',()=>dispense(),{signal});
  nest.addEventListener('click',useNest,{signal});
  basket.addEventListener('click',useNest,{signal});
  shell.addEventListener('click',()=>{if(phase==='shell')useNest();},{signal});
  wheel.addEventListener('click',e=>{if(!e.detail)dispense();},{signal});
  function cancel() {
    if(!drag)return;
    drag=null;
    scene().turn(0);
  }
  wheel.addEventListener('pointerdown',e=>{
    if(paused || drag || !e.isPrimary || e.button!==0)return;
    const box=wheel.getBoundingClientRect();
    const x=box.left+box.width/2,y=box.top+box.height/2;
    if(Math.hypot(e.clientX-x,e.clientY-y)<box.width*.12)return;
    wheel.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x,y,r:box.width/2,last:Math.atan2(e.clientY-y,e.clientX-x),angle:0};
  },{signal});
  wheel.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    const radius=Math.hypot(dx,dy),a=Math.atan2(dy,dx),delta=a-drag.last;
    if(radius<drag.r*.18 || radius>drag.r*2)return cancel();
    // Unwrap the seam at ±π. Backtracking must undo progress.
    const step=Math.atan2(Math.sin(delta),Math.cos(delta));
    if(Math.abs(step)>Math.PI*.6)return cancel();
    const prev=drag.angle;
    drag.angle+=step;
    drag.last=a;
    if(Math.trunc(prev*2)!==Math.trunc(drag.angle*2))sound.cue('ratchet');
    scene().turn(drag.angle);
    if(Math.abs(drag.angle)>=tau-.12)dispense(Math.sign(drag.angle)*tau);
  },{signal});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])wheel.addEventListener(event,e=>{
    if(e.pointerId===drag?.id)cancel();
  },{signal});
  window.addEventListener('blur',cancel,{signal});
  return {open,close,settled,contents,get active(){return !!phase;},
    position({x,y},radius,first) {
      if(!basket.hidden)Object.assign(basket.style,{left:first.x+'px',top:first.y+'px',width:radius*1.4+'px',height:radius*1.4+'px'});
      if(!drag && phase==='idle' && !spin.disabled) {
        Object.assign(wheel.style,{left:x+'px',top:y+'px',width:radius*2+'px',height:radius*2+'px'});
        wheel.hidden=false;
      }
    },
    pause(value){paused=value;if(value)cancel();},
    touch(parts) {
      if(phase==='shell' && parts.includes('head'))useNest();
      else if((phase==='idle'||phase==='ready') && parts.some(p=>['lift','side','tummy'].includes(p)))useNest();
    }
  };
}
