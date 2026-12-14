// Positions are relative to the whole trail. Height and speed use viewport
// pixels so a throw has the same weight wherever the camera is looking.
export function playground(view,land,buttons,still) {
  const pals=buttons.map(node=>({node,body:node.firstElementChild,x:0,y:0}));
  let flight, frame, last, wandering, resume;
  const width=()=>land.clientWidth;
  const height=()=>view.clientHeight;
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  function draw(p,x,y=0,angle=0) {
    p.x=x;
    p.y=y;
    p.node.style.left=100*x/width()+'%';
    p.body.style.transform=y || angle ? `translateY(${-y}px) rotate(${angle}deg)` : '';
    p.node.style.setProperty('--shade',String(Math.max(.18,1-y/height())));
  }
  function settle() {
    clearTimeout(resume);
    cancelAnimationFrame(frame);
    if (!flight) return;
    draw(flight,flight.x);
    flight.node.classList.remove('airborne');
    flight=null;
  }
  function gather() {
    settle();
    const available=pals.filter(p=>!p.node.hidden);
    const interval=Math.min(.2*view.clientWidth,.76*view.clientWidth/available.length);
    available.forEach((p,i)=>{
      p.home=(i-(available.length-1)/2)*interval;
      const x=view.scrollLeft+view.clientWidth/2+p.home;
      draw(p,x);
    });
  }
  function wander() {
    if (still() || flight || land.matches(':active')) return;
    const p=pals[Math.floor(Math.random()*pals.length)];
    if (p.node.hidden || p.node.matches(':hover,:focus-visible')) return;
    const centre=view.scrollLeft+view.clientWidth/2;
    if (Math.abs(p.x-centre)>view.clientWidth/2) return;
    const dx=(Math.random()-.5)*view.clientWidth*.16;
    const x=centre+p.home+dx;
    const delta=p.x-x;
    draw(p,x);
    p.node.animate([{translate:delta+'px 0'},{translate:'0 0'}],{duration:900,easing:'ease-in-out'});
  }
  function pan() {
    clearTimeout(resume);
    if (flight) return;
    // Let the player look ahead before friends catch up on foot.
    resume=setTimeout(()=>{
      if (flight) return;
      const from=pals.map(p=>p.x);
      gather();
      if (still()) return;
      pals.forEach((p,i)=>{
        const dx=clamp(from[i]-p.x,-view.clientWidth,view.clientWidth);
        p.node.animate([{translate:dx+'px 0'},{translate:'0 0'}],{duration:520+i*70,easing:'ease-out'});
      });
    },650);
  }
  function toss(node,x,y,vx,vy) {
    if (still()) return;
    settle();
    const p=pals.find(p=>p.node===node);
    flight=p;
    node.getAnimations().forEach(a=>a.cancel());
    node.classList.add('airborne');
    const h=height(), w=view.clientWidth, radius=node.offsetWidth/2;
    const floor=node.getBoundingClientRect().bottom-radius;
    const gravity=h*4.4;
    let speed=clamp(vx*1.25,-w*2.5,w*2.5);
    let up=clamp(-vy+h*.52,h*.95,h*2.25);
    let spin=0, bounces=0, trail=0;
    draw(p,x+view.scrollLeft,clamp(floor-y,0,h*.66));
    last=performance.now();
    function move(now) {
      const dt=clamp((now-last)/1000,0,.04);
      last=now;
      up-=gravity*dt;
      let x=p.x+speed*dt, y=p.y+up*dt;
      if (x<radius || x>width()-radius) {
        speed*=-.74;
        x=clamp(x,radius,width()-radius);
      }
      if (y>floor-radius) {y=floor-radius;up=-Math.abs(up)*.55;}
      if (y<0) {
        y=0;
        up*=-.53;
        speed*=.73;
        bounces++;
      }
      spin+=dt*(speed/w*350+Math.sign(speed)*120);
      draw(p,x,y,spin);
      // Keep a dead zone in the middle so short throws don't shake the view.
      const screen=x-view.scrollLeft;
      view.scrollLeft+=screen-clamp(screen,w*.3,w*.7);
      if (now-trail>40 && y>10) {
        const star=document.createElement('i');
        star.className='stardust';
        star.style.left=x+'px';
        star.style.top=floor-y+'px';
        land.append(star);
        star.addEventListener('animationend',()=>star.remove(),{once:true});
        trail=now;
      }
      if (bounces<3) frame=requestAnimationFrame(move);
      else {
        settle();
        p.body.animate([{rotate:'-12deg'},{rotate:'9deg'},{rotate:'0deg'}],{duration:240});
      }
    }
    frame=requestAnimationFrame(move);
  }
  wandering=setInterval(wander,3200);
  return {gather,pan,toss,settle,stop(){
    clearInterval(wandering);
    settle();
  }};
}
