import { eggCost, makeEgg, maxEggs, rates } from './egglets.js';
import { countUsage } from './usage.js';
import { hatchWait } from './sleep.js';
import { careStep, nextEgg, starReady, homes, homeOf, familyCount, treasures } from './progress.js';
import { showActions } from './action-hints.js';

export function hatcheryArt(icon) {
  return `<section class="hatchery" aria-label="Egg Machine" hidden>
    <button data-exit-eggs>${icon('left')} World</button>
    <div class="eggBalance"><span></span><progress aria-label="Next turn" max="${eggCost}"></progress>
      <button data-swap-egg hidden></button>
    </div>
    <button data-wheel aria-label="Drag the crank in a circle"></button>
    <button data-basket aria-label="Bring first egg closer"></button>
    <button data-shell aria-label="Tap egg"></button>
    <div class="eggChoices">
      <p aria-live="polite"><span class="eggCall"></span><span class="eggTips" hidden></span></p>
      <div><button data-spin>Turn crank</button>
      <button data-station="bounce">Bounce +${rates.splash}</button>
      <button data-earn></button><button data-nest></button>
      <button data-rename>Furbling name</button></div>
    </div>
  </section>`;
}

export function meadowEggs(root,state,connection,store,sound,light,scene,welcome,rename,signal) {
  const panel=root.querySelector('.hatchery'),toy=connection.toy;
  const get=s=>panel.querySelector(s);
  const wheel=get('[data-wheel]'),spin=get('[data-spin]'),nest=get('[data-nest]'),shell=get('[data-shell]');
  const basket=get('[data-basket]'),back=get('[data-exit-eggs]'),hint=get('.eggCall'),play=state.play;
  const tau=2*Math.PI;
  const swap=get('[data-swap-egg]');
  let phase='',drag,paused=false,star=false;
  const contents=()=>star ? {star:true,count:1,marks:play.starCracks} :
    {tier:nextEgg(play),count:play.ready,marks:play.cracks};
  const layLabel=()=>star?(play.starCracks<0?'Lay star egg':'Continue star egg'):(play.cracks<0?'Lay egg':'Continue');
  function hints() {
    const tips=get('.eggTips');
    if(phase==='shell')showActions(tips,connection,'Tap the shell','Pat Furby’s head');
    else if((phase==='idle'||phase==='ready') && contents().count){
      showActions(tips,connection,'Tap '+layLabel(),'Lift Furby, squeeze a side or tap the tummy');
    } else showActions(tips,connection);
  }
  function show(next,message,data=contents()) {
    phase=panel.dataset.phase=next;
    drag=null;
    const idle=phase==='idle',ready=phase==='ready',close=phase==='shell',done=phase==='welcome';
    const waiting=(idle || ready) && data.count>0;
    hint.textContent=message;
    hints();
    get('.eggBalance span').textContent=play.egglets+' Egglets · '+eggCost+' per turn';
    get('progress').value=play.egglets;
    swap.hidden=!waiting || !play.ready || !starReady(state);
    swap.textContent=star?'Switch to nest egg':'⭐ Free star egg';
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
    basket.hidden=!waiting;
    get('[data-rename]').hidden=!done;
    nest.hidden=!(close || done || waiting);
    nest.textContent=done?'Play together':close?'Crack shell':layLabel()+(star?'':' · '+play.ready+' ready');
    scene().eggs(phase,data);
  }
  function invite() {
    const {count,marks}=contents();
    if(count && marks<0) {
      toy.respond('lay',signal);
      light(0,signal);
    }
  }
  function chooseEgg(preferStar) {
    star=starReady(state) && (preferStar || !play.ready);
    show('idle',star?'Free star egg'+(play.starCracks<0?'!':' · '+play.starCracks+'/3'):
      play.ready>=maxEggs?'Nest full! Hatch an egg first.':
      play.egglets<eggCost?(play.ready?'Hatch your egg or earn more Egglets.':
        'Bounce into Lily Pond or finish a Food Cannon challenge and flush.'):
      'Drag the red handle in a circle or tap Turn crank.');
    if(!star && play.ready && play.cracks>=0)hint.textContent+=' '+treasures[nextEgg(play)]+' egg · '+play.cracks+'/3.';
    invite();
  }
  function open(preferStar=false) {
    countUsage('eggs');
    panel.hidden=false;
    root.classList.add('atEggs');
    chooseEgg(preferStar);
    sound.cue('open');
    back.focus({preventScroll:true});
  }
  function close(next) {
    phase='';
    star=false;
    drag=null;
    panel.hidden=true;
    root.classList.remove('atEggs');
    root.querySelector('canvas').focus({preventScroll:true});
    scene().eggs('',contents(),next);
  }
  function dispense(turn=0) {
    if(paused || phase!=='idle' || !makeEgg(play))return;
    star=false;
    store();
    show('roll','Here comes your egg!',{...contents(),turn});
    sound.cue('spin');
    back.focus({preventScroll:true});
  }
  function settled() {
    if(phase!=='roll')return;
    sound.cue('prize');
    show('ready',play.cracks>=0?'Egg ready! Finish your cracked shell first.':'Egg ready!');
    invite();
    nest.focus({preventScroll:true});
  }
  function useNest() {
    if(paused)return;
    if(phase==='welcome')return close();
    const data=contents(),before=state.pets.length;
    if(!data.count || !['idle','ready','shell'].includes(phase))return;
    const cracking=phase==='shell';
    if(cracking || data.marks<0) {
      const earned=careStep(state,cracking?'crack':'lay',star);
      store();
      if(earned || state.pets.length>before) {
        const pet=state.pets[state.active],family=homes[homeOf(pet)];
        const reunion=before===state.pets.length;
        const award=reunion?'Reunion gift · +2 supplies':familyCount(state,family)===family.kinds.length?family.name+' complete!':family.name;
        const resting=welcome(reunion);
        show('welcome',(reunion?'Welcome back, ':'Welcome, ')+pet.name+'!'+(earned?' +'+earned+' ★':'')+' · '+award+resting,data);
        sound.cue('shine');
        if(star)toy.play('hello',signal);
        else toy.respond(['silverEgg','goldEgg','diamondEgg'][data.tier],signal);
        light(star?3:4,signal);
        back.focus({preventScroll:true});
        return;
      }
      if(cracking && data.marks===2) {
        hint.textContent=hatchWait;
        return;
      }
      toy.respond(cracking?'crack':'laid',signal);
    }
    sound.cue(cracking?'ratchet':'lift');
    light(star?3:[7,3,5][data.tier],signal);
    show('shell',(star?'Star':treasures[data.tier])+' egg · '+contents().marks+'/3');
    nest.focus({preventScroll:true});
  }
  get('[data-rename]').addEventListener('click',()=>{close();rename();},{signal});
  back.addEventListener('click',()=>close(),{signal});
  spin.addEventListener('click',()=>dispense(),{signal});
  swap.addEventListener('click',()=>{
    chooseEgg(!star);
    nest.focus({preventScroll:true});
  },{signal});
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
    pause(value){paused=value;if(value)cancel();else if(phase)hints();},
    touch(parts) {
      if(phase==='shell' && parts.includes('head'))useNest();
      else if((phase==='idle'||phase==='ready') && parts.some(p=>['lift','side','tummy'].includes(p)))useNest();
    }
  };
}
