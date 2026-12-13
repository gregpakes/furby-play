import { petArt } from './art.js';
import { landmark, supplyIcon } from './landmarks.js';
import { gardenFriends, refresh } from './progress.js';
import { supplies, places, specialty, rank, assignment, outing, price, build, send, gather } from './village.js';

const bundle = (item,n) => `${supplyIcon(item)} ${n}`;
const secondsLeft = trip => Math.max(0,Math.ceil((trip.end-Date.now())/1000));
const sources = {fruit:'tree',soap:'bloom',medicine:'gems'};

function guidepost(v,selected,club) {
  const clubs=Object.keys(v.levels);
  const open=clubs.filter(id=>v.levels[id]);
  const goal=price(v,club) && !v.trips[club] ? club :
    clubs.find(id=>!v.levels[id]) || open.find(id=>price(v,id) && !v.trips[id]);
  const heading=`<b>Clubs open · ${open.length}/${clubs.length}</b>`;
  if (!goal) return heading+(clubs.every(id=>v.levels[id]===3) ?
    '<p>Every club is at level 3!</p>' : '<p>Collect your gifts to upgrade.</p>');
  const action=v.levels[goal]?'Upgrade':'Repair';
  const missing=Object.entries(price(v,goal)).filter(([k,n])=>v.bag[k]<n);
  if (missing.length) {
    return heading+`<p>${action} ${places[goal].name} with</p>`+missing.map(([k,n])=>{
      const id=sources[k];
      const label=`${n-v.bag[k]} more ${k} · ${places[id].name}`;
      return selected===id ? `<p>${label}</p>` : `<button data-go="${id}">${label} ›</button>`;
    }).join('');
  }
  const hint=action+' '+places[goal].name+' club';
  return heading+(goal===selected ? '<p>You have everything you need!</p>' : `<button data-go="${goal}">${hint} ›</button>`);
}

