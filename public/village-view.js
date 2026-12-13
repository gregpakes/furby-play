import { trackTouch } from './petting.js';
import { petArt } from './art.js';
import { landmark, supplyIcon } from './landmarks.js';
import { gardenFriends, refresh, need, requestedSupply } from './progress.js';
import { supplies, places, specialty, rank, assignment, outing, price, build, send, gather, clubPlan, sources, familiarPlaces } from './village.js';

const bundle = (item,n) => `${supplyIcon(item)} ${n}`;
const secondsLeft = trip => Math.max(0,Math.ceil((trip.end-Date.now())/1000));

function guidepost(v,selected,club) {
  const clubs=Object.keys(v.levels);
  const open=clubs.filter(id=>v.levels[id]);
  const goal=club && price(v,club) && !v.trips[club] ? club :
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

export function villageHelp() {
  return `<dialog id="villageHelp" aria-labelledby="villageHelpTitle">
    <form method="dialog" class="guide-head">
      <h2 id="villageHelpTitle">How to play</h2>
      <button aria-label="Close how to play">×</button>
    </form>
    <div class="guide-body illustratedGuide" tabindex="0">
      <section>${petArt(0)}
        <div><h3>Look after a friend</h3>
          Tap a friend who needs help. Look for the button with a purple ring.
          Open <b>Care bag</b> to see what they like. Either item in a pair helps.
          <b>Feed</b> and <b>Wash</b> are free.
          Choose <b>Pet &amp; cuddle</b> to stroke, tickle or hold them.
        </div>
      </section>
      <section>${landmark('tree')}
        <div><h3>Pick fruit</h3>
          Tap the <b>Orchard</b>, choose a helper and tap <b>Pick fruit</b>.
          When you see <b>Ready!</b>, tap the Orchard and <b>Collect gifts</b>.
          Collect twice with the same friend and they may ask to go again.
        </div>
      </section>
      <section>${landmark('fishing')}
        <div><h3>Open Fishing club</h3>
          Tap <b>Fishing</b>, then <b>Repair</b> to spend one fruit. Now try <b>Play Fishing</b>!
        </div>
      </section>
      <section>${landmark('flying',3)}
        <div><h3>Upgrade a club</h3>
          Tap an open club to see what you need. Get soap from <b>Dew flowers</b> and medicine from <b>Crystals</b>.
          Tap <b>Upgrade</b> for bigger gifts, up to level 3.
        </div>
      </section>
      <section>${petArt(1,true)}
        <div><h3>Hatch a friend</h3>
          Win games or collect club gifts to earn stars. When you have enough, tap <b>Hatch an egg!</b>
          Fill three hearts to welcome your friend or tap <b>Skip</b>.
          Got all six star friends? In <b>Care</b>, try the <b>Food Cannon</b>, then the <b>Toilet</b> and <b>Egg nest</b>.
        </div>
      </section>
    </div>
  </dialog>`;
}

export function mapMarkup(v) {
  return Object.entries(places).map(([id,{name}])=>
    `<button data-place="${id}">${landmark(id,v.levels[id])}<span>${name}</span><small></small></button>`).join('')+
    '<button class="toNest" data-nest><img src="nest.svg" alt=""><span>Egg nest</span></button>';
}

export function villageView(root,state,store,react,focus,pet) {
  const {village:v,pets} = state;
  const present = gardenFriends(state);
  let selected, club, alarm, opened, step;
  const find = selector=>root.querySelector(selector);
  const panel=find('.outpost');
  const map=find('.valley');
  panel.innerHTML=`
      <div class="stock">${Object.keys(supplies).map(k=>`<span data-stock="${k}">${supplyIcon(k)} <b></b></span>`).join('')}</div>
      <div class="helper"><div class="portrait"></div><div class="talent"><b></b><span></span></div>
        <label><span></span><select></select></label></div>
      <div class="destination"></div>
      <p class="news" role="status"></p>
      <div class="guidepost"></div>
      <button data-resume>‹ Back to my friend</button>`;
  const picker=find('.helper select');
  for (const i of present) picker.add(new Option(pets[i].name,i));
  picker.value=String(state.active);
  picker.onchange=()=>{
    state.active=Number(picker.value);
    store();
    guide();
    focus(selected);
    if (!v.trips[selected]) {
      detail();
      reveal();
    }
  };

  const trail=find('.trail');
  const next=find('[data-step]');
  function guide() {
    const request=need(pets[state.active]);
    const care=request && (!selected || (request==='medicine' && selected==='gems'));
    const plan=care ? null : opened ? {goal:opened,id:opened,action:'play'} : clubPlan(state,club);
    const changed=plan?.action!==step?.action || plan?.id!==step?.id || plan?.goal!==step?.goal;
    if (changed) {
      map.querySelector('.target')?.classList.remove('target');
      step=plan;
      trail.hidden=!step;
      if (!step) return;
      const {goal,action,id}=step;
      const name=places[goal].name;
      // Pictures describe the repair bill. The button describes the actual
      // trip, which may be gathering something else before we can start.
      const material=places[goal].cost;
      const source=sources[material];
      const position={send:0,wait:1,collect:1,build:2,play:3}[action];
      const pictures=source ? [landmark(source),supplyIcon(material),landmark(goal)] :
        [supplyIcon('fruit'),supplyIcon('soap')+supplyIcon('medicine'),landmark(goal)];
      find('.route').innerHTML=pictures.map((art,i)=>
        `<span class="${i<position?'done':i===position?'current':''}">${art}</span>`).join('');
      trail.dataset.action=action;
      find('.goal b').textContent=opened ? name+' club is open!' : 'Open '+name+' club';
      next.disabled=action==='wait';
      if (action==='send') next.textContent=places[id].action;
      if (action==='collect') next.textContent='Collect '+(v.trips[id].item || 'gifts');
      if (action==='build') next.innerHTML='Repair · '+Object.entries(step.bill).map(([k,n])=>bundle(k,n)).join(' ');
      if (action==='play') next.textContent='Play '+name;
      find('[data-place='+id+']').classList.add('target');
    }
    if (step?.action==='wait') {
      const trip=v.trips[step.id];
      next.textContent=(trip.item?supplies[trip.item].name+' in ':'Back in ')+secondsLeft(trip)+'s';
    }
  }

  function hint() {
    if (!step) return;
    const {action,goal,id}=step;
    if (action==='play') return 'Play to win stars for eggs!';
    if (action==='wait') return pets[v.trips[id].helper].name+' is at '+places[id].name+'!';
    if (action==='collect') return 'Our gifts are ready!';
    if (action==='build') return 'Tap Repair to open '+places[goal].name+'!';
    return {tree:'Let’s pick fruit at the Orchard!',bloom:'Dew flowers make soap!',gems:'Crystals give us medicine!'}[id];
  }

  function detail() {
    if (!selected) return;
    // Care and trips share the same bag. Read it again on each selection.
    for (const [item,n] of Object.entries(v.bag)) {
      const count=find('[data-stock='+item+'] b');
      if (count.textContent!==String(n)) count.textContent=n;
    }
    const {name,cost,action,extra} = places[selected];
    const trip=v.trips[selected];
    const helper=trip?.helper ?? state.active;
    const p=pets[helper];
    const level=v.levels[selected];
    const {item,amount,seconds}=outing(v,selected,p);
    const bill=price(v,selected);
    const busy=assignment(v,helper);
    const poorly=cost && p.sick;
    const closed=level===0;
    const priceTag=bill && Object.entries(bill).map(([k,n])=>bundle(k,n)).join(' + ');
    const enough=bill && Object.entries(bill).every(([k,n])=>v.bag[k]>=n);
    const reward='+'+bundle(item,amount)+(cost?' · +1 ★':'');
    const choosing=extra && !trip && !busy;
    const choices=choosing ? [item,extra].map(k=>{
      const label=k===item?action:'Gather '+k;
      const gift=bundle(k,outing(v,selected,p,k).amount);
      return `<button data-task="${k===item?'send':'extra'}">${label} · +${gift} · ${seconds}s</button>`;
    }) : [];
    if (choosing && requestedSupply(p)===extra) choices.reverse();
    const portrait=panel.querySelector('.portrait');
    if (portrait.dataset.kind!==String(p.kind)) {
      portrait.dataset.kind=p.kind;
      portrait.innerHTML=petArt(p.kind);
    }
    find('.helper label span').textContent=trip?'Next helper':'My helper';
    const scout='Scout '+rank(p);
    find('.talent b').textContent=trip?p.name:scout;
    find('.talent span').innerHTML=(trip?scout+' · ':'Bonus ')+'+1 '+supplyIcon(specialty(p));
    find('.destination').innerHTML=`<div class="tripTitle"><h2>${name}${cost?(closed?' club':' · Lv '+level):''}</h2>
      ${trip || (!choosing && !closed && !poorly && !busy) ? `<span>${reward}</span>` : ''}</div>
      ${trip ? '<button data-task="collect"></button>' :
        closed ? '' :
        poorly ? `<button data-resume>Needs ${requestedSupply(p)} · Care for friend ›</button>` :
        busy ? `<button data-go="${busy}">Helping at ${places[busy].name} ›</button>` :
        choosing ? choices.join('') :
        `<button data-task="send">${action} · ${seconds}s</button>`}
      ${!trip && bill?`<button data-task="build" ${enough?'':'disabled'}>${closed?'Repair':'Upgrade'} · ${priceTag}</button>`:''}
      ${cost?`<button data-play-trip="${selected}">Play game · +1 ${supplyIcon(item)}</button>`:''}`;
    const healing=selected==='gems' && pets[state.active].sick;
    find('.guidepost').innerHTML=healing ?
      (v.bag.medicine || v.bag.balm ? '<button data-resume>Treat my friend ›</button>' : 'Medicine and balm both help your friend recover.') :
      guidepost(v,selected,step?.goal || club);
    if (trip) updateCountdown(secondsLeft(trip));
  }

  function render(news='') {
    find('.news').textContent=news;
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
        find('.news').textContent=pets[trip.helper].name+' found '+(trip.item || places[id].item)+'!';
      }
      button.classList.toggle('working',!!left);
      button.classList.toggle('ready',ready);
      label.textContent=text;
      if (id===selected) updateCountdown(left);
    }
    const readyTrips=Object.values(v.trips).filter(trip=>!secondsLeft(trip)).length;
    const link=find('.tripLink');
    link.hidden=!readyTrips;
    const text=readyTrips+' ready · Collect ›';
    if (text!==link.textContent) link.textContent=text;
    const waiting=step?.action==='wait' && hint();
    guide();
    const bubble=find('.bubble');
    if (waiting && step?.action==='collect' && bubble.textContent===waiting) bubble.textContent=hint();
    if (discovery && selected) react('treasure',discovery);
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
    find('[data-pal="'+helper+'"] svg')?.animate([
      {transform:'none'},{transform:'translateY(-42%) rotate(12deg)'},{transform:'scale(1.1,.9)'},{transform:'none'}
    ],{duration:560});
  }

  // Keep the first action above the fixed phone navigation, even after a
  // change in map selection or a long nickname wrapping to another line.
  function reveal() {
    const action=selected ? find('.destination button:enabled') || find('.destination button') :
      find('.nursery .requested') || find('.careButtons button');
    if (!action) return;
    const nav=document.getElementById('primary');
    const bottom=getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight;
    const rect=action.getBoundingClientRect();
    if (rect.bottom>bottom-8 || rect.top<0) action.scrollIntoView({block:'nearest'});
  }

  function select(id,viaGuide=false,scroll=true) {
    opened=null;
    if (selected) find('[data-place='+selected+']').setAttribute('aria-pressed','false');
    selected=id;
    if (!viaGuide || places[id]?.cost) club=id;
    guide();
    panel.hidden=!id;
    picker.value=String(state.active);
    find('.news').textContent='';
    if (!id) {
      find('.destination').replaceChildren();
      return;
    }
    find('[data-place='+id+']').setAttribute('aria-pressed','true');
    focus(id);
    detail();
    if (scroll) reveal();
  }

  function task(action,scroll=true) {
    refresh(state);
    let news, gift;
    if (action==='send' || action==='extra') {
      const item=action==='extra'?places[selected].extra:places[selected].item;
      if (!send(state,selected,Date.now(),item)) return;
      news=pets[state.active].name+' is on the way!';
    } else if (action==='collect') {
      const trip=v.trips[selected];
      const result=gather(state,selected);
      if (!result) return;
      gift={item:result.item,helper:trip.helper};
      const p=pets[trip.helper];
      news=p.name+' brought '+result.amount+' '+result.item+'!';
      if ([3,8].includes(p.trips)) news+=' Scout '+rank(p)+' · Faster trips!';
      if (p.sick) news+=' Needs '+requestedSupply(p)+'. Tap your friend to help.';
      react(p.sick?'poorly':'thanks');
    } else if (action==='build' && build(v,selected)) {
      find('[data-place='+selected+']>svg').outerHTML=landmark(selected,v.levels[selected]);
      news=places[selected].name+' club '+(v.levels[selected]===1?'is open!':'levelled up!');
      react('cheer');
    } else return;
    store();
    opened=action==='build' && v.levels[selected]===1 ? selected : null;
    guide();
    focus(selected);
    render(news);
    if (scroll && (opened || (gift && step?.action==='build'))) {
      trail.scrollIntoView({block:'nearest'});
    } else if (scroll) reveal();
    if (gift) celebrate(gift.item,gift.helper);
  }

  const controller=new AbortController();
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button || button.disabled) return;
    const d=button.dataset;
    if (d.place || d.go) select(d.place || d.go,!!d.go);
    else if (d.task) task(d.task);
    else if ('step' in d && step) {
      const {id,action,goal}=step;
      if (action==='play') return find('[data-play-trip='+id+']').click();
      club=goal;
      select(id,true,false);
      task(action,false);
    } else if (d.offer) {
      const i=Number(d.helper);
      if (!present.includes(i) || !familiarPlaces(state,i).includes(d.offer)) return;
      state.active=i;
      select(d.offer,false,false);
      task('send',false);
    }
  },{signal:controller.signal});

  const cancelDrag=dragFriends(map,controller.signal,(helper,id)=>{
    const changed=state.active!==helper;
    state.active=helper;
    select(id);
    // Use the same eligibility and reward rules as the tap controls.
    if (find('[data-task=send]')) task('send');
    else if (changed) store();
  },pet);
  render();
  return {
    get selected(){return selected;},select,reveal,hint,guide,
    stop(){clearTimeout(alarm); cancelDrag(); controller.abort();}
  };
}

