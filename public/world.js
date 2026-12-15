import { hatchWait } from './sleep.js';
import { backups } from './backup.js';
import { friends, starCount, nextStar, games, worldKey, load, save, refresh, hatch,
  careFor, gardenFriends } from './progress.js';
import { petArt, residentArt } from './art.js';
import { watchTraits } from './traits.js';
import { clubs, startGame } from './games.js';
import { enableSound } from './sound.js';
import { cottages } from './cottages.js';
import { meadow } from './meadow.js';
import { journal } from './journal.js';
import { supplies, places } from './village.js';

const el = id => document.getElementById(id);

export function world(connection, light, meadowMovies, meadowLibrary, meadowPiano, syncChat) {
  const root = el('world');
  let state = load();
  let balance=state.play.egglets, rewardTimer;
  let discoveries=watchTraits(state);
  let newsTimer, game, meadowView, tab;
  const toy = connection.toy;
  const announced = new WeakSet();
  const friend = () => state.pets[state.active];
  const canHatch = () => nextStar(state)<starCount && state.stars >= friends[nextStar(state)][3];

  root.innerHTML = `<div class="worldTabs"><h2 id="gamesTitle"></h2><button data-page="games">‹ All games</button><b id="stars"></b></div>
    <div id="island"></div>
    <div id="eggletNews" aria-live="polite"></div>
    <div id="traitNews" role="status" aria-atomic="true"></div>
    <p id="saveWarning" role="status" hidden>Progress lasts for this visit only. Safari couldn’t save it.</p>`;
  const island = el('island');
  const queueBackup = backups(() => state, restored => {
    state = restored;
    balance=state.play.egglets;
    discoveries=watchTraits(state);
    if (!root.hidden) show(tab);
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
    if (count === starCount) return '<button data-page="cottages">All six star Furblings!</button>';
    return `<button class="egg" data-page="cottages">${petArt(count,true)}
      ${canHatch() ? 'Hatch an egg!' : (friends[count][3]-state.stars) + ' ★ to hatch'}</button>`;
  }
  function discovery() {
    const ready=Object.entries(state.village.trips).find(([,t])=>t.end<=Date.now() && !announced.has(t));
    if (!ready) return;
    const [place,trip]=ready;
    announced.add(trip);
    return {place,text:state.pets[trip.helper].name+' found a gift!'};
  }
  function trail(startAt,destination) {
    const trailState=state;
    meadowView=meadow(island,state,connection,store,meadowMovies,light,{
      openCottages,syncChat,
      openJournal:section=>journal(island,state,connection,meadowView,sync,section),
      ready(){
        if(destination==='cottages')openCottages();
        else if(destination==='trips')meadowView.trips();
        else if(destination)journal(island,state,connection,meadowView,sync,destination);
        destination=null;
        syncChat();
      },
      showLibrary:meadowLibrary,showPiano:meadowPiano,startAt,
      onReturnToTrail(place) {
        // A save from another tab replaced the state behind the paused scene.
        if (trailState===state) return;
        leaveScene();
        trail(place);
      }
    });
  }
  // Only actions that continue on the trail leave the bedroom. Dismissing
  // the dialog with × or Escape leaves the visit underneath it intact.
  function leaveCottages(dialog) {
    dialog.close();
    meadowView.closeBedroom();
  }
  function openCottages(family,rename=false) {
    const dialog=document.createElement('dialog');
    dialog.className='cottageDialog';
    island.append(dialog);
    dialog.onclose=()=>{
      dialog.remove();
      sync();
    };
    cottages(dialog,state,{
      family,store,select:()=>meadowView.select(),
      play() {
        leaveCottages(dialog);
        meadowView.select();
      },
      visit(slot,message) {
        leaveCottages(dialog);
        meadowView.visit(slot,message);
      },
      walk(index) {
        leaveCottages(dialog);
        meadowView.walk(index);
      }
    });
    dialog.showModal();
    if (rename) {
      el('nickname').focus();
      el('naming').scrollIntoView({block:'center'});
    }
    sync();
  }
  function menu() {
    el('gamesTitle').textContent = 'Play with '+friend().name;
    island.innerHTML = `
      <div class="clubs">${games.map(id => `<button data-club="${id}" class="${id}">
        <span>${clubs[id][1]}</span>${clubs[id][0]}<small>+2 ★ per win · ${state.wins[id]} won</small></button>`).join('')}</div>
      <button class="says" data-mode="game">👋 Furby says <small>5 rounds · Just for fun</small> ›</button>
      <p class="tip">${connection.state === 'connected' ? 'Furby leads! Follow the voice and lights. Tap Show buttons for help.' : 'Screen preview · Connect Furby to hear the calls and play with the toy.'}</p>`;
  }
  function leaveScene() {
    meadowView?.stop();
    meadowView=null;
    game?.stop();
    game=null;
    for(const dialog of island.querySelectorAll('dialog[open]'))dialog.close();
    island.replaceChildren();
  }
  function show(next,destination) {
    el('eggletNews').textContent='';
    clearNews();
    leaveScene();
    tab=next;
    refresh(state);
    el('stars').textContent = '⭐ ' + state.stars;
    if(root.hidden)return;
    if(tab==='games')menu();
    else trail(undefined,destination);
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

  root.addEventListener('click', event => {
    const button=event.target.closest('button');
    if(!button || button.disabled)return;
    const d=button.dataset;
    if(d.club)return play(d.club);
    if('explore' in d)return meadowView?.trips(d.explore);
    if('machine' in d) {
      leaveCottages(button.closest('dialog'));
      sync();
      meadowView.eggs();
    }
    if('hatch' in d) {
      const dialog=button.closest('dialog');
      if (!hatch(state)) {
        const news=dialog.querySelector('.visitNews');
        news.textContent=hatchWait;
        news.scrollIntoView({block:'nearest'});
        return;
      }
      store();
      light(3);
      toy.play('hello');
      leaveCottages(dialog);
      sync();
      meadowView.hatchStar();
    }
  });

  function touch(parts,side,styled,antenna) {
    if (root.hidden) return false;
    if (meadowView) meadowView.touch(parts,antenna,styled);
    else if(game) game.touch(parts,side);
    return true;
  }
  function pause() {
    clearNews();
    if (meadowView) return meadowView.pause(true);
    if (!game) return;
    const paused = game.id;
    game.stop();
    game = null;
    island.innerHTML = `<div class="victory"><h2>Game stopped</h2>
      <div><button data-club="${paused}">Restart game</button><button data-page="games">Games</button></div></div>`;
  }
  function sync() {
    if (root.hidden) return;
    if (meadowView) {
      const blocked=document.hidden || !!document.querySelector('dialog[open]:not(.cottageDialog)');
      return meadowView.pause(blocked,!!island.querySelector('.cottageDialog[open]'));
    }
    if (document.hidden || document.querySelector('dialog[open]')) pause();
    else if (game && game.connected !== (connection.state === 'connected')) play(game.id);
    else if (tab === 'games' && island.querySelector('.clubs')) menu();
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
    // Use the new save now, but keep the current scene until the player
    // returns to the trail so we don't interrupt a clue, search or tune.
    if (meadowView?.deferTrailRefresh) {
      el('stars').textContent = '⭐ ' + state.stars;
      return;
    }
    if (!root.hidden && !game) show(tab);
  });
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
  }
  return {show, touch, pause, sync, friend, discovery, vocabulary, setStyle,
    invite:node=>meadowView.invite(node),
    accept:(...args)=>meadowView.accept(...args),
    openLibrary:()=>meadowView.openLibrary(),
    openPiano:()=>meadowView.openPiano(),
    pianoNote:i=>meadowView.pianoNote(i),
    gardenFriends:()=>gardenFriends(state).map(i=>state.pets[i].kind),
    get style(){ return state.style; },
    get visible(){ return !root.hidden; },
    get inActivity(){ return !!(game || meadowView?.inActivity); },
    get onTrail(){ return !!meadowView?.onTrail; },
    get index(){ return friend().kind; },
    pose: direction => game?.pose?.(direction)};
}
