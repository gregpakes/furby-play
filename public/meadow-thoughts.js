import { needsRoom } from './cottage-levels.js';
import { need, thoughts, wish } from './progress.js';

// Keep the left-to-right order of the antennas. Pack overlapping bubbles
// in both directions and average the two layouts to share the displacement.
// The bounds reserve room for neighbours even at the edges of the screen.
export function spreadThoughts(row,width,size) {
  const gap=Math.ceil(2.05*size);
  row.sort((a,b)=>a.x-b.x);
  for (let i=0;i<row.length;i++) {
    const a=row[i];
    a.min=gap/2;
    a.right=a.x;
    for (let j=0;j<i;j++) {
      const b=row[j];
      if (Math.abs(a.y-b.y)>=gap) continue;
      a.min=Math.max(a.min,b.min+gap);
      a.right=Math.max(a.right,b.right+gap);
    }
  }
  for (let i=row.length-1;i>=0;i--) {
    const a=row[i];
    a.max=width-gap/2;
    a.left=a.x;
    for (let j=i+1;j<row.length;j++) {
      const b=row[j];
      if (Math.abs(a.y-b.y)>=gap) continue;
      a.max=Math.min(a.max,b.max-gap);
      a.left=Math.min(a.left,b.left-gap);
    }
    a.centre=Math.round(Math.min(a.max,Math.max(a.min,(a.left+a.right)/2)));
  }
}

export function thoughtBubbles(root,openCottages) {
  const bar=root.querySelector('.meadowBar');
  const bubbles=[],visible=[];
  const chat=document.createElement('span');
  chat.className='meadowSpeech';
  chat.setAttribute('role','img');
  chat.hidden=true;
  root.insertBefore(chat,bar);
  let size;
  return (anchors,width,height,cast,speech,pair)=>{
    // Only make room for a game when both friends are on screen, including
    // the silent ball passes and the pauses between lines.
    root.classList.toggle('pairInView',!!(pair && anchors[pair.a] && anchors[pair.b]));
    visible.length=0;
    for (let i=0;i<Math.max(anchors.length,bubbles.length);i++) {
      const point=anchors[i],pet=cast[i]?.pet;
      const request=point && pet && (pet.sleep?'asleep':needsRoom(pet)?'home':need(pet));
      let bubble=bubbles[i];
      if (!request) {
        if (bubble && !bubble.hidden) bubble.hidden=true;
        continue;
      }
      // A reunion can replace a guest or another resident mid-visit.
      const home=request==='home';
      if (!bubble || home!==(bubble.tagName==='BUTTON')) {
        bubble?.remove();
        bubble=bubbles[i]=document.createElement(home?'button':'span');
        bubble.className='meadowThought';
        if(home){
          bubble.type='button';
          bubble.setAttribute('aria-haspopup','dialog');
          bubble.onclick=()=>openCottages(Number(bubble.dataset.home));
        } else bubble.setAttribute('role','img');
        root.insertBefore(bubble,bar);
      }
      if(home && bubble.dataset.home!==String(cast[i].home))bubble.dataset.home=cast[i].home;
      if (bubble.hidden || bubble.dataset.need!==request || bubble.dataset.friend!==pet.name) {
        bubble.dataset.friend=pet.name;
        bubble.dataset.need=request;
        bubble.textContent=home?'🏠':pet.sleep?'Zzz':thoughts[request];
        bubble.setAttribute('aria-label',home?'Upgrade cottage for '+pet.name:pet.name+' · '+(pet.sleep?'Asleep':wish(pet)));
        bubble.hidden=false;
      }
      visible.push({bubble,x:Math.round(point.x),y:Math.round(point.y)});
    }
    // Never put chatter in place of a care request or show half of an
    // exchange after the other friend has left the frame.
    const point=speech && anchors[speech.speaker];
    const speaker=point && cast[speech.speaker];
    const show=point && anchors[speech.listener] && !(speaker.pet && (needsRoom(speaker.pet) || need(speaker.pet)));
    if(!show && !chat.hidden)chat.hidden=true;
    if (!visible.length && !show) return;
    const font=Math.round(Math.max(18,Math.min(30,.037*Math.min(width,height))));
    if (font!==size) {
      size=font;
      root.style.setProperty('--thought-size',size+'px');
    }
    spreadThoughts(visible,width,visible.some(({bubble})=>bubble.dataset.need==='home')?Math.max(22,size):size);
    if(show){
      const label=speaker.name+' says “'+speech.line+'”';
      if(chat.hidden || chat.getAttribute('aria-label')!==label){
        chat.textContent=speech.line;
        chat.setAttribute('aria-label',label);
        chat.style.setProperty('--speaker',speaker.accent);
      }
      // Reserve room for the longest line without measuring layout each frame.
      const margin=Math.min(width/2,Math.min(122,Math.max(80,.18*width)));
      const x=Math.round(Math.max(margin,Math.min(width-margin,point.x)));
      let y=Math.round(point.y)-12;
      for(const other of visible){
        if(Math.abs(x-other.centre)<margin+size && Math.abs(y-other.y)<3*size)
          y=Math.min(y,other.y-3*size);
      }
      if(chat.hidden!==(y<96))chat.hidden=y<96;
      chat.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
      chat.style.setProperty('--tail',Math.round(point.x-x)+'px');
    }
    for (const {bubble,x,y,centre} of visible) {
      bubble.style.transform=`translate(${centre}px,${y}px) translate(-50%,-100%)`;
      bubble.style.setProperty('--tail',(x-centre)+'px');
    }
  };
}
