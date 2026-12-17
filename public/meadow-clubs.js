import { gardenFriends, refresh } from './progress.js';
import { countUsage } from './usage.js';
import { supplyIcon } from './landmarks.js';
import { activities } from './club-games.js';
import { meadowGames } from './meadow-games.js';
import { meadowFishing, hookSeconds } from './meadow-fishing.js';
import { places, sources, supplies, outing, assignment, specialty, rank, familiarPlaces, price, build, send, gather, clubPlan, winSupplies } from './village.js';

const targets={tree:'basket',bloom:'flowers',gems:'crystals'};
const activitiesInProgress={
  fruit:'picking fruit',juice:'collecting juice',soap:'gathering soap',shampoo:'collecting shampoo',
  medicine:'finding medicine',balm:'collecting balm',fishing:'fishing',flying:'flying',diving:'diving',dance:'dancing'
};

// The trail never stops for a trip. One sign follows the object being
// inspected. The timers and physical gifts outlive that selection.
export function meadowClubs(root,state,store,sound,scene,say,signal) {
  const {village:v,pets}=state;
  const clubs=Object.keys(v.levels);
  const sign=document.createElement('button');
  sign.className='trailSign';
  sign.hidden=true;
  root.querySelector('canvas').after(sign);
  const bar=document.createElement('progress');
  bar.max=100;
  const guide=root.querySelector('.trailGuide');
  const tip=guide.querySelector('p'),resume=guide.querySelector('button');
  const pointer=root.querySelector('.trailPointer');
  let selected,extraSelected,goal,alarm,lastChange,followSign;
  let offeringTrip=false;
  const ready=new Set();
  const ring=root.querySelector('.holdRing');
  const games=meadowGames(root,state,scene,sound,save,signal,nextStep);
  const fishing=meadowFishing(state,scene,sound,hint,save);

  // Keep the next step on the trail. A player who wanders off can return
  // to a trip without the camera taking them there automatically.
  function hint(title,detail='',action){
    offeringTrip=false;
    guide.hidden=!title;
    pointer.hidden=true;
    resume.hidden=!action;
    tip.hidden=!!action;
    (action?tip:resume).textContent='';
    const el=action?resume:tip;
    el.textContent=title || '';
    if(detail){
      const line=document.createElement('small');
      line.textContent=detail;
      el.append(line);
    }
    resume.onclick=action?()=>action():null;
  }
  function nextStep(){
    if(fishing.active || games.active || !ring.hidden)return;
    const trip=ready.values().next().value || assignment(v,state.active) || Object.keys(v.trips)[0];
    if(trip){
      const title=ready.has(trip)?'Collect your gift':'Find '+pets[v.trips[trip].helper].name;
      return hint(title,places[trip].name+' ›',()=>show(trip,true));
    }
    if(v.levels.fishing && !state.wins.fishing)return hint('Go fishing ›','Catch 3 fish at Lily Pond',startFishing);
    if(v.levels.fishing){
      const next=clubs.find(id=>!v.levels[id] || !state.wins[id]);
      if(!next)return hint();
      const name=places[next].name;
      const detail=v.levels[next]?activities[next].play:'Tap the sign to repair the club';
      return hint('Go to '+name+' ›',detail,()=>show(next,true));
    }
    const plan=clubPlan(state,'fishing');
    if(!plan)return hint();
    // Leave the trail tips visible until the first gathering trip.
    if(plan.action==='build' && !pets.some(p=>p.trips))return hint();
    if(plan.action==='build')return hint('Go to Fishing ›','Repair with 1 fruit',()=>show(plan.id,true));
    hint('Tap the basket','Get fruit to fix Fishing');
    pointer.hidden=false;
  }
  function dismiss(){
    if(!selected && !fishing.active && !offeringTrip)return false;
    fishing.stop();
    sign.hidden=true;
    selected=followSign=null;
    nextStep();
    scene()?.redraw();
    return true;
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
    if(!pointer.hidden){
      const visible=x>12 && x<width-12;
      guide.hidden=!visible;
      pointer.style.visibility=visible?'':'hidden';
      pointer.style.left=Math.round(x)+'px';
      pointer.style.top=Math.round(y)+'px';
      return;
    }
    // This anchor is projected from the roof using the normal trail camera.
    const margin=Math.min(width/2,sign.offsetWidth/2+5);
    sign.style.left=Math.round(Math.max(margin,Math.min(width-margin,x)))+'px';
    const compact=width<=600 || (width<=1000 && height<=500);
    const top=compact?60:Math.min(70,height*.082)+Math.min(26,height*.026)*2+66;
    const beside=y<top+sign.offsetHeight && x>margin*2+height*.27;
    if(beside){
      sign.style.left=Math.round(x-margin-height*.26)+'px';
      y+=height*.14;
    }
    sign.classList.toggle('beside',beside);
    sign.style.top=Math.round(Math.max((beside?62:top)+sign.offsetHeight,Math.min(height-80,y)))+'px';
    sign.style.visibility=x<0 || x>width?'hidden':'';
  }
  function show(id,travel=false,item=places[id].item){
    fishing.stop();
    if(places[id].cost)goal=null;
    // A repair updates the sign in place. Hiding it for even one frame
    // would let a second tap pass through to the path behind it.
    if(selected!==id)sign.style.visibility='hidden';
    selected=id;
    extraSelected=item===places[id].extra;
    hint();
    if(travel){
      root.querySelector('canvas').focus({preventScroll:true});
      scene().visitClub(id);
    } else scene().redraw();
    if(v.trips[id])return tick(true);
    const {name,cost,action}=places[id];
    if(!cost){
      if(extraSelected){
        label('Get '+item,supplyIcon(item)+' Send a helper',()=>tap({id,extra:true}));
        return;
      }
      label(action,supplyIcon(places[id].item)+' Tap the '+targets[id],()=>tap({id}));
      sign.setAttribute('aria-label',action);
      if(id==='tree')hint('Or drag an apple into the basket');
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
        const title=verb+' '+name+(costs.length===1?'':' · '+places[source].name+' ›');
        const detail=costs.length===1?counts+' '+item+' · '+places[source].name+' ›':counts;
        label(title,detail,()=>{
          goal=id;
          show(source,true);
        });
        if(!level)hint('Get '+(n-v.bag[item])+' more '+item,'Tap the sign to visit '+places[source].name);
      } else {
        const detail=costs.length===1?supplyIcon(costs[0][0])+' Spend '+costs[0][1]+' '+costs[0][0]+' · Have '+v.bag[costs[0][0]]:counts;
        label(verb+' '+name,detail,()=>repair(id));
        if(!level)hint('Tap the sign to repair the club');
      }
    } else label(name+' · Lv '+level,'',()=>tap({id}));
    if(level){
      scene().invite(id);
      const game=activities[id];
      const play=()=>startGame(id);
      const perk=n=>game?game.perk(n):hookSeconds(n)+'s to hook';
      const reward=n=>winSupplies(n)+' '+places[id].item;
      if(bill){
        const benefit=document.createElement('small');
        benefit.textContent=perk(level+1)+' · '+reward(level+1)+' per win';
        sign.append(benefit);
      } else label(name+' · Lv '+level,'',play);
      hint((game?.play || 'Go fishing')+' ›','Lv '+level+' · '+perk(level)+' · '+reward(level),play);
    }
  }

  function tripSign(id,p,{item,amount}){
    const reward='+'+amount+' '+supplyIcon(item)+' '+item+(places[id].cost?' +1 ★':'');
    if(ready.has(id)){
      label('Collect gifts',reward,()=>collect(id));
      return hint('Tap the wrapped gift');
    }
    const title=p.name+' is '+activitiesInProgress[places[id].cost?id:item];
    label(title,reward);
    bar.setAttribute('aria-label',title);
    sign.insertBefore(bar,sign.querySelector('small'));
    if(places[id].cost)hint((activities[id]?.play || 'Go fishing')+' ›','Play while you wait',()=>startGame(id));
    else hint('A gift will appear here','You can explore while you wait');
  }
  // Only the visible trip needs progress updates. Every gift still has
  // a deadline, even after the player swipes away or reloads a save.
  function tick(showSign=false){
    clearTimeout(alarm);
    const now=Date.now();
    let next=Infinity;
    for(const [id,trip] of Object.entries(v.trips)){
      const left=trip.end-now;
      if(left<=0 && !ready.has(id)){
        ready.add(id);
        scene().ready(id,true);
        if(!selected)nextStep();
        else if(selected===id)showSign=true;
      }
      if(left>0)next=Math.min(next,left);
      if(id!==selected)continue;
      const p=pets[trip.helper],plan=outing(v,id,p);
      if(showSign)tripSign(id,p,plan);
      if(left>0){
        const duration=plan.seconds*1000;
        bar.value=Math.max(0,Math.floor(100*(duration-left)/duration));
        next=Math.min(next,duration/100);
      }
    }
    if(Number.isFinite(next))alarm=setTimeout(tick,next);
  }
  function available(id){
    const can=i=>!pets[i].sleep && !assignment(v,i) && !(places[id].cost && pets[i].sick);
    return can(state.active)?state.active:gardenFriends(state).find(can);
  }
  function explain(id,slot=state.active){
    hint();
    if(pets[slot].sleep)return say(pets[slot].name+' is sleeping');
    const busy=assignment(v,slot);
    if(busy){
      label('Find '+pets[slot].name,places[busy].name+' ›',()=>show(busy,true));
      say(pets[slot].name+' is helping at '+places[busy].name);
    } else say(pets[slot].name+' needs care before visiting '+places[id].name);
  }
  function save(){
    store();
    root.querySelector('output b').textContent=state.stars;
  }
  function commit(id,action){
    lastChange={id,action,time:performance.now()};
    save();
    sound.cue({repair:'shine',collect:'prize',send:'call'}[action]);
  }
  const repeated=id=>lastChange?.id===id && performance.now()-lastChange.time<450;
  function repair(id){
    if(repeated(id) || !build(state,id))return;
    commit(id,'repair');
    scene().rebuild(id);
    show(id);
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
      if(back){
        label('Go to '+places[back].name+' ›','+'+reward.amount+' '+reward.item+' collected',()=>show(back,true));
        hint('Tap the sign to visit '+places[back].name);
      }
      else dismiss();
      goal=null;
    }
    if(places[id].cost || !selected)say('+'+reward.amount+' '+reward.item+(places[id].cost?' · +1 ★':''));
    tick();
  }
  function start(id,extra,slot){
    if(slot===undefined || pets[slot].sleep)return explain(id,slot);
    refresh(state);
    if(!send({...state,active:slot},id,Date.now(),extra?places[id].extra:places[id].item))return explain(id,slot);
    commit(id,'send');
    countUsage('trips');
    scene().dispatch(id,slot);
    if(id==='tree' && !extra)scene().pickFruit();
    show(id);
  }
  function startFishing(friend=scene().player()){
    if(friend.pet?.sleep)return say(friend.name+' is sleeping');
    sign.hidden=true;
    selected=followSign=goal=null;
    fishing.play(friend);
    countUsage('fishing');
  }
  function startGame(id,friend=scene().player()){
    if(id==='fishing')return startFishing(friend);
    if(friend.pet?.sleep)return say(friend.name+' is sleeping');
    if(!v.levels[id])return;
    sign.hidden=true;
    selected=followSign=goal=null;
    hint();
    games.play(id,friend);
    countUsage(id);
  }
  function hover(friend,place){
    ring.hidden=true;
    if(!friend)return nextStep();
    const {id}=place;
    const busy=assignment(v,friend.slot);
    if(busy){
      hint(friend.name+' is helping at '+places[busy].name);
      return false;
    }
    if(!places[id].cost && friend.slot===undefined){
      hint('Choose one of your own Furblings');
      return false;
    }
    const action=place.extra?'Get '+places[id].extra:
      v.levels[id]===0?'Inspect '+places[id].name:
      id==='fishing'?'Hold here to fish':activities[id]?.play || places[id].action;
    hint(action,friend.name+(friend.slot===undefined?' · Just for fun':''));
    ring.hidden=false;
    ring.setAttribute('aria-label',action);
    return true;
  }
  function progress(q,fraction){
    if(ring.hidden)return;
    const value=Math.floor(fraction*100);
    ring.style.setProperty('--fill',value+'%');
    ring.setAttribute('aria-valuenow',value);
    ring.style.left=Math.max(23,Math.min(root.clientWidth-23,q.x))+'px';
    ring.style.top=(q.y<66?q.y+46:q.y-46)+'px';
  }
  function arrive(place,friend){
    ring.hidden=true;
    if(v.levels[place.id])return startGame(place.id,friend);
    drop(place,friend.slot);
  }
  function offerTrip(place,friend){
    const {id}=place;
    if(!v.levels[id] || friend.slot===undefined || v.trips[id] || assignment(v,friend.slot))return;
    hint('Send '+friend.name+' on a trip?',places[id].name+' · '+outing(v,id,pets[friend.slot]).seconds+'s',
      ()=>drop(place,friend.slot));
    offeringTrip=true;
  }
  // A scout can suggest their speciality. Other helpers remember a place
  // after two gifts. Never replace trip progress or send a helper on a timer.
  const offered=new WeakSet();
  function suggest({pet,slot}){
    if(offeringTrip || selected || offered.has(pet) || pet.sick || Object.keys(v.trips).length)return;
    const id=rank(pet)>=2?sources[specialty(pet)]:familiarPlaces(state,slot)[0];
    if(!id)return;
    offered.add(pet);
    hint('Send '+pet.name+' to '+places[id].name+'?',places[id].action+' ›',()=>{
      if(pet.sleep || pet.away || assignment(v,slot) || v.trips[id])return dismiss();
      show(id,true);
      start(id,false,slot);
    });
    offeringTrip=true;
  }
  function tap({id,extra,rod,helper}){
    if(rod)return startFishing();
    if(repeated(id) && lastChange.action==='collect')return;
    if(v.trips[id]){
      show(id);
      if(ready.has(id))collect(id);
    } else if(v.levels[id]===0 || (places[id].cost && selected!==id))show(id);
    else if(places[id].cost && !helper)startGame(id);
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
  pointer.addEventListener('click',()=>tap({id:'tree'}),{signal});
  signal.addEventListener('abort',()=>{clearTimeout(alarm);fishing.stop();});
  return {tap,dismiss,position,find,go(id,item){goal=null;show(id,true,item);},fishing,games,hover,progress,arrive,offerTrip,suggest,nextStep,
    sendHelper(){tap({id:selected,helper:true,extra:extraSelected});},
    get target(){return selected;},
    get anchor(){return selected || (!pointer.hidden?'tree':null);},
    stop(){clearTimeout(alarm);games.stop();ring.hidden=true;fishing.stop();sign.hidden=true;hint();},
    restore(){
      for(const [id,{helper}] of Object.entries(v.trips))scene().dispatch(id,helper,true);
      tick();
      nextStep();
      scene().redraw();
    }
  };
}
