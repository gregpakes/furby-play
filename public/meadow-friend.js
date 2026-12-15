import { canUse, careFor, favouriteSnack, feedFavourite, friendshipLevel, meters, need, refresh, wish } from './progress.js';
import { cafe } from './furby.js';
import { askForShower } from './conversations.js';
import { showActions } from './action-hints.js';
import { listenForPetting, petReaction, petTouch, pokeBreaks } from './petting.js';

const moves=['tap','stroke','tickle','cuddle'];
const labels=['Pat','Stroke','Tickle','Cuddle'];

export function friendPanel(root,state,connection,store,sound,scene,signal) {
  const panel=root.querySelector('.friendPanel');
  const get=s=>panel.querySelector(s);
  const needsBreak=pokeBreaks();
  const back=get('[data-return]');
  const target=get('.friendTarget');
  const bubble=get('.friendWords');
  const feed=get('[data-pet-action=feed]');
  const toy=connection.toy;
  const fields=Object.entries(meters);
  get('.friendStats').innerHTML=fields.map(([key,label])=>
    `<div data-stat="${key}"><span>${label}</span><b></b>
       <meter aria-label="${label}" max="100"></meter></div>`).join('');
  get('.friendMoves').innerHTML=moves.map((kind,i)=>
    `<button data-pet-action="${kind}"><span aria-hidden="true">${petReaction(kind).icon}</span>${labels[i]}</button>`).join('');
  let visitor,index,lifetime,paused=false;
  function update() {
    if(!visitor)return;
    const p=visitor.pet;
    if(!p)return hints();
    const {snack,item}=favouriteSnack(p);
    const count=state.village.bag[item];
    const full=!canUse(p,item);
    feed.disabled=full || !count;
    feed.querySelector('span').textContent=cafe[snack].icon+' Feed '+cafe[snack].label.toLowerCase();
    feed.querySelector('small').textContent=(full?'Full · ':count?'Uses 1 · ':'')+count+' '+item+' left';
    get('.friendLevel').textContent='♥ Level '+friendshipLevel(p);
    get('.friendStats').querySelectorAll('meter').forEach((bar,i)=>{
      const value=Math.round(p[fields[i][0]]);
      bar.value=value;
      bar.previousElementSibling.textContent=value+'%';
    });
    root.querySelector('output b').textContent=state.stars;
    hints(item);
  }
  function hints(item) {
    const screen=item && !state.village.bag[item] ?
      'Tap the '+(item==='juice'?'bottle':'basket')+' in Apple Orchard, then collect the gift.' :
      'Swipe fast to tickle, slowly to stroke or hold to cuddle.';
    showActions(get('.friendTip'),connection,screen,
      'Pat the head, tickle the tummy or squeeze a side.'+(item && !feed.disabled?' Press the tongue to feed.':''));
  }
  function open(friend,i) {
    refresh(state);
    visitor=friend;
    index=i;
    lifetime=new AbortController();
    const p=friend.pet;
    root.classList.add('meeting');
    panel.hidden=false;
    get('h2').textContent=friend.name;
    get('.friendLevel').hidden=get('.friendStats').hidden=get('.friendCare').hidden=!p;
    get('.friendType').textContent=p?friend.outfit.role+(p.sick?' · Poorly':''):'Guest · Here to play';
    target.setAttribute('aria-label','Pet '+friend.name);
    bubble.textContent=p?(need(p)?wish(p):friend.outfit.greeting):'Let’s play!';
    update();
    scene().inspect(target);
    back.focus({preventScroll:true});
  }
  function react(kind) {
    if(!visitor || paused)return;
    const p=visitor.pet;
    const {signal}=lifetime;
    if(needsBreak(p??visitor,kind)){
      bubble.textContent='A little break, please!';
      toy.respond('look',signal);
      return;
    }
    let message,cue,earned=0;
    if(kind==='feed') {
      if(!p)return;
      const result=feedFavourite(state,visitor.slot);
      if(!result)return;
      earned=result.earned;
      message='My favourite!';
      cue='apple';
      toy.play(result.snack,signal);
    } else if(kind==='nap') {
      if(!p)return;
      earned=careFor(state,'energy',undefined,visitor.slot);
      message='Zzz…';
      cue='nap';
      toy.play('sleepy',signal);
    } else {
      const reaction=petReaction(kind);
      message=reaction.text;
      cue={tap:'call',stroke:'comfy',tickle:'tickle',cuddle:'hug'}[kind];
      if(kind==='tap' && connection.state==='connected' && askForShower(p)){
        toy.respond('askShower',signal);
        message='Shower please!';
      } else if(kind==='tickle')toy.play('tickle',signal);
      else toy.respond(reaction.voice,signal);
      if(p)careFor(state,'joy',undefined,visitor.slot);
    }
    if(p){store(kind);update();}
    scene().pet(kind);
    sound.cue(cue,index);
    bubble.textContent=message+(earned?' +'+earned+' ★':'');
  }
  const cancel=listenForPetting(target,react,signal);
  function close() {
    if(!visitor)return;
    cancel();
    lifetime.abort();
    visitor=null;
    panel.hidden=true;
    root.classList.remove('meeting');
    scene().inspect(null);
    root.querySelector('canvas').focus({preventScroll:true});
  }
  back.addEventListener('click',close,{signal});
  // Touch browsers can retarget a tap to a nearby button. Check the actual
  // coordinates and let the click finish before revealing the trail.
  let backdrop=false;
  panel.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    backdrop=document.elementFromPoint(e.clientX,e.clientY)===panel;
    if(backdrop)e.stopPropagation();
  },{signal,capture:true});
  panel.addEventListener('click',e=>{
    if(e.detail && backdrop)return close();
    const kind=e.target.closest('[data-pet-action]')?.dataset.petAction;
    if(kind)react(kind);
  },{signal});
  signal.addEventListener('abort',()=>lifetime?.abort(),{once:true});
  return {open,close,update,get active(){return !!visitor;},
    pause(value){paused=value;if(value)cancel();else update();},
    touch(parts){
      const kind=petTouch(parts);
      if(kind)react(kind);
      else if(parts.includes('mouth') && visitor.pet)react('feed');
    }
  };
}
