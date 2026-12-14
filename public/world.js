import { eggCost } from './egglets.js';
import { supplyIcon } from './landmarks.js';
import { tripHelp, tripView } from './trips.js';
import { supplies, places, sources, rank, specialty } from './village.js';
import { styleLabel } from './styles.js';
import { mastered, wordStickers } from './furbish.js';
import { backups } from './backup.js';
import { cafe } from './furby.js';
import { askForShower } from './conversations.js';
import { friends, starCount, nextStar, families, familyCount, treasures, nextEgg, nextFamily,
  games, worldKey, load, save, refresh, refreshDay, hatch, careFor, playTogether, gardenFriends,
  toggleVisit, meters, chores, need, wish, friendshipLevel, useSupply, canUse, preference, requestedSupply } from './progress.js';
import { petArt, residentArt, silhouette } from './art.js';
import { petReaction, pokeBreaks, startPetting } from './petting.js';
import { friendTraits, watchTraits } from './traits.js';
import { gardenMarkup, gardenView, bondText } from './garden.js';
import { clubs, startGame } from './games.js';
import { enableSound, previewChime } from './sound.js';
import { stations, startCare } from './care.js';
import { meadow } from './meadow.js';

const el = id => document.getElementById(id);
export const tabs = {play:'Play', care:'Care', trips:'Trips', friends:'Furblings', stickers:'Stickers'};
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
const sayings = ['What’s in that egg?', 'Five more minutes…', 'Let’s go diving!', 'Hee hee!', 'Let’s dance!', 'Tickle attack!'];
const acts = {
  food:['🍎','Feed','Yum!','snack'],
  clean:['🫧','Wash','Squeaky clean!','shower'],
  joy:['💗','Hug','Love you!','hug'],
  energy:['🌙','Nap','Sweet dreams…','lullaby']
};

function careBag(p,bag) {
  const request=requestedSupply(p);
  const count=Object.values(bag).reduce((sum,n)=>sum+n,0);
  const groups=['food','clean','medicine'].map(need=>{
    const items=Object.keys(supplies).filter(k=>supplies[k].need===need);
    const source=sources[items[0]];
    const treating=need==='medicine' && p.sick;
    const find=treating && !items.some(k=>bag[k]);
    const tip=treating ? `<p>${supplies[request].symptom} · Try ${request}. ${supplies[items.find(k=>k!==request)].name} works too.</p>` : '';
    const buttons=items.map(k=>{
      const disabled=!bag[k] || !canUse(p,k);
      return `<button data-use="${k}" ${disabled?'disabled':''}>
        <span>${supplyIcon(k)} ${supplies[k].name} ×${bag[k]}</span>
        <small>${preference(p,k).label}</small></button>`;
    }).join('');
    return `<section class="${treating?'urgent':''}">
      <div><b>${meters[need] || 'Health'}</b><button data-go="${source}" ${find?'data-find':''}>
        ${find?'Find '+request+' · ':''}${places[source].name} ›</button></div>
      ${tip}<div>${buttons}</div></section>`;
  });
  return `<details class="bag" ${count || request?'open':''}>
    <summary>Care bag · ${count}</summary>${groups.join('')}</details>`;
}

function nestHint(play) {
  const hint=play.ready ? (play.cracks>=0?'Finish cracking your egg.':'Lay your waiting egg.') :
    'Earn Egglets from games, trips or care. Use the Egg Machine in World or Care → Egg nest.';
  return `<div class="nestHint"><div><strong>Next egg · ${treasures[nextEgg(play)]} · ${nextFamily(play).name}</strong>
    ${hint}</div>${play.ready?'<button data-room="eggs">Egg nest ›</button>':'<button data-tab="care">Go to Care ›</button>'}</div>`;
}

function familyAlbum(state) {
  const complete=families.filter(f=>familyCount(state,f)===f.kinds.length).length;
  return `<details class="familyAlbum" open>
    <summary>Nest families · ${complete}/${families.length}</summary>
    ${complete===families.length ? '<p>All six families together! Find their rewards in Stickers.</p>' : nestHint(state.play)}
    <div class="families">${families.map(f=>{
      const count=familyCount(state,f);
      const done=count===f.kinds.length;
      return `<section class="family${done?' complete':''}">
        <h3>${f.icon} ${f.name} <span>${count}/${f.kinds.length}</span></h3>
        <div class="trio">${f.kinds.map((kind,tier)=>{
          const slot=state.pets.findIndex(p=>p.kind===kind);
          return slot<0 ? `<div class="missing">${silhouette(kind)}<b>${treasures[tier]}</b>Not found</div>` :
            `<div data-member="${slot}">${residentArt(state.pets[slot])}<b></b><span></span></div>`;
        }).join('')}</div>
        ${done?'<small>✓ Collected in Stickers</small>':''}
      </section>`;
    }).join('')}</div>
  </details>`;
}

