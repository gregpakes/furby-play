import { outfits } from './outfits.js';
import { inBed } from './sleep.js';
import { eggCost } from './egglets.js';
import { needsRoom, planBuilds } from './cottage-levels.js';
import { homes, homeOf, families, familyCount, friends, starCount, nextStar, starReady, treasures, nextEgg, nextFamily, favouritePal, gardenFriends, toggleVisit } from './progress.js';
import { petArt, residentArt, silhouette } from './art.js';
import { rank, specialty } from './village.js';
import { supplyIcon } from './landmarks.js';
import { cafe } from './furby.js';
import { friendTraits } from './traits.js';

function bondText(state,i,candidates) {
  const {pal,level,score} = favouritePal(state,i,candidates);
  if (pal===undefined) return '';
  return level+' · '+state.pets[pal].name+' ♡ '+score;
}

function nestHint(play) {
  const hint=play.ready ? (play.cracks>=0?`Crack the shell · ${play.cracks}/3`:'Lay your waiting egg.') :
    play.egglets>=eggCost ? 'Turn the crank for an egg!' : 'Earn Egglets at the Food Cannon or Toilet.';
  return `<div class="nestHint"><div><strong>Next egg · ${treasures[nextEgg(play)]} · ${nextFamily(play).name}</strong>
    ${play.egglets} Egglets · ${eggCost} per turn. ${hint}</div><button data-machine>Egg Machine ›</button></div>`;
}

function traitCard(p) {
  const f=friends[p.kind];
  const traits=friendTraits(p);
  const earned=traits.filter(t=>t.earned);
  const next=traits.find(t=>!t.earned);
  return `<summary><span>Traits · ${earned.length}/${traits.length}</span>
      <span class="badges">${earned.map(t=>`<span>${t.icon} ${t.name}</span>`).join('')}</span>
      ${next?`<small>${next.hint}</small>`:''}
    </summary>
    <div class="profile">${outfits[f[0]].role} · ${f[1]} · ${cafe[f[2]].icon} · Scout ${rank(p)} · +1 ${supplyIcon(specialty(p))}${p.sick?' · Poorly':''}
      <small class="bond"></small>
    </div>
    ${traits.map(t=>`<p><strong>${t.earned?t.icon:'🔒'} ${t.name}</strong>${t.earned?t.effect:t.hint}</p>`).join('')}`;
}

// A family is defined by kinds. Slots belong to the save and can arrive in any order.
export function occupancy(state,family) {
  return state.pets.filter(p=>!needsRoom(p) && (p.away || inBed(p)) && family.kinds.includes(p.kind)).length;
}

export function restMessage(pet) {
  return pet.name+(needsRoom(pet)?' is taking a break.':' went home to rest.');
}

function album(state) {
  const complete=families.filter(f=>familyCount(state,f)===f.kinds.length).length;
  return `<details class="familyAlbum" open>
    <summary>Nest families · ${complete}/${families.length}</summary>
    ${complete===families.length ? '<p>All six families together! Find their rewards in Stickers.</p>' : nestHint(state.play)}
    <div class="families">${families.map((f,index)=>{
      const count=familyCount(state,f);
      return `<button class="family${count===f.kinds.length?' complete':''}" data-house="${index}">
        <span class="familyTitle">${f.icon} ${f.name} <span>${count}/${f.kinds.length}</span></span>
        <span class="trio">${f.kinds.map((kind,tier)=>{
          const slot=state.pets.findIndex(p=>p.kind===kind);
          return slot<0 ? `<span class="missing">${silhouette(kind)}<b>${treasures[tier]}</b>Unhatched</span>` :
            `<span data-member="${slot}">${residentArt(state.pets[slot])}<b></b><span></span></span>`;
        }).join('')}</span>
        <small>${occupancy(state,f)} at home · Visit ›</small>
      </button>`;
    }).join('')}</div>
  </details>`;
}

function card(state,kind,tier) {
  const slot=state.pets.findIndex(p=>p.kind===kind);
  const p=state.pets[slot], f=friends[kind];
  if (!p && kind>=starCount) return `<div class="missing">${silhouette(kind)}<b>${treasures[tier]} egg</b>Unhatched</div>`;
  if (!p) {
    const ready=kind===nextStar(state) && starReady(state);
    return `<div class="friendCard"><button ${ready?'data-machine="star"':'disabled'}>${petArt(kind,true)}
      <b>${ready?'Egg Machine ›':'Star egg'}</b><small>${ready?'Star egg ready!':f[3]+' ★'}</small></button></div>`;
  }
  return `<div class="friendCard">
    <button data-friend="${slot}">${residentArt(p)}<b></b><span></span>
    </button>
    <button data-visit="${slot}"></button><details class="traits"></details>
  </div>`;
}

