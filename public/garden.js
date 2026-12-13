import { mapMarkup } from './village-view.js';
import { petArt } from './art.js';
import { favouritePal, gardenFriends, need, wish } from './progress.js';
import { assignment, familiarPlaces, places } from './village.js';

const moves = [
  ['catch','Lift Furby','Play catch'],
  ['dance','Wiggle antenna','Dance'],
  ['hug','Pat head','Group hug']
];
const styles = ['bunny hop','sleepy sway','big jump','happy jig','wiggle','silly spin'];
const rhythms = [
  ['translateY(-25%)','scale(1.1,.9)','translateY(-18%)'],
  ['rotate(-16deg)','scale(1.08,.88)','rotate(16deg)'],
  ['scale(1.12,.82)','translateY(-37%) rotate(12deg)','scale(1.1,.85)'],
  ['translate(-12%,-17%) rotate(-19deg)','rotate(9deg)','translate(12%,-17%) rotate(19deg)'],
  ['rotate(22deg)','rotate(-22deg)','rotate(22deg)'],
  ['rotate(-12deg)','rotate(170deg) translateY(12%)','rotate(348deg)']
];
const invitations = ['Catch with me!', 'Hug time!', 'Who can jump?', 'Dance with me!', 'Copy my wiggle!', 'Let’s spin!'];
const jump = ['none','translateY(-20%) rotate(9deg)','scale(1.07,.94)','none'];
const thoughts = {medicine:'💊',clean:'🫧',energy:'💤',food:'🍎',joy:'💕'};
const gestures = {
  medicine:['rotate(-6deg)','rotate(6deg)','rotate(-6deg)'],
  clean:['rotate(12deg)','rotate(-12deg)','rotate(12deg)'],
  energy:['translateY(9%) scale(1.05,.88)','translateY(9%) scale(1.05,.88)'],
  food:['scale(1.1,.9)','scale(.95,1.06)','scale(1.1,.9)'],
  joy:['rotate(10deg)','rotate(-10deg)']
};
const pick = n => Math.floor(Math.random()*n);

export function gardenMarkup(state,connected) {
  const present = gardenFriends(state);
  const count = present.length;
  const split = Math.floor(count/2);
  const rows = count>3 ? [present.slice(0,split),present.slice(split)] : [present];
  return `<div class="garden" role="group" aria-label="Village map">
    <div class="trail" hidden>
      <div class="route" aria-hidden="true"></div>
      <div class="goal"><b></b><button data-step></button></div>
    </div>
    <div class="sky">
      <div class="bubble" role="status"></div>
      <button data-how-to-play aria-haspopup="dialog" aria-controls="villageHelp">How to play</button>
    </div>
    <div class="valley">${mapMarkup(state.village)}
    <div class="lawn" data-count="${count}">
      ${rows.map(row=>`<div class="playmates">${row.map(i=>
        `<button class="buddy" data-pal="${i}" aria-pressed="${i===state.active}"
          ${i===state.active?'data-pet':''}>${petArt(state.pets[i].kind)}<span></span><em aria-hidden="true"></em></button>`
      ).join('')}</div>`).join('')}
      <div class="beachBall" aria-hidden="true"></div>
      <div class="gardenEffect" aria-hidden="true"></div>
    </div></div>
    <div class="gardenMoves">${moves.map(([key,hint,label])=>
      `<button data-move="${key}">${count===1 && key==='hug' ? 'Hug' : label}${connected?`<small>${hint}</small>`:''}</button>`
    ).join('')}</div>
  </div>`;
}

export function bondText(state,i,candidates) {
  const {pal,level,score} = favouritePal(state,i,candidates);
  if (pal===undefined) return '';
  return level+' · '+state.pets[pal].name+' ♡ '+score;
}

