import { eggCost } from './egglets.js';
import { careStep,recipes } from './progress.js';
import { showActions } from './action-hints.js';

// Both entrances use the same meal, pending surprise and egg inventory as
// World → Care. Save each step before the animation, even on a quick exit.
export function meadowToilet(root,state,connection,store,sound,setScene,signal) {
  const panel=root.querySelector('.meadowToilet');
  const exit=panel.querySelector('[data-leave]');
  const help=panel.querySelector('p');
  const button=panel.querySelector('[data-use]');
  const canvas=root.querySelector('canvas');
  const toy=connection.toy;
  let phase='',press,earned=0,gain=0,play,guest;
  function controls(next) {
    phase=next;
    const surprise=recipes[play.meal]?.[5] || 'Rainbow';
    const mealTip=play.pending?'Finish the '+recipes[play.pending][1]+' game in the Food Cannon.':
      'Hungry! Tap Apple in the Food Cannon, then tap the red handle.';
    const funded=play.egglets>=eggCost || play.ready;
    const [message,label]={
      empty:[mealTip,'Food Cannon'],
      hold:['Keep Furby off the glass.', 'I’m holding Furby'],
      ready:['','Help Furbling go'],
      reveal:['What’s in the bubbles?'],
      prize:[surprise+'!','Flush'],
      swirl:['Whoosh!'],
      clean:guest?['All clean! Guests play without earning Egglets.','Back to World']:
        ['+'+gain+' Egglets · '+play.egglets+' Egglets total · +'+earned+' ★',funded?'Egg Machine':'Food Cannon']
    }[next];
    if(next==='empty')button.dataset.station='cannon';
    else if(next==='clean' && !guest)button.dataset.station=funded?'machine':'cannon';
    else delete button.dataset.station;
    help.textContent=message;
    const moves={
      hold:['Tap the bowl','Lift Furby or gently grip a side'],
      ready:['Tap the bowl','Gently squeeze a side or tap the tummy'],
      prize:['Swipe down to flush','Wiggle the antenna']
    }[phase];
    if(moves){
      const tips=document.createElement('span');
      showActions(tips,connection,...moves);
      help.append(tips);
    }
    button.hidden=!label;
    button.textContent=label??'';
  }
  function open(friend,pickedUp) {
    guest=!!friend.guestPlay;
    play=friend.guestPlay??state.play;
    root.classList.add('atToilet');
    panel.hidden=false;
    const start=toy.readsTouches && !pickedUp && !toy.holding?'hold':'ready';
    controls(play.flush?'prize':play.meal?start:'empty');
    setScene(phase,play.meal);
    if(phase==='hold')toy.respond('toiletTime',signal);
    if(phase==='ready' && toy.readsTouches)toy.respond('squeezePlease',signal);
    sound.cue('open');
    exit.focus({preventScroll:true});
  }
  function close(next) {
    phase='';
    press=null;
    panel.hidden=true;
    root.classList.remove('atToilet');
    canvas.focus({preventScroll:true});
    setScene('',null,next);
  }
  function use() {
    if(phase==='clean' && guest)return close();
    if(phase==='hold') {
      controls('ready');
      setScene(phase,play.meal);
      toy.respond('squeezePlease',signal);
      return;
    }
    if(phase!=='ready' && phase!=='prize')return;
    const flushing=phase==='prize';
    const meal=play.meal;
    if(guest) {
      play.flush=!flushing;
      if(flushing)play.meal='';
    } else {
      const before=play.egglets;
      earned=careStep(state,flushing?'flush':'squeeze');
      gain=play.egglets-before;
      store();
      root.querySelector('output b').textContent=state.stars;
    }
    controls(flushing?'swirl':'reveal');
    setScene(phase,meal);
    sound.cue(flushing?'flush':'bubbles');
    toy.respond(flushing?'flush':'strain',signal);
  }
  exit.addEventListener('click',()=>close(),{signal});
  button.addEventListener('click',use,{signal});
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || !['hold','ready','prize'].includes(phase))return;
    const {width,height}=canvas.getBoundingClientRect();
    if(Math.hypot(e.clientX-width/2,e.clientY-height/2)>.42*Math.min(width,height))return;
    e.preventDefault();
    press={id:e.pointerId,y:e.clientY,phase};
    canvas.setPointerCapture(e.pointerId);
  },{signal});
  function release(e){
    if(press?.id!==e.pointerId)return;
    const gesture=press;
    press=null;
    if(e.type==='pointerup' && gesture.phase===phase && (phase!=='prize' || e.clientY-gesture.y>28))use();
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release,{signal});
  return {open,close,get active(){return !!phase;},
    refresh(){if(phase)controls(phase);},
    settled(next) {
      controls(next);
      sound.cue(next==='clean'?'shine':'prize');
      if(next==='prize')toy.respond('finished',signal);
    },
    touch(parts) {
      // Some pickups only register a grip. One packet can confirm the
      // pickup OR help Furby go, never both.
      const grip=parts.includes('side') || parts.includes('tummy');
      if(phase==='hold' && (parts.includes('lift') || grip))use();
      else if(phase==='ready' && grip)use();
      else if(phase==='prize' && parts.includes('antenna'))use();
    }
  };
}
