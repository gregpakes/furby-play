import { petArt } from './art.js';
import { landmark } from './landmarks.js';
import { gardenFriends, refresh } from './progress.js';
import { supplies, places, specialty, rank, assignment, outing, price, build, send, gather } from './village.js';

const bundle = (item,n) => `${supplies[item][0]} ${n} ${supplies[item][1].toLowerCase()}`;
const secondsLeft = trip => Math.max(0,Math.ceil((trip.end-Date.now())/1000));

export function villageView(root,state,store,react,initial) {
  const {village:v,pets} = state;
  const present = gardenFriends(state);
  let selected = initial || Object.keys(v.trips).find(id=>!secondsLeft(v.trips[id])) || 'tree';
  let alarm;
  const find = selector=>root.querySelector(selector);
  root.innerHTML = `<div class="village">
    <div class="valley" role="group" aria-label="Village map">
      ${Object.entries(places).map(([id,{name}])=>
        `<button data-place="${id}">${landmark(id)}<span>${name}</span><small></small></button>`).join('')}
      <button class="toNest" data-room="eggs"><img src="nest.svg" alt=""><span>Egg nest</span></button>
      <div class="walkers" aria-hidden="true"></div>
    </div>
    <section class="outpost">
      <div class="stock"></div>
      <div class="helper"><div></div><label>My helper<select></select></label></div>
      <div class="destination"></div>
      <p class="news" role="status"></p>
      <div class="guidepost"></div>
    </section>
  </div>`;
  const picker=find('.helper select');
  for (const i of present) picker.add(new Option(pets[i].name,i));
  picker.value=String(state.active);
  picker.onchange=()=>{
    state.active=Number(picker.value);
    store();
    render();
  };

  function detail() {
    const {name,cost,action} = places[selected];
    const trip=v.trips[selected];
    const helper=trip?.helper ?? state.active;
    const p=pets[helper];
    const level=v.levels[selected];
    const {item,amount,seconds}=outing(v,selected,p);
    const bill=price(v,selected);
    const busy=assignment(v,helper);
    const need=cost && p.sick;
    const closed=level===0;
    const priceTag=bill && Object.entries(bill).map(([k,n])=>bundle(k,n)).join(' + ');
    const enough=bill && Object.entries(bill).every(([k,n])=>v.bag[k]>=n);
    const reward='+'+bundle(item,amount)+(cost?' · +1 ★':'');
    const panel=find('.destination');
    panel.innerHTML=`<h2>${name} ${cost?(closed?'club':'· Lv '+level):''}</h2>
      <p class="talent"></p>
      ${trip ? `<p>${reward}</p><button data-task="collect"></button>` :
        closed ? '<p>Gather supplies to reopen the club.</p>' :
        need ? '<button data-tab="home">Needs medicine · Garden ›</button>' :
        busy ? `<button data-go="${busy}">Helping at ${places[busy].name} ›</button>` :
        `<p>${reward}</p><button data-task="send">${action} · ${seconds}s</button>`}
      ${!trip && bill?`<button data-task="build" ${enough?'':'disabled'}>${closed?'Repair':'Upgrade'} · ${priceTag}</button>`:''}
      ${cost?`<button data-play-trip="${selected}">Play game · +1 ${supplies[item][0]}</button>`:''}`;
    find('.talent').textContent=p.name+' · Scout '+rank(p)+' · +1 '+supplies[specialty(p)][0];
    const open=Object.values(v.levels).filter(Boolean).length;
    const goal=Object.keys(v.levels).find(id=>!v.levels[id]);
    const next=goal && Object.keys(price(v,goal)).find(k=>!v.bag[k]);
    const guide=next ? {fruit:'tree',soap:'bloom',medicine:'gems'}[next] : goal;
    const hint=guide ? (next?'Gather '+supplies[next][1].toLowerCase()+' at '+places[guide].name:'Repair '+places[goal].name+' club') :
      'Upgrade clubs to bring back more supplies.';
    find('.guidepost').innerHTML=`<b>Clubs open · ${open}/4</b>
      ${guide && guide!==selected ? `<button data-go="${guide}">${hint} ›</button>` : `<p>${hint}</p>`}`;

  }

  function render(news='') {
    find('.news').textContent=news;
    find('.stock').innerHTML=Object.entries(v.bag).map(([item,n])=>
      `<span aria-label="${bundle(item,n)}">${supplies[item][0]} ${n}</span>`).join('');
    find('.helper div').innerHTML=petArt(pets[state.active].kind);
    const walkers=find('.walkers');
    const free=present.filter(i=>!assignment(v,i));
    if (walkers.dataset.group!==free.join()) {
      walkers.dataset.group=free.join();
      walkers.innerHTML=free.map(i=>`<div>${petArt(pets[i].kind)}</div>`).join('');
    }
    for (const id of Object.keys(places)) {
      const button=find('[data-place='+id+']');
      button.setAttribute('aria-pressed',String(id===selected));
      button.classList.toggle('closed',v.levels[id]===0);
      button.querySelector('i')?.remove();
      const trip=v.trips[id];
      if (trip) button.insertAdjacentHTML('beforeend',`<i>${petArt(pets[trip.helper].kind)}</i>`);
    }
    detail();
    tick();
  }

  // Only change labels as the clock advances. Never replace a focused control
  // or award progress while the player is away.
  function tick() {
    clearTimeout(alarm);
    let running=false, discovery;
    for (const [id,place] of Object.entries(places)) {
      const button=find('[data-place='+id+']');
      const label=button.querySelector('small');
      const trip=v.trips[id];
      const left=trip && secondsLeft(trip);
      const ready=left===0;
      if (left) running=true;
      if (ready && button.classList.contains('working')) {
        discovery=trip;
        find('.news').textContent=pets[trip.helper].name+' found '+supplies[place.item][1].toLowerCase()+'!';
      }
      button.classList.toggle('working',!!left);
      button.classList.toggle('ready',ready);
      label.textContent=trip?(left?left+'s':'Ready!'):v.levels[id]===0?'Repair':v.levels[id]?'★'.repeat(v.levels[id]):'';
      if (id===selected && trip) {
        const collect=find('[data-task=collect]');
        collect.disabled=!ready;
        collect.textContent=ready?'Collect gifts':'Back in '+left+'s';
      }
    }
    if (discovery) react('treasure',discovery);
    if (running) alarm=setTimeout(tick,500);
  }

  const controller=new AbortController();
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button || button.disabled) return;
    const {place,go,task}=button.dataset;
    if (place || go) {
      selected=place || go;
      render();
      return;
    }
    if (!task) return;
    refresh(state);
    let news;
    if (task==='send' && send(state,selected)) {
      news=pets[state.active].name+' is on the way!';
    } else if (task==='collect') {
      const trip=v.trips[selected];
      const result=gather(state,selected);
      if (!result) return;
      const p=pets[trip.helper];
      news=p.name+' brought '+bundle(result.item,result.amount)+'!';
      if ([3,8].includes(p.trips)) news+=' Scout '+rank(p)+' · Faster trips!';
      if (p.sick) news+=' Needs medicine in the Garden.';
      react(p.sick?'poorly':'thanks');
    } else if (task==='build' && build(v,selected)) {
      news=places[selected].name+' club '+(v.levels[selected]===1?'is open!':'levelled up!');
      react('cheer');
    } else return;
    store();
    render(news);
  },{signal:controller.signal});
  render();
  return {get selected(){return selected;},stop(){clearTimeout(alarm); controller.abort();}};
}