// All animation and idle activity belong to one visible garden. Only a gesture
// or button press can send Bluetooth commands or change the world save.
export function gardenView(root,state,initial,{quiet,arrival,declined,hint}) {
  const {pets,active} = state;
  const present = gardenFriends(state);
  const n = present.length;
  const lawn = root.querySelector('.lawn');
  const bubble = root.querySelector('.bubble');
  const ball = lawn.querySelector('.beachBall');
  const effect = lawn.querySelector('.gardenEffect');
  const pals = Object.fromEntries([...lawn.querySelectorAll('.buddy')].map(pal=>[pal.dataset.pal,pal]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = [];
  const map=root.querySelector('.valley');
  let idleTimer, replyTimer, invitationTimer, holder=active, lastPosition=-1;
  let busyUntil=0, disposed=false;
  const name = i=>pets[i].name;
  function think() {
    for (const i of present) {
      const pal=pals[i];
      const request=need(pets[i]);
      pal.querySelector('em').textContent=thoughts[request] || '';
      if (request) pal.setAttribute('aria-description',wish(pets[i]));
      else pal.removeAttribute('aria-description');
    }
  }
  think();
  present.forEach(i=>{
    const pal = pals[i];
    pal.querySelector('span').textContent=name(i);
    pal.toggleAttribute('data-pet',i===active);
    pal.setAttribute('aria-pressed',String(i===active));
    pal.setAttribute('aria-label', (i===active && !quiet?'Pet ':'Choose ')+name(i));
    pal.querySelector('svg').style.animationDelay = (-.65*i)+'s';
  });
  bubble.textContent=initial;
  ball.hidden=false;

  function stop() {
    clearTimeout(idleTimer);
    clearTimeout(replyTimer);
    clearTimeout(invitationTimer);
    for (const a of animations) a.cancel();
    animations.length=0;
    effect.textContent='';
    bubble.classList.remove('question');
    lawn.classList.remove('hugging');
  }
  function animate(node,frames,duration,delay=0) {
    if (reduced.matches) return;
    animations.push(node.animate(frames,{duration,delay,easing:'ease-in-out'}));
  }
  function pose(i,frames,duration,delay=0) {
    animate(pals[i].querySelector('svg'),frames.map(transform=>({transform})),duration,delay);
  }
  function reply(text,ms) {
    clearTimeout(replyTimer);
    replyTimer=setTimeout(()=>{bubble.textContent=text;},reduced.matches?0:ms);
  }
  function schedule() {
    clearTimeout(idleTimer);
    if (!quiet && !reduced.matches) idleTimer=setTimeout(idle,11000+pick(6500));
  }
  function say(text) {
    stop();
    bubble.textContent=text;
    pose(active,jump,480);
    schedule();
  }
  function centre(i) {
    const pal=pals[i];
    return {x:pal.parentElement.offsetLeft+pal.offsetLeft+pal.offsetWidth/2,
      y:pal.parentElement.offsetTop+pal.offsetTop+pal.offsetHeight/2};
  }
  function atHand(i) {
    const {x,y}=centre(i);
    const pal=pals[i];
    const r=Math.min(pal.offsetWidth,pal.offsetHeight-22)*.44;
    return {x:x+(x>lawn.clientWidth/2?-r:r),y:y+r*.38};
  }
  function place() {
    const {x,y}=atHand(holder);
    ball.style.left=x+'px';
    ball.style.top=y+'px';
  }
  const observer = new ResizeObserver(place);
  observer.observe(lawn);
  place();
  function toss(from,to) {
    ball.hidden=false;
    const a=atHand(from), b=atHand(to);
    holder=to;
    place();
    const height=Math.min(Math.min(a.y,b.y)+5,Math.max(68,lawn.clientHeight*.5));
    const arc=Array.from({length:25},(_,k)=>{
      const t=k/24;
      const x=(a.x-b.x)*(1-t)+(from===to?-46*Math.sin(Math.PI*t):0);
      const y=(a.y-b.y)*(1-t)-4*height*t*(1-t);
      return {transform:`translate(-50%,-50%) translate(${x}px,${y}px) rotate(${t*540}deg)`};
    });
    if (!reduced.matches) animations.push(ball.animate(arc,{duration:880,easing:'linear'}));
    pose(from,jump,380);
    pose(to,jump,430,700);
    bubble.textContent=from===to?'Up it goes!':name(from)+' to '+name(to)+'!';
    reply(name(to)+' caught it!',870);
  }
  function dance(lead,style,participants) {
    ball.hidden=true;
    style=pets[style].kind%6;
    const frames=['none',...rhythms[style],style===5?'rotate(360deg)':'none'];
    const poses=frames.map(transform=>({transform,transformOrigin:style===5?'center':'center 88%'}));
    participants.forEach((i,j)=>animate(pals[i].querySelector('svg'),poses,1060,j*250));
    bubble.textContent=name(lead)+'’s '+styles[style]+'!';
    if (participants.length>1) reply(participants.length===2?name(participants[1])+' copies the move!':'Everyone joins in!',800);
    sparkle('♫');
  }
  function sparkle(symbol) {
    effect.textContent=symbol;
    animate(effect,[{opacity:0,transform:'translateY(40%) scale(.5)'},{opacity:1,offset:.35},
      {opacity:1,offset:.75},{opacity:0,transform:'translateY(-60%) scale(1.25)'}],1800);
  }
  function hug(lead,group) {
    ball.hidden=true;
    bubble.textContent=(group.length>1?'Group hug for ':'A hug for ')+name(lead)+'!';
    sparkle('💕');
    if (group.length===1 || reduced.matches) return pose(lead,jump,500);
    lawn.classList.add('hugging');
    const width=lawn.clientWidth, height=lawn.clientHeight;
    for (const i of group) {
      const {x,y}=centre(i);
      const dx=(width/2-x)*.56;
      const dy=(height/2-y)*.39;
      const lean=`translate(${dx}px,${dy}px) rotate(${dx>0?10:-10}deg)`;
      animate(pals[i],[{transform:'none'},{transform:lean,offset:.27},{transform:lean,offset:.69},{transform:'none'}],2100);
    }
    replyTimer=setTimeout(()=>lawn.classList.remove('hugging'),2140);
  }
  // Move the whole hit target with the friend. Stay in the clearing so
  // an invitation never covers a landmark or takes a friend off the map.
  function walk(i,id) {
    const pal=pals[i];
    const {x,y}=centre(i);
    const width=lawn.clientWidth, height=lawn.clientHeight;
    const target=id && map.querySelector('[data-place='+id+']');
    const tx=target ? target.offsetLeft-lawn.offsetLeft : (x>width/2 ? 0 : width);
    const ty=target ? target.offsetTop-lawn.offsetTop : (y>height/2 ? 0 : height);
    const room=n===1 ? .2 : n===2 ? .1 : .055;
    const dx=Math.sign(tx-x)*Math.min(Math.abs(tx-x),width*room);
    const dy=Math.sign(ty-y)*Math.min(Math.abs(ty-y),height*(n<4 ? .095 : .045));
    const there=`translate(${dx}px,${dy}px)`;
    ball.hidden=true;
    animate(pal,[{transform:'none'},{transform:there,offset:.28},
      {transform:there,offset:.72},{transform:'none'}],4600);
    const hops=['none','translateY(-8%) rotate(-6deg)','none','translateY(-8%) rotate(6deg)','none'];
    pose(i,hops,1250);
    pose(i,hops,1250,3300);
  }
  function offer(i,id) {
    walk(i,id);
    bubble.classList.add('question');
    const accept=document.createElement('button');
    accept.dataset.offer=id;
    accept.dataset.helper=i;
    accept.textContent=name(i)+' · '+places[id].action+'?';
    const later=document.createElement('button');
    later.textContent='Not now';
    later.onclick=()=>{
      declined.add(pets[i]);
      say(initial);
    };
    bubble.replaceChildren(accept,later);
  }
  function ask(i) {
    const p=pets[i];
    ball.hidden=true;
    pose(i,['none',...gestures[need(p)],'none'],1250);
    const button=document.createElement('button');
    button.dataset.choose=i;
    button.textContent=name(i)+' · '+wish(p);
    bubble.classList.add('question');
    bubble.replaceChildren(button);
    schedule();
  }
  function idle() {
    if (!root.isConnected || document.hidden || document.querySelector('dialog[open]') || reduced.matches) return;
    if (map.classList.contains('handling')) return schedule();
    stop();
    // Alternate initiators. Friends tend to seek out their favourite playmate.
    lastPosition=n===1?0:lastPosition<0?pick(n):(lastPosition+1+pick(n-1))%n;
    const lead=present[lastPosition];
    if (need(pets[lead])) return ask(lead);
    if (!declined.has(pets[lead])) {
      const familiar=familiarPlaces(state,lead);
      if (familiar.length) return offer(lead,familiar[pick(familiar.length)]);
    }
    const busy=assignment(state.village,lead);
    if (n===1 && busy) {
      bubble.textContent=hint() || initial;
      return schedule();
    }
    if (!busy && pick(3)===2) {
      walk(lead);
      bubble.textContent=hint() || initial;
      return schedule();
    }
    const {x,y}=centre(lead);
    const distance=i=>Math.hypot(centre(i).x-x,centre(i).y-y);
    const nearest=present.filter(i=>i!==lead).sort((a,b)=>distance(a)-distance(b))[0];
    const partner=favouritePal(state,lead,present).pal ?? nearest ?? lead;
    const pair=n===1?[lead]:[lead,partner];
    const learned=state.garden.learned[lead] || 0;
    const known=present.filter(i=>learned & (1<<i));
    if (known.length && pick(2)) dance(lead,known[pick(known.length)],pair);
    else if (lead===1) hug(lead,pair);
    else if (lead===0 || lead===2) toss(lead,partner);
    else dance(lead,lead,pair);
    invitationTimer=setTimeout(()=>{
      bubble.textContent=(n===1 && hint()) || invitations[pets[lead].kind%6];
    },2400);
    schedule();
  }
  function play(move) {
    const now=performance.now();
    if (now<busyUntil) return;
    busyUntil=now+650;
    stop();
    const lead=move==='catch'?holder:active;
    const position=present.indexOf(lead);
    const partner=present[(position+1)%n];
    const all=present.slice(position).concat(present.slice(0,position));
    if (move==='catch') toss(lead,partner);
    if (move==='dance') dance(lead,lead,all);
    if (move==='hug') hug(lead,all);
    schedule();
    return {lead,partner};
  }
  if (arrival!==undefined && !quiet) {
    const host=present.find(i=>i!==arrival);
    if (host!==undefined) {
      bubble.textContent=name(host)+' says hi to '+name(arrival)+'!';
      pose(host,jump,560);
      pose(arrival,jump,560,480);
      sparkle('💕');
      reply(initial,3400);
    }
  } else if (!quiet && need(pets[active])) {
    pose(active,['none',...gestures[need(pets[active])],'none'],1100);
  }
  schedule();
  // Keep an invitation visible until it is answered, cancelled or expires.
  function invite(node) {
    stop();
    const cue = root.querySelector('[data-move=catch] small');
    if (cue && node.dataset?.request==='catch') cue.textContent='Tap tummy';
    bubble.replaceChildren(node);
    pose(active,jump,480);
    return ()=>{
      if (cue) cue.textContent=moves[0][1];
      if (!disposed && root.isConnected && bubble.contains(node)) {
        bubble.textContent=hint() || initial;
        schedule();
      }
    };
  }
  return {play,say,invite,think,dispose(){disposed=true;stop();observer.disconnect();}};
}
