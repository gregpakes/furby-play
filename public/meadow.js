import { earn, eggCost } from './egglets.js';
import { countUsage } from './usage.js';
import { outfits } from './outfits.js';
import { looks } from './looks.js';
import { energyClock, fallAsleep, inBed, tired, wake } from './sleep.js';
import { needsRoom, startBuilds, cottageLevel } from './cottage-levels.js';
import { occupancy, restMessage } from './cottages.js';
import { careFor, playTogether, favouritePal, gardenFriends, giveApple, homes, homeOf, nextMeterUpdate, refresh, starReady } from './progress.js';
import { friendTraits } from './traits.js';
import { meadowAppearance, residentArt } from './art.js';
import { enableSound } from './sound.js';
import { meadowSound } from './meadow-sound.js';
import { meadowCannon, counterArt } from './meadow-cannon.js';
import { meadowSecrets } from './meadow-secrets.js';
import { meadowClubs } from './meadow-clubs.js';
import { bathControls } from './bath.js';
import { thoughtBubbles } from './meadow-thoughts.js';
import { friendPanel } from './meadow-friend.js';
import { meadowEggs, hatcheryArt } from './meadow-eggs.js';
import { meadowToilet } from './meadow-toilet.js';
import { showActions } from './action-hints.js';
import { rendererUrl } from './meadow-url.js';

// Only advertise gestures the trail handles. Selecting a landmark opens
// its own step-by-step instructions instead of reusing trail shortcuts.
const trailActions={
  'Windmill Hill':['Tap the sails to grow flowers','Pat the head to hug'],
  'Movie Theatre':['Tap the TV','Pat the head to hug'],
  'Library':['Tap the Library to read','Pat the head to hug'],
  'Apple Orchard':['Drag an apple to a Furbling · 1 Fruit','Press the tongue to feed'],
  'Mushroom Grove':['Tap a mushroom','Wiggle the antenna to bounce'],
  'Lily Pond':['Tap the water to swim','Lift to toss your Furbling'],
  'Toilet':['Tap the toilet','Press the tongue to feed'],
  'Food Cannon':['Tap the cannon','Press the tongue to feed'],
  'Egg Machine':['Tap the Egg Machine','Pat the head to hug'],
  'Cleaning Station':['Tap the shower','Pat the head to hug'],
  'Rainbow Ridge':['Tap the piano, rainbow or star','Lift to toss your Furbling']
};

const speaker='<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/>';
const paths={
  daily:'<rect x="3" y="5" width="18" height="16" rx="4" fill="#fff"/><path d="M7 3v5m10-5v5M8 14l3 3 6-6"/>',
  stickers:'<path d="M3 7q0-4 4-4h10q4 0 4 4v7l-7 7H7q-4 0-4-4Zm11 14v-4q0-3 3-3h4" fill="#ffd561"/><path d="M8 9h.1m6 0h.1M9 13q2 2 4 0"/>',
  catch:'<circle cx="12" cy="12" r="10" fill="#ff8eaa"/><path d="M2 12h20M8 3q9 9 0 18M16 3q-9 9 0 18" fill="#fff3ae"/>',
  dance:'<path d="M9 17V5l12-3v12M9 9l12-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5" fill="#ffd86a"/><ellipse cx="18" cy="15" rx="3" ry="2.5" fill="#ffd86a"/>',
  group:'<path d="M12 21C-8 7 8 0 12 8 16 0 32 7 12 21Z" fill="#ff82b5"/><path d="M1 13q4 4 8 0m14 0q-4 4-8 0"/>',
  sound:speaker+'<path d="M16 9q3 3 0 6m3-10q6 7 0 14"/>',
  muted:speaker+'<path d="m16 9 6 6m0-6-6 6"/>',
  piano:'<rect x="2" y="4" width="20" height="16" rx="2" fill="#fff9dd"/><path d="M7 4v16m5-16v16m5-16v16M7 5v7m10-7v7"/>',
  cottages:'<path d="M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7"/>',
  library:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" fill="#fffcde"/>',
  movies:'<path d="M2 6h20v14H2z" fill="#38d7ee"/><path d="m10 10 5 3-5 3z" fill="white"/><path d="m9 6-3-4m9 4 3-4"/>',
  home:'<path d="m2 11 10-9 10 9m-18-1v11h6v-7h4v7h6V10"/>',
  bag:'<g stroke="#63287b" stroke-width="1.65"><path d="M9 7V5a3 3 0 1 1 6 0v2" fill="#ffe79a"/><rect x="2" y="12" width="20" height="9" rx="3" fill="#ff954d"/><rect x="4.3" y="5" width="15.4" height="17" rx="5" fill="#ffcb47"/><rect x="7" y="13" width="10" height="6.5" rx="2" fill="#ff748d"/><path d="M10 9h4"/></g>',
  restore:'<path d="M5 6h14M5 12h14M5 18h14"/>',
  heart:'<path fill="#ff5587" d="M12 21 3.7 12.4C-2 5.9 6.3 0 12 6.2 17.7 0 26 5.9 20.3 12.4Z"/>',
  fizz:'<path d="M5 6h14l-2 16H7z" fill="#40cfe6"/><path d="M4 6h16v3H4z" fill="#fe5191"/><path d="m12 6 2-4 4-1"/><circle fill="white" cx="12" cy="15" r="3.4"/>',
  melon:'<path d="M1 12a11 11 0 0 0 22 0Z" fill="#5ab92c"/><path d="M2 11a10 10 0 0 0 20 0Z" fill="#ff4264" stroke="#e5fa8a"/><path d="m7 14 1 1m4 1v1m5-3-1 1"/><path d="M2 10h20"/>',
  beans:'<path d="M4 6q8-3 16 0v14q-8 4-16 0Z" fill="#21b7a6"/><ellipse cx="12" cy="6" rx="8" ry="3" fill="#ffce84"/><path fill="#ab4722" d="M7 6C3 1 11 0 11 5c0-4 7-6 7 0Z"/><path d="M4 12q8 3 16 0v6q-8 3-16 0z" fill="#ffbf41"/>',
  soup:'<path d="M1 12a11 11 0 0 0 22 0Z" fill="#e13955"/><ellipse cx="12" cy="12" rx="11" ry="3" fill="#ffc039"/><path d="m17 12 5-10M7 7q2-2 0-5m5 5q2-2 0-5" stroke-width="2"/>',
  juice:'<path d="M5 6h14l-2 16H7z" fill="#ff8d2b"/><path d="M4 6h16v3H4z" fill="#a0db33"/><path d="m12 6 2-4 4-1"/><circle cx="12" cy="15" r="4" stroke="white" fill="#ffca42"/><path d="m9 13 6 4m-6 0 6-4" stroke="white"/>',
  iceCream:'<path fill="#f2a546" d="M6 10h12l-6 13z"/><path fill="#ff8bad" d="M6 8C6-1 18 0 18 8c6 3 1 8-2 5-2 3-6 3-8 0-4 3-7-3-2-5Z"/><circle cx="12" cy="3" r="2.2" fill="#ea3355"/>',
  chilli:'<path fill="#ff3e25" d="M2 20c9-3 8-9 11-13s10-1 8 4S14 22 2 20Z"/><path fill="#95d235" d="m13 7 4-2 3-4 1 1-1 4 2 4-4-2-2 2Z"/>',
  apple:'<path fill="#fb4055" d="M12 7C3 2-2 14 7 21c2 1 4-.5 5-.5s3 1.5 5 .5C26 14 21 2 12 7Z"/><path fill="#89d73c" d="M12 6Q12 0 19 1Q19 6 12 6"/><path d="m12 7-2-4M6 13l1-2"/>',
  bounce:'<path fill="#ffe4a1" d="M8 11q-6 12 4 11 10 1 4-11"/><path fill="#ff544d" d="M2 11C2-1 22-1 22 11c0 4-20 4-20 0Z"/><circle cx="8" cy="8" r="1.6" fill="white"/><circle cx="15" cy="6" r="1.9" fill="white"/>',
  find:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="white"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  egg:'<path d="M12 2C7 2 4 11 4 14a8 8 0 1 0 16 0C20 11 17 2 12 2Z" fill="#fff6c2" stroke="#9a4585" stroke-width="1.5"/><path d="m5 13 4-3 3 3 3-3 4 3" stroke="#fa6399"/>',
  star:'<path fill="#ffd32d" stroke="#ee902a" d="m12 1 3.6 6.4 7.1 1.5-5 5.5.9 7.1-6.6-3-6.6 3 .9-7.1-5-5.5 7.1-1.5Z"/>',
  left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
  call:'<path d="M2 13V9l14-6v16Zm3 2q0 6 6 6l-2-5m11-8q4 3 0 6"/>'
};
const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24">${paths[id]}</svg>`;
const control=(id,label)=>`<button data-meadow="${id}" aria-label="${label}" title="${label}">${icon(id)}</button>`;