function traitCard(p,solo) {
  const traits=friendTraits(p,solo);
  const earned=traits.filter(t=>t.earned);
  const next=traits.find(t=>!t.earned);
  return `<summary><span>Traits · ${earned.length}/${traits.length}</span>
      <span class="badges">${earned.map(t=>`<span>${t.icon} ${t.name}</span>`).join('')}</span>
      ${next?`<small>${next.hint}</small>`:''}
    </summary>
    ${traits.map(t=>`<p><strong>${t.earned?t.icon:'🔒'} ${t.name}</strong>${t.earned?t.effect:t.hint}</p>`).join('')}`;
}

export function world(connection, light, navigate, meadowMovies, meadowLibrary, meadowPiano) {
  const root = el('world');
  let state = load();
  let balance=state.play.egglets, rewardTimer;
  let discoveries=watchTraits(state);
  let newsTimer, giftTimer;
  const toy = connection.toy;
  let tab = 'world';
  let game, room, garden, trips, meadowView, reactions, pausedPlace, dailyTimer;
  const announced = new WeakSet();
  const declined = new WeakSet();
  let residents = gardenFriends(state);
  let petting;
  const needsBreak=pokeBreaks();
  let ignoreMotionUntil = 0;
  let message = '';
  let snacks = false;
  const friend = () => state.pets[state.active];
  const canHatch = () => nextStar(state)<starCount && state.stars >= friends[nextStar(state)][3];

  root.innerHTML = `<div class="worldTabs"><nav class="subnav" aria-label="Furby World">${Object.entries(tabs).map(([id,title]) =>
    `<button data-tab="${id}">${title}</button>`).join('')}
    </nav><h2 id="gamesTitle" hidden></h2><button data-page="games" hidden>‹ All games</button><b id="stars"></b></div>
    <div id="island"></div>
    <div id="eggletNews" aria-live="polite"></div>
    <div id="traitNews" role="status" aria-atomic="true"></div>
    <p id="saveWarning" role="status" hidden>Progress lasts for this visit only. Safari couldn’t save it.</p>
    ${tripHelp()}`;
  const island = el('island');
  const help = el('tripHelp');
  const queueBackup = backups(() => state, restored => {
    state = restored;
    balance=state.play.egglets;
    discoveries=watchTraits(state);
    residents=gardenFriends(state);
    if (!root.hidden) show(tab,'Welcome back!');
  });
  function clearNews() {
    clearTimeout(newsTimer);
    el('traitNews').replaceChildren();
  }
  function announce(found) {
    clearNews();
    const groups=new Map();
    for (const {pet,trait} of found) {
      if (!groups.has(trait.id)) groups.set(trait.id,{trait,names:[]});
      groups.get(trait.id).names.push(pet.name);
    }
    for (const {trait,names} of groups.values()) {
      const line=document.createElement('button');
      line.type='button';
      line.title='Dismiss this notice';
      line.innerHTML=`<span aria-hidden="true">${trait.icon}</span><strong></strong><small>${trait.effect}</small><span aria-hidden="true">×</span>`;
      line.querySelector('strong').textContent=names.join(', ')+' unlocked '+trait.name+'!';
      line.onclick=()=>line.remove();
      el('traitNews').append(line);
    }
    newsTimer=setTimeout(clearNews,6000);
  }
  function store() {
    const found=discoveries();
    if (found.length) announce(found);
    el('saveWarning').hidden = save(state);
    if (el('saveWarning').hidden) queueBackup();
    el('stars').textContent = '⭐ ' + state.stars;
    // World shows rewards at the activity. Other screens share a short
    // notice for all the rewards earned by this action, including daily goals.
    const gain=state.play.egglets-balance;
    balance=state.play.egglets;
    if(gain>0 && !meadowView && !root.hidden) {
      const notice=el('eggletNews');
      notice.textContent='+'+gain+' Egglet'+(gain===1?'':'s')+' · '+balance+' total';
      clearTimeout(rewardTimer);
      rewardTimer=setTimeout(()=>notice.textContent='',2600);
    }
  }
  function eggButton() {
    const count = nextStar(state);
    if (count === starCount) return '<button data-tab="friends">All six star Furblings!</button>';
    return `<button class="egg" data-${canHatch() ? 'hatch' : 'tab="friends"'}>${petArt(count,true)}
      ${canHatch() ? 'Hatch an egg!' : (friends[count][3]-state.stars) + ' ★ to hatch'}</button>`;
  }
  // While caring for a friend, only the existing opt-in conversation clock may speak.
  // Keep notices in memory so the timer never triggers a save or cloud sync.
  function discovery() {
    const ready=Object.entries(state.village.trips).find(([,t])=>t.end<=Date.now() && !announced.has(t));
    if (!ready) return;
    const [place,trip]=ready;
    announced.add(trip);
    return {place,text:state.pets[trip.helper].name+' found a gift!'};
  }
  function trail(startAtLibrary=false) {
    const trailState=state;
    meadowView=meadow(island,state,connection,store,meadowMovies,light,{
      showLibrary:meadowLibrary,startAtLibrary,showPiano:meadowPiano,
      onLibraryExit() {
        // A save from another tab replaced the state behind the paused scene.
        if (trailState===state) return;
        leaveScene();
        trail(true);
        island.querySelector('canvas').focus({preventScroll:true});
      }
    });
  }
  function outings() {
    reactions = new AbortController();
    trips = tripView(island,state,store,(voice,trip)=>{
      if (trip && !el('chatty').checked) return;
      if (!trip) previewChime(connection,voice==='cheer'?'build':'collect');
      if (!document.hidden && !document.querySelector('dialog[open]') && connection.state==='connected') {
        if (trip) announced.add(trip);
        toy.respond(voice,reactions.signal);
      }
    });
    updateDaily();
  }
  function leaveScene() {
    petting?.stop();
    petting=null;
    meadowView?.stop();
    meadowView=null;
    clearTimeout(dailyTimer);
    clearTimeout(giftTimer);
    reactions?.abort();
    trips?.stop();
    trips=null;
    garden?.dispose();
    garden = null;
  }
  function giftNotice() {
    const now=Date.now();
    const trips=Object.values(state.village.trips);
    const ready=trips.filter(t=>t.end<=now).length;
    const button=island.querySelector('.tripLink');
    button.hidden=!ready;
    button.textContent=ready+' ready · Collect ›';
    const next=Math.min(...trips.filter(t=>t.end>now).map(t=>t.end));
    if (Number.isFinite(next)) giftTimer=setTimeout(giftNotice,next-now);
  }
  function playPanel() {
    if (!garden) {
      island.innerHTML = `<div class="habitat">
        ${gardenMarkup(state,toy.readsTouches)}
        <div class="nursery"></div>
        <div class="daily"></div>
        <div class="gardenFoot"><button class="tripLink" data-tab="trips" hidden></button><button data-tab="friends" data-rename class="name"></button>
          <div class="hatching"></div><button data-style-picker aria-haspopup="dialog" aria-controls="personalities">${styleLabel(state.style)}</button>
        </div>
      </div>`;
      giftNotice();
    }
    const p = friend();
    const panel=island.querySelector('.nursery');
    island.querySelector('.name').textContent = p.name + ' ✎';
    island.querySelector('.hatching').innerHTML = eggButton();
    garden?.dispose();
    const present=gardenFriends(state);
    const arrival=present.find(i=>!residents.includes(i));
    residents=present;
    const greeting=message || wish(p);
    garden=gardenView(island.querySelector('.garden'),state,greeting,{
      quiet:snacks, arrival, declined
    });
    updateDaily();
    const next = p.bath ? ['bath','🫧 Finish bath'] :
      state.play.pending ? ['cannon','🍉 Finish snack'] :
      state.play.meal || state.play.flush ? ['toilet','🚽 Next up · Toilet'] :
      state.play.ready || state.play.egglets>=eggCost ? ['eggs','🥚 Next up · Egg nest'] :
      ['cannon','🍉 Food Cannon'];
    const favourite = friends[p.kind][2];
    const bag=state.village.bag;
    const buttons = snacks ?
      Object.entries(cafe).map(([k,a]) => `<button data-snack="${k}"><span>${a.icon}</span>${a.label}</button>`).join('') :
      Object.entries(acts).map(([k,a]) => `<button data-care="${k}"><span>${a[0]}</span>${a[1]}</button>`).join('');
    panel.innerHTML = `
        <div class="personality"><div class="portrait">${residentArt(p)}</div>
        <div class="friendTitle"><h2></h2><small>${friends[p.kind][1]}</small></div>
        ${snacks ? '<button data-back>‹ Back</button>' : `<b>💗 Level ${friendshipLevel(p)}</b>`}</div>
        ${snacks ? `<p>Favourite food · ${cafe[favourite].label}</p>` :
          `<div class="meters">${Object.entries(meters).map(([k,label]) =>
            `<label>${label}<progress max="100" value="${p[k]}">${p[k]}%</progress></label>`).join('')}</div>`}
        <div class="careButtons ${snacks ? 'snacks' : ''}">${buttons}</div>
        ${snacks?'':careBag(p,bag)}
        ${snacks?'':'<button data-petting>💗 Pet &amp; cuddle</button>'}
        <button data-room="${next[0]}" class="nextCare">${next[1]} <span>›</span></button>
        <div class="palInfo" hidden></div>
        <p class="playHint">Club trips and games earn stars. Stars hatch new Furblings!</p>`;
    panel.querySelector('h2').textContent=snacks?'Snack time':p.name;
    if (!snacks) highlightCare(panel);
    updateBond();
  }

  function highlightCare(panel) {
    panel.querySelector('.requested')?.classList.remove('requested');
    const request=need(friend());
    if (request) {
      const target=request==='medicine' ?
        panel.querySelector('[data-use='+requestedSupply(friend())+']:enabled') || panel.querySelector('[data-find],.urgent [data-use]:enabled') :
        panel.querySelector('[data-care='+request+']');
      target?.classList.add('requested');
    }
  }
  function updateDaily() {
    const now=Date.now();
    refreshDay(state,now);
    // Only a non-empty list needs a wake-up. Midnight never writes a save.
    clearTimeout(dailyTimer);
    if (state.today.length) {
      const midnight=new Date(now).setHours(24,0,0,0);
      dailyTimer=setTimeout(updateDaily,midnight-now);
    }
    const daily=island.querySelector('.daily');
    const completed=state.today.join(',');
    if (daily.dataset.completed===completed) return;
    daily.dataset.completed=completed;
    daily.innerHTML = `<b>${state.today.length === 3 ? '🌈 All done!' : 'Today’s list'}</b>
        ${Object.entries(chores).map(([id,label]) =>
          `<button class="${state.today.includes(id)?'done':''}" ${id==='game'?'data-tab="games"':'data-care="'+id+'"'}>
          ${state.today.includes(id) ? '✓' : '○'} ${label}</button>`).join('')}`;
  }
  function updateBond() {
    const info = island.querySelector('.palInfo');
    const present = gardenFriends(state);
    info.hidden = snacks || present.length<2;
    if (info.hidden) return;
    info.textContent = bondText(state,state.active,present) || 'Play together to make friends!';
  }
  function join(move,answer,styled) {
    if (!garden) return;
    const turn = garden.play(move);
    if (!turn) return;
    playTogether(state,move,turn.lead,turn.partner);
    store();
    updateDaily();
    if (!snacks) {
      island.querySelectorAll('.meters progress').forEach((bar,i)=>{
        bar.value = friend()[Object.keys(meters)[i]];
      });
      island.querySelector('.personality b').textContent = '💗 Level '+friendshipLevel(friend());
    }
    if (!snacks) highlightCare(island.querySelector('.nursery'));
    garden.think(move);
    updateBond();
    ignoreMotionUntil = performance.now()+1900;
    if (styled) return;
    light({catch:3,dance:7,hug:0}[move]);
    toy.respond(answer || {catch:'catchBall',dance:'danceMove',hug:'head'}[move]);
  }

  function collection() {
    const kinds = state.pets.map(p=>p.kind);
    for (let i=nextStar(state);i<starCount;i++) kinds.push(i);
    island.innerHTML = `<div class="pageTitle"><h2>My Furblings · ${state.pets.length}/${friends.length}</h2>
      <span id="gardenCount" role="status"></span>${nextStar(state)<starCount ? eggButton() : ''}</div>
      ${familyAlbum(state)}
      <form id="naming"><label for="nickname">Furbling name</label><input id="nickname" maxlength="18" autocomplete="off" required>
        <button>Save &amp; play</button></form>
      <p class="tip">Six Furblings can play together. Bringing another in gives one a rest.</p>
      <div class="friends">${kinds.map((kind,i) => {
        const f=friends[kind], p=state.pets[i];
        const ready = canHatch() && i === state.pets.length;
        return `<div class="friendCard">
          <button ${p ? 'data-friend="'+i+'"' : ready ? 'data-hatch' : 'disabled'}>
            ${p?residentArt(p):petArt(kind,true)}<b></b><small>${p ? f[1]+' · '+cafe[f[2]].icon : ready ? 'Ready!' : f[3]+' ★'}</small>
            ${p?`<small>Scout ${rank(p)} · +1 ${supplyIcon(specialty(p))}${p.sick?' · Poorly':''}</small>`:''}
          </button>
          ${p ? '<button data-visit="'+i+'"></button><details class="traits"></details>' : ''}
        </div>`;
      }).join('')}</div>`;
    island.querySelectorAll('.friends b').forEach((b,i) => {
      b.textContent = state.pets[i]?.name || (i === state.pets.length && canHatch() ? 'Hatch!' : 'Mystery egg');
    });
    island.querySelectorAll('[data-friend]').forEach((btn,i)=>{
      const bond = bondText(state,i);
      const learned = state.pets.filter((_,j)=>state.garden.learned[i] & (1<<j)).length;
      if (!bond && !learned) return;
      const caption = document.createElement('small');
      caption.textContent = [bond,learned ? learned+' dance'+(learned===1?'':'s')+' learned' : ''].filter(Boolean).join(' · ');
      btn.append(caption);
    });
    updateCollection();
    el('naming').onsubmit = event => {
      event.preventDefault();
      friend().name = el('nickname').value.trim() || friend().name;
      store();
      navigate('world');
    };
  }
  function updateCollection(resetName = true) {
    const count = gardenFriends(state).length;
    el('gardenCount').textContent = count===1 ? 'Keep one Furbling playing' : count+' playing';
    island.querySelectorAll('[data-member]').forEach(member=>{
      const p=state.pets[member.dataset.member];
      member.querySelector('b').textContent=p.name;
      member.querySelector('span').textContent=p.away?'Resting':'Playing';
    });
    island.querySelectorAll('[data-friend]').forEach((button,i)=>{
      const p = state.pets[i];
      button.disabled = p.away;
      button.setAttribute('aria-pressed',String(i===state.active));
      const visit = button.nextElementSibling;
      visit.disabled = !p.away && count===1;
      visit.textContent = p.away ? 'Bring in' : visit.disabled ? 'Playing' : 'Send away';
      visit.setAttribute('aria-label',visit.textContent+' · '+p.name);
      // The Group hug button reads Hug when a friend plays alone.
      const traits=button.parentElement.querySelector('.traits');
      const solo=count===1 && !p.away;
      if (traits.dataset.solo!==String(solo)) {
        traits.dataset.solo=String(solo);
        traits.innerHTML=traitCard(p,solo);
      }
    });
    if (resetName) el('nickname').value = friend().name;
  }
  function care() {
    island.innerHTML = `<h2></h2>${stations(state.play,friend())}
      <p class="tip">Egg Machine · ${state.play.egglets} Egglets · Spend ${eggCost} in Egg nest. Earn more in Games, Trips and Care.</p>`;
    island.querySelector('h2').textContent = 'Care for '+friend().name;
  }
  function menu() {
    el('gamesTitle').textContent = 'Play with '+friend().name;
    island.innerHTML = `
      <div class="clubs">${games.map(id => `<button data-club="${id}" class="${id}">
        <span>${clubs[id][1]}</span>${clubs[id][0]}<small>+2 ★ per win · ${state.wins[id]} won</small></button>`).join('')}</div>
      <button class="says" data-mode="game">👋 Furby says <small>5 rounds · Just for fun</small> ›</button>
      <p class="tip">${connection.state === 'connected' ? 'Furby leads! Follow the voice and lights. Tap Show buttons for help.' : 'Screen preview · Connect Furby to hear the calls and play with the toy.'}</p>`;
  }
  function stickers() {
    island.innerHTML = `<div class="pageTitle"><h2>Stickers · ${rewards.filter(r=>r[2](state)).length}/${rewards.length}</h2>${eggButton()}</div>
      <div class="stamps">${rewards.map(([icon,title,has]) =>
        `<div class="${has(state)?'earned':''}"><span>${icon}</span>${title}<small>${has(state)?'✓ Collected':'To unlock'}</small></div>`).join('')}</div>
      <p class="tip">Complete today’s three tasks for 2 bonus stars. Each task also earns a star.</p>`;
  }
  function show(next, text = '') {
    el('eggletNews').textContent='';
    clearNews();
    help.close();
    pausedPlace=null;
    const switching=next!==tab && next!=='games' && tab!=='games';
    leaveScene();
    room?.stop();
    room = null;
    game?.stop();
    game = null;
    snacks = false;
    tab = next;
    message = text;
    refresh(state);
    el('stars').textContent = '⭐ ' + state.stars;
    root.querySelector('.subnav').hidden = tab==='games';
    for (const button of root.querySelectorAll('.worldTabs [data-tab]')) {
      button.setAttribute('aria-pressed',String(button.dataset.tab === tab));
    }
    root.querySelector('.worldTabs [data-page=games]').hidden = tab!=='games';
    el('gamesTitle').hidden = tab!=='games';
    if (!root.hidden) ({world:trail, play:playPanel, trips:outings, care, games:menu, friends:collection, stickers})[tab]();
    else island.replaceChildren();
    if (switching && tab!=='world' && !root.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      island.firstElementChild?.animate([{opacity:.55},{opacity:1}],{duration:180,easing:'ease-out'});
    }
  }

  function visit(id) {
    if (tab!=='care' || petting) navigate('care');
    room?.stop();
    snacks = false;
    message = '';
    refresh(state);
    room = startCare(island,id,state,connection,light,store,reward=>openPetting(true,reward));
    if (island.getBoundingClientRect().top < 0) island.scrollIntoView();
  }

  function play(id) {
    enableSound();
    show('games');
    const startCount = nextStar(state);
    game = startGame(island,id,friend(),light,connection,() => {
      game = null;
      const points = careFor(state,id);
      store();
      light(3);
      toy.respond({dance:'encore',fishing:'cheer',flying:'dance',diving:'treasure'}[id]);
      island.innerHTML = `<div class="victory" role="status">${residentArt(friend())}<h2>You did it! +${points} ★</h2>
        <p>${state.wins[id]===1 ? 'New sticker! '+clubs[id][1] : 'Games won here · '+state.wins[id]} · +1 ${supplies[places[id].item].name}</p>
        <div><button data-club="${id}">Play again</button>${startCount < starCount ? eggButton() : '<button data-page="world">World</button>'}</div></div>`;
    });
    game.id = id;
  }

  function tend(action, snack, {touched=false,reply,styled}={}) {
    if (action === 'food' && !snack && !touched) {
      snacks = true;
      message = 'Pick a treat!';
      return playPanel();
    }
    const earned = careFor(state,action,snack);
    store();
    message = styled || reply || preference(friend(),snack)?.reply || acts[action][2];
    if (earned) message += ' +' + earned + ' ★';
    if (!touched && action==='food') previewChime(connection,'feed');
    if (!touched) toy.play(snack || acts[action][3]);
    if (!styled) light({food:1,clean:5,joy:0,energy:7}[action]);
    snacks = false;
    playPanel();
  }
  function openPetting(welcome=false,reward) {
    leaveScene();
    // The welcome includes the resident greeting. Don't repeat it on return.
    residents=gardenFriends(state);
    const host=welcome && state.pets[residents.find(i=>i!==state.active)];
    petting=startPetting(island,friend(),comfort,{host,reward});
  }
  function comfort(kind) {
    const p=friend();
    if (needsBreak(p,kind)) {
      toy.respond('look');
      return {text:'A little break, please!',icon:'💤',rest:true};
    }
    const reaction=petReaction(kind);
    if (kind==='tap' && !petting && need(p)) {
      reaction.text=wish(p);
      if (p.sick) reaction.voice='poorly';
      else if (p.clean<=25) {
        if(connection.state==='connected' && askForShower(p))reaction.voice='askShower';
      }
      else if (p.energy<=25) reaction.voice='sleepy';
      else if (p.food<=35) reaction.voice='hungry';
    }
    if (reaction.voice==='sleepy') toy.play('sleepy');
    else toy.respond(reaction.voice);
    careFor(state,'joy');
    store();
    return reaction;
  }
  function revealCare() {
    const action=island.querySelector('.nursery .requested') || island.querySelector('.careButtons button');
    action?.scrollIntoView({block:'nearest'});
  }
  function petPal(kind) {
    const reaction=comfort(kind);
    playPanel();
    if (kind==='tap') revealCare();
    say(reaction.text);
  }
  function say(text) {
    message = text;
    garden?.say(text);
  }
  // Suppress a double tap on the rebuilt bag, but allow a different item
  // scrolled under the same fingertip. Record the position after reflow.
  let lastSupplyTap;
  root.addEventListener('click', event => {
    if (!lastSupplyTap || !event.detail) return;
    const {time,x,y}=lastSupplyTap;
    if (event.timeStamp-time<350 && Math.hypot(event.pageX-x,event.pageY-y)<24) {
      event.preventDefault();
      event.stopPropagation();
    } else lastSupplyTap=null;
  }, true);
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const d = button.dataset;
    if ('howToPlay' in d) {
      help.showModal();
      help.querySelector('.guide-body').scrollTop = 0;
    } else if (d.offer || d.explore || (d.go && !trips)) {
      navigate('trips');
      if (d.offer) trips.accept(d.offer,Number(d.helper));
      else trips.select(d.explore || d.go);
    } else if ('resume' in d) {
      navigate('play');
      revealCare();
    } else if (d.playTrip) {
      navigate('games');
      play(d.playTrip);
    } else if (d.use) {
      const result=useSupply(state,d.use);
      if (!result) return;
      const top=button.getBoundingClientRect().top;
      store();
      const {need,voice}=supplies[d.use];
      if (need==='food') previewChime(connection,'feed');
      if (voice) toy.play(voice);
      else toy.respond('better');
      message=need==='medicine'?'All better!':result.taste.reply;
      if (result.earned) message+=' +'+result.earned+' ★';
      playPanel();
      const bag=island.querySelector('.bag');
      bag.open=true;
      const feedback=bag.querySelector('[data-use='+d.use+'] small');
      feedback.textContent=result.taste.reply;
      feedback.classList.add('reply');
      // Keep the used row under the pointer.
      const shift=feedback.parentElement.getBoundingClientRect().top-top;
      if (event.detail) {
        if (shift) window.scrollBy({top:shift,behavior:'instant'});
        lastSupplyTap={time:event.timeStamp,x:event.clientX+scrollX,y:event.clientY+scrollY};
      }
    } else if (d.tab) {
      navigate(d.tab);
      if (d.tab==='friends') {
        // Shortcuts in Play can leave the album scrolled halfway down.
        root.querySelector('.worldTabs').scrollIntoView({block:'start'});
        if ('rename' in d) {
          island.querySelector('.familyAlbum').open=false;
          el('naming').scrollIntoView({block:'nearest'});
        }
      }
    }
    else if ('petting' in d) openPetting();
    else if (d.room) visit(d.room);
    else if (d.club) play(d.club);
    else if (d.move) join(d.move);
    else if (d.choose || (d.pal !== undefined && (!('pet' in d) || snacks))) {
      snacks=false;
      const chosen=Number(d.choose ?? d.pal);
      if (state.active!==chosen) {
        state.active=chosen;
        store();
      }
      message=need(friend()) ? wish(friend()) : sayings[friend().kind%6];
      playPanel();
      if (!need(friend())) say(message);
      revealCare();
    }
    else if (d.care) {
      if (trips) navigate('play');
      tend(d.care);
    }
    else if (d.snack) tend('food',d.snack);
    else if ('back' in d) { snacks=false; message=''; playPanel(); }
    else if ('friend' in d) {
      state.active = Number(d.friend);
      store();
      updateCollection();
    } else if ('visit' in d) {
      const previous = state.active;
      toggleVisit(state,Number(d.visit));
      store();
      updateCollection(previous!==state.active);
    } else if ('hatch' in d && hatch(state)) {
      store();
      light(3);
      toy.play('hello');
      previewChime(connection,'hatch');
      residents=gardenFriends(state);
      navigate('play');
      openPetting(true);
    } else if ('pet' in d) petPal('tap');
  });

  function touch(parts, words, side, styled, antenna) {
    if (root.hidden) return false;
    if (meadowView) {meadowView.touch(parts,antenna);return true;}
    if (petting) petting.touch(parts);
    else if (room) room.touch(parts,antenna);
    else if (game) game.touch(parts,side);
    else if (trips && (parts.includes('head') || parts.includes('antenna') || parts.includes('lift'))) {
      navigate('play');
      join(parts.includes('head')?'hug':parts.includes('antenna')?'dance':'catch');
    }
    else if (styled) {
      // Keep progress with a single response from the toy.
      if (parts.includes('head')) {
        join('hug',null,styled);
        island.querySelector('.bubble').textContent = styled;
      } else tend('joy',null,{touched:true,styled});
    }
    else if (garden && !snacks && !parts.includes('mouth') && !parts.includes('tail') &&
      (parts.includes('head') || parts.includes('antenna') || parts.includes('lift'))) {
      if (parts.includes('head')) join('hug');
      else if (parts.includes('antenna')) join('dance');
      else if (performance.now()>=ignoreMotionUntil) join('catch');
    }
    else if (words[parts[0]]) {
      const part = parts[0];
      toy.respond(part);
      if (garden) {
        if (part === 'mouth') tend('food',null,{touched:true});
        else if (part === 'rock') tend('energy',null,{touched:true});
        else if (['head','side','tummy'].includes(part)) tend('joy',null,{touched:true});
        else say(words[part]);
      }
    }
    return true;
  }

  function pause() {
    clearNews();
    if (meadowView) return meadowView.pause(true);
    if (petting) return petting.cancel();
    if (trips) pausedPlace=trips.selected;
    leaveScene();
    if (room) {
      const id = room.id;
      room.stop();
      room = null;
      island.innerHTML = `<div class="victory"><h2>Paused</h2><div><button data-room="${id}">Continue</button><button data-page="world">World</button></div></div>`;
      return;
    }
    if (!game) return;
    const paused = game.id;
    game.stop();
    game = null;
    island.innerHTML = `<div class="victory"><h2>Game stopped</h2>
      <div><button data-club="${paused}">Restart game</button><button data-tab="games">Games</button></div></div>`;
  }
  function sync() {
    if (root.hidden) return;
    if (meadowView) return meadowView.pause(document.hidden || !!document.querySelector('dialog[open]'));
    if (document.hidden || document.querySelector('dialog[open]')) pause();
    else if (petting) return;
    else if (room) {
      if (room.connected !== (connection.state === 'connected')) visit(room.id);
    }
    else if (game && game.connected !== (connection.state === 'connected')) play(game.id);
    else if (tab === 'stickers') stickers();
    else if (tab === 'care' && island.querySelector('.stations')) care();
    else if (tab === 'games' && island.querySelector('.clubs')) menu();
    else if (tab === 'play') {
      if (!!island.querySelector('.gardenMoves small')!==!!toy.readsTouches) leaveScene();
      refresh(state);
      playPanel();
    } else if (tab === 'trips' && !trips) {
      const selected=pausedPlace;
      pausedPlace=null;
      outings();
      if (selected) trips.select(selected,false,false);
    }
  }
  el('backups').addEventListener('close',sync);
  function openSaves() {
    pause();
    el('backups').showModal();
    el('backups').querySelector('.saveBody').scrollTop = 0;
  }
  for (const button of document.querySelectorAll('[aria-controls=backups]')) button.onclick = openSaves;
  window.addEventListener('storage',event => {
    if (event.key !== worldKey) return;
    state = load();
    balance=state.play.egglets;
    discoveries=watchTraits(state);
    residents=gardenFriends(state);
    // Practice uses the latest scores immediately. Rebuild the cast when
    // the reader leaves so a save doesn't cancel a clue or clear a search.
    if (meadowView?.reading) {
      el('stars').textContent = '⭐ ' + state.stars;
      return;
    }
    if (!root.hidden && !game) show(tab);
  });
  function accept(kind,answer,reply) {
    if (!garden || snacks) return;
    if (kind==='bath') return visit('bath');
    if (kind==='food') {
      toy.respond(answer);
      tend('food',null,{touched:true,reply});
    } else join(kind,answer);
  }
  const vocabulary = {
    get scores(){ return state.furbish; },
    get saved(){ return el('saveWarning').hidden; },
    correct(term) {
      const count = state.furbish[term] || 0;
      if (count===2) return;
      state.furbish[term] = count+1;
      store();
    }
  };
  function setStyle(id,secret) {
    state.style.id = id;
    if (secret!==undefined && !state.style.found.includes(secret)) state.style.found.push(secret);
    store();
    const button = island.querySelector('[data-style-picker]');
    if (button) button.textContent = styleLabel(state.style);
  }
  return {show, touch, pause, sync, friend, accept, discovery, vocabulary, setStyle,
    openLibrary:()=>meadowView.openLibrary(),
    openPiano:()=>meadowView.openPiano(),
    pianoNote:i=>meadowView.pianoNote(i),
    gardenFriends:()=>gardenFriends(state).map(i=>state.pets[i].kind),
    get style(){ return state.style; },
    get visible(){ return !root.hidden; },
    get inActivity(){ return !!(game || room || petting || meadowView?.inActivity); },
    get garden(){ return snacks ? null : garden; },
    get index(){ return friend().kind; },
    pose: direction => game?.pose?.(direction)};
}
