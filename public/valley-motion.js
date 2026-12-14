// Friends live on the trail. Only an explicit call places the group at the camera.
export function playground(view,land,buttons,still,positions,count) {
  const pals=buttons.map(node=>({node,body:node.firstElementChild,id:node.dataset.traveller}));
  let flight, frame;
  const width=()=>land.clientWidth;
  const height=()=>view.clientHeight;
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  // After a missed frame, stretch the motion instead of jumping straight
  // to the end of a swipe. Keep the camera and friend on the same clock.
  function frameClock() {
    let last=performance.now();
    return now=>{
      const elapsed=clamp(now-last,0,1000/30);
      last=now;
      return elapsed;
    };
  }
  const visible=p=>p.x>=view.scrollLeft && p.x<=view.scrollLeft+view.clientWidth;
  const direction=dx=>dx<0?'left':'right';
  function draw(p,x) {
    p.x=x;
    p.node.style.left=100*x/width()+'%';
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
    flight.node.style.transform='';
    flight.body.style.transform='';
    flight.node.style.removeProperty('--shade');
    place(flight,freeSpot(flight,flight.x));
    flight.node.classList.remove('airborne');
    look(flight,interest(flight));
    flight=null;
  }
  // Share one cancellable animation between swipes and landmark navigation.
  // A new destination can interrupt a move even while the first is in view.
  function travel(to,duration,ease) {
    settle();
    const start=view.scrollLeft;
    const distance=clamp(to,0,width()-view.clientWidth)-start;
    if (!duration || still() || Math.abs(distance)<1) {
      view.scrollLeft=start+distance;
      return;
    }
    const tick=frameClock();
    let elapsed=0;
    function glide(now) {
      elapsed+=tick(now);
      const t=Math.min(1,elapsed/duration);
      view.scrollLeft=start+distance*ease(t);
      if (t<1) frame=requestAnimationFrame(glide);
    }
    frame=requestAnimationFrame(glide);
  }
  function centre(x,smooth) {
    const target=x-view.clientWidth/2;
    const screens=Math.abs(target-view.scrollLeft)/view.clientWidth;
    const duration=clamp(500*Math.sqrt(screens),160,1100);
    travel(target,smooth?duration:0,t=>t*t*(3-2*t));
  }
  // Continue at release velocity and decelerate without a second ease-in.
  function coast(speed,brakeTime=465) {
    if (still() || Math.abs(speed)<.3) return;
    const w=view.clientWidth;
    const velocity=clamp(speed,-w*.004,w*.004);
    const distance=clamp(velocity*brakeTime/3,-w*.45,w*.45);
    travel(view.scrollLeft+distance,3*distance/velocity,t=>1-(1-t)**3);
  }
  function walk(p,dx) {
    if (still() || Math.abs(dx)<4) return;
    p.node.getAnimations().forEach(a=>a.cancel());
    const steps=Math.min(5,Math.ceil(Math.abs(dx)/(p.node.offsetWidth*.48)));
    glance(p,direction(dx),steps*175+360);
    const path=Array.from({length:steps*2+1},(_,i)=>({
      translate:(dx*(i/(steps*2)-1))+'px '+(i%2?'-8%':'0')
    }));
    p.node.animate(path,{duration:steps*175,easing:'ease-in-out',composite:'add'});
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
  // A sparkle lasts 440ms and we emit at most one every 40ms. Reuse the
  // same elements on subsequent throws, changing only transform and opacity.
  const stars=[];
  let cursor=0;
  function sparkle(x,y) {
    if (!stars.length) {
      for (let i=0;i<12;i++) {
        const star=document.createElement('i');
        star.className='stardust';
        land.append(star);
        stars.push(star);
      }
    }
    const star=stars[cursor++%stars.length];
    star.animate([
      {transform:`translate3d(${x}px,${y}px,0)`,opacity:1},
      {transform:`translate3d(${x}px,calc(${y}px + 2vmin),0) scale(.1)`,opacity:0}
    ],{duration:440});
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
    const limit=width(), gravity=h*4.4;
    let camera=view.scrollLeft;
    let speed=clamp(vx*1.25,-w*2.25,w*2.25);
    let up=clamp(-vy+h*.52,h*.95,h*2.25);
    let spin=0, bounces=0, trail=0;
    const tick=frameClock();
    let altitude=clamp(floor-y,0,h*.66);
    p.x=x+camera;
    node.style.left='0';
    function render() {
      node.style.transform=`translate3d(${p.x}px,0,0) translateX(-50%)`;
      p.body.style.transform=`translate3d(0,${-altitude}px,0) rotate(${spin}deg)`;
      node.style.setProperty('--shade',String(Math.max(.18,1-altitude/h)));
    }
    render();
    function move(now) {
      const dt=tick(now)/1000;
      up-=gravity*dt;
      p.x+=speed*dt;
      altitude+=up*dt;
      if (p.x<radius || p.x>limit-radius) {
        speed*=-.74;
        p.x=clamp(p.x,radius,limit-radius);
      }
      if (altitude>floor-radius) {altitude=floor-radius;up=-Math.abs(up)*.55;}
      if (altitude<0) {
        altitude=0;
        up*=-.53;
        speed*=.73;
        bounces++;
      }
      spin+=dt*(speed/w*350+Math.sign(speed)*120);
      // Ease the camera towards the outside of the central band. The speed
      // limit prevents an instant jump when released near the screen edge.
      const screen=p.x-camera;
      const error=screen-clamp(screen,w*.4,w*.6);
      const cap=w*2.65*dt;
      const previous=camera;
      camera=clamp(camera+clamp(error*(1-Math.exp(-dt*15)),-cap,cap),0,limit-w);
      view.scrollLeft=camera;
      render();
      if (now-trail>40 && altitude>10) {
        sparkle(p.x,floor-altitude);
        trail=now;
      }
      if (bounces<3) frame=requestAnimationFrame(move);
      else {
        const angle=spin-360*Math.round(spin/360);
        settle();
        if (dt>0) coast((camera-previous)/(dt*1000),200);
        p.body.animate([{rotate:angle+'deg'},{rotate:Math.sign(speed)*8+'deg'},{rotate:'0deg'}],
          {duration:240,easing:'ease-out'});
      }
    }
    frame=requestAnimationFrame(move);
  }
  const wandering=setInterval(wander,2900);
  return {arrange,arrive,centre,coast,greet,toss,settle,stop(){
    clearInterval(wandering);
    settle();
    pals.forEach(p=>clearTimeout(p.glance));
  }};
}