// Open the family album over the current trail or bedroom.
export function cottages(root,state,{family,store,select,play,visit,walk,upgrade}) {
  function show(index) {
    const f=homes[index];
    const residents=f?state.pets.filter(p=>f.kinds.includes(p.kind)):[];
    const plan=planBuilds(residents);
    const kinds=f?.kinds ?? Array.from({length:starCount},(_,i)=>i);
    const title=f ? `${f.icon} ${f.name} · ${familyCount(state,f)}/${f.kinds.length}` :
      `Cottages · ${state.pets.length}/${friends.length}`;
    root.innerHTML=`<section class="cottages">
      <div class="houseTop">
        ${f?'<button data-all aria-label="All cottages">‹ Cottages</button>':''}
        <h2 id="houseTitle" tabindex="-1">${title}</h2>
        <button data-dismiss aria-label="Close cottages">×</button>
      </div>
      <div class="houseBody">
        ${plan.length?`<div class="upgradeHint"><div><strong></strong>
          Free · ${plan.reduce((sum,step)=>sum+step.duration,0)/60000} min${residents.some(p=>p.buildUntil>Date.now())?' after the current work':''}</div>
          <button data-upgrade>Start upgrade</button></div>`:''}
        <div class="houseLinks">
          <span id="gardenCount"></span>
          ${f ? '<button data-walk>Walk up the hill</button>' : '<button data-stars>⭐ Star Furblings ↓</button>'}
        </div>
        <div class="visitNews" role="status"></div>
        ${f?'':`${album(state)}<h3 tabindex="-1">Star Furblings · ${nextStar(state)}/${starCount}</h3>`}
        <div class="friends${f?' residents':''}">${kinds.map((kind,tier)=>card(state,kind,tier)).join('')}</div>
        ${f && index<families.length ? familyCount(state,f)===f.kinds.length ? '<p>✓ Family complete · Collected in Stickers</p>' : nestHint(state.play) : ''}
        <p class="tip">Tap a playing Furbling to choose them. Up to six can play together.</p>
        <form id="naming"><label for="nickname">Furbling name</label><input id="nickname" maxlength="18" autocomplete="off" required>
          <button>Save &amp; play</button></form>
      </div>
    </section>`;
    const panel=root.firstElementChild;
    if(plan.length)panel.querySelector('.upgradeHint strong').textContent='Make room for '+
      new Intl.ListFormat('en').format(plan.map(({pet})=>pet.name));
    const input=panel.querySelector('input');
    const news=panel.querySelector('.visitNews');
    const form=panel.querySelector('form');
    function update(resetName=true) {
      const count=gardenFriends(state).length;
      panel.querySelector('#gardenCount').textContent=(f?occupancy(state,f)+' at home · ':'')+
        (count===1?'Keep one Furbling playing':count+' playing');
      for (const member of panel.querySelectorAll('[data-member]')) {
        const p=state.pets[member.dataset.member];
        member.querySelector('b').textContent=p.name;
        member.querySelector('span').textContent=p.sleep?'Sleeping':p.away?'Resting':'Playing';
      }
      for (const button of panel.querySelectorAll('[data-friend]')) {
        const i=Number(button.dataset.friend),p=state.pets[i];
        button.disabled=p.away;
        button.setAttribute('aria-pressed',String(i===state.active));
        button.querySelector('b').textContent=p.name;
        button.querySelector('span').textContent=p.sleep?'Sleeping':p.away?'Resting':i===state.active?'Playing · Chosen':'Playing';
        const move=button.nextElementSibling;
        const waiting=needsRoom(p);
        move.disabled=!p.away && (waiting?!!f:count===1);
        move.textContent=waiting && !f?'Upgrade':p.away?'Call out':waiting?'Needs room':move.disabled?'Playing':'Send home';
        move.setAttribute('aria-label',move.textContent+' · '+p.name);
        const traits=move.nextElementSibling;
        if (!traits.hasChildNodes()) {
          traits.innerHTML=traitCard(p);
          const learned=state.pets.filter((_,j)=>state.garden.learned[i] & (1<<j)).length;
          traits.querySelector('.bond').textContent=[bondText(state,i),learned ? learned+' dance'+(learned===1?'':'s')+' learned' : ''].filter(Boolean).join(' · ');
        }
      }
      form.hidden=!!f && !f.kinds.includes(state.pets[state.active].kind);
      if (resetName) input.value=state.pets[state.active].name;
    }
    update();
    form.onsubmit=event=>{
      event.preventDefault();
      const friend=state.pets[state.active];
      friend.name=input.value.trim() || friend.name;
      store();
      play();
    };
    panel.onclick=event=>{
      const button=event.target.closest('button');
      if (!button || button.disabled) return;
      const d=button.dataset;
      if ('dismiss' in d) root.close();
      else if ('upgrade' in d) upgrade(index);
      else if ('walk' in d) walk(index);
      else if ('stars' in d) {
        panel.querySelector('h3').focus();
        panel.querySelector('h3').scrollIntoView({block:'start'});
      } else if ('all' in d) {
        show();
        (root.querySelector(`[data-house="${index}"]`) ?? root.querySelector('[data-stars]')).focus();
      } else if ('house' in d) {
        show(Number(d.house));
        root.querySelector('h2').focus();
      } else if ('friend' in d) {
        state.active=Number(d.friend);
        select();
        store();
        update();
        input.focus();
        form.scrollIntoView({block:'nearest'});
      } else if ('visit' in d) {
        const slot=Number(d.visit),p=state.pets[slot];
        if(needsRoom(p) && !f){
          show(homeOf(p));
          root.querySelector('[data-upgrade]').focus();
          return;
        }
        const before=gardenFriends(state);
        if (!toggleVisit(state,slot)) {
          news.textContent='All six are sleeping. Call out again when one wakes up.';
          news.scrollIntoView({block:'nearest'});
          return;
        }
        store();
        const resting=before.find(i=>state.pets[i].away);
        const message=[!p.away && p.name+' came out to play!',resting!==undefined && restMessage(state.pets[resting])].filter(Boolean).join(' ');
        visit(slot,message);
      }
    };
  }
  root.setAttribute('aria-labelledby','houseTitle');
  show(family);
}
