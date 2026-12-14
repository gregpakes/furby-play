import { gardenFriends, friends, nextStar, starCount, refresh, need, wish, canUse, useSupply, careFor } from './progress.js';
import { supplies, places, sources, price, send, build, gather, outing, assignment, clubPlan } from './village.js';
import { supplyIcon } from './landmarks.js';
import { previewChime } from './sound.js';
import { playground } from './valley-motion.js';
import { trackTouch } from './petting.js';

// Each landscape spans a full view with a shared strip at either edge.
const stops=['flying','dance','bloom','bath','fishing','tree','nest','toilet','cannon','gems','diving','cinema'];
const regions={
  highlands:['flying','bloom','dance'], grove:['fishing','tree','nest'],
  coast:['gems','diving','cinema'], springs:['cannon','bath','toilet']
};
const attractions={cannon:'Food Cannon',bath:'Cleaning station',toilet:'Toilet',nest:'Egg nest',cinema:'Movie Theatre'};
const title=id=>places[id]?.name || attractions[id];
const toys=['mushroom','geyser','flower'];
const actions=['Bounce on the mushroom','Splash in the geyser','Jump on the flower'];

function landscape(id) {
  const sheet=Object.keys(regions).find(key=>regions[key].includes(id));
  return `<div class="district ${sheet}" data-row="${regions[sheet].indexOf(id)}" data-scene="${id}" aria-hidden="true">
    <span class="drift"></span><span class="drift"></span><span class="drift"></span></div>`;
}
const sprite=(sheet,i)=>`<span aria-hidden="true" class="${sheet}" data-frame="${i}"></span>`;
const kit=i=>sprite('valleyKit',i);
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const needs={medicine:'💊',food:'🍎',joy:'💕',clean:'🫧',energy:'💤'};
function portrait(kind) {
  if (kind<starCount) return sprite('valleyPip',kind);
  const family=Math.floor((kind-starCount)/3);
  return `<span class="nestPal" data-tier="${kind%3}">${sprite('valleyPip',family)}</span>`;
}

