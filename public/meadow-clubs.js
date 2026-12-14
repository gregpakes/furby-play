import { gardenFriends, refresh } from './progress.js';
import { supplyIcon } from './landmarks.js';
import { places, sources, outing, assignment, price, build, send, gather } from './village.js';

const goods=(item,n)=>`<span>${supplyIcon(item)} ${n}</span>`;

export function meadowClubs(root,state,store,sound,scene,signal) {
  const {village:v,pets}=state;
  const panel=document.createElement('section');
  panel.className='meadowClubs';
  panel.hidden=true;
  panel.setAttribute('aria-label','Trips & clubs');
  panel.innerHTML=`
    <div class="clubHead">
      <button data-leave>‹ World</button>
      <select aria-label="Visit a place"></select>
    </div>
    <div class="clubBody">
      <div class="clubBag" aria-label="Bag"></div>
      <p aria-live="polite"></p>
      <div class="clubTrip"></div>
      <div class="clubBill"></div>
      <button data-return></button>
    </div>`;
  root.append(panel);
  const find=selector=>panel.querySelector(selector);
  const picker=find('select'),exit=find('[data-leave]'),back=find('[data-return]');
  const ids=[...Object.keys(v.levels),...Object.keys(places).filter(id=>!places[id].cost)];
  for(const id of ids)picker.add(new Option(places[id].name,id));
  let selected,helper,alarm,lastTap;
  const route=[];
  const present=gardenFriends(state);

  function tick() {
    clearTimeout(alarm);
    const now=Date.now();
    let next=Infinity;
    for(const option of picker.options){
      const id=option.value,trip=v.trips[id],level=v.levels[id];
      const left=trip?Math.max(0,Math.ceil((trip.end-now)/1000)):0;
      const badge=trip?(left?left+'s':'Ready!'):level===0?'Repair':level?'Lv '+level:'';
      const title=places[id].name+(badge?' · '+badge:'');
      if(option.text!==title)option.text=title;
      if(left)next=Math.min(next,trip.end-(left-1)*1000);
      if(trip && id===selected) {
        const collect=find('[data-task=collect]');
        collect.disabled=!!left;
        collect.textContent=left?'Back in '+left+'s':'Collect gifts';
      }
    }
    if(Number.isFinite(next))alarm=setTimeout(tick,Math.max(1,next-now));
  }
  function draw(news='') {
    const {cost,action,extra}=places[selected],trip=v.trips[selected];
    const level=v.levels[selected],bill=price(v,selected);
    find('.clubBag').innerHTML=Object.entries(v.bag).map(([k,n])=>goods(k,n)).join('');
    find('p').textContent=news || (level===0?'Repair the club to send a friend.':
      level?places[selected].name+' club · Level '+level:'');
    const tasks=find('.clubTrip');
    tasks.replaceChildren();
    if(level!==0) {
      const {item,amount,seconds}=outing(v,selected,pets[trip?.helper ?? helper]);
      const reward='+'+amount+' '+item+(cost?' · +1 ★':'');
      if(trip) {
        const title=document.createElement('span');
        title.textContent=pets[trip.helper].name+' · '+reward;
        tasks.append(title);
        tasks.insertAdjacentHTML('beforeend','<button data-task="collect"></button>');
      } else {
        const choose=document.createElement('select');
        choose.setAttribute('aria-label','My helper');
        for(const slot of present){
          const busy=assignment(v,slot);
          const reason=busy?'Helping at '+places[busy].name:cost && pets[slot].sick?'Poorly':'';
          choose.add(new Option(pets[slot].name+(reason?' · '+reason:''),slot));
        }
        choose.value=String(helper);
        choose.onchange=()=>{
          helper=Number(choose.value);
          draw();
          find('.clubTrip select').focus({preventScroll:true});
        };
        tasks.append(choose);
        const busy=assignment(v,helper);
        if(busy)tasks.insertAdjacentHTML('beforeend',`<button data-travel="${busy}">Visit ${places[busy].name} ›</button>`);
        else if(cost && pets[helper].sick)tasks.insertAdjacentHTML('beforeend','<span>Choose another friend or help them recover in Play.</span>');
        else {
          tasks.insertAdjacentHTML('beforeend',`<button data-task="send">${action} · ${reward} · ${seconds}s</button>`);
          if(extra)tasks.insertAdjacentHTML('beforeend',`<button data-task="extra">Gather ${extra} · +${outing(v,selected,pets[helper],extra).amount} · ${seconds}s</button>`);
        }
      }
    }
    const repairs=find('.clubBill');
    repairs.replaceChildren();
    if(bill) {
      const entries=Object.entries(bill);
      const missing=entries.filter(([k,n])=>v.bag[k]<n);
      const label=level?'Upgrade':'Repair';
      repairs.innerHTML=`<button data-task="build" ${missing.length || trip?'disabled':''}>${label} · ${entries.map(([k,n])=>goods(k,n)).join(' + ')}</button>`+
        (trip?'<span>Collect gifts before upgrading.</span>':'')+
        missing.map(([k,n])=>`<button data-travel="${sources[k]}">${n-v.bag[k]} more ${k} · ${places[sources[k]].name} ›</button>`).join('');
    }
    back.hidden=!route.length;
    back.textContent=route.length?'‹ Back to '+places[route.at(-1)].name:'';
    tick();
  }
  function visit(id) {
    selected=id;
    picker.value=id;
    const available=i=>!assignment(v,i) && !(places[id].cost && pets[i].sick);
    helper=available(state.active)?state.active:present.find(available) ?? state.active;
    root.classList.add('atClub');
    panel.hidden=false;
    scene().visit(id);
    draw();
    find('.clubBody').scrollTop=0;
    picker.focus({preventScroll:true});
  }
  function open(id='fishing') {
    route.length=0;
    visit(id);
  }
  function close() {
    clearTimeout(alarm);
    selected=null;
    panel.hidden=true;
    root.classList.remove('atClub');
    scene().visit(null);
    root.querySelector('canvas').focus({preventScroll:true});
  }
  picker.onchange=()=>open(picker.value);
  panel.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button || button.disabled || !selected)return;
    if(button===exit)return close();
    // A tap can replace Repair with Upgrade or Collect with Send in
    // exactly the same spot. Require a new gesture before spending again.
    if(event.detail && lastTap && event.timeStamp-lastTap.time<420 &&
        Math.hypot(event.clientX-lastTap.x,event.clientY-lastTap.y)<26)return;
    if(button===back)return visit(route.pop());
    const {task,travel:destination}=button.dataset;
    if(destination){
      if(route.includes(destination))route.length=route.indexOf(destination);
      else route.push(selected);
      return visit(destination);
    }
    refresh(state);
    let news;
    if(task==='build'){
      if(!build(v,selected))return;
      news=places[selected].name+' club '+(v.levels[selected]===1?'is open!':'reached level '+v.levels[selected]+'!');
    } else if(task==='collect'){
      const reward=gather(state,selected);
      if(!reward)return;
      news='Collected '+reward.amount+' '+reward.item+(places[selected].cost?' and 1 ★':'')+'!';
    } else {
      const item=task==='extra'?places[selected].extra:places[selected].item;
      if(!send({...state,active:helper},selected,Date.now(),item))return;
      news=pets[helper].name+' is on the way!';
    }
    store();
    lastTap={time:event.timeStamp,x:event.clientX,y:event.clientY};
    root.querySelector('output b').textContent=state.stars;
    scene().refreshPlace(task==='build');
    sound.cue(task==='build'?'shine':task==='collect'?'prize':'call');
    draw(news);
    find('.clubBody').scrollTop=0;
  },{signal});
  signal.addEventListener('abort',()=>clearTimeout(alarm));
  return {open,close,get active(){return !!selected;}};
}
