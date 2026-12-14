import { careFor } from './progress.js';
import { assignment } from './village.js';

export const reelSeconds=level=>level+2;

// A session only owns the current cast. Leaving the pond never collects a
// helper's trip or spends supplies. Only the third catch records a win.
export function meadowFishing(state,scene,sound,hint,save){
  let phase='',count,level,slot,timer,deadline,remaining,advance;
  const score=()=>count+'/3 fish';
  function set(next){
    clearTimeout(timer);
    advance=null;
    phase=next;
    scene().rod(next);
  }
  function later(ms,fn){
    advance=fn;
    deadline=performance.now()+ms;
    timer=setTimeout(fn,ms);
  }
  function cast(){
    set('waiting');
    hint('Wait for green…',score()+' · Tap the float when it dips');
    later(1300+Math.random()*1300,bite);
  }
  function bite(){
    set('bite');
    sound.cue('bubbles');
    hint('Reel now!',score()+' · Tap the green float',reel);
    later(reelSeconds(level)*1000,()=>{
      set('missed');
      hint('It got away!',score()+' · Casting again…');
      later(1100,cast);
    });
  }
  function reel(){
    if(phase!=='bite')return;
    count++;
    if(count<3){
      set('caught');
      sound.cue('shine');
      hint('Caught one!',score());
      later(1250,cast);
    } else {
      set('won');
      const bag=state.village.bag,before=bag.fruit;
      const stars=careFor(state,'fishing',undefined,slot);
      bag.fruit=Math.min(9999,bag.fruit+level-1);
      save();
      sound.cue('prize');
      hint('3/3 fish! +'+stars+' ★ · +'+(bag.fruit-before)+' fruit','Fish again ›',start);
    }
  }
  function start(){
    if(!state.village.levels.fishing)return;
    slot=state.active;
    level=state.village.levels.fishing;
    count=0;
    // Leave a helper at their assigned stop until their gift is collected.
    scene().cast(assignment(state.village,slot)?null:slot);
    cast();
  }
  return {
    get active(){return !!phase;},
    play(){
      if(!phase || phase==='won')start();
      else reel();
    },
    reel,
    pause(value){
      if(!advance)return;
      if(value && remaining===undefined){
        clearTimeout(timer);
        remaining=Math.max(0,deadline-performance.now());
      } else if(!value && remaining!==undefined){
        later(remaining,advance);
        remaining=undefined;
      }
    },
    stop(){
      if(phase)set('');
      remaining=undefined;
    }
  };
}
