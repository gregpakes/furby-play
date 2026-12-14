import { gardenFriends, refresh } from './progress.js';
import { supplyIcon } from './landmarks.js';
import { places, sources, outing, assignment, price, build, send, gather } from './village.js';

// The trail never stops for a trip. One sign follows the object being
// inspected. The timers and physical gifts outlive that selection.
export function meadowClubs(root,state,store,sound,scene,say,signal) {
  const {village:v,pets}=state;
  const clubs=Object.keys(v.levels);
  const sign=document.createElement('button');
  sign.className='trailSign';
  sign.hidden=true;
  root.querySelector('canvas').after(sign);
  const bag=document.querySelector('#worldMenu .packStock');
  let selected,goal,alarm,lastChange,followSign;
  const ready=new Set();

  function stock(){
    bag.innerHTML=Object.entries(v.bag).map(([item,n])=>`<span>${supplyIcon(item)} ${n}</span>`).join('');
  }
  root.querySelector('#worldMenuButton').addEventListener('click',stock,{signal});
  function dismiss(){
    sign.hidden=true;
    selected=followSign=null;
  }
  function label(title,detail,action){
    sign.removeAttribute('aria-label');
    sign.textContent=title;
    if(detail)sign.insertAdjacentHTML('beforeend','<small>'+detail+'</small>');
    sign.disabled=!action;
    sign.hidden=false;
    followSign=action;
  }
  function position({x,y},width,height){
    // This anchor is projected from the roof using the normal trail camera.
    sign.style.left=Math.round(Math.max(90,Math.min(width-90,x)))+'px';
    sign.style.top=Math.round(Math.max(127,Math.min(height-80,y)))+'px';
    sign.style.visibility=x<0 || x>width?'hidden':'';
  }
  function show(id,travel=false){
    if(places[id].cost)goal=null;
    // A repair updates the sign in place. Hiding it for even one frame
    // would let a second tap pass through to the path behind it.
    if(selected!==id)sign.style.visibility='hidden';
    selected=id;
    if(travel){
      root.querySelector('canvas').focus({preventScroll:true});
      scene().visit(id);
    } else scene().redraw();
    if(v.trips[id])return tick();
    const {name,cost,action}=places[id];
    if(!cost){
      label('',supplyIcon(places[id].item),()=>tap({id}));
      sign.setAttribute('aria-label',action);
      say(id==='tree'?'Drag an apple into the basket':'Tap the '+name.toLowerCase());
      return;
    }
    const bill=price(v,id);
    const level=v.levels[id];
    if(bill){
      const costs=Object.entries(bill);
      const missing=costs.find(([item,n])=>v.bag[item]<n);
      const counts=costs.map(([item,n])=>supplyIcon(item)+' '+v.bag[item]+'/'+n).join(' ');
      const verb=level?'Upgrade':'Repair';
      if(missing){
        const [item,n]=missing,source=sources[item];
        const title=costs.length===1?verb+' '+name:name+' · '+places[source].name+' ›';
        const detail=costs.length===1?counts+' '+places[source].name+' ›':counts;
        label(title,detail,()=>{
          goal=id;
          show(source,true);
        });
        say((n-v.bag[item])+' more '+item+' · '+places[source].name);
      } else {
        const detail=costs.length===1?supplyIcon(costs[0][0])+' '+costs[0][1]+' · Have '+v.bag[costs[0][0]]:counts;
        label(verb+' '+name,detail,()=>repair(id));
      }
    } else label(name+' · Lv '+level,'',()=>tap({id}));
    if(level){
      const helper=available(id);
      if(helper!==undefined)say('Tap '+name+' to send '+pets[helper].name,3900);
      else say('Tap the club to check your helper');
    }
  }

  // Wake for visible countdown seconds and for the next present, even
  // after the player has swiped away or returned to a saved trip.
  function tick(){
    clearTimeout(alarm);
    const now=Date.now();
    let next=Infinity;
    for(const [id,trip] of Object.entries(v.trips)){
      const left=Math.max(0,Math.ceil((trip.end-now)/1000));
      if(!left && !ready.has(id)){
        ready.add(id);
        scene().ready(id,true);
      }
      if(left)next=Math.min(next,trip.end-(id===selected?left-1:0)*1000);
      if(id!==selected)continue;
      const p=pets[trip.helper],{item,amount}=outing(v,id,p);
      label(left?p.name+' · '+left+'s':'Collect gifts','+'+amount+' '+supplyIcon(item)+(places[id].cost?' +1 ★':''),left?null:()=>collect(id));
    }
    if(Number.isFinite(next))alarm=setTimeout(tick,Math.max(1,next-now));
  }
  function available(id){
    const can=i=>!assignment(v,i) && !(places[id].cost && pets[i].sick);
    return can(state.active)?state.active:gardenFriends(state).find(can);
  }
  function explain(id,slot=state.active){
    const busy=assignment(v,slot);
    if(busy){
      label('Find '+pets[slot].name,places[busy].name+' ›',()=>show(busy,true));
      say(pets[slot].name+' is helping at '+places[busy].name);
    } else say(pets[slot].name+' needs care before visiting '+places[id].name);
  }
  function commit(id,action){
    lastChange={id,action,time:performance.now()};
    store();
    root.querySelector('output b').textContent=state.stars;
    sound.cue({repair:'shine',collect:'prize',send:'call'}[action]);
  }
  const repeated=id=>lastChange?.id===id && performance.now()-lastChange.time<450;
  function repair(id){
    if(repeated(id) || !build(v,id))return;
    commit(id,'repair');
    scene().rebuild(id);
    show(id);
    say(places[id].name+(v.levels[id]===1?' is open!':' · Level '+v.levels[id])+' Tap to send a friend.');
  }
  function collect(id){
    refresh(state);
    const reward=gather(state,id);
    if(!reward)return;
    commit(id,'collect');
    ready.delete(id);
    scene().ready(id,false);
    if(places[id].cost)show(id);
    else {
      const back=goal || clubs.find(key=>price(v,key)?.[reward.item]);
      if(back)label(places[back].name+' ›','',()=>show(back,true));
      else dismiss();
      goal=null;
    }
    say('+'+reward.amount+' '+reward.item+(places[id].cost?' · +1 ★':''));
    tick();
  }
  function start(id,extra,slot){
    if(slot===undefined)return explain(id);
    refresh(state);
    if(!send({...state,active:slot},id,Date.now(),extra?places[id].extra:places[id].item))return explain(id,slot);
    commit(id,'send');
    scene().dispatch(id,slot);
    if(id==='tree' && !extra)scene().pickFruit();
    show(id);
    say(pets[slot].name+' → '+places[id].name);
  }
  function tap({id,extra}){
    if(repeated(id) && lastChange.action==='collect')return;
    if(v.trips[id]){
      show(id);
      if(ready.has(id))collect(id);
    } else if(v.levels[id]===0 || (places[id].cost && selected!==id))show(id);
    else {
      if(selected!==id)show(id);
      start(id,extra,available(id));
    }
  }
  function drop({id,extra},slot){
    if(slot===undefined)return say('Guests can’t go on trips');
    if(v.trips[id] || v.levels[id]===0 || repeated(id))return show(id);
    show(id);
    start(id,extra,slot);
  }
  function find(cycle=false){
    const readyTrip=Object.keys(v.trips).find(key=>v.trips[key].end<=Date.now());
    const id=(cycle || selected)?clubs[(clubs.indexOf(selected)+1)%clubs.length]:
      readyTrip || assignment(v,state.active) || 'fishing';
    show(id,true);
  }
  sign.addEventListener('click',()=>{
    if(repeated(selected) && lastChange.action==='repair')return;
    followSign?.();
  },{signal});
  signal.addEventListener('abort',()=>clearTimeout(alarm));
  return {tap,drop,dismiss,position,find,
    get target(){return selected;},
    stop(){clearTimeout(alarm);dismiss();},
    restore(){
      for(const [id,{helper}] of Object.entries(v.trips))scene().dispatch(id,helper);
      tick();
    }
  };
}