const reactions={
  tummy:'giggles!',side:'snuggles up!',tail:'toots!',heldTail:'lets out a long toot!',
  left:'leans left!',right:'leans right!',inverted:'goes upside down!',
  rock:'feels sleepy…',shake:'wobbles!'
};

function players(state,previous=[]) {
  const slots=gardenFriends(state).filter(i=>i!==state.active);
  const cast=[state.active,...slots].map(slot=>{
    const {name,kind}=state.pets[slot];
    return {name,slot,home:homeOf(state.pets[slot]),pet:state.pets[slot],...meadowAppearance(kind)};
  });
  // Day visitors keep a new meadow lively without adding pets to the save.
  if (cast.length<2) cast.push({name:'Poppy',identity:'Poppy',...looks.Mochi,style:1,crest:'flower',outfit:outfits.Saffron});
  if (cast.length<3) {
    // A resident keeps their identity after a rename. Also avoid confusing
    // a different resident nicknamed Splash with the usual visitor.
    const visitor=cast.some(m=>m.identity==='Splash' || m.name.toLowerCase()==='splash')?'Ripple':'Splash';
    cast.push({name:visitor,identity:visitor,...looks[visitor],style:2,outfit:outfits[visitor]});
  }
  // Guests can finish a meal and flush during this visit, independently
  // of the World save and of each other.
  for (const friend of cast) {
    if (friend.slot!==undefined) continue;
    const guest=previous.find(m=>m.slot===undefined && m.name===friend.name);
    friend.guestPlay=guest?.guestPlay ?? {pending:'',step:0,meal:'',flush:false};
    friend.guest=guest?.guest;
  }
  return cast;
}