export function villageView(root,state,store,react,initial) {
  const {village:v,pets} = state;
  const present = gardenFriends(state);
  let selected = initial || Object.keys(v.trips).find(id=>!secondsLeft(v.trips[id])) || 'tree';
  // Keep the club goal in sight while following a link to gather supplies.
  let club=selected, alarm;
  const find = selector=>root.querySelector(selector);
  root.innerHTML = `<div class="village">
    <div class="valley" role="group" aria-label="Village map">
      ${Object.entries(places).map(([id,{name}])=>
        `<button data-place="${id}">${landmark(id,v.levels[id])}<span>${name}</span><small></small></button>`).join('')}
      <button class="toNest" data-room="eggs"><img src="nest.svg" alt=""><span>Egg nest</span></button>
      <div class="walkers" aria-hidden="true"></div>
    </div>
    <section class="outpost">
      <div class="stock">${Object.keys(supplies).map(k=>`<span data-stock="${k}">${supplyIcon(k)} <b></b></span>`).join('')}</div>
      <div class="helper"><div class="portrait"></div><div class="talent"><b></b><span></span></div>
        <label><span></span><select></select></label></div>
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
    if (!v.trips[selected]) {
      detail();
      reveal();
    }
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
    const portrait=find('.portrait');
    if (portrait.dataset.kind!==String(p.kind)) {
      portrait.dataset.kind=p.kind;
      portrait.innerHTML=petArt(p.kind);
    }
    find('.helper label span').textContent=trip?'Next helper':'My helper';
    const scout='Scout '+rank(p);
    find('.talent b').textContent=trip?p.name:scout;
    find('.talent span').innerHTML=(trip?scout+' · ':'Bonus ')+'+1 '+supplyIcon(specialty(p));
    find('.destination').innerHTML=`<div class="tripTitle"><h2>${name}${cost?(closed?' club':' · Lv '+level):''}</h2>
      ${trip || (!closed && !need && !busy) ? `<span>${reward}</span>` : ''}</div>
      ${trip ? '<button data-task="collect"></button>' :
        closed ? '' :
        need ? '<button data-tab="home">Needs medicine · Garden ›</button>' :
        busy ? `<button data-go="${busy}">Helping at ${places[busy].name} ›</button>` :
        `<button data-task="send">${action} · ${seconds}s</button>`}
      ${!trip && bill?`<button data-task="build" ${enough?'':'disabled'}>${closed?'Repair':'Upgrade'} · ${priceTag}</button>`:''}
      ${cost?`<button data-play-trip="${selected}">Play game · +1 ${supplyIcon(item)}</button>`:''}`;
    find('.guidepost').innerHTML=guidepost(v,selected,club);
    if (trip) updateCountdown(secondsLeft(trip));
  }

  function render(news='') {
    find('.news').textContent=news;
    for (const [item,n] of Object.entries(v.bag)) {
      const count=find('[data-stock='+item+'] b');
      if (count.textContent!==String(n)) count.textContent=n;
    }
    const walkers=find('.walkers');
    const free=present.filter(i=>!assignment(v,i));
    if (walkers.dataset.group!==free.join()) {
      walkers.dataset.group=free.join();
      walkers.innerHTML=free.map(i=>`<div data-walker="${i}">${petArt(pets[i].kind)}</div>`).join('');
    }
    for (const id of Object.keys(places)) {
      const button=find('[data-place='+id+']');
      button.setAttribute('aria-pressed',String(id===selected));
      button.classList.toggle('closed',v.levels[id]===0);
      const trip=v.trips[id];
      const badge=button.querySelector('i');
      if (!trip) {
        badge?.remove();
        const label=button.querySelector('small');
        const level=v.levels[id];
        const text=level===0?'Repair':'★'.repeat(level || 0);
        if (label.textContent!==text) label.textContent=text;
        button.classList.remove('working','ready');
      } else if (!badge) button.insertAdjacentHTML('beforeend',`<i>${petArt(pets[trip.helper].kind)}</i>`);
    }
    detail();
    tick();
  }

  function updateCountdown(left) {
    const collect=find('[data-task=collect]');
    collect.disabled=!!left;
    collect.textContent=left?'Back in '+left+'s':'Collect gifts';
  }

  // Sleep until the next visible second changes. Keep focused controls in place.
  function tick() {
    clearTimeout(alarm);
    let delay=Infinity, discovery;
    for (const [id,trip] of Object.entries(v.trips)) {
      const button=find('[data-place='+id+']');
      const label=button.querySelector('small');
      const left=secondsLeft(trip);
      const ready=left===0;
      if (left) delay=Math.min(delay,trip.end-Date.now()-(left-1)*1000);
      const text=left?left+'s':'Ready!';
      if (label.textContent===text) continue;
      if (ready && button.classList.contains('working')) {
        discovery=trip;
        find('.news').textContent=pets[trip.helper].name+' found '+places[id].item+'!';
      }
      button.classList.toggle('working',!!left);
      button.classList.toggle('ready',ready);
      label.textContent=text;
      if (id===selected) updateCountdown(left);
    }
    if (discovery) react('treasure',discovery);
    if (Number.isFinite(delay)) alarm=setTimeout(tick,Math.max(1,delay));
  }

  function celebrate(item,helper) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from=find('[data-place='+selected+']').getBoundingClientRect();
    const stock=find('[data-stock='+item+']');
    const to=stock.getBoundingClientRect();
    const dx=from.left+from.width/2-to.left-to.width/2;
    const dy=from.top+from.height/2-to.top-to.height/2;
    const gift=stock.querySelector('svg').cloneNode(true);
    gift.setAttribute('aria-hidden','true');
    gift.classList.add('gift');
    stock.append(gift);
    const flight=gift.animate([
      {transform:`translate(${dx}px,${dy}px) scale(1.1)`},
      {transform:`translate(${dx*.5}px,${dy*.5-50}px) scale(1.5)`,offset:.5},
      {transform:'scale(.7)'}
    ],{duration:520,easing:'ease-in-out'});
    flight.onfinish=flight.oncancel=()=>gift.remove();
    stock.animate([{transform:'none'},{transform:'scale(1.18)'},{transform:'none'}],{delay:480,duration:270});
    find('[data-walker="'+helper+'"] svg')?.animate([
      {transform:'none'},{transform:'translateY(-42%) rotate(12deg)'},{transform:'scale(1.1,.9)'},{transform:'none'}
    ],{duration:560});
  }

  // Keep the first action above the fixed phone navigation, even after a
  // change in map selection or a long nickname wrapping to another line.
  function reveal() {
    const action=find('.destination button:enabled') || find('.destination button');
    if (!action) return;
    const nav=document.getElementById('primary');
    const bottom=getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight;
    const rect=action.getBoundingClientRect();
    if (rect.bottom>bottom-8 || rect.top<0) action.scrollIntoView({block:'nearest'});
  }

  const controller=new AbortController();
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button || button.disabled) return;
    const {place,go,task}=button.dataset;
    if (place || go) {
      find('[data-place='+selected+']').setAttribute('aria-pressed','false');
      selected=place || go;
      if (place || places[selected].cost) club=selected;
      find('[data-place='+selected+']').setAttribute('aria-pressed','true');
      find('.news').textContent='';
      detail();
      reveal();
      return;
    }
    if (!task) return;
    refresh(state);
    let news, gift;
    if (task==='send' && send(state,selected)) {
      news=pets[state.active].name+' is on the way!';
    } else if (task==='collect') {
      const trip=v.trips[selected];
      const result=gather(state,selected);
      if (!result) return;
      gift={item:result.item,helper:trip.helper};
      const p=pets[trip.helper];
      news=p.name+' brought '+result.amount+' '+result.item+'!';
      if ([3,8].includes(p.trips)) news+=' Scout '+rank(p)+' · Faster trips!';
      if (p.sick) news+=' Needs medicine in the Garden.';
      react(p.sick?'poorly':'thanks');
    } else if (task==='build' && build(v,selected)) {
      find('[data-place='+selected+']>svg').outerHTML=landmark(selected,v.levels[selected]);
      news=places[selected].name+' club '+(v.levels[selected]===1?'is open!':'levelled up!');
      react('cheer');
    } else return;
    store();
    render(news);
    reveal();
    if (gift) celebrate(gift.item,gift.helper);
  },{signal:controller.signal});
  render();
  return {get selected(){return selected;},reveal,stop(){clearTimeout(alarm); controller.abort();}};
}
