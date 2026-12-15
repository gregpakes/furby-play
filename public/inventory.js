import { residentArt } from './art.js';
import { landmark, supplyIcon } from './landmarks.js';
import { canUse, meters, preference, requestedSupply, wish } from './progress.js';
import { places, sources, supplies } from './village.js';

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

// One panel moves between Play and the Backpack. Picking an illustration
// only previews a supply. Keep the same item selected after using it.
export function inventoryPanel() {
  const panel=document.createElement('details');
  panel.className='inventory';
  panel.innerHTML=`<summary><h3>Inventory</h3><b></b></summary>
    <div class="supplies">${items.map(item=>`
      <button data-supply="${item}">${supplyIcon(item)}<b></b>${supplies[item].name}</button>`).join('')}
    </div>
    <div class="supplyFriend"><div></div><p role="status"><strong></strong><span></span></p></div>
    <div class="supplyActions"><button data-use></button><button data-restock></button></div>`;
  const use=panel.querySelector('[data-use]');
  const find=panel.querySelector('[data-restock]');
  const friend=panel.querySelector('.supplyFriend');
  const choices=panel.querySelectorAll('[data-supply]');

  function render(p,bag,{item,reply}={}) {
    panel.open=true;
    panel.querySelector('summary b').textContent=Object.values(bag).reduce((sum,n)=>sum+n,0);
    friend.firstElementChild.innerHTML=p?residentArt(p):'';
    for (const button of choices) {
      const item=button.dataset.supply;
      const taste=p?preference(p,item).label:'';
      button.querySelector('b').textContent=bag[item];
      button.classList.toggle('favourite',taste==='Favourite');
      button.setAttribute('aria-label',supplies[item].name+' ×'+bag[item]+(taste?' · '+taste:''));
    }
    function select(item,reply='') {
      for (const button of choices) button.setAttribute('aria-pressed',button.dataset.supply===item);
      const {name,need}=supplies[item];
      const place=sources[item];
      use.dataset.use=item;
      use.textContent='Use '+name;
      use.disabled=!p || !bag[item] || !canUse(p,item);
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
        words.textContent=reply || hint(p,item);
      } else {
        title.textContent='Guest';
        words.textContent='Switch to one of your Furblings to use supplies.';
      }
    }
    panel.querySelector('.supplies').onclick=event=>{
      const item=event.target.closest('button')?.dataset.supply;
      if (item) select(item);
    };
    select(item || (p?suggest(p,bag):'fruit'),reply);
    return panel;
  }
  return {panel,render};
}
