import { mastered, wordStickers } from './furbish.js';
import { friends, starCount, nextStar, families, familyCount, games, refresh, chores } from './progress.js';
import { rank } from './village.js';
import { inventoryPanel } from './inventory.js';
import { clubs } from './games.js';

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

// The journal belongs to one live trail. Closing it resumes the same camera,
// selected resident and any open close-up.
export function journal(island,state,connection,view,sync,section) {
  if(section==='care' && !view.requireResident())return;
  const dialog=document.createElement('dialog');
  dialog.className='journal';
  dialog.setAttribute('aria-labelledby','journalTitle');
  dialog.innerHTML=`<form method="dialog"><h2 id="journalTitle"></h2><button aria-label="Close">×</button></form>
    <nav aria-label="Backpack"><button data-section="care">Inventory</button>
      <button data-section="daily">Daily goals</button><button data-section="stickers">Stickers</button></nav>
    <div class="pages"></div>`;
  island.append(dialog);
  const pages=dialog.querySelector('.pages');
  let midnight;
  function render(next) {
    refresh(state);
    clearTimeout(midnight);
    section=next;
    for(const tab of dialog.querySelectorAll('nav button'))tab.setAttribute('aria-pressed',String(tab.dataset.section===section));
    dialog.querySelector('h2').textContent=section==='care'?view.selectedPet.name:section==='daily'?'Daily goals':'Sticker album';
    if(section==='care')pages.replaceChildren(inventoryPanel(state,connection,view,sync));
    else pages.innerHTML=section==='daily'?daily(state):album(state);
    if(section==='daily') {
      const end=new Date();
      end.setHours(24,0,0,0);
      midnight=setTimeout(()=>render('daily'),end-Date.now());
    }
    pages.scrollTop=0;
  }
  dialog.onclick=event=>{
    const button=event.target.closest('button');
    if(!button || button.disabled)return;
    const {section:next,source}=button.dataset;
    // Sleeping Furblings can browse goals and stickers without starting an activity.
    if((next==='care' || source==='fishing') && !view.requireResident())return dialog.close();
    if(next)return render(next);
    if(source) {
      dialog.close();
      sync();
      view.travel(source);
    }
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
