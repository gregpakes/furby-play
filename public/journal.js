import { mastered, wordStickers } from './furbish.js';
import { friends, starCount, nextStar, families, familyCount, games, refresh, chores, need, wish,
  useSupply, canUse, preference, careFor, requestedSupply, meters } from './progress.js';
import { supplyIcon } from './landmarks.js';
import { supplies, places, sources, rank, foodSupply } from './village.js';
import { clubs } from './games.js';
import { cafe } from './furby.js';

const rewards = [
  ...games.map(g => [clubs[g][1],clubs[g][0],s => s.wins[g] > 0]),
  ['🌈','Finish a daily list',s => s.days > 0],
  ['🐣','Hatch a Furbling',s => s.pets.length > 1],
  ['💞','Reach friendship 3',s => s.pets.some(p=>p.hugs >= 10)],
  ['👑','Six star Furblings',s => nextStar(s)===starCount],
  ['🏡','Reopen all clubs',s => games.every(id=>s.village.levels[id])],
  ['🏅','Raise a top scout',s => s.pets.some(p=>rank(p)===3)],
  ['🎉','Meet all 24',s => s.pets.length===friends.length],
  ['🫧','All 7 surprises',s => s.play.found.length===7],
  ['🩶','Pebble · Silver',s => s.play.eggs[0]>0],
  ['🍯','Honey · Gold',s => s.play.eggs[1]>0],
  ['💎','Frost · Diamond',s => s.play.eggs[2]>0],
  ...families.map(f=>[f.icon,f.name+' family',s=>familyCount(s,f)===f.kinds.length]),
  ...wordStickers.map(([count,icon,title])=>[icon,title,s=>mastered(s.furbish)>=count])
];
function album(state) {
  const count=rewards.filter(([, ,has])=>has(state)).length;
  return `<p>${count} of ${rewards.length} collected</p>
    <div class="stamps">${rewards.map(([icon,title,has])=>
      `<div class="${has(state)?'earned':''}"><span>${icon}</span>${title}<small>${has(state)?'✓ Collected':'To unlock'}</small></div>`).join('')}</div>`;
}

function daily(state) {
  return `<p>Earn a star for each goal and two more for finishing all three.</p>
    <div class="daily">${Object.entries(chores).map(([id,label])=>{
      const done=state.today.includes(id);
      return `<button ${done?'disabled':id==='game'?'data-source="fishing"':'data-section="care"'}>${done?'✓':'○'} ${label}</button>`;
    }).join('')}</div><p>${state.today.length===3?'🌈 All done!':'Resets at midnight'} · ${state.days} lists finished</p>`;
}

function bag(state) {
  const p=state.pets[state.active], stock=state.village.bag;
  const request=requestedSupply(p);
  const highlighted=request && !stock[request]?
    Object.keys(supplies).find(k=>stock[k] && supplies[k].need===supplies[request].need):request;
  const rows=['food','clean','medicine'].map(key=>{
    const items=Object.keys(supplies).filter(k=>supplies[k].need===key);
    const item=items.includes(request)?request:items[0];
    const source=sources[item];
    return `<section><div><b>${meters[key]||'Health'} · ${key==='medicine'?(p.sick?'Poorly':'Well'):Math.round(p[key])+'%'}</b>
      <button data-source="${source}" data-item="${item}">${places[source].name} ›</button></div>
      <div>${items.map(k=>`<button data-supply="${k}" ${!stock[k]||!canUse(p,k)?'disabled':''}
        class="${k===highlighted?'requested':''}"><span>${supplyIcon(k)} ${supplies[k].name} ×${stock[k]}</span>
        <small>${preference(p,k).label}</small></button>`).join('')}</div></section>`;
  }).join('');
  const snacks=Object.entries(cafe).map(([k,{icon,label}])=>{
    const item=foodSupply(k);
    return `<button data-snack="${k}" ${!stock[item]?'disabled':''}>${icon} ${label}
      <small>${preference(p,k).label} · 1 ${item}</small></button>`;
  }).join('');
  return `<div class="bag">
    <p class="bagReply" aria-live="polite"></p>
    ${rows}
    <details><summary>Pick a snack</summary><div class="snackChoices">${snacks}</div></details>
    <div class="destinations">
      <button data-destination="cannon">${state.play.pending?'Finish snack':'Food Cannon'}</button>
      <button data-destination="toilet">${state.play.flush?'Finish flush':'Toilet'}</button>
      <button data-destination="bath">${p.bath?'Finish bath':'Cleaning Station'}</button>
      <button data-destination="machine">Egg Machine</button>
    </div></div>`;
}