export function meadow(island,state,connection,persist,showMovies,light,{openCottages,openJournal,ready,syncChat,showLibrary,showPiano,startAt,onReturnToTrail}) {
  let cast=players(state);
  island.innerHTML=`<section id="meadow" aria-label="World">
    <div class="meadowLoading" role="progressbar" aria-labelledby="loadingWorld">
      ${residentArt(cast[0].pet)}
      <div id="loadingWorld">Loading World<span aria-hidden="true"><i></i><i></i><i></i></span></div>
    </div>
    <canvas aria-label="Tap a Furbling to see their needs and play, or press I for your selected Furbling. Swipe to explore." tabindex="0"></canvas>
    <div class="houseSigns">${homes.map((f,i)=>`<button hidden data-cottage="${i}"><span>${f.icon} ${f.name}</span><small><b></b><span></span></small></button>`).join('')}</div>
    <section class="bedroom" aria-labelledby="roomTitle" hidden>
      <div class="roomBar"><button data-outside>‹ World</button>
        <div><h2 id="roomTitle"></h2><div class="roomBuild" role="timer" hidden></div></div>
        <button data-family>Family</button></div>
      <div class="beds"></div>
      <p aria-live="polite"></p>
    </section>
    <div class="meadowBar">
      <button id="worldHome" data-page="home" aria-label="Home">${icon('home')}<span>Home</span></button>
      <div class="meadowRoute">${control('left','Previous place')}<strong></strong>${control('right','Next place')}</div>
      <button data-meadow="machine" disabled>${icon('egg')}<span><b></b><small></small></span></button>
      <button class="storySign" hidden>${icon('library')}<span></span></button>
      <output>${icon('star')}<b>${state.stars}</b></output>
    </div>
    <button class="meadowPick" data-meadow="next"><span></span>${icon('right')}</button>
    <div class="meadowActions">
      ${control('sound','World sounds')}
      <button id="worldMenuButton" disabled aria-label="Backpack" title="Backpack" aria-haspopup="dialog" aria-controls="worldMenu">${icon('bag')}</button>
      ${control('find','Find Furbling')}${control('call','Call everyone here')}
    </div>
    <!-- The Backpack copies the icons and labels and forwards clicks here. -->
    <div hidden>${control('stickers','Stickers')}${control('daily','Daily goals')}
      ${control('catch','Play catch')}${control('dance','Dance')}${control('group','Group hug')}
      ${control('cottages','Cottages')}${control('bounce','Bounce on a mushroom')}${control('heart','Give a hug')}</div>
    <p role="status"></p>
    <section class="storyGame" hidden aria-label="Trail games">
      <div class="storyBar"><button data-story="leave">‹ World</button><h2></h2><div class="storyExtra"></div></div>
      <div class="storyDock">
        <div aria-live="polite" aria-atomic="true"><p></p><small></small></div>
        <div class="storyChoices"></div>
      </div>
    </section>
    <div class="trailInvite"></div>
    <div class="trailGuide" hidden>
      <p aria-live="polite"></p>
      <button hidden></button>
    </div>
    <span class="trailPointer" hidden aria-hidden="true"><svg viewBox="0 0 40 34">
      <path d="M4 6 Q5 2 10 4 L20 10 30 4 Q35 2 36 6 L36 15 23 29 Q20 32 17 29 L4 15Z"
        fill="#ffdd36" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
    </svg></span>
    <div class="holdRing" role="progressbar" aria-label="Hold to start" hidden></div>
    <div class="clubRound" hidden>
      <button data-leave>‹ World</button>
      <div class="clubScore"><b></b><span></span></div>
      <div class="clubPrompt" aria-live="polite"><p></p><small></small>
        <button data-replay-club hidden>Play again</button></div>
    </div>
    <div class="trailActions" aria-live="polite" hidden></div>
    <div class="filmActions" hidden></div>
    <div class="meadowToilet" hidden>
      <button data-leave>${icon('left')} World</button>
      <div><p aria-live="polite"></p><button data-use></button></div>
    </div>
    <section class="meadowBath" aria-label="Cleaning Station" hidden>
      <button data-leave>${icon('left')} World</button>
      <button data-switch><span></span>${icon('right')}</button>
      <div class="bathClean" hidden>Cleanliness <b></b><meter aria-label="Cleanliness" max="100"></meter></div>
      <div class="bathPanel">
        <div class="careCall" aria-live="polite"></div>
        <button data-buttons aria-expanded="false" aria-controls="bathButtons">Buttons</button>
        <div id="bathButtons" class="careOptions" hidden></div>
        <div class="careFoot"><span></span> Keep the real Furby dry.</div>
      </div>
    </section>
    <section class="friendPanel" aria-labelledby="friendName" hidden>
      <button data-return>${icon('left')} World</button>
      <div class="friendStage">
        <div class="friendWords" aria-live="polite"></div>
        <div class="friendSpace"><button class="friendTarget" aria-describedby="friendTip"></button></div>
      </div>
      <div class="friendCardWorld">
        <div class="friendHeading"><div><h2 id="friendName"></h2><span class="friendType"></span></div><b class="friendLevel"></b></div>
        <div class="friendStats"></div>
        <div class="friendCare"><button data-pet-action="feed"><span></span><small></small></button><button data-pet-action="nap">Nap</button><button data-bedtime>🌙 Go to bed</button><button data-care-bag>Inventory</button></div>
        <div class="friendMoves"></div>
        <p class="friendTip" id="friendTip"></p>
      </div>
    </section>
    ${counterArt(icon)}
    <button data-meadow="clubs" aria-label="Trips &amp; clubs" hidden></button>
    ${hatcheryArt(icon)}
    <div class="meadowHelp" hidden>
      <h2>World</h2>
      <fieldset><legend>Camera distance</legend>
        <button data-view="close">Close</button>
        <button data-view="wide">Wide</button>
        <button data-view="far">Far</button>
      </fieldset>
      <p>Tap Connect Furby to play with your toy. Open the backpack to move between places and play with Furblings. Choose Inventory for supplies and shortcuts to care stations. Open Daily goals or Stickers to see your progress. Find cloud saves on Home.</p>
      <p>Look for <b>Screen</b> and <b>Furby</b> tips as you play. On the trail, press the tongue to feed, pat the head for a hug, wiggle the antenna to bounce, or lift Furby to toss your Furbling.</p>
      <p>Swipe to explore. Tap the house above a new Furbling and choose Start upgrade. Cottage upgrades are free. New arrivals can use a sleeping bag while you build. Tap a cottage to see the bedroom. Choose Walk in, then Tuck in. Use Family to call Furblings out or send them home. Lift a Furbling by either ear and flick to throw.</p>
      <p>In Inventory, tap a picture to see how your Furbling feels about it. Hearts mark favourites. Tap Use to give one or Find more to visit its collection spot. Tap a Furbling or press I to see how they feel. Swipe quickly to tickle, slide slowly to stroke or hold for a cuddle.</p>
      <p>Choose Go to bed for a walk home. Look for 💤 on the sign. At zero energy Furblings nap right on the trail. Everyone wakes up on their own.</p>
      <p>Try tickling your toy’s tummy or tilting it gently. Watch the Furbling with the golden ring!</p>
      <p>Tap the tree in Apple Orchard or drag an apple from a branch to a Furbling. Each apple uses 1 Fruit, even for guests. Open the Backpack for Hug and Bounce.</p>
      <p>In Apple Orchard, choose <b>Where’s Pip?</b> Pat Furby’s head or tap Clue. Wiggle the antenna for the branches or tickle the tummy for the basket. You can also tap a star. Find Pip to play in Mushroom Grove. Choose Hide Pip to play with a friend.</p>
      <p>Tap the sails on <b>Windmill Hill</b>. Pat Furby’s head for a whistle and gently pull the tail for a toot. Both flowers unlock Play duet. Copy three sounds with Furby or the buttons. Try the pink flower next time Pip hides in the orchard!</p>
      <p>Drag an apple into the basket, or tap the basket, dew flowers or crystals. Tap a bottle or jar for the other supply. Tap a wrapped gift to collect it.</p>
      <p>Choose Play catch, Dance or Group hug in the Backpack to build friendships. See favourite playmates, learned dances and traits in Cottages. Try each Furbling’s special move three times.</p>
      <p>Tap a club or use Trips &amp; clubs in the Backpack to find one. Tap its sign for supplies, repairs and upgrades. Hold a Furbling over a club until the ring fills to play. For a helper trip, let go early and choose Send.</p>
      <p>Hold a Furbling over the open Fishing hut or the rod at Lily Pond until they cast. Tap the green float to hook a fish. Tap again when the fish is inside the green ring. Space or a tail pull works too. Catch three to win. Swipe away to leave.</p>
      <p>Hold to climb through the flying hoops and release to glide. In Diving, steer to pearls and dodge jellyfish. In Dance, tap the matching side as a star hits its pad.</p>
      <p>Thought bubbles show what each Furbling needs. Try the Cleaning Station for a wash, tap a sleepy Furbling for Nap or give medicine or balm in Inventory.</p>
      <p>At the Food Cannon, tap Apple and tap the red handle for a quick meal. With other treats, finish the game first.</p>
      <p>After a meal, tap the Toilet above the jetty. Help Furbling go, then flush to earn Egglets.</p>
      <p>Tap the Egglet count to visit the Egg Machine. Star eggs are free when you earn enough stars. For a nest egg, bounce into Lily Pond to earn Egglets and spend ${eggCost} on a turn. Lay either egg and tap the shell three times.</p>
      <p>One stop left of Apple Orchard, tap the Library to look up Furbish words and try Practice.</p>
      <p>Past the Egg Machine, tap the shower at the Cleaning Station. Turn the dial, rub in shampoo, scrub with the toothbrush and aim the hairdryer. Keep the real Furby dry.</p>
      <p>Tap the TV for Movie Theatre. Tap a mushroom or drop a Furbling on it to bounce!</p>
      <p>At Rainbow Ridge, tap or swipe the colours to make music. Drop a Furbling on the rainbow to slide. Hold the golden star for a dance party!</p>
      <p>Tap the piano to the left of the rainbow or choose Piano in the Backpack. Play back repeats your last eight notes.</p>
      <p>Tap the name to switch Furblings. Use Find to locate them or Call to gather everyone. Guests don’t earn stars or Egglets.</p>
      <button data-meadow="sound"></button>
      <div class="meadowOptions">
        <button data-meadow="hide">Hide buttons</button>
        <button data-meadow="close">Let’s play!</button>
      </div>
    </div>
    ${control('piano','Rainbow piano')}
    ${control('library','Library')}
    ${control('movies','Movie Theatre')}
    <button data-meadow="exitMovies">${icon('left')} World</button>
    ${control('restore','Show buttons')}
    <button data-meadow="help" aria-label="How to play in World">?</button>
  </section><div class="libraryBackdrop"></div>`;
  const root=island.firstElementChild;
  const loading=root.querySelector('.meadowLoading');
  // Reuse the header buttons and their handlers while World fills the screen.
  const news=document.getElementById('whatsNewButton');
  root.querySelector('#worldHome').after(news);
  const connect=document.getElementById('connect');
  root.querySelector('.meadowBar').append(connect);
  const notice=document.getElementById('notice');
  let lastNotice=notice.textContent;
  const canvas=root.querySelector('canvas');
  const signs=[...root.querySelectorAll('[data-cottage]')];
  const residents=[],levels=[];
  function updateCottage(i) {
    if(levels[i] && !levels[i].builder)return levels[i];
    const status=cottageLevel(residents[i]);
    levels[i]=status;
    const {level,builder,progress}=status;
    const sign=signs[i],label=sign.querySelector('b');
    const text=builder?'Building '+(level+1)+' · ':level?'Level '+level+' · ':'';
    if(label.textContent!==text){
      label.textContent=text;
      sign.classList.toggle('building',!!builder);
    }
    if(builder)sign.style.setProperty('--built',Math.floor(progress*100)+'%');
    return status;
  }
  function lights() {
    return homes.map((family,i)=>{
      residents[i]=state.pets.filter(p=>family.kinds.includes(p.kind));
      levels[i]=null;
      updateCottage(i);
      const asleep=residents[i].filter(inBed).length;
      const count=occupancy(state,family);
      signs[i].querySelector('small span').textContent=asleep?'💤 '+asleep+' asleep':count+' at home';
      signs[i].classList.toggle('asleep',asleep>0);
      signs[i].classList.toggle('lit',count>0);
      return count;
    });
  }
  const placeThoughts=thoughtBubbles(root,openCottages);
  const hint=root.querySelector('[role=status]');
  const trailTip=root.querySelector('.trailActions');
  function trailHints(){
    const place=root.querySelector('strong').textContent;
    secrets.sign(place,!scene || scene.travelling);
    const moves=trailActions[place],pet=cast[selected].pet;
    if(!scene || scene.travelling)trailTip.hidden=true;
    else if(place==='Egg Machine' && needsRoom(pet) && !pet.sleep)
      showActions(trailTip,connection,'Tap the house to make room for '+pet.name);
    else if(moves)showActions(trailTip,connection,...moves);
  }
  showActions(root.querySelector('.filmActions'),connection,'Swipe to browse · tap a poster to play');
  const panel=root.querySelector('.meadowHelp');
  const controls=root.querySelector('.meadowActions');
  const balance=root.querySelector('[data-meadow=machine]');
  function showBalance() {
    const count=state.play.egglets;
    balance.querySelector('b').textContent=count;
    balance.querySelector('small').textContent=count===1?' Egglet':' Egglets';
    balance.style.setProperty('--filled',Math.min(1,count/eggCost)*100+'%');
    const ready=starReady(state);
    balance.toggleAttribute('data-star-ready',ready);
    const sign=state.play.ready?'Egg ready!':ready?'Star egg!':count>=eggCost?'Turn crank':'';
    if(sign)balance.dataset.readySign=sign;
    else delete balance.dataset.readySign;
    balance.title='Egg Machine · '+balance.textContent+' · '+eggCost+' per turn'+
      (ready?' · Free star egg ready!':sign?' · '+sign:'');
    balance.setAttribute('aria-label',balance.title);
  }
  function store() {
    persist();
    root.querySelector('output b').textContent=state.stars;
    showBalance();
  }
  showBalance();
  const sound=meadowSound(enableSound,connection);
  const speakerButton=controls.querySelector('[data-meadow=sound]');
  const soundButton=panel.querySelector('[data-meadow=sound]');
  function showSound(){
    for(const button of [speakerButton,soundButton])button.setAttribute('aria-pressed',String(sound.enabled));
    speakerButton.innerHTML=icon(sound.enabled?'sound':'muted');
    speakerButton.title=sound.enabled?'Mute World sounds':'Turn on World sounds';
    soundButton.textContent='World sounds '+(sound.enabled?'on':'off');
  }
  showSound();
  const events=new AbortController();
  const {signal}=events;
  let scene,toast,paused=document.hidden || !!document.querySelector('dialog[open]'),watching=false,selected=0;
  // Wake even a still, reduced-motion trail when a meter changes. No save
  // or toy reaction is needed until the player actually cares for a friend.
  let meterTimer;
  function refreshMeters() {
    clearTimeout(meterTimer);
    if (paused || !scene) return;
    const now=Date.now();
    refresh(state,now);
    profile.update();
    scene.redraw();
    meterTimer=setTimeout(refreshMeters,nextMeterUpdate(state)-now);
  }
  const profile=friendPanel(root,state,connection,kind=>{
    store();
    if(kind==='feed')clubs.nextStep();
  },sound,()=>scene,signal);
  root.querySelector('[data-care-bag]').onclick=()=>openJournal('care');
  const counter=meadowCannon(root,state,connection,()=>{store();clubs.nextStep();},sound,light,()=>scene,signal);
  const loo=meadowToilet(root,state,connection,store,sound,(...args)=>scene.toilet(...args),signal);
  const clubs=meadowClubs(root,state,store,sound,()=>scene,say,signal);
  const secrets=meadowSecrets(root,state.play,connection,sound,store,()=>scene,syncChat,signal);
  const station=root.querySelector('.meadowBath');
  const switcher=station.querySelector('[data-switch]');
  const cleanliness=station.querySelector('.bathClean');
  const buttons=station.querySelector('[data-buttons]');
  const options=station.querySelector('.careOptions');
  function toggleButtons(show) {
    buttons.setAttribute('aria-expanded',String(show));
    options.hidden=!show;
    buttons.textContent=show?'Hide buttons':'Buttons';
  }
  buttons.addEventListener('click',()=>toggleButtons(options.hidden),{signal});
  let bath;
  function openBath() {
    countUsage('bath');
    bath?.stop();
    bath=null;
    if(station.hidden)toggleButtons(false);
    hint.textContent='';
    root.classList.add('atBath');
    station.hidden=false;
    station.querySelector('.bathPanel').hidden=true;
    cleanliness.hidden=true;
    switcher.querySelector('span').textContent=picker.querySelector('span').textContent;
    switcher.setAttribute('aria-label',picker.getAttribute('aria-label'));
    scene.visitBath(true);
  }
  function bathReady() {
    bath?.stop();
    refresh(state);
    const friend=cast[selected];
    const pet=friend.pet;
    station.querySelector('.bathPanel').hidden=false;
    function showCleanliness() {
      cleanliness.hidden=!pet;
      if(!pet)return;
      cleanliness.querySelector('meter').value=pet.clean;
      cleanliness.querySelector('b').textContent=Math.round(pet.clean)+'%';
    }
    showCleanliness();
    bath=bathControls(station,state,connection,light,()=>{
      if (pet || friend.guest?.bath==='brush')store();
      showCleanliness();
      root.querySelector('output b').textContent=state.stars;
    },{
      pet:pet ?? (friend.guest ??= {kind:friend.style,name:friend.name,bath:''}),
      extra(kind,level){scene.bathExtra(kind,level);},
      show(phase,water,voice,setting){
        buttons.hidden=phase==='clean';
        options.hidden=!buttons.hidden && buttons.getAttribute('aria-expanded')!=='true';
        scene.bath(phase,water,setting);
        sound.cue(phase==='clean'?'hairdryer':voice==='shampoo'?'bubbles':voice,selected);
      }
    });
  }
  function closeBath() {
    bath?.stop();
    bath=null;
    station.hidden=true;
    root.classList.remove('atBath');
    scene.visitBath(false);
    canvas.focus({preventScroll:true});
  }
  station.querySelector('[data-leave]').addEventListener('click',closeBath,{signal});
  switcher.addEventListener('click',()=>{scene.nextBather();openBath();},{signal});
  let pendingEggs;
  function welcome(reunion) {
    const host=cast.find(m=>m.pet && !m.pet.away && m.slot!==state.active);
    if(!reunion)profile.welcome(state.pets[state.active],host?.name);
    const resting=cast.find(m=>m.slot!==undefined && state.pets[m.slot].away);
    cast=players(state,cast);
    scene.regroup(cast,lights(),{hatch:true});
    selectionChanged(0);
    root.querySelector('output b').textContent=state.stars;
    return resting ? ' '+restMessage(resting.pet) : '';
  }
  const hatchery=meadowEggs(root,state,connection,store,sound,light,()=>scene,welcome,()=>{
    const family=homeOf(state.pets[state.active]);
    openCottages(family,true);
  },signal);
  const piano=document.getElementById('piano');
  const keys=document.getElementById('keys');
  const leavePiano=document.getElementById('leavePiano');
  let atPiano=false,releaseKey;
  function openPiano() {
    stopRidge();
    atPiano=true;
    if (!scene) startAt='piano';
    sound.pause(true);
    root.classList.add('atPiano');
    piano.querySelector('.pianoBar').append(connect);
    showPiano(true);
    scene?.piano(true);
    leavePiano.focus({preventScroll:true});
  }
  function hidePiano() {
    atPiano=false;
    clearTimeout(releaseKey);
    root.classList.remove('atPiano');
    keys.removeAttribute('style');
    piano.classList.remove('projected');
    showPiano(false);
  }
  function closePiano() {
    hidePiano();
    root.querySelector('.meadowBar').append(connect);
    if (location.hash==='#music' || location.hash==='#piano') history.replaceState(null,'','#world');
    scene?.piano(false);
    returnToTrail('piano');
  }
  leavePiano.addEventListener('click',closePiano,{signal});
  // Map the button grid onto the trapezoid formed by the sloping key tops.
  // The projection is symmetric around the centre of the screen.
  function fitKeys(back,front) {
    const width=2*back.x-canvas.clientWidth;
    const height=front.y-back.y;
    const scale=width/(2*front.x-canvas.clientWidth);
    Object.assign(keys.style,{width:width+'px',height:height+'px',top:back.y+'px',
      transform:'matrix3d(1,0,0,0,0,'+scale+',0,'+(scale-1)/height+',0,0,1,0,0,0,0,1)'});
    piano.classList.add('projected');
  }
  const leaveLibrary=document.getElementById('leaveLibrary');
  let reading=false;
  function openLibrary() {
    if (!bedroom.hidden || reading || watching || counter.active || loo.active || hatchery.active || profile.active || !station.hidden || !panel.hidden) return;
    stopRidge();
    reading=true;
    // Direct links can open and close before the renderer has loaded.
    if (!scene) startAt='library';
    if (scene) hint.textContent='';
    sound.pause(true);
    scene?.library(true);
    leaveLibrary.parentElement.append(connect);
    showLibrary(true);
    root.inert=true;
    leaveLibrary.focus({preventScroll:true});
  }
  function closeLibrary() {
    reading=false;
    root.inert=false;
    root.querySelector('.meadowBar').append(connect);
    showLibrary(false);
    if (location.hash==='#library' || location.hash==='#furbish') history.replaceState(null,'','#world');
    scene?.library(false);
    returnToTrail('library');
  }
  function returnToTrail(place) {
    sound.pause(paused);
    onReturnToTrail(place);
    if (!signal.aborted && !loading.isConnected) canvas.focus({preventScroll:true});
  }
  function finishLoading() {
    if (!loading.isConnected) return;
    loading.remove();
    // An early exit or a save in another tab can leave the trail loading.
    // Respect any control the player focused in the meantime.
    if (startAt && !reading && !atPiano && document.activeElement===document.body) {
      canvas.focus({preventScroll:true});
    }
  }
  leaveLibrary.addEventListener('click',closeLibrary,{signal});
  const cinema=document.getElementById('cinema');
  const playing=new MutationObserver(()=>scene?.playing(cinema.classList.contains('dancing')));
  const bill=cinema.querySelector('.bill');
  let swipe,dragged=false;
  bill.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    dragged=false;
    if(!watching || e.target.closest('select'))return;
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
  },{signal});
  bill.addEventListener('pointermove',e=>{
    if(swipe?.id!==e.pointerId || dragged)return;
    if(Math.abs(e.clientX-swipe.x)>10){
      dragged=true;
      bill.setPointerCapture(e.pointerId);
    }
  },{signal});
  bill.addEventListener('pointercancel',()=>{swipe=null;},{signal});
  bill.addEventListener('pointerup',e=>{
    if(swipe?.id!==e.pointerId)return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
    swipe=null;
    if(Math.abs(dx)<Math.max(32,bill.clientWidth*.105,Math.abs(dy)*1.4))return;
    dragged=true;
    bill.querySelector(dx<0?'.nextFilm':'.prevFilm').click();
  },{signal});
  // A browser can send a final click to the same poster after pointerup,
  // including when a swipe was against the first or last page.
  bill.addEventListener('click',e=>{
    if(watching && dragged && e.detail){
      e.preventDefault();
      e.stopPropagation();
    }
  },{capture:true,signal});
  function movies(value) {
    if (!scene || watching===value || counter.active || loo.active || hatchery.active || !station.hidden || (value && (paused || !panel.hidden))) return;
    watching=value;
    sound.pause(value || paused);
    swipe=null;
    dragged=false;
    document.body.classList.toggle('meadowMovies',value);
    scene.movies(value);
    hint.textContent='';
    showMovies(value);
    if (value) {
      playing.observe(cinema,{attributes:true,attributeFilter:['class']});
      root.querySelector('[data-meadow=exitMovies]').focus({preventScroll:true});
    } else {
      playing.disconnect();
      scene.playing(false);
      canvas.focus({preventScroll:true});
    }
  }
  const views=panel.querySelectorAll('[data-view]');
  const viewKey='furby.meadow.view';
  let view='wide';
  try {
    const saved=localStorage.getItem(viewKey);
    if ([...views].some(button=>button.dataset.view===saved)) view=saved;
  } catch { /* Preferences can stay in memory. */ }
  function showView() {
    for (const button of views) button.setAttribute('aria-pressed',String(button.dataset.view===view));
  }
  showView();
  document.body.classList.add('inMeadow');
  // Let the route open the piano or Library and pause the trail first.
  // Stay within the World tap's activation, before the WebGL download.
  if(!paused && navigator.userActivation?.isActive)queueMicrotask(()=>{
    if(!signal.aborted)sound.start();
  });
  function startSound(event) {
    // A long press to mute must not start the tune before the click.
    if(!speakerButton.contains(event.target))sound.start();
  }
  for(const type of ['pointerdown','touchend','click']) {
    root.addEventListener(type,startSound,{signal,capture:true,passive:true});
  }
  function say(text,delay=2100) {
    clearTimeout(toast);
    hint.textContent=text;
    toast=setTimeout(()=>hint.textContent='',delay);
  }
  const picker=root.querySelector('.meadowPick');
  function selectionChanged(i) {
    const changed=selected!==i;
    if (changed) {
      hint.textContent='';
      clubs.dismiss();
    }
    selected=i;
    const {slot,name}=cast[i];
    const pet=cast[i].pet;
    const label=name+(slot===undefined?' · Guest':pet.sleep?' · 💤':tired(pet)?' · Sleepy':'');
    picker.querySelector('span').textContent=label;
    picker.setAttribute('aria-label',label+' · Switch Furbling');
    if(scene)trailHints();
    if (slot!==undefined && slot!==state.active) {
      state.active=slot;
      store();
    }
    if(changed)syncChat();
  }
  selectionChanged(0);
  const bedroom=root.querySelector('.bedroom');
  const outside=bedroom.querySelector('[data-outside]');
  const roomText=bedroom.querySelector('p');
  const bedRow=bedroom.querySelector('.beds');
  const roomBuild=bedroom.querySelector('.roomBuild');
  let house,beds,visitor,roomLevel;
  function updateBeds() {
    const {level,builder,progress,remaining}=updateCottage(house);
    if(roomLevel<level && !visitor)
      roomText.textContent=level>1?beds[level-1].pet.name+'’s bed is ready!':'The porch and garden are ready!';
    roomLevel=level;
    roomBuild.hidden=!builder;
    if(builder){
      const seconds=Math.ceil(remaining/1000);
      roomBuild.textContent='Level '+(level+1)+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
      roomBuild.style.setProperty('--built',Math.floor(progress*100)+'%');
    }
    for(const [i,bed] of beds.entries()){
      const {button,pet}=bed;
      // The starter bed is always available. Each later arrival can
      // sleep in their own quilt while the frame is being put together.
      bed.progress=i<Math.max(1,level)?1:pet===builder?progress:0;
      const ready=bed.progress===1;
      button.toggleAttribute('data-bed',ready);
      button.toggleAttribute('data-bedroll',!ready);
      bed.inside=!!pet && pet===visitor;
      bed.sleeping=!!pet && inBed(pet);
      button.disabled=!pet || pet.away;
      button.classList.toggle('occupied',bed.sleeping);
      button.querySelector('span').textContent=pet?.name ?? 'First bed';
      button.querySelector('small').textContent=!pet?(residents[house].length?'Needs room':'Unhatched'):pet.away?'At home':
        pet.sleep?(bed.sleeping?'💤 Wake up':'Wake outside'):bed.inside?'Tuck in':'Walk in';
    }
  }
  function openBedroom(index,guest) {
    clubs.dismiss();
    house=index;
    visitor=guest;
    roomLevel=undefined;
    hint.textContent='';
    root.classList.add('atBedroom');
    bedroom.hidden=false;
    const family=homes[index];
    bedroom.querySelector('h2').textContent=family.icon+' '+family.name;
    const owners=residents[index].filter(p=>!needsRoom(p));
    beds=(owners.length?owners:[null]).map((pet,i)=>{
      const kind=pet?.kind ?? family.kinds[0];
      const button=document.createElement('button');
      button.innerHTML='<span></span><small></small>';
      button.onclick=()=>useBed(i);
      return {kind,pet,button,...meadowAppearance(kind)};
    });
    bedRow.replaceChildren(...beds.map(bed=>bed.button));
    updateBeds();
    roomText.textContent=guest?'Tap '+guest.name+' to tuck them in.':
      owners.length<residents[index].length?'Open Family to make room for a new Furbling.':
      !owners.length?'Visit the Egg Machine to hatch a family member.':
      beds.some(b=>b.progress<1)?'Sleeping bags are ready to use while we build.':
      'Choose a bed or open Family to meet everyone.';
    scene.bedroom(index,beds);
    outside.focus({preventScroll:true});
  }
  function closeBedroom(){
    if(bedroom.hidden)return;
    // Family can change the selection while the visitor waits to be tucked in.
    if(visitor)scene.leaveCottage(house,cast.findIndex(m=>m.pet===visitor));
    visitor=null;
    bedroom.hidden=true;
    root.classList.remove('atBedroom');
    scene.bedroom();
    canvas.focus({preventScroll:true});
  }
  function sleepChanged(message) {
    scene.syncSleep(lights());
    selectionChanged(selected);
    store();
    if(bedroom.hidden)say(message,4000);
    else {updateBeds();if(!visitor)roomText.textContent=message;}
  }
  function tuck(pet,spot) {
    fallAsleep(pet,spot);
    if(visitor===pet)visitor=null;
    sound.cue('nap',cast.findIndex(m=>m.pet===pet));
    sleepChanged(pet.name+(spot?' curled up for a nap.':' is sleeping at home.'));
  }
  function wakeFriend(i) {
    const pet=cast[i].pet;
    wake(pet);
    sleepChanged(pet.name+' woke up!');
  }
  function goHome(index,automatic) {
    const {pet,home}=cast[index];
    if(needsRoom(pet))return openCottages(home);
    if(automatic)connection.toy.play('sleepy',signal);
    scene.select(index);
    say(pet.name+' is walking home…',5000);
    scene.walkToCottage(home,()=>automatic?tuck(pet):openBedroom(home,pet),automatic);
  }
  root.querySelector('[data-bedtime]').onclick=()=>{
    profile.close();
    goHome(selected,true);
  };
  outside.onclick=closeBedroom;
  bedroom.querySelector('[data-family]').onclick=()=>openCottages(house);
  function useBed(i) {
    const index=cast.findIndex(m=>m.pet?.kind===beds[i].kind);
    if(index<0)return;
    const pet=cast[index].pet;
    if(pet===visitor)return tuck(pet);
    closeBedroom();
    if(pet.sleep) {
      wakeFriend(index);
      scene.select(index);
    } else goHome(index,false);
  }

  const spend=energyClock();
  let idle=0,free=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  for(const type of ['keydown','pointerdown'])window.addEventListener(type,()=>{idle=0;},{signal});
  function tick(){
    const trail=onTrail();
    if(free!==trail){
      free=trail;
      idle=0;
      syncChat();
    }
    if(trail && !reduced.matches && ++idle===18)clubs.suggest(cast[selected]);
    if(!scene || paused || document.hidden || !panel.hidden)return;
    const now=Date.now();
    // Another care action can refresh an expired nap between ticks.
    const waking=cast.filter((m,i)=>m.pet?.sleep?.until<=now || (scene.asleep(i) && !m.pet.sleep));
    if(waking.length){
      waking.forEach(m=>wake(m.pet));
      sleepChanged(waking.map(m=>m.name).join(', ')+' woke up!');
    }
    if(!bedroom.hidden && !roomBuild.hidden){
      updateBeds();
      scene.repaint();
    }
    if(!scene.free || profile.active || watching || !bedroom.hidden || clubs.games.active || clubs.fishing.active)return;
    if(spend(cast[selected].pet)){
      selectionChanged(selected);
      scene.repaint();
      store();
    }
    cast.forEach(({pet},i)=>{
      if(!pet || pet.energy>0 || pet.sleep)return;
      const spot=scene.spot(i);
      if(spot)tuck(pet,spot);
    });
  }
  const timer=setInterval(tick,1000);
  signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
  function canFeedApple(){
    if(state.village.bag.fruit)return true;
    say('Out of fruit! Tap the basket in Apple Orchard.');
    return false;
  }
  function report(kind,index,springSplash) {
    const {slot}=cast[index];
    if(kind==='apple' && !canFeedApple())return;
    sound.cue(kind,index);
    if (kind==='ripple'||kind==='land') return;
    const action={hug:'joy',tummy:'joy',splash:'clean'}[kind];
    const before=state.play.egglets;
    let earned=0;
    if(kind==='apple'){
      earned=giveApple(state,cast[index]);
      if(earned===false)return;
      store();
      clubs.nextStep();
    } else if (action && slot!==undefined) {
      earned=careFor(state,action,undefined,slot);
      if(earned===false)return say('Out of soap! Visit Dew flowers to wash.');
      if(springSplash)earn(state.play,'splash');
      store();
    }
    root.querySelector('output b').textContent=state.stars;
    const message=reactions[kind]?cast[index].name+' '+reactions[kind]:
      {apple:'Yum!',bounce:'Wheee!',splash:'Splish splash!',hug:'Big hugs!'}[kind];
    const gain=state.play.egglets-before;
    say(message+(gain?' +'+gain+' Egglets':'')+(earned?' +'+earned+' ★':''));
    // Motion can come from Furby's own motors. Don't echo it back to the toy.
    const voice={apple:'mouth',hug:'head',bounce:'giggle',splash:'spray',
      tummy:'tummy',side:'side',tail:'tail',heldTail:'heldTail'}[kind];
    if (voice) connection.toy.respond(voice,signal);
  }
  let ridge;
  function stopRidge() {
    ridge?.voice.abort();
    ridge?.light?.abort();
    ridge=null;
  }
  signal.addEventListener('abort',stopRidge,{once:true});
  function ridgeCue(kind,index) {
    const stripe=kind==='beat'?[0,2,3,5,4,3,2,1,0,2,4,5,3,2,1,0][index]:index;
    if(kind!=='party')sound.cue(kind,stripe);
    if(connection.state!=='connected')return;
    const {toy}=connection;
    // Only this visit owns these queued reactions. A previous note may still
    // be finishing when the player comes back and starts another one.
    const session=ridge??={voice:new AbortController(),singing:false};
    const voice=session.voice.signal;
    if(kind==='party')return toy.respond('danceMove',voice);
    if(kind==='slide')return toy.respond('giggle',voice);
    // Discard superseded colours independently of the song.
    session.light?.abort();
    session.light=new AbortController();
    light([0,2,3,4,5,7][stripe],session.light.signal);
    if(kind==='beat') {
      if(index===7 || index===13)toy.respond(index===7?'beatbox':'cheer',voice);
    } else if(!session.singing && !toy.vocalDelay) {
      session.singing=true;
      toy.note([0,1,2,4,5,7][stripe],voice).finally(()=>session.singing=false);
    }
  }
  function locationChanged(title,index,length) {
    if(title!=='Rainbow Ridge')stopRidge();
    sound.location(title);
    root.querySelector('strong').textContent=title;
    trailHints();
    root.querySelector('[data-meadow=left]').disabled=index===0;
    root.querySelector('[data-meadow=right]').disabled=index===length-1;
  }
  function help(show) {
    if(show)stopRidge();
    panel.hidden=!show;
    sound.pause(paused || show);
    scene?.pause(paused || show);
    if (show) panel.querySelector('[aria-pressed=true]').focus();
    else canvas.focus({preventScroll:true});
  }
  function visit(place) {
    if(!scene || paused || watching || !panel.hidden)return;
    // Earning shortcuts use a resident. A guest's own meal and trip to
    // the Toilet stay with that guest, including on the walk back.
    const index=hatchery.active?cast.findIndex(member=>member.slot===state.active):selected;
    const enter=earlyPickup=>scene.visit(place,index,earlyPickup);
    hint.textContent='';
    if(counter.active)return counter.close(enter);
    if(loo.active)return loo.close(enter);
    if(hatchery.active)return hatchery.close(enter);
    enter();
  }
  function onTrail() {
    return !!scene && !secrets.active && !paused && !watching && !reading && !atPiano && panel.hidden &&
      bedroom.hidden && !profile.active && station.hidden && !counter.active && !loo.active &&
      !hatchery.active && !clubs.games.active && !clubs.fishing.active && !clubs.target &&
      !scene.travelling && !!cast[selected].pet && !cast[selected].pet.sleep;
  }
  function requireResident(){
    const {pet}=cast[selected];
    if(!pet)say('Choose one of your own Furblings first.');
    else if(pet.sleep)say('Wake '+pet.name+' first.');
    else return true;
    return false;
  }
  function join(move,answer,styled){
    if(!requireResident() || !scene || paused)return;
    clubs.dismiss();
    const leader=state.active;
    const present=cast.filter((m,i)=>m.pet && !m.pet.sleep && scene.canJoin(i)).map(m=>m.slot);
    const partner=favouritePal(state,leader,present).pal ?? present.find(i=>i!==leader);
    const buddy=cast.findIndex((m,i)=>i!==selected && m.slot===partner && scene.canJoin(i));
    if(!scene.playTogether(move,buddy))return;
    playTogether(state,move,leader,partner,present);
    store();
    const {name,pet}=cast[selected];
    const [trait]=friendTraits(pet);
    const title=trait.earned && trait.id===move?trait.icon+' '+trait.name+'! ':'';
    const line=move==='catch'?(buddy>=0?name+' and '+cast[buddy].name+' play catch!':name+' plays catch!'):
      move==='dance'?name+' leads the dance!':'Group hug with '+name+'!';
    say(styled || title+line,3400);
    sound.cue(move==='dance'?'danceBeat':move==='catch'?'throw':'hug',selected);
    if(!styled) {
      light({catch:3,dance:7,hug:0}[move],signal);
      connection.toy.respond(answer || {catch:'catchBall',dance:'danceMove',hug:'head'}[move],signal);
    }
  }
  function action(id) {
    if(atPiano || reading || loo.active || hatchery.active || !station.hidden || profile.active)return;
    if(counter.active)return;
    if (watching) return id==='exitMovies' && movies(false);
    if (id==='sound') {sound.toggle();showSound();return;}
    if(id!=='clubs' && id!=='cycle')clubs.dismiss();
    if (id==='cottages') return openCottages();
    if (id==='daily' || id==='stickers')return openJournal(id);
    if (id==='group' || id==='catch' || id==='dance')return join(id==='group'?'hug':id);
    if (id==='machine')return visit(id);
    if (id==='restore' || id==='hide') {
      root.classList.toggle('meadowClear',id==='hide');
      if (id==='hide') {hint.textContent='';help(false);}
      else canvas.focus({preventScroll:true});
      return;
    }
    if (id==='help'||id==='close') return help(panel.hidden);
    if (!panel.hidden || !scene || paused) return;
    hint.textContent='';
    if(id==='clubs' || id==='cycle')return clubs.find(id==='cycle');
    scene.action(id==='heart'?'hug':id);
  }
  function unavailable() {
    if (signal.aborted || root.querySelector('.noGraphics'))return;
    finishLoading();
    clearTimeout(toast);
    closeBedroom();
    if (atPiano) hidePiano();
    if (reading) {
      reading=false;
      root.inert=false;
      showLibrary(false);
    }
    root.querySelector('.meadowBar').append(connect);
    if (profile.active) profile.close();
    if (watching) movies(false);
    if (counter.active) counter.close();
    if (loo.active) loo.close();
    clubs.stop();
    if (!station.hidden) closeBath();
    if (hatchery.active) hatchery.close();
    stopRidge();
    sound.silence();
    scene?.stop();
    scene=null;
    clearTimeout(meterTimer);
    delete root.dataset.ready;
    trailTip.hidden=true;
    root.classList.remove('meadowClear');
    document.getElementById('worldMenu').close();
    root.querySelector('.houseSigns').hidden=true;
    controls.hidden=true;
    picker.hidden=true;
    balance.hidden=true;
    panel.hidden=true;
    root.querySelector('.meadowRoute').hidden=true;
    root.querySelector('[data-meadow=help]').hidden=true;
    root.querySelector('[data-meadow=movies]').hidden=true;
    for(const dialog of island.querySelectorAll('dialog[open]'))dialog.close();
    root.querySelector('.trailInvite').replaceChildren();
    root.insertAdjacentHTML('beforeend','<div class="noGraphics"><button data-page="world">Try again</button><button data-page="remote">Remote</button></div>');
    hint.textContent='World couldn’t start. Check that WebGL 2 is available and try again.';
  }
  root.onclick=e=>{
    const house=e.target.closest('[data-cottage]');
    if (house) return openBedroom(Number(house.dataset.cottage));
    const station=e.target.closest('[data-station]')?.dataset.station;
    if(station)return visit(station);
    const next=e.target.closest('[data-view]')?.dataset.view;
    if (next) {
      view=next;
      showView();
      try { localStorage.setItem(viewKey,view); } catch { /* Storage may be blocked. */ }
      scene?.setView(view);
      help(false);
      return;
    }
    const id=e.target.closest('[data-meadow]')?.dataset.meadow;
    if(id) action(id);
  };
  window.addEventListener('keydown',e=>{
    if (!scene && !reading && !atPiano)return;
    if (paused || e.metaKey || e.ctrlKey || e.altKey) return;
    if(secrets.active){
      if(e.key==='Escape')secrets.close();
      return;
    }
    if(!bedroom.hidden){if(e.key==='Escape')closeBedroom();return;}
    if (atPiano) {
      if (e.key==='Escape') closePiano();
      else if (scene && !e.repeat && /^[1-8]$/.test(e.key)) keys.children[Number(e.key)-1].click();
      return;
    }
    if (reading) {
      if (e.key==='Escape') {e.preventDefault();closeLibrary();}
      return;
    }
    if (profile.active) {
      if (e.key==='Escape') profile.close();
      return;
    }
    if (!station.hidden) {
      if (e.key==='Escape') closeBath();
      if (e.key==='n' && !e.repeat) switcher.click();
      return;
    }
    if(clubs.games.active)return clubs.games.key(e);
    if(e.key==='Escape' && clubs.dismiss())return;
    if(clubs.fishing.active && e.key===' ' && !e.repeat){
      e.preventDefault();
      return clubs.fishing.reel();
    }
    if(clubs.target && e.key==='Enter' && e.target===canvas && !e.repeat){
      e.preventDefault();
      return clubs.sendHelper();
    }
    if(hatchery.active) {
      if(e.key==='Escape')hatchery.close();
      if(e.repeat && e.key==='Enter')e.preventDefault();
      return;
    }
    if(loo.active) {
      if(e.key==='Escape')loo.close();
      return;
    }
    if(counter.active) {
      if(e.key==='Escape')counter.close();
      if(e.key==='ArrowDown' && !e.repeat)counter.launch();
      return;
    }
    if (watching) {
      if (e.key==='Escape' && cinema.querySelector('[data-close]').hidden) movies(false);
      return;
    }
    if (e.key==='Escape' && root.classList.contains('meadowClear')) return action('restore');
    if (e.key==='Escape' && !panel.hidden) return help(false);
    if (e.key==='Escape' && scene?.travelling) return action('cancel');
    const id={k:'cycle',ArrowLeft:'left',ArrowRight:'right',a:'apple',m:'piano',r:'library',l:'cannon',u:'toilet',e:'eggs',w:'bath',b:'bounce',p:'pond',f:'find',c:'call',h:'heart',i:'inspect',t:'toss',n:'next'}[e.key];
    if (id && !e.repeat) {e.preventDefault();sound.start();action(id);}
  },{signal,capture:true});
  canvas.addEventListener('webglcontextlost',unavailable,{signal,once:true});
  canvas.addEventListener('pointerdown',()=>{if (scene) hint.textContent='';},{signal});
  controls.addEventListener('pointerdown',()=>{hint.textContent='';},{signal});
  // The Library makes the whole trail inert, so its backdrop sits beside it.
  const libraryBackdrop=island.querySelector('.libraryBackdrop');
  const leaveMovies=()=>movies(false);
  function sceneryExit(target) {
    if(paused)return;
    if(reading && target===libraryBackdrop)return closeLibrary;
    if(target!==canvas)return;
    if(atPiano)return closePiano;
    if(hatchery.active)return hatchery.close;
    if(loo.active)return loo.close;
    if(counter.active)return counter.close;
    if(!station.hidden)return closeBath;
    if(watching && !bill.hidden)return leaveMovies;
  }
  // The bowl, food challenges and shower tools claim pointerdown with
  // preventDefault. Only dismiss on a completed tap in the same destination.
  let scenery;
  island.addEventListener('pointerdown',e=>{
    scenery=null;
    if(!e.isPrimary || e.button!==0 || e.defaultPrevented)return;
    const exit=sceneryExit(e.target);
    if(exit)scenery={exit,id:e.pointerId,x:e.clientX,y:e.clientY};
  },{signal});
  island.addEventListener('pointermove',e=>{
    if(scenery?.id===e.pointerId && Math.hypot(e.clientX-scenery.x,e.clientY-scenery.y)>=7)scenery=null;
  },{signal});
  island.addEventListener('pointercancel',()=>{scenery=null;},{signal});
  island.addEventListener('click',e=>{
    const exit=scenery?.exit;
    scenery=null;
    if(exit && e.detail && exit===sceneryExit(e.target))exit();
  },{signal});
  // Give the loading screen a paint before synchronous WebGL setup, even
  // when the module is cached. Start the download in parallel.
  const painted=new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  Promise.all([import(rendererUrl),painted]).then(([{start}])=>{
    if (signal.aborted) return;
    scene=start(canvas,cast,{
      startAtPiano:startAt==='piano',atPiano,openPiano,fitKeys,
      signs,updateCottage,counts:lights(),openBedroom,wakeFriend,
      startAtLibrary:startAt==='library',reading,openLibrary,report,locationChanged,travelChanged:trailHints,selectionChanged,placeThoughts,view,ridgeCue,stopRidge,
      openMovies:()=>movies(true),openCannon:()=>{hint.textContent='';counter.open(cast[selected]);},
      served:counter.served,leverPosition:counter.leverPosition,
      village:state.village,visits:clubs,canFeedApple,
      secrets,discoveries:state.play.secrets,pip:meadowAppearance(0),
      openFriend(){hint.textContent='';profile.open(cast[selected],selected);},
      openBath(){openBath();station.querySelector('[data-leave]').focus({preventScroll:true});},
      bathReady,bathAction:(phase,setting)=>bath?.gesture(phase,setting),
      hatchery,openToilet:pickedUp=>{hint.textContent='';loo.open(cast[selected],pickedUp);},settled:loo.settled,
      fitMovies(frame){
        cinema.style.setProperty('--movie-width',frame.width+'px');
        cinema.style.setProperty('--movie-centre',frame.centre*100+'%');
      },
      cue:sound.cue
    });
    if (!scene) return unavailable();
    finishLoading();
    clubs.restore();
    root.dataset.ready='true';
    refreshMeters();
    balance.disabled=false;
    root.querySelector('#worldMenuButton').disabled=false;
    scene.pause(paused || !panel.hidden);
    trailHints();
    if(reading)hint.textContent='';
    else if (pendingEggs) visit(pendingEggs);
    else say(notice.textContent,3600);
    free=onTrail();
    ready();
  }).catch(error=>{console.error(error);unavailable();});
  return {
    openLibrary,openPiano,closeBedroom,requireResident,
    get selectedPet(){return cast[selected].pet;},
    get onTrail(){return onTrail();},
    invite(node) {
      const box=root.querySelector('.trailInvite');
      box.replaceChildren(node);
      return ()=>{if(box.contains(node))box.replaceChildren();};
    },
    accept(kind,answer,reply) {
      if(!onTrail())return;
      if(kind==='bath')return visit('bath');
      if(kind!=='food')return join(kind,answer);
      if(!canFeedApple())return;
      careFor(state,'food');
      store();
      clubs.nextStep();
      connection.toy.respond(answer,signal);
      say(reply);
    },
    trips(id){if(id)clubs.go(id);else clubs.find();},
    travel(source,destination,item) {
      if(profile.active)profile.close();
      if(source)clubs.go(source,item);
      else visit(destination);
    },
    cared(reply) {
      store();
      clubs.nextStep();
      profile.cared(reply);
      scene.redraw();
    },
    pianoNote(i) {
      scene?.pianoNote(i);
      // Reduced motion redraws only on input. Release even a repeated key.
      clearTimeout(releaseKey);
      releaseKey=setTimeout(()=>{
        keys.querySelector('.pressed')?.classList.remove('pressed');
        scene?.pianoNote(-1);
      },450);
    },
    get deferTrailRefresh(){return reading || atPiano;},
    eggs(star) {
      const place=star?'starEgg':'machine';
      if (scene) visit(place);
      else pendingEggs=place;
    },
    select() {
      const i=cast.findIndex(m=>m.slot===state.active);
      const name=state.pets[state.active].name;
      // A nickname can change the last guest. Keep the current order
      // and ongoing activities unless the guest actually needs to change.
      if(cast[i].name!==name && cast.at(-1).slot===undefined) {
        const next=players(state,cast);
        if(next.at(-1).identity!==cast.at(-1).identity) {
          cast=next;
          scene.regroup(cast,lights(),{});
          selectionChanged(0);
          return;
        }
      }
      cast[i].name=name;
      scene.select(i);
      selectionChanged(i);
    },
    walk(index) {
      if(cast[selected].home===index && !needsRoom(cast[selected].pet))return goHome(selected,false);
      scene.walkToCottage(index);
      say('Walking up the hill · Still playing');
    },
    upgrade(index) {
      clubs.dismiss();
      const bring=cast[selected].home===index && needsRoom(cast[selected].pet);
      startBuilds(residents[index],Date.now());
      store();
      scene.syncSleep(lights());
      scene.showCottage(index,bring);
      say('Upgrading '+homes[index].name+'!',4000);
    },
    visit(slot,message) {
      cast=players(state,cast);
      const index=homeOf(state.pets[slot]);
      scene.regroup(cast,lights(),{index,returning:state.pets[slot].away});
      selectionChanged(0);
      say(message,5000);
    },
    get inActivity() { return secrets.active || atPiano || reading || !bedroom.hidden || clubs.games.active || clubs.fishing.active || profile.active || watching || counter.active || loo.active || hatchery.active || !station.hidden || !!scene?.travelling; },
    touch(parts,antenna,styled) {
      if(paused || atPiano || reading || !bedroom.hidden)return;
      if(secrets.active)return secrets.touch(parts);
      // The machine receives gestures even when the selected Furbling is asleep.
      if(hatchery.active)return hatchery.touch(parts);
      if(cast[selected].pet?.sleep)return;
      if(styled){
        if(parts.includes('head'))join('hug',null,styled);
        else {careFor(state,'joy');store();say(styled);}
        return;
      }
      if(profile.active)return profile.touch(parts);
      if(!station.hidden)return bath?.touch(parts,antenna);
      if(counter.active)return counter.touch(parts);
      if(loo.active)return loo.touch(parts);
      if(clubs.games.active)return;
      if(clubs.fishing.active){
        if(parts.includes('tail'))clubs.fishing.reel();
        return;
      }
      if(scene?.travelling) {
        if(parts.includes('lift'))scene.pickupOnWalk();
        return;
      }
      if (!scene || watching || !panel.hidden) return;
      // A pickup often includes a side grip. Choose one response per report.
      const part=['mouth','tail','heldTail','head','tummy','antenna','inverted','lift',
        'shake','rock','left','right','side'].find(id=>parts.includes(id));
      const move={mouth:'apple',head:'heart',antenna:'bounce',lift:'toss'}[part];
      if (move) return action(move);
      if (part && scene.react(part)) report(part,selected);
    },
    pause(blocked,cottagesOpen=false) {
      const value=blocked || cottagesOpen;
      if (notice.textContent && notice.textContent!==lastNotice) say(notice.textContent,5500);
      lastNotice=notice.textContent;
      if (paused!==value) {
        paused=value;
        if(paused)stopRidge();
        refreshMeters();
      }
      if(!value){
        trailHints();
        loo.refresh();
      }
      if (!value && bath && station.dataset.phase!=='clean' && bath.connected!==(connection.state==='connected')) bathReady();
      else bath?.pause(value);
      profile.pause(value);
      counter.pause(value);
      secrets.pause(value);
      clubs.fishing.pause(value);
      if(value)clubs.games.release();
      hatchery.pause(value);
      // Family blocks bedroom controls but keeps the current tune playing.
      sound.pause(blocked || (cottagesOpen && bedroom.hidden) || !panel.hidden || watching || reading || atPiano);
      scene?.pause(value || !panel.hidden);
    },
    stop(){
      document.getElementById('worldMenu').close();
      clearTimeout(meterTimer);
      if(atPiano)hidePiano();
      if(reading)showLibrary(false);
      bath?.stop();
      document.getElementById('status').before(news);
      document.getElementById('settingsButton').before(connect);
      sound.silence();
      clearTimeout(toast);
      playing.disconnect();
      document.body.classList.remove('inMeadow','meadowMovies');
      cinema.style.removeProperty('--movie-width');
      cinema.style.removeProperty('--movie-centre');
      events.abort();
      scene?.stop();
    }
  };
}
