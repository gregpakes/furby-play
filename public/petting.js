const moves = {
  tap:    ['👆','Tap','Hello, friend!','head'],
  stroke: ['🖐️','Stroke','That feels lovely…','comfy'],
  tickle: ['🪶','Tickle','Hee hee!','giggle'],
  cuddle: ['💗','Cuddle','Big hugs!','cuddle']
};

// Only decide on release. A hold can still become a drag or be cancelled.
// Keep the greatest excursion so a swipe back to the start isn't a tap.
export function trackTouch({clientX:x,clientY:y},start=performance.now()) {
  let across=0, vertical=0;
  function move(e) {
    across=Math.max(across,Math.abs(e.clientX-x));
    vertical=Math.max(vertical,Math.abs(e.clientY-y));
  }
  return {move, finish(e,now=performance.now()) {
    move(e);
    const ms=now-start;
    if (Math.max(across,vertical)<10) return ms>=650?'cuddle':'tap';
    if (across<16 || vertical>=across) return;
    return across*1000>=220*ms?'tickle':'stroke';
  }};
}

// A short rest after four rapid pokes. Other ways to comfort a friend
// stay available, and the count never crosses friends or enters the save.
export function pokeBreaks() {
  const history=new WeakMap();
  return (p,kind,now=performance.now())=>{
    const last=history.get(p);
    if (kind!=='tap') {
      history.delete(p);
      return false;
    }
    if (last?.until>now) return true;
    const count=last && now-last.time<600 ? last.count+1 : 1;
    const rest=count>=4;
    history.set(p,{time:now,count,until:rest?now+1800:0});
    return rest;
  };
}

export function petReaction(kind) {
  const [icon,,text,voice]=moves[kind];
  return {icon,text,voice};
}

export function petTouch(parts) {
  if (parts.includes('head')) return 'tap';
  if (parts.includes('tummy')) return 'tickle';
  if (parts.includes('side')) return 'cuddle';
}

export function listenForPetting(target,react,signal) {
  let touch;
  function cancel() {
    touch=null;
    target.classList.remove('pressing');
  }
  target.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return cancel();
    touch={id:e.pointerId,trace:trackTouch(e)};
    target.setPointerCapture(e.pointerId);
    target.classList.add('pressing');
  },{signal});
  target.addEventListener('pointermove',e=>{
    if (touch?.id===e.pointerId) touch.trace.move(e);
  },{signal});
  target.addEventListener('pointerup',e=>{
    if (touch?.id!==e.pointerId) return;
    const kind=touch.trace.finish(e);
    cancel();
    if (kind && target.contains(document.elementFromPoint(e.clientX,e.clientY))) react(kind);
  },{signal});
  target.addEventListener('pointercancel',cancel,{signal});
  target.addEventListener('lostpointercapture',cancel,{signal});
  target.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
  // Keyboard and assistive technology clicks have no pointer sequence.
  target.addEventListener('click',e=>{ if (!e.detail) react('tap'); },{signal});
  window.addEventListener('scroll',cancel,{signal});
  return cancel;
}
