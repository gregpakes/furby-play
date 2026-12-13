import { styleLabel } from './styles.js';
import { mastered, wordStickers } from './furbish.js';
import { backups } from './backup.js';
import { cafe } from './furby.js';
import { friends, games, worldKey, load, save, refresh, hatch, careFor, playTogether, gardenFriends, toggleVisit, meters, chores, wish } from './progress.js';
import { petArt } from './art.js';
import { gardenMarkup, gardenView, bondText } from './garden.js';
import { clubs, startGame } from './games.js';
import { enableSound } from './sound.js';
import { stations, startCare } from './care.js';

const el = id => document.getElementById(id);
const tabs = {home:'Garden', care:'Care', friends:'Friends', stickers:'Stickers'};
const rewards = [
  ...games.map(g => [clubs[g][1],clubs[g][0],s => s.wins[g] > 0]),
  ['🌈','Finish a daily list',s => s.days > 0],
  ['🐣','Hatch a friend',s => s.pets.length > 1],
  ['💞','Reach friendship 3',s => s.pets.some(p=>p.hugs >= 10)],
  ['👑','Collect all six',s => s.pets.length === friends.length],
  ['🫧','All 7 surprises',s => s.play.found.length===7],
  ['🩶','Pebble · Silver',s => s.play.eggs[0]>0],
  ['🍯','Honey · Gold',s => s.play.eggs[1]>0],
  ['💎','Frost · Diamond',s => s.play.eggs[2]>0],
  ...wordStickers.map(([count,icon,title])=>[icon,title,s=>mastered(s.furbish)>=count])
];
const traits = ['What’s in that egg?', 'Five more minutes…', 'Let’s go diving!', 'Hee hee!', 'Let’s dance!', 'Tickle attack!'];
const acts = {
  food:['🍎','Feed','Yum!','snack'],
  clean:['🫧','Wash','Squeaky clean!','shower'],
  joy:['💗','Hug','Love you!','hug'],
  energy:['🌙','Nap','Sweet dreams…','lullaby']
};