// Capture only gestures that start on a friend. The rest of the map scrolls
// normally. Once a pointer leaves the friend, only a drop can complete it.
function dragFriends(map,signal,drop,pet) {
  let drag, suppressClick=false;
  function cancel() {
    if (!drag) return;
    drag.target?.classList.remove('dropTarget');
    drag.ghost?.remove();
    drag.pal.classList.remove('lifting');
    map.classList.remove('handling');
    for (const animation of drag.paused) {
      if (animation.playState==='paused') animation.play();
    }
    drag=null;
  }
  function move(e) {
    if (!drag || drag.pointer!==e.pointerId) return;
    const {clientX:x,clientY:y}=e;
    drag.trace.move(e);
    if (!drag.ghost) {
      if (Math.hypot(x-drag.x,y-drag.y)<10) return;
      if (drag.pal.contains(document.elementFromPoint(x,y))) return;
      drag.ghost=drag.pal.querySelector('svg').cloneNode(true);
      drag.ghost.classList.add('carried');
      drag.pal.classList.add('lifting');
      map.append(drag.ghost);
      suppressClick=true;
    }
    const bounds=map.getBoundingClientRect();
    drag.ghost.style.transform=`translate(${x-bounds.left}px,${y-bounds.top}px) translate(-50%,-72%)`;
    const target=document.elementFromPoint(x,y)?.closest('[data-place]');
    if (target!==drag.target) {
      drag.target?.classList.remove('dropTarget');
      drag.target=target;
      target?.classList.add('dropTarget');
    }
  }
  map.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    suppressClick=false;
    const pal=e.target.closest('.buddy');
    if (!pal) return;
    map.classList.add('handling');
    const paused=pal.getAnimations().filter(a=>a.playState==='running');
    for (const animation of paused) animation.pause();
    drag={pal,pointer:e.pointerId,x:e.clientX,y:e.clientY,paused,trace:trackTouch(e)};
    pal.setPointerCapture(e.pointerId);
  },{signal});
  map.addEventListener('pointermove',move,{signal});
  map.addEventListener('pointerup',e=>{
    if (!drag || drag.pointer!==e.pointerId) return;
    move(e);
    const {target,pal,ghost,trace}=drag;
    const kind=trace.finish(e);
    cancel();
    if (target) drop(Number(pal.dataset.pal),target.dataset.place);
    else if (!ghost && kind!=='tap') {
      suppressClick=true;
      if (kind && pal.hasAttribute('data-pet')) pet(kind);
    } else if (!ghost && e.pointerType==='touch') {
      // A drop can scroll the panel into view. Handle the next tap on the
      // captured friend, without relying on a delayed compatibility click.
      suppressClick=true;
      pal.click();
    }
  },{signal});
  map.addEventListener('touchend',e=>{
    if (e.cancelable && e.target.closest('.buddy')) e.preventDefault();
  },{signal,passive:false});
  function interrupted(e) {
    if (drag && (e.type==='scroll' || drag.pointer===e.pointerId)) {
      suppressClick=true;
      cancel();
    }
  }
  window.addEventListener('scroll',interrupted,{signal});
  map.addEventListener('lostpointercapture',interrupted,{signal});
  map.addEventListener('pointercancel',interrupted,{signal});
  map.addEventListener('click',e=>{
    if (suppressClick && e.detail) {
      suppressClick=false;
      e.stopPropagation();
    }
  },{capture:true,signal});
  return cancel;
}
