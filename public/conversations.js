import { favouriteMove, need, worldKey } from './progress.js';

const setting = 'furby.conversations';
const idleDelay = 45000;
const promptSpacing = 90000;
const responseWindow = 18000;
const motionGuard = 4500;
const requests = {
  bath:  {ask:'askShower',text:'Shower? Pat my head', touch:'head'},
  food:  {ask:'hungry',  text:'Snack? Press tongue',   touch:'mouth',   answer:'thanks',   reply:'Thank you!'},
  hug:   {ask:'askHug',  text:'Cuddle? Pat my head',   touch:'head',    answer:'cuddle',   reply:'Hugs!'},
  catch: {ask:'askCatch',text:'Catch? Tap my tummy',   touch:'tummy',   answer:'catchBall',reply:'Nice catch!'},
  dance: {ask:'invite',  text:'Dance? Wiggle antenna',touch:'antenna', answer:'encore',   reply:'Woohoo!'}
};
const contact = ['head','mouth','tail','side','tummy','antenna','heldTail'];

// A request follows the resident across World activities for this session.
// Hearing it never spends a supply, awards care or changes the save.
const lastShower=new WeakMap();
export function askForShower(pet) {
  if(!pet || need(pet)!=='clean')return false;
  const now=performance.now();
  if(now-(lastShower.get(pet)??-Infinity)<600000)return false;
  lastShower.set(pet,now);
  return true;
}

export function suggestion(pet,index,previous) {
  const favourite = favouriteMove(pet,index);
  const choices = [
    ...(pet.food<=35 ? ['food'] : []),
    ...(pet.joy<=35 || pet.energy<=25 ? ['hug'] : []),
    favourite,'hug','dance','catch'
  ];
  return choices.find(kind=>kind!==previous);
}

export function conversations(connection,island,mode,personality) {
  const toggle = document.getElementById('chatty');
  const words = document.getElementById('words');
  let timer, speech, clearBubble, pending;
  let greeted = false, nextPrompt = 0, unanswered = 0, quietMotionUntil = 0;
  const previous = new WeakMap();
  try { toggle.checked = localStorage.getItem(setting)==='on'; } catch { toggle.checked=false; }

  function available() {
    if (!toggle.checked || document.hidden || connection.state!=='connected' ||
        document.querySelector('dialog[open]')) return false;
    return island.visible ? island.onTrail : mode()==='play';
  }

  function stop() {
    clearTimeout(timer);
    speech?.abort();
    speech = null;
    clearBubble?.();
    clearBubble = pending = null;
  }

  function schedule() {
    clearTimeout(timer);
    if (!available() || unanswered>=2) return;
    const delay = greeted ? Math.max(idleDelay,nextPrompt-performance.now()) : 1800;
    timer = setTimeout(speak,delay);
  }

  function display(node) {
    if (island.visible) return island.invite(node);
    const old = words.textContent;
    words.replaceChildren(node);
    return ()=>{ if (words.contains(node)) words.textContent = old; };
  }

  function speak() {
    if (!available()) return;
    const now = performance.now();
    speech = new AbortController();
    let voice, duration;
    const discovery=greeted && island.visible && island.discovery();
    if (!greeted) {
      greeted = true;
      const greeting = personality.greet(speech.signal);
      if (!greeting) voice = 'greet';
      duration = 4200;
      clearBubble = display(document.createTextNode(greeting || 'Hi, friend!'));
    } else if (discovery) {
      voice='treasure';
      duration=7000;
      const button=document.createElement('button');
      button.className='invitation';
      button.dataset.explore=discovery.place;
      button.textContent=discovery.text;
      clearBubble=display(button);
    } else {
      const pet = island.friend();
      const kind = island.visible && askForShower(pet)?'bath':suggestion(pet,island.index,previous.get(pet));
      previous.set(pet,kind);
      const request = requests[kind];
      pending = {kind,pet,started:now};
      const button = document.createElement('button');
      button.className = 'invitation';
      button.dataset.request = kind;
      button.textContent = connection.toy.readsTouches ? request.text : request.text.split('?')[0]+'?';
      button.onclick = accept;
      clearBubble = display(button);
      voice = request.ask;
      duration = responseWindow;
      nextPrompt = now + promptSpacing;
      unanswered++;
    }
    quietMotionUntil = now+motionGuard;
    if (voice) connection.toy.respond(voice,speech.signal);
    timer = setTimeout(()=>{ stop(); schedule(); },duration);
  }

  function accept() {
    if (!pending || !available() || pending.pet!==island.friend()) return;
    const {kind} = pending;
    const {answer,reply} = requests[kind];
    stop();
    quietMotionUntil = performance.now()+motionGuard;
    if (island.visible) island.accept(kind,answer,reply);
    else {
      words.textContent = reply;
      connection.toy.respond(answer);
    }
    activity();
  }

  function activity() {
    unanswered = 0;
    stop();
    schedule();
  }

  function touch(parts) {
    if (!available()) return false;
    // Lifts, rocking and tilts can come from the toy's own animated reaction.
    // While asking, only fresh physical contacts can answer or dismiss it.
    // An antenna can wobble as a voice line starts. Discard that edge and
    // require a release before a new wiggle can count. Taps stay responsive.
    if (pending && performance.now()-pending.started<1300 && parts.includes('antenna')) return true;
    if (!parts.some(part=>contact.includes(part))) {
      if (pending || performance.now()<quietMotionUntil) return true;
      if (!parts.some(p=>['lift','rock','inverted','shake'].includes(p))) return false;
    }
    if (pending && parts.includes(requests[pending.kind].touch)) {
      accept();
      return true;
    }
    activity();
    return false;
  }

  function sync() {
    // Keyboard selection changes the resident without a click.
    if (pending && pending.pet!==island.friend()) return activity();
    // A dialog's delayed close event can follow a click that already
    // restarted the clock. Don't tear down a greeting in progress.
    if (!available()) stop();
    else if (!speech) schedule();
  }
  toggle.onchange = ()=>{
    const warning = document.getElementById('chatWarning');
    try {
      localStorage.setItem(setting,toggle.checked?'on':'off');
      warning.hidden = true;
    } catch { warning.hidden=false; }
    activity();
  };
  window.addEventListener('storage',event=>{
    if (event.key===setting || event.key===null) toggle.checked=event.newValue==='on';
    if (event.key===setting || event.key===worldKey || event.key===null) activity();
  });
  // Run after the chosen action has changed the screen. A prompt never
  // interrupts a game or restarts on a Bluetooth keepalive.
  window.addEventListener('click',activity);
  window.addEventListener('hashchange',activity);
  document.getElementById('backups').addEventListener('close',sync);
  return {sync,stop,touch};
}