export function world(connection, light, navigate) {
  const root = el('world');
  let state = load();
  const toy = connection.toy;
  let tab = 'home';
  let game, room, garden;
  let ignoreMotionUntil = 0;
  let message = '';
  let snacks = false;
  const friend = () => state.pets[state.active];
  const canHatch = () => state.stars >= friends[state.pets.length]?.[3];

  root.innerHTML = `<div class="worldTabs"><nav class="subnav" aria-label="Furby World">${Object.entries(tabs).map(([id,title]) =>
    `<button data-tab="${id}">${title}</button>`).join('')}
    </nav><h2 id="gamesTitle" hidden></h2><button data-page="games" hidden>‹ All games</button><b id="stars"></b></div>
    <div id="island"></div><p id="saveWarning" role="status" hidden>Progress lasts for this visit only. Safari couldn’t save it.</p>`;
  const island = el('island');
  const queueBackup = backups(() => state, restored => {
    state = restored;
    if (!root.hidden) show(tab==='games' ? 'games' : 'home','Welcome back!');
  });
  function store() {
    el('saveWarning').hidden = save(state);
    if (el('saveWarning').hidden) queueBackup();
    el('stars').textContent = '⭐ ' + state.stars;
  }
  function eggButton() {
    const count = state.pets.length;
    if (count === friends.length) return '<button data-tab="friends">All six friends!</button>';
    return `<button class="egg" data-${canHatch() ? 'hatch' : 'tab="friends"'}>${petArt(count,true)}
      ${canHatch() ? 'Hatch an egg!' : (friends[count][3]-state.stars) + ' ★ to hatch'}</button>`;
  }
  function leaveGarden() {
    garden?.dispose();
    garden = null;
  }
  function home() {
    leaveGarden();
    const p = friend();
    const next = p.bath ? ['bath','🫧 Finish bath'] :
      state.play.pending ? ['cannon','🍉 Finish snack'] :
      state.play.meal || state.play.flush ? ['toilet','🚽 Next up · Toilet'] :
      state.play.ready || state.play.cracks>=0 ? ['eggs','🥚 Next up · Egg nest'] :
      ['cannon','🍉 Try the Food Cannon'];
    const favourite = friends[state.active][2];
    const buttons = snacks ?
      Object.entries(cafe).map(([k,a]) => `<button data-snack="${k}"><span>${a.icon}</span>${a.label}</button>`).join('') :
      Object.entries(acts).map(([k,a]) => `<button data-care="${k}"><span>${a[0]}</span>${a[1]}</button>`).join('');
    island.innerHTML = `<div class="habitat">
      ${gardenMarkup(state,toy.readsTouches)}
      <div class="nursery">
        <div class="personality"><h2>${snacks ? 'Snack time' : friends[state.active][1]}</h2>
        ${snacks ? '<button data-back>‹ Back</button>' : `<b>💗 Level ${1+Math.floor(p.hugs/5)}</b>`}</div>
        ${snacks ? `<p>Favourite food · ${cafe[favourite].label}</p>` :
          `<div class="meters">${Object.entries(meters).map(([k,label]) =>
            `<label>${label}<progress max="100" value="${p[k]}">${p[k]}%</progress></label>`).join('')}</div>`}
        <div class="careButtons ${snacks ? 'snacks' : ''}">${buttons}</div>
        <button data-room="${next[0]}" class="nextCare">${next[1]} <span>›</span></button>
        <div class="palInfo" hidden></div>
      </div></div>
      <div class="daily"><b>${state.today.length === 3 ? '🌈 All done!' : 'Today’s list'}</b>
        ${Object.entries(chores).map(([id,label]) =>
          `<button class="${state.today.includes(id)?'done':''}" ${id==='game'?'data-tab="games"':'data-care="'+id+'"'}>
          ${state.today.includes(id) ? '✓' : '○'} ${label}</button>`).join('')}</div>
      <div class="gardenFoot"><button data-tab="friends" class="name"></button>${eggButton()}
        <button data-style-picker aria-haspopup="dialog" aria-controls="personalities">${styleLabel(state.style)}</button>
      </div>`;
    island.querySelector('.name').textContent = p.name + ' ✎';
    updateBond();
    garden = gardenView(island.querySelector('.garden'),state,message || wish(p),snacks);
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
    if (!snacks) {
      island.querySelectorAll('.meters progress').forEach((bar,i)=>{
        bar.value = friend()[Object.keys(meters)[i]];
      });
      island.querySelector('.personality b').textContent = '💗 Level '+(1+Math.floor(friend().hugs/5));
    }
    updateBond();
    ignoreMotionUntil = performance.now()+1900;
    if (styled) return;
    light({catch:3,dance:7,hug:0}[move]);
    toy.respond(answer || {catch:'catchBall',dance:'danceMove',hug:'head'}[move]);
  }

  function collection() {
    island.innerHTML = `<div class="pageTitle"><h2>My friends · ${state.pets.length}/6</h2>
      <span id="gardenCount" role="status"></span>${state.pets.length<friends.length ? eggButton() : ''}</div>
      <div class="friends">${friends.map((f,i) => {
        const owned = !!state.pets[i];
        const ready = canHatch() && i === state.pets.length;
        return `<div class="friendCard">
          <button ${owned ? 'data-friend="'+i+'"' : ready ? 'data-hatch' : 'disabled'}>
            ${petArt(i,!owned)}<b></b><small>${owned ? f[1]+' · '+cafe[f[2]].icon : ready ? 'Ready!' : f[3]+' ★'}</small>
          </button>
          ${owned ? '<button data-visit="'+i+'"></button>' : ''}
        </div>`;
      }).join('')}</div>
      <form id="naming"><label for="nickname">Pet name</label><input id="nickname" maxlength="18" autocomplete="off" required>
        <button>Save &amp; play</button></form>`;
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
      show('home', 'That’s me!');
    };
  }
  function updateCollection(resetName = true) {
    const count = gardenFriends(state).length;
    el('gardenCount').textContent = count===1 ? 'Keep one friend in the garden' : count+' in the garden';
    island.querySelectorAll('[data-friend]').forEach((button,i)=>{
      const p = state.pets[i];
      button.disabled = p.away;
      button.setAttribute('aria-pressed',String(i===state.active));
      const visit = button.nextElementSibling;
      visit.disabled = !p.away && count===1;
      visit.textContent = p.away ? 'Bring in' : visit.disabled ? 'In the garden' : 'Send away';
      visit.setAttribute('aria-label',visit.textContent+' · '+p.name);
    });
    if (resetName) el('nickname').value = friend().name;
  }
  function care() {
    island.innerHTML = `<h2></h2>${stations(state.play,friend())}
      <p class="tip">Pick a treat, visit the toilet and hatch a collectible in the nest. Bath time is always open!</p>`;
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
    leaveGarden();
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
    root.querySelector('.worldTabs [data-page]').hidden = tab!=='games';
    el('gamesTitle').hidden = tab!=='games';
    if (!root.hidden) ({home, care, games:menu, friends:collection, stickers})[tab]();
    else island.replaceChildren();
  }

  function visit(id) {
    if (tab!=='care') show('care');
    room?.stop();
    snacks = false;
    message = '';
    refresh(state);
    room = startCare(island,id,state,connection,light,store);
    if (island.getBoundingClientRect().top < 0) island.scrollIntoView();
  }

  function play(id) {
    enableSound();
    show('games');
    const startCount = state.pets.length;
    game = startGame(island,id,state.active,light,connection,() => {
      game = null;
      const points = careFor(state,id);
      store();
      light(3);
      toy.respond({dance:'encore',fishing:'cheer',flying:'dance',diving:'treasure'}[id]);
      island.innerHTML = `<div class="victory" role="status">${petArt(state.active)}<h2>You did it! +${points} ★</h2>
        <p>${state.wins[id]===1 ? 'New sticker! '+clubs[id][1] : 'Games won here · '+state.wins[id]}</p>
        <div><button data-club="${id}">Play again</button>${startCount < friends.length ? eggButton() : '<button data-tab="home">Garden</button>'}</div></div>`;
    });
    game.id = id;
  }

  function tend(action, snack, {touched=false,reply,styled}={}) {
    if (action === 'food' && !snack && !touched) {
      snacks = true;
      message = 'Pick a treat!';
      return home();
    }
    const earned = careFor(state,action,snack);
    store();
    const favourite = snack === friends[state.active][2];
    message = styled || reply || (favourite ? 'My favourite!' : acts[action][2]);
    if (earned) message += ' +' + earned + ' ★';
    if (!touched) toy.play(snack || acts[action][3]);
    if (!styled) light({food:1,clean:5,joy:0,energy:7}[action]);
    snacks = false;
    home();
  }
  function say(text) {
    message = text;
    garden?.say(text);
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const d = button.dataset;
    if (d.tab==='games') navigate('games');
    else if (d.tab) {
      if (tab==='games') navigate('world');
      show(d.tab);
    }
    else if (d.room) visit(d.room);
    else if (d.club) play(d.club);
    else if (d.move) join(d.move);
    else if (d.pal !== undefined && !('pet' in d)) {
      state.active=Number(d.pal);
      store();
      message=traits[state.active];
      home();
      say(message);
    }
    else if (d.care) tend(d.care);
    else if (d.snack) tend('food',d.snack);
    else if ('back' in d) show('home');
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
      if (tab==='games') navigate('world');
      show('home','I just hatched!');
      say(message);
    } else if ('pet' in d) {
      const p = friend();
      const request = wish(p);
      if (p.clean <= 25) toy.respond('poorly');
      else if (p.energy <= 25) toy.play('sleepy');
      else if (p.food <= 35) toy.respond('hungry');
      else toy.respond('head');
      careFor(state,'joy');
      store();
      home();
      say(request === 'Let’s play!' ? traits[state.active] : request);
    }
  });

  function touch(parts, words, side, styled) {
    if (root.hidden) return false;
    if (room) room.touch(parts);
    else if (game) game.touch(parts,side);
    else if (styled) {
      // Keep the normal garden progress, with a single response from the toy.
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
      if (tab === 'home') {
        if (part === 'mouth') tend('food',null,{touched:true});
        else if (part === 'rock') tend('energy',null,{touched:true});
        else if (['head','side','tummy'].includes(part)) tend('joy',null,{touched:true});
        else say(words[part]);
      }
    }
    return true;
  }

  function pause() {
    leaveGarden();
    if (room) {
      const id = room.id;
      room.stop();
      room = null;
      island.innerHTML = `<div class="victory"><h2>Paused</h2><div><button data-room="${id}">Continue</button><button data-tab="home">Garden</button></div></div>`;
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
    if (document.hidden || document.querySelector('dialog[open]')) pause();
    else if (room) {
      if (room.connected !== (connection.state === 'connected')) visit(room.id);
    }
    else if (game && game.connected !== (connection.state === 'connected')) play(game.id);
    else if (tab === 'stickers') stickers();
    else if (tab === 'care' && island.querySelector('.stations')) care();
    else if (tab === 'games' && island.querySelector('.clubs')) menu();
    else if (tab === 'home') { refresh(state); home(); }
  }
  el('backups').addEventListener('close',sync);
  el('saveButton').onclick = () => {
    pause();
    el('backups').showModal();
    el('backups').querySelector('.saveBody').scrollTop = 0;
  };
  window.addEventListener('storage',event => {
    if (event.key !== worldKey) return;
    state = load();
    if (!root.hidden && !game) show(tab);
  });
  function accept(kind,answer,reply) {
    if (!garden || snacks) return;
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
  return {show, touch, pause, sync, friend, accept, vocabulary, setStyle,
    gardenFriends:()=>gardenFriends(state),
    get style(){ return state.style; },
    get visible(){ return !root.hidden; },
    get garden(){ return snacks ? null : garden; },
    get index(){ return state.active; },
    pose: direction => game?.pose?.(direction)};
}
