import { residentArt } from './art.js';
import { landmark, supplyIcon } from './landmarks.js';
import { canUse, careFor, meters, preference, refresh, requestedSupply, useSupply, wish } from './progress.js';
import { cafe } from './furby.js';
import { foodSupply, places, sources, supplies } from './village.js';

const items=Object.keys(supplies);

function suggest(p,bag) {
  const request=requestedSupply(p);
  if (!request) return items.find(k=>bag[k] && canUse(p,k)) || 'fruit';
  if (bag[request]) return request;
  return items.find(k=>bag[k] && supplies[k].need===supplies[request].need) || request;
}

function hint(p,item) {
  const {need}=supplies[item];
  if (need==='medicine') {
    if (!p.sick) return 'I feel fine!';
    const request=requestedSupply(p);
    return supplies[request].symptom+' · Medicine or balm will help.';
  }
  if (item===requestedSupply(p)) return wish(p);
  return meters[need]+' · '+Math.round(p[need])+'%';
}

// The Backpack and the journal both show the resident selected on the trail.
// A guest leaves state.active pointing at the previous resident.
export function inventoryPanel(state,connection,view,sync) {
  refresh(state);
  const p=view.selectedPet, bag=state.village.bag;
  const panel=document.createElement('details');
  panel.className='inventory';
  panel.open=true;
  panel.innerHTML=`<summary><h3>Inventory</h3><b></b></summary>
    <div class="supplies">${items.map(item=>`
      <button data-supply="${item}">${supplyIcon(item)}<b></b>${supplies[item].name}</button>`).join('')}
    </div>
    <div class="supplyFriend"><div></div><p role="status"><strong></strong><span class="bagReply"></span></p></div>
    <div class="supplyActions"><button data-use></button><button data-restock></button></div>
    ${p && !p.sleep?`<details class="snacks"><summary>Pick a snack</summary>
      <div class="snackChoices">${Object.entries(cafe).map(([k,{icon,label}])=>
        `<button data-snack="${k}">${icon} ${label}<small>${preference(p,k).label} · 1 ${foodSupply(k)}</small></button>`).join('')}
      </div></details>
      <div class="destinations">
        <button data-destination="cannon">${state.play.pending?'Finish snack':'Food Cannon'}</button>
        <button data-destination="toilet">${state.play.flush?'Finish flush':'Toilet'}</button>
        <button data-destination="bath">${p.bath?'Finish bath':'Cleaning Station'}</button>
        <button data-destination="machine">Egg Machine</button>
      </div>`:''}`;
  const use=panel.querySelector('[data-use]');
  const find=panel.querySelector('[data-restock]');
  const friend=panel.querySelector('.supplyFriend');
  const choices=panel.querySelectorAll('[data-supply]');

  function stock() {
    panel.querySelector('summary b').textContent=Object.values(bag).reduce((sum,n)=>sum+n,0);
    friend.firstElementChild.innerHTML=p?residentArt(p):'';
    for (const button of choices) {
      const item=button.dataset.supply;
      const taste=p?preference(p,item).label:'';
      button.querySelector('b').textContent=bag[item];
      button.classList.toggle('favourite',taste==='Favourite');
      button.setAttribute('aria-label',supplies[item].name+' ×'+bag[item]+(taste?' · '+taste:''));
    }
    for (const button of panel.querySelectorAll('[data-snack]'))
      button.disabled=!bag[foodSupply(button.dataset.snack)];
  }

  function select(item,reply='') {
    for (const button of choices) button.setAttribute('aria-pressed',button.dataset.supply===item);
    const {name,need}=supplies[item];
    const place=sources[item];
    use.dataset.use=item;
    use.textContent='Use '+name;
    use.disabled=!p || p.sleep || !bag[item] || !canUse(p,item);
    find.dataset.restock=item;
    find.setAttribute('aria-label','Find more '+name+' at '+places[place].name);
    find.innerHTML=landmark(place)+'<span>Find more<small>'+places[place].name+' ›</small></span>';
    const treating=p?.sick && need==='medicine';
    use.classList.toggle('requested',treating && !use.disabled);
    find.classList.toggle('requested',treating && use.disabled);
    const title=friend.querySelector('strong');
    const words=friend.querySelector('span');
    if (p) {
      title.textContent=reply?p.name:p.name+' '+preference(p,item).feeling+' '+item;
      words.textContent=p.sleep?'Wake me first!':reply || hint(p,item);
    } else {
      title.textContent='Guest';
      words.textContent='Switch to one of your Furblings to use supplies.';
    }
  }

  let guard;
  panel.onclick=event=>{
    const button=event.target.closest('button');
    if(!button || button.disabled)return;
    const {supply,use,restock,snack,destination}=button.dataset;
    if(supply) {
      guard=null;
      return select(supply);
    }
    if(restock || destination) {
      panel.closest('dialog').close();
      sync();
      return view.travel(sources[restock],destination,restock);
    }
    if((!use && !snack) || !p || p.sleep || p!==state.pets[state.active])return;
    // Keep a rapid second tap from spending another snack after a layout change.
    const scroller=panel.closest('.pages,dialog');
    const x=event.clientX+scroller.scrollLeft,y=event.clientY+scroller.scrollTop;
    if(event.detail && guard && event.timeStamp-guard.time<350 &&
      Math.hypot(x-guard.x,y-guard.y)<24)return;
    guard={time:event.timeStamp,x,y};
    const result=snack?{earned:careFor(state,'food',snack),taste:preference(p,snack)}:useSupply(state,use);
    if(!result || result.earned===false)return;
    const medicine=use && supplies[use].need==='medicine';
    if(medicine)connection.toy.respond('better');
    else connection.toy.play(snack || supplies[use].voice);
    const reply=(medicine?'All better! ':'')+result.taste.reply+(result.earned?' +'+result.earned+' ★':'');
    view.cared(reply);
    stock();
    select(use || foodSupply(snack),reply);
  };
  stock();
  select(p?suggest(p,bag):'fruit');
  return panel;
}
