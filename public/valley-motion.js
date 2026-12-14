// Friends live on the trail. Only an explicit call places the group at the camera.
export function playground(view,land,buttons,still,positions,count) {
  const pals=buttons.map(node=>({node,body:node.firstElementChild,id:node.dataset.traveller}));
  let flight, frame, last;
  const width=()=>land.clientWidth;
  const height=()=>view.clientHeight;
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  const visible=p=>p.x>=view.scrollLeft && p.x<=view.scrollLeft+view.clientWidth;
  const direction=dx=>dx<0?'left':'right';
  function draw(p,x,y=0,angle=0) {
    p.x=x;
    p.y=y;
    p.node.style.left=100*x/width()+'%';
    p.body.style.transform=y || angle ? `translateY(${-y}px) rotate(${angle}deg)` : '';
    p.node.style.setProperty('--shade',String(Math.max(.18,1-y/height())));
  }
  // Anchor each friend's patch to its nearest landmark. Scale the offset on
  // rotation so friends standing together on a tablet also fit on a phone.
  function place(p,x) {
    const step=width()/count;
    const radius=p.node.offsetWidth/2;
    x=clamp(x,radius,width()-radius);
    const centre=Math.floor(x/step)+.5;
    positions.set(p.id,{centre,offset:(x-centre*step)/Math.min(step,view.clientWidth)});
    p.home=x;
    draw(p,x);
  }
  function look(p,facing) {
    clearTimeout(p.glance);
    p.glance=null;
    p.node.dataset.facing=facing;
  }
  function glance(p,facing,ms) {
    look(p,facing);
    p.glance=setTimeout(()=>look(p,interest(p)),ms);
  }
  function interest(p) {
    const step=width()/count;
    const dx=(Math.floor(p.x/step)+.5)*step-p.x;
    if (Math.abs(dx)<Math.min(p.node.offsetWidth/2,view.clientWidth*.075)) return 'back';
    const near=pals.filter(q=>q!==p && !q.node.hidden && Math.abs(q.x-p.x)<view.clientWidth*.45)
      .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
    return direction(near ? near.x-p.x : dx);
  }
  function greet(node) {
    const p=pals.find(p=>p.node===node);
    if (!p || node.hidden) return;
    glance(p,'front',1700);
    for (const q of pals) {
      if (q!==p && !q.node.hidden && Math.abs(p.x-q.x)<view.clientWidth*.4) {
        glance(q,direction(p.x-q.x),1200);
      }
    }
  }
  function freeSpot(p,x) {
    const gap=p.node.offsetWidth*.94;
    for (let i=0;i<pals.length;i++) {
      for (const candidate of [x+i*gap,x-i*gap]) {
        if (candidate<gap/2 || candidate>width()-gap/2) continue;
        if (!pals.some(q=>q!==p && !q.node.hidden && Math.abs(q.x-candidate)<gap-.5)) return candidate;
      }
    }
    return x;
  }
  function settle() {
    cancelAnimationFrame(frame);
    if (!flight) return;
    place(flight,freeSpot(flight,flight.x));
    flight.node.classList.remove('airborne');
    look(flight,interest(flight));
    flight=null;
  }
  function walk(p,dx) {
    if (still() || Math.abs(dx)<4) return;
    p.node.getAnimations().forEach(a=>a.cancel());
    const steps=Math.min(5,Math.ceil(Math.abs(dx)/(p.node.offsetWidth*.48)));
    glance(p,direction(dx),steps*175+360);
    const path=Array.from({length:steps*2+1},(_,i)=>({
      translate:(dx*(i/(steps*2)-1))+'px '+(i%2?'-8%':'0')
    }));
    p.node.animate(path,{duration:steps*175,easing:'ease-in-out'});
  }
  function arrange(call=false) {
    settle();
    const w=view.clientWidth;
    const interval=Math.min(.2*w,.76*w/pals.length);
    const step=width()/count;
    if (!call) {
      for (const p of pals) {
        const saved=positions.get(p.id);
        if (saved && !p.node.hidden) place(p,saved.centre*step+saved.offset*Math.min(step,w));
      }
    }
    pals.forEach((p,i)=>{
      if (p.node.hidden || !call && positions.has(p.id)) return;
      const x=view.scrollLeft+w/2+(i-(pals.length-1)/2)*interval;
      const dx=x-p.x;
      place(p,call?x:freeSpot(p,x));
      if (call) walk(p,clamp(dx,-w,w));
    });
    pals.forEach(p=>{
      if (p.node.hidden || p.glance || p.node.dataset.facing && !call) return;
      look(p,pals.length===1?'right':interest(p));
    });
  }
  function arrive(node,x) {
    const p=pals.find(p=>p.node===node);
    if (!p) return;
    place(p,freeSpot(p,x));
    greet(node);
  }
  function wander() {
    if (still() || flight || land.matches(':active')) return;
    const nearby=pals.filter(p=>!p.node.hidden && visible(p) && !p.node.matches(':focus-visible,.held') && !p.glance);
    if (!nearby.length) return;
    const p=nearby[Math.floor(Math.random()*nearby.length)];
    const step=(Math.random()-.5)*p.node.offsetWidth*1.7;
    const x=p.home+step;
    const blocked=pals.some(q=>q!==p && !q.node.hidden && Math.abs(q.x-x)<p.node.offsetWidth);
    if (blocked || x<0 || x>width() || Math.abs(step)<p.node.offsetWidth*.3) {
      const facing=interest(p);
      look(p,p.node.dataset.facing===facing ? facing==='back'?direction(step):'back' : facing);
      return;
    }
    walk(p,x-p.x);
    draw(p,x);
  }
  function toss(node,x,y,vx,vy) {
    if (still()) return;
    settle();
    const p=pals.find(p=>p.node===node);
    flight=p;
    look(p,direction(vx));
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
  const wandering=setInterval(wander,2900);
  return {arrange,arrive,greet,toss,settle,stop(){
    clearInterval(wandering);
    settle();
    pals.forEach(p=>clearTimeout(p.glance));
  }};
}