// The journal belongs to one live trail. Closing it resumes the same camera,
// selected resident and any open close-up.
export function journal(island,state,connection,view,sync,section) {
  if(section==='care' && !view.requireResident())return;
  const dialog=document.createElement('dialog');
  dialog.className='journal';
  dialog.setAttribute('aria-labelledby','journalTitle');
  dialog.innerHTML=`<form method="dialog"><h2 id="journalTitle"></h2><button aria-label="Close">×</button></form>
    <nav aria-label="Backpack"><button data-section="care">Care bag</button>
      <button data-section="daily">Daily goals</button><button data-section="stickers">Stickers</button></nav>
    <div class="pages"></div>`;
  island.append(dialog);
  const pages=dialog.querySelector('.pages');
  const pet=state.pets[state.active];
  let midnight,guard;
  function render(next,reply) {
    refresh(state);
    clearTimeout(midnight);
    section=next;
    for(const tab of dialog.querySelectorAll('nav button'))tab.setAttribute('aria-pressed',String(tab.dataset.section===section));
    dialog.querySelector('h2').textContent=section==='care'?pet.name+' · Care bag':section==='daily'?'Daily goals':'Sticker album';
    pages.innerHTML=({care:bag,daily,stickers:album})[section](state);
    if(section==='care') {
      pages.querySelector('.bagReply').textContent=reply || (need(pet)?wish(pet):'Choose a supply to use it.');
    } else if(section==='daily') {
      const end=new Date();
      end.setHours(24,0,0,0);
      midnight=setTimeout(()=>render('daily'),end-Date.now());
    }
    if(!reply)pages.scrollTop=0;
  }
  dialog.onclick=event=>{
    const button=event.target.closest('button');
    if(!button || button.disabled)return;
    const {section:next,source,destination,supply,snack}=button.dataset;
    // Guests can browse goals and stickers, but only a resident can earn them.
    if((next==='care' || source==='fishing') && !view.requireResident())return dialog.close();
    if(next)return render(next);
    if(source || destination) {
      dialog.close();
      sync();
      return view.travel(source,destination,button.dataset.item);
    }
    if(!supply && !snack)return;
    // Reject a second tap after a layout change, but allow scrolling a
    // different supply under the same finger.
    const x=event.clientX+pages.scrollLeft,y=event.clientY+pages.scrollTop;
    if(event.detail && guard && event.timeStamp-guard.time<350 &&
      Math.hypot(x-guard.x,y-guard.y)<24)return;
    guard={time:event.timeStamp,x,y};
    const result=snack?{earned:careFor(state,'food',snack),taste:preference(pet,snack)}:useSupply(state,supply);
    if(!result || result.earned===false)return;
    const medicine=supply && supplies[supply].need==='medicine';
    if(medicine)connection.toy.respond('better');
    else connection.toy.play(snack || supplies[supply].voice);
    const reply=(medicine?'All better! ':'')+result.taste.reply+(result.earned?' +'+result.earned+' ★':'');
    view.cared(reply);
    const scroll=pages.scrollTop;
    render('care',reply);
    if(snack)pages.querySelector('details').open=true;
    pages.scrollTop=scroll;
    if(!event.detail)pages.querySelector(snack?'[data-snack='+snack+']':'[data-supply='+supply+']').focus();
  };
  dialog.onclose=()=>{
    clearTimeout(midnight);
    dialog.remove();
    sync();
  };
  render(section);
  dialog.showModal();
  sync();
}