export function playValley(root,state,connection,store,comfort,start,positions,open) {
  const v=state.village, toy=connection.toy;
  const active=()=>state.pets[state.active];
  const present=gardenFriends(state);
  root.innerHTML=`<section id="panorama" aria-label="Play Valley">
    <div class="viewfinder">
      <div class="lakeside">
        ${stops.map(landscape).join('')}
        ${stops.map(id=>`<button data-stop="${id}"><b>${title(id)}</b><small></small></button>`).join('')}
        ${stops.slice(1).map((_,i)=>`<button data-spring="${toys[i%3]}" aria-label="${actions[i%3]}">
          ${sprite('valleyPlant',i%3)}</button>`).join('')}
        <div class="verge" aria-hidden="true">${stops.map((_,i)=>sprite('valleyPlant',3+i%3)).join('')}</div>
        ${present.map(i=>`<button data-traveller="${i}">${portrait(state.pets[i].kind)}<b></b><em aria-hidden="true"></em></button>`).join('')}
      </div>
    </div>
    <div class="valleyTop">
      <button data-page="world"><span aria-hidden="true">‹</span> Village</button>
      <button data-stars>${kit(4)}<b></b></button>
    </div>
    <button data-guide></button>
    <button data-shift="-1" aria-label="Look left">‹</button>
    <button data-shift="1" aria-label="Look right">›</button>
    <button data-call aria-label="Call friends">${portrait(active().kind)}</button>
    <button data-tools aria-expanded="false" aria-label="Activities">☰</button>
    <div class="toolbelt" hidden></div>
    <div class="valleyReply" role="status"></div>
  </section>`;
  const scene=root.firstElementChild;
  const find=s=>scene.querySelector(s);
  const view=find('.viewfinder');
  const land=find('.lakeside');
  const belt=find('.toolbelt');
  const guide=find('[data-guide]');
  const reply=find('.valleyReply');
  const stop=id=>find('[data-stop='+id+']');
  land.style.setProperty('--count',stops.length);
  const verge=find('.verge');
  stops.forEach((id,i)=>{
    const x=(i+.5)*100/stops.length+'%';
    stop(id).style.left=x;
    find('[data-scene='+id+']').style.left=x;
  });
  land.querySelectorAll('[data-spring]').forEach((node,i)=>node.style.left=(i+1)*100/stops.length+'%');
  const pal=i=>find('[data-traveller="'+i+'"]');
  const motion=playground(view,land,present.map(pal),still,positions,stops.length);
  const controller=new AbortController();
  const {signal}=controller;
  let timer, message, gesture, suppress=false, selection, goal, focus=start;

  function say(text) {
    clearTimeout(message);
    reply.textContent=text;
    message=setTimeout(()=>reply.textContent='',2600);
  }
  function burst(node,icon) {
    if (still() || node.hidden) return;
    const spark=document.createElement('span');
    spark.className='valleySpark';
    spark.innerHTML=icon;
    node.append(spark);
    spark.addEventListener('animationend',()=>spark.remove(),{once:true});
  }
  function centre(id,smooth=true) {
    motion.settle();
    focus=id;
    edges();
    view.scrollTo({left:stop(id).offsetLeft-view.clientWidth/2,behavior:smooth && !still()?'smooth':'instant'});
  }
  function edges() {
    find('[data-shift="-1"]').disabled=focus===stops[0];
    find('[data-shift="1"]').disabled=focus===stops.at(-1);
  }
  function nearest() {
    const x=(view.scrollLeft+view.clientWidth/2)/land.offsetWidth;
    return stops[Math.floor(x*stops.length)];
  }
  function shift(direction) {
    close();
    const next=stops[stops.indexOf(nearest())+direction];
    if (next) centre(next);
  }
  // A pending scroll can fire with the old scrollLeft and the new dimensions
  // before ResizeObserver centres the landmark after a rotation.
  let trailWidth=land.clientWidth, viewWidth=view.clientWidth;
  const observer=new ResizeObserver(()=>{
    trailWidth=land.clientWidth;
    viewWidth=view.clientWidth;
    centre(focus,false);
    motion.arrange();
  });
  observer.observe(view);
  view.onscroll=()=>{
    if (trailWidth!==land.clientWidth || viewWidth!==view.clientWidth) return;
    const next=nearest();
    if (focus!==next) {
      focus=next;
      edges();
    }
    if (!still()) verge.style.translate=(-view.scrollLeft*.25)+'px 0';
  };
  view.onfocusin=e=>{
    const target=e.target.closest('[data-stop]');
    if (target?.matches(':focus-visible')) centre(target.dataset.stop,false);
  };

  function residents() {
    const count=present.length;
    find('[data-call]').innerHTML=portrait(active().kind);
    for (const [slot,i] of present.entries()) {
      const node=pal(i), pet=state.pets[i];
      const current=i===state.active;
      node.setAttribute('aria-pressed',String(current));
      node.querySelector('b').textContent=pet.name;
      node.querySelector('em').textContent=needs[need(pet)] || '';
      node.setAttribute('aria-label',pet.name+' · '+wish(pet));
      node.hidden=!!assignment(v,i);
      node.style.setProperty('--size',Math.min(34,78/count)+'vw');
      node.style.marginBottom=[0,3,1,4,0,2][slot]+'dvh';
      node.style.animationDelay=-slot*.7+'s';
    }
    find('[data-stars] b').textContent=state.stars;
    const next=nextStar(state);
    const hatch=next<starCount && state.stars>=friends[next][3];
    find('[data-stars]').classList.toggle('hatchNow',hatch);
    find('[data-stars]').setAttribute('aria-label',state.stars+' stars · '+(hatch?'Hatch an egg!':'Friends'));
    stop('nest').querySelector('small').textContent=hatch?'Hatch!':state.play.ready?'Ready!':'';
  }
  function tick() {
    clearTimeout(timer);
    let delay=Infinity;
    const now=Date.now();
    for (const id of Object.keys(places)) {
      const node=stop(id), trip=v.trips[id], level=v.levels[id];
      const info=node.querySelector('small');
      const left=trip ? Math.max(0,Math.ceil((trip.end-now)/1000)) : 0;
      node.classList.toggle('needsRepair',level===0);
      node.classList.toggle('collectible',!!trip && !left);
      if (left) delay=Math.min(delay,trip.end-now-(left-1)*1000);
      const text=trip ? left ? left+'s' : '🎁 Collect' : level===0 ? 'Repair' : '★'.repeat(level || 0);
      if (info.textContent!==text) info.textContent=text;
      const helper=node.querySelector('.workingPal');
      if (trip && !helper) {
        node.insertAdjacentHTML('beforeend',`<span class="workingPal">${portrait(state.pets[trip.helper].kind)}</span>`);
      } else if (!trip) helper?.remove();
    }
    const ready=Object.keys(v.trips).find(id=>v.trips[id].end<=now);
    const plan=clubPlan(state,v.levels[goal]?null:goal,now);
    const id=ready || plan?.id || assignment(v,state.active);
    guide.dataset.guide=id || '';
    let hint='Swipe to explore · Fling a friend';
    if (ready) hint='Collect at '+title(id);
    else if (plan?.action==='send') hint='Drag '+active().name+' to '+(id==='tree'?'the ':'')+title(id);
    else if (plan?.action==='build') hint='Repair '+title(id)+' club';
    else if (id) hint='Helping at '+title(id);
    if (guide.textContent!==hint) guide.textContent=hint;
    if (Number.isFinite(delay)) timer=setTimeout(tick,Math.max(1,delay));
  }
  function close() {
    selection=null;
    belt.hidden=true;
    find('[data-tools]').setAttribute('aria-expanded','false');
    scene.classList.remove('caring');
    belt.innerHTML=`<button data-station="cannon">${kit(0)}Cannon</button>
      <button data-station="bath">${kit(1)}Bath</button>
      <button data-inventory>${kit(3)}Care bag</button>
      <button data-station="toilet">${kit(2)}Toilet</button>
      <button data-album>${kit(5)}Friends</button>`;
  }
  function options(html) {
    belt.hidden=false;
    find('[data-tools]').setAttribute('aria-expanded','true');
    belt.innerHTML=html+'<button data-dismiss aria-label="Close choices">×</button>';
  }
  function inventory() {
    selection='care';
    scene.classList.add('caring');
    const items=Object.keys(supplies).filter(item=>v.bag[item]);
    options(items.map(item=>`<button data-give="${item}" aria-label="${supplies[item].name} ×${v.bag[item]}" ${present.some(i=>canUse(state.pets[i],item))?'':'disabled'}>
      ${supplyIcon(item)}<span>${supplies[item].name}</span>×${v.bag[item]}</button>`).join('')+
      '<button data-rest>🌙 Nap</button><button data-snuggle>💗 Hug</button>');
    say(items.length?'Tap a supply or drag it to a friend':'Gather supplies at the Orchard, Dew flowers or Crystals');
  }
  function choose(i) {
    if (i===state.active) return;
    state.active=i;
    store();
    residents();
    tick();
  }
  function care(action) {
    let response, earned;
    if (action in supplies) {
      const result=useSupply(state,action);
      if (!result) return say('I don’t need that right now!');
      earned=result.earned;
      response=result.taste.reply;
      if (supplies[action].voice) toy.play(supplies[action].voice);
      else toy.respond('better');
    } else {
      earned=careFor(state,action);
      response=action==='energy'?'Sweet dreams…':'Yum!';
      toy.respond(action==='energy'?'rock':'mouth');
    }
    store();
    close();
    residents();
    tick();
    say(response+(earned?' +'+earned+' ★':''));
    motion.greet(pal(state.active));
    burst(pal(state.active),action==='energy'?'💤':'💗');
    previewChime(connection,'feed');
  }
  function cuddle(kind) {
    const reaction=comfort(kind);
    motion.greet(pal(state.active));
    say(reaction.text);
    burst(pal(state.active),reaction.rest?'💤':'💗');
    residents();
  }

  function visit(id) {
    close();
    const trip=v.trips[id];
    if (trip) {
      const gift=gather(state,id);
      if (!gift) return say(state.pets[trip.helper].name+' is helping at '+title(id));
      store();
      tick();
      residents();
      motion.arrive(pal(trip.helper),stop(id).offsetLeft);
      say('+'+gift.amount+' '+gift.item+(places[id].cost?'  +1 ★':''));
      burst(stop(id),supplyIcon(gift.item));
      previewChime(connection,'collect');
      toy.respond(state.pets[trip.helper].sick?'poorly':'thanks');
      return;
    }
    if (id==='cinema') return open('cinema');
    if (id==='nest') {
      const next=nextStar(state);
      if (next<starCount && state.stars>=friends[next][3]) return open('hatch');
      return open('room','eggs');
    }
    if (attractions[id]) return open('room',id);
    selection=id;
    centre(id);
    const place=places[id];
    const bill=price(v,id);
    const busy=assignment(v,state.active);
    const tasks=[];
    if (place.cost) goal=v.levels[id]?null:id;
    if (bill) {
      const missing=Object.keys(bill).find(k=>v.bag[k]<bill[k]);
      const cost=Object.entries(bill).map(([key,n])=>n+' '+supplyIcon(key)).join('');
      if (missing) tasks.push(`<button data-seek="${sources[missing]}">Need ${bill[missing]-v.bag[missing]} ${missing} ›</button>`);
      else tasks.push(`<button data-repair>${v.levels[id]?'Upgrade':'Repair'} ${cost}</button>`);
    }
    if (v.levels[id]!==0) {
      if (busy) tasks.push(`<button data-seek="${busy}">Helping at ${title(busy)} ›</button>`);
      else if (place.cost && active().sick) tasks.push('<button data-inventory>Needs medicine</button>');
      else for (const item of [place.item,place.extra].filter(Boolean)) {
        const {amount,seconds}=outing(v,id,active(),item);
        tasks.push(`<button data-trip="${item}">${item===place.item?place.action:'Gather '+item} · ${seconds}s
          +${amount}${supplyIcon(item)}</button>`);
      }
    }
    if (place.cost) tasks.push(`<button data-round="${id}">Play ${place.name}</button>`);
    options(tasks.join(''));
    tick();
  }
  function dispatch(id,item) {
    refresh(state);
    if (!send(state,id,Date.now(),item)) {
      if (v.trips[id]) return say(title(id)+' already has a helper!');
      return visit(id);
    }
    store();
    close();
    tick();
    residents();
    say(active().name+' is helping at '+title(id)+'!');
    burst(stop(id),'✨');
  }
  function repair(id) {
    if (!build(v,id)) return;
    store();
    previewChime(connection,'build');
    toy.respond('cheer');
    burst(stop(id),'⭐');
    say(title(id)+' club · Level '+v.levels[id]+'!');
    visit(id);
  }

  function spring(node) {
    close();
    const water=node.dataset.spring==='geyser';
    const flower=node.dataset.spring==='flower';
    const friend=pal(state.active);
    const box=friend.getBoundingClientRect();
    if (!friend.hidden && box.right>0 && box.left<view.clientWidth) {
      motion.toss(friend,node.getBoundingClientRect().left+node.clientWidth/2,view.clientHeight*.65,
        (water ? .36 : flower ? .04 : -.48)*view.clientWidth,-view.clientHeight*(flower?1.6:1));
    } else say(friend.hidden ? active().name+' is helping!' : 'Tap the portrait to call friends here');
    burst(node,water?'🫧':flower?'🌸':'✨');
    previewChime(connection,'collect');
    toy.respond(water?'spray':'giggle');
  }
  scene.onclick=e=>{
    if (suppress && e.detail) return;
    const button=e.target.closest('button');
    if (!button) return close();
    const d=button.dataset;
    if (d.stop) visit(d.stop);
    else if (d.spring) spring(button);
    else if ('call' in d) {
      close();
      const trip=assignment(v,state.active);
      if (trip) centre(trip);
      else {motion.arrange(true);burst(pal(state.active),'💗');}
    }
    else if ('tools' in d) {
      const show=belt.hidden;
      close();
      belt.hidden=!show;
      button.setAttribute('aria-expanded',String(show));
    }
    else if (d.shift) shift(Number(d.shift));
    else if (d.guide) {
      if (v.trips[d.guide]) centre(d.guide);
      visit(d.guide);
    }
    else if ('guide' in d) say('Swipe the path or toss a friend sideways!');
    else if (d.seek) {close();centre(d.seek);}
    else if (d.trip) dispatch(selection,d.trip);
    else if ('repair' in d) repair(selection);
    else if (d.round) open('game',d.round);
    else if (d.station) open('room',d.station);
    else if ('album' in d) open('friends');
    else if ('stars' in d) open(button.classList.contains('hatchNow')?'hatch':'friends');
    else if ('inventory' in d) inventory();
    else if ('traveller' in d) {
      choose(Number(d.traveller));
      inventory();
      cuddle('tap');
    } else if (d.give) care(d.give);
    else if ('rest' in d) care('energy');
    else if ('snuggle' in d) {close();cuddle('cuddle');}
    else if ('dismiss' in d) close();
  };
  window.addEventListener('keydown',e=>{
    if (e.key==='Escape') close();
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') shift(e.key==='ArrowLeft'?-1:1);
  },{signal});

  // Keep pan, care gestures and dropping on a landmark mutually exclusive.
  function cancel() {
    gesture?.target?.classList.remove('dropHere');
    gesture?.ghost?.remove();
    gesture?.node?.classList.remove('held');
    gesture=null;
  }
  scene.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    suppress=false;
    const node=e.target.closest('[data-traveller],[data-give]');
    if (!node && !view.contains(e.target)) return;
    if (node?.disabled) return;
    motion.settle();
    const capture=node || e.target.closest('button') || view;
    capture.setPointerCapture(e.pointerId);
    gesture={id:e.pointerId,node,x:e.clientX,y:e.clientY,scroll:view.scrollLeft,trace:trackTouch(e),samples:[e]};
  };
  scene.onpointermove=e=>{
    const g=gesture;
    if (g?.id!==e.pointerId) return;
    g.trace.move(e);
    g.samples.push(e);
    while (g.samples.length>2 && e.timeStamp-g.samples[1].timeStamp>90) g.samples.shift();
    const dx=e.clientX-g.x, dy=e.clientY-g.y;
    if (!suppress && Math.hypot(dx,dy)<10) return;
    suppress=true;
    if (!g.node) {
      view.scrollLeft=g.scroll-dx;
      return;
    }
    if (!g.ghost) {
      g.node.classList.add('held');
      g.ghost=g.node.firstElementChild.cloneNode(true);
      g.ghost.classList.add('carried');
      scene.append(g.ghost);
    }
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest(g.node.dataset.give?'[data-traveller]':'[data-stop],[data-spring]');
    g.ghost.style.translate=`calc(${e.clientX}px - 50%) calc(${e.clientY}px - 65%)`;
    const facing=dx<0?'left':'right';
    if (!g.node.dataset.give && g.ghost.dataset.facing!==facing) g.ghost.dataset.facing=facing;
    if (g.target!==target) {
      g.target?.classList.remove('dropHere');
      g.target=target;
      target?.classList.add('dropHere');
    }
  };
  scene.onpointerup=e=>{
    const g=gesture;
    if (g?.id!==e.pointerId) return;
    cancel();
    if (!g.node) {
      if (suppress) {
        close();
        // Coast a short distance in the direction of a quick swipe.
        const first=e.timeStamp-g.samples.at(-1).timeStamp>120 ? e : g.samples[0];
        const speed=(first.clientX-e.clientX)/Math.max(24,e.timeStamp-first.timeStamp);
        motion.coast(speed);
      }
      return;
    }
    const kind=g.trace.finish(e);
    if (!suppress && kind!=='cuddle') return;
    suppress=true;
    if (g.node.dataset.give) {
      if (!g.target) return;
      choose(Number(g.target.dataset.traveller));
      care(g.node.dataset.give);
    } else {
      choose(Number(g.node.dataset.traveller));
      const id=g.target?.dataset.stop;
      const from=e.timeStamp-g.samples.at(-1).timeStamp>120 ? e : g.samples[0];
      const seconds=Math.max(.04,(e.timeStamp-from.timeStamp)/1000);
      const vx=(e.clientX-from.clientX)/seconds;
      const vy=(e.clientY-from.clientY)/seconds;
      const overFriend=g.node.contains(document.elementFromPoint(e.clientX,e.clientY));
      if (g.target?.dataset.spring) spring(g.target);
      else if (id && (Math.abs(vx)<600 || Math.abs(vx)<Math.abs(vy))) {
        if (places[id]) dispatch(id);
        else visit(id);
      }
      else if (kind && overFriend) cuddle(kind);
      else if (!still() && Math.hypot(vx,vy)>190) {
        close();
        motion.toss(g.node,e.clientX,e.clientY,vx,vy);
        previewChime(connection,'collect');
        toy.respond('giggle');
      } else motion.arrive(g.node,view.scrollLeft+e.clientX);
    }
  };
  scene.onpointercancel=scene.onlostpointercapture=e=>{if (e.pointerId===gesture?.id) cancel();};
  close();
  residents();
  tick();
  centre(start,false);
  motion.arrange();
  return {
    touch(parts,words) {
      if (parts.includes('mouth')) return care('food');
      if (parts.includes('rock')) return care('energy');
      if (parts.includes('head')) return cuddle('cuddle');
      if (parts.includes('tummy') || parts.includes('side')) return cuddle('tickle');
      const part=parts.find(p=>words[p]);
      if (part) {toy.respond(part); say(words[part]);}
    },
    stop() {
      clearTimeout(timer);
      clearTimeout(message);
      observer.disconnect();
      motion.stop();
      controller.abort();
      cancel();
      return focus;
    }
  };
}
