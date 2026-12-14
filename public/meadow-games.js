import { activities, clubRound } from './club-games.js';
import { careFor } from './progress.js';
import { places } from './village.js';

const instructions={
  flying:['Hold to take off','Hold to climb · Release to glide'],
  diving:['Tap a pearl to swim','Drag to steer · Avoid jellyfish'],
  dance:['Tap to start the beat','Tap left or right as stars hit the pads']
};
const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
export function meadowGames(root,state,scene,sound,save,signal,leave){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=root.querySelector('canvas');
  const hud=root.querySelector('.clubRound');
  const score=hud.querySelector('b'),detail=hud.querySelector('span');
  const status=hud.querySelector('p'),prompt=hud.querySelector('small');
  const again=hud.querySelector('[data-replay-club]');
  let round,friend,pointer,lastCount,beat;
  const keys=new Set();

  function play(id,player){
    friend=player;
    round=clubRound(id,state.village.levels[id]);
    lastCount=beat=0;
    root.classList.add('playingClub');
    hud.hidden=false;
    again.hidden=true;
    delete hud.dataset.result;
    hud.dataset.club=id;
    const {s}=round;
    status.textContent=instructions[id][0];
    prompt.textContent=id==='dance' && reduced.matches?
      'Tap the star’s side when it turns gold':instructions[id][1];
    scene().game(id,player);
    canvas.focus({preventScroll:true});
    update(0);
  }
  function release(){
    round?.release();
    pointer=null;
    keys.clear();
  }
  function stop(){
    if(!round)return;
    release();
    round=null;
    scene().endGame();
    hud.hidden=true;
    root.classList.remove('playingClub');
    canvas.focus({preventScroll:true});
    leave();
  }
  function finish(s){
    release();
    const win=s.score===activities[s.id].goal;
    // Lock the result once. Only the presentation clock runs from here on.
    s.ending={time:0,won:win};
    hud.dataset.result=win?'won':'lost';
    sound.cue(win?'prize':'dislike');
    if(win && friend.slot!==undefined){
      const item=places[s.id].item,bag=state.village.bag,old=bag[item];
      const stars=careFor(state,s.id,undefined,friend.slot);
      bag[item]=Math.min(9999,bag[item]+s.level-1);
      save();
      status.textContent='You won! +'+stars+' ★ · +'+(bag[item]-old)+' '+item;
    } else status.textContent=win?'You won with '+friend.name+'!':
      {dance:'Beat finished',diving:'Out of air',flying:'Three missed hoops'}[s.id];
    prompt.textContent=win?'':{
      dance:'Tap when the pad turns gold',
      diving:'Steer around jellyfish to save air',
      flying:'Try short taps to stay level'
    }[s.id];
    // Avoid a final tap starting another game under the same finger.
    again.hidden=!reduced.matches;
  }
  function update(dt){
    const {s}=round;
    if(s.ending){
      s.ending.time+=dt;
      if(again.hidden && (reduced.matches || s.ending.time>=1.15))again.hidden=false;
      return s;
    }
    const {id}=s,{goal,unit}=activities[id];
    if(id==='diving' && keys.size){
      let x=0,y=0;
      for(const key of keys){x+=arrows[key][0];y+=arrows[key][1];}
      round.press(s.x+x*1.4,s.y+y*1.4);
    }
    round.step(dt);
    if(id==='dance' && beat<s.beats.length && s.time>=s.beats[beat].at){
      sound.cue('danceBeat',beat++);
    }
    if(!s.finished && lastCount!==s.score+s.misses){
      lastCount=s.score+s.misses;
      sound.cue(s.hit?'shine':'dislike');
    }
    const progress=s.score+'/'+goal+' '+unit;
    if(score.textContent!==progress)score.textContent=progress;
    const value=id==='diving'?Math.ceil(s.air)+'s air':id==='dance'?
      (s.beats.length-s.next)+' left':(3-s.misses)+' lives';
    if(detail.textContent!==value)detail.textContent=value;
    if(s.finished)finish(s);
    else if(s.started){
      const title=s.until>s.time?s.feedback:places[id].name+' · Lv '+s.level;
      if(status.textContent!==title)status.textContent=title;
    }
    return s;
  }

  function steer(e){
    const bounds=canvas.getBoundingClientRect();
    round.press(...scene().gamePoint({x:e.clientX-bounds.left,y:e.clientY-bounds.top}));
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!round || !e.isPrimary || e.button!==0 || round.s.finished)return;
    canvas.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    steer(e);
    if(round.s.finished)update(0);
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if(pointer===e.pointerId && round?.s.id==='diving')steer(e);
  },{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(type,e=>{if(pointer===e.pointerId)release();},{signal});
  }
  function key(e){
    if(e.key==='Escape')return stop();
    if(e.target!==canvas || !(e.key in arrows || e.key===' '))return;
    e.preventDefault();
    if(e.repeat)return;
    if(round.s.id==='diving' && arrows[e.key])keys.add(e.key);
    else round.press(e.key==='ArrowLeft'?-1:1,0);
    if(round.s.finished)update(0);
  }
  window.addEventListener('keyup',e=>{
    if(!round)return;
    keys.delete(e.key);
    if(e.key===' ' || e.key in arrows)round.release();
  },{signal});
  window.addEventListener('blur',release,{signal});
  hud.querySelector('[data-leave]').addEventListener('click',stop,{signal});
  again.addEventListener('click',()=>play(round.s.id,friend),{signal});
  return {play,stop,key,release,update,get active(){return !!round;}};
}
