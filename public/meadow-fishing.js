import { careFor } from './progress.js';
import { assignment } from './village.js';

export const hookSeconds=level=>level+2;

// Landing is a second, shorter timing challenge. The model and the input
// window use the same phase lengths, including on reduced-motion screens.
export function meadowFishing(state,scene,sound,hint,save){
  let phase='',count,level,slot,guest,passes,direction,timer,deadline,remaining,advance;
  const score=()=>count+'/3 fish';
  function set(next,ms,fn){
    clearTimeout(timer);
    phase=next;
    advance=fn;
    remaining=undefined;
    scene().rod(next,ms,direction,passes);
    if(fn){
      deadline=performance.now()+ms;
      timer=setTimeout(fn,ms);
    }
  }
  function cast(){
    set('waiting',1300+Math.random()*1300,bite);
    hint('Wait for green…',score()+' · Tap the float when it dips');
  }
  function missed(message){
    set('missed',1300,cast);
    hint(message,score()+' · Casting again…');
  }
  function bite(){
    set('bite',hookSeconds(level)*1000,()=>missed('It got away!'));
    sound.cue('bubbles');
    hint('Hook now!',score()+' · Tap the green float',reel);
  }
  function swim(){
    set('swim',1450-count*240+Math.random()*350,land);
    hint('Wait for the fish','Tap when the ring turns green',reel);
  }
  function land(){
    const crossing=950-count*170+(level-1)*100;
    set('land',crossing,()=>{
      if(++passes===3)return missed('It got away!');
      direction=-direction;
      swim();
    });
    hint('Land it!',score()+' · Tap the ring',reel);
  }
  function celebrate(title){
    // Let the last tap finish before putting Replay under the same finger.
    set('won',1100,()=>{
      advance=null;
      hint(title,'Fish again ›',start);
    });
    sound.cue('prize');
    hint(title);
  }
  function reel(){
    if(remaining!==undefined)return;
    if(phase==='bite'){
      direction=Math.random()<.5?-1:1;
      passes=0;
      return swim();
    }
    if(phase==='swim')return missed('Outside the ring!');
    if(phase!=='land')return;
    count++;
    if(count<3){
      set('caught',1250,cast);
      sound.cue('shine');
      hint('Caught one!',score());
    } else {
      if(guest)return celebrate('3/3 fish with '+guest.name+'!');
      const bag=state.village.bag,before=bag.fruit;
      const stars=careFor(state,'fishing',undefined,slot);
      bag.fruit=Math.min(9999,bag.fruit+level-1);
      save();
      celebrate('3/3 fish! +'+stars+' ★ · +'+(bag.fruit-before)+' fruit');
    }
  }
  function start(){
    level=state.village.levels.fishing;
    if(!level)return;
    count=0;
    // Guests can play for fun. A helper on a trip keeps their assignment.
    scene().cast(assignment(state.village,slot)?null:slot,guest);
    cast();
  }
  return {
    get active(){return !!phase;},
    play(friend){
      if(phase && (phase!=='won' || advance))return reel();
      guest=friend && friend.slot===undefined?friend:null;
      slot=friend?.slot ?? state.active;
      start();
    },
    reel,
    pause(value){
      if(!advance)return;
      if(value && remaining===undefined){
        clearTimeout(timer);
        remaining=Math.max(0,deadline-performance.now());
      } else if(!value && remaining!==undefined){
        deadline=performance.now()+remaining;
        timer=setTimeout(advance,remaining);
        remaining=undefined;
      }
    },
    stop(){if(phase)set('');}
  };
}
