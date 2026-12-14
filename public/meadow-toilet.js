import { eggCost } from './egglets.js';
import { careStep,recipes } from './progress.js';

// Both entrances use the same meal, pending surprise and egg inventory as
// World → Care. Save each step before the animation, even on a quick exit.
export function meadowToilet(root,state,connection,store,sound,setScene,signal) {
  const panel=root.querySelector('.meadowToilet');
  const exit=panel.querySelector('[data-leave]');
  const help=panel.querySelector('p');
  const button=panel.querySelector('[data-use]');
  const canvas=root.querySelector('canvas');
  const toy=connection.toy;
  let phase='',press,earned=0,gain=0;
  function controls(next) {
    phase=next;
    const surprise=recipes[state.play.meal]?.[5] || 'Rainbow';
    const funded=state.play.egglets>=eggCost || state.play.ready;
    const [message,label]={
      empty:['Hungry! Feed a friend first.','Food Cannon'],
      hold:['Lift Furby above the bowl. Keep Furby off the glass.', 'I’m holding Furby'],
      ready:[toy.readsTouches?'Gently squeeze a side or tap the bowl.':'Tap the bowl to help Furby go.','Help Furby go'],
      reveal:['What’s in the bubbles?'],
      prize:[surprise+'! '+(toy.readsTouches?'Wiggle the antenna or tap Flush.':'Swipe down to flush.'),'Flush'],
      swirl:['Whoosh!'],
      clean:['+'+gain+' Egglets · '+state.play.egglets+' Egglets total · +'+earned+' ★',funded?'Egg Machine':'Food Cannon']
    }[next];
    if(next==='clean')button.dataset.station=funded?'machine':'cannon';
    else delete button.dataset.station;
    help.textContent=message;
    button.hidden=!label;
    button.textContent=label??'';
  }
  function open() {
    root.classList.add('atToilet');
    panel.hidden=false;
    const start=toy.readsTouches?'hold':'ready';
    controls(state.play.flush?'prize':state.play.meal?start:'empty');
    setScene(phase,state.play.meal);
    if(phase==='hold')toy.respond('toiletTime',signal);
    sound.cue('open');
    exit.focus({preventScroll:true});
  }
  function close(toFood=false) {
    phase='';
    press=null;
    panel.hidden=true;
    root.classList.remove('atToilet');
    setScene('',null,toFood);
    canvas.focus({preventScroll:true});
  }
  function use() {
    if(phase==='empty')return close(true);
    if(phase==='hold') {
      controls('ready');
      setScene(phase,state.play.meal);
      toy.respond('squeezePlease',signal);
      return;
    }
    if(phase!=='ready' && phase!=='prize')return;
    const flushing=phase==='prize';
    const meal=state.play.meal;
    const before=state.play.egglets;
    earned=careStep(state,flushing?'flush':'squeeze');
    gain=state.play.egglets-before;
    store();
    root.querySelector('output b').textContent=state.stars;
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
    settled(next) {
      controls(next);
      sound.cue(next==='clean'?'shine':'prize');
      if(next==='prize')toy.respond('finished',signal);
    },
    touch(parts) {
      // A pickup is only a cue to ask for a squeeze. It cannot tell us
      // where the toy is, so players can confirm with the button as well.
      if(phase==='hold' && parts.includes('lift'))use();
      else if(phase==='ready' && (parts.includes('side') || parts.includes('tummy')))use();
      else if(phase==='prize' && parts.includes('antenna'))use();
    }
  };
}
