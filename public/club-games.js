// Game coordinates are shared by steering, collisions and the 3D models.
// The same values drive the upgrade signs and the rules of each round.
export const hoopRadius=level=>.91+.18*(level-1);
export const airSeconds=level=>18+6*(level-1);
export const beatWindow=level=>.17+.05*(level-1);
export const activities={
  flying:{play:'Go flying',goal:5,unit:'hoops',perk:l=>['Standard','20% wider','40% wider'][l-1]+' hoops'},
  diving:{play:'Go diving',goal:5,unit:'pearls',perk:l=>airSeconds(l)+'s of air'},
  dance:{play:'Start dancing',goal:8,unit:'beats',perk:l=>'±'+Math.round(beatWindow(l)*1000)+' ms per beat'}
};

const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
export function clubRound(id,level,random=Math.random){
  const {goal}=activities[id];
  const s={id,level,time:0,score:0,misses:0,started:false,finished:false,
    x:0,y:0,vx:0,vy:0,feedback:'',until:0,side:0};
  function mark(text,hit){
    if(hit)s.score++;
    else s.misses++;
    s.hit=hit;
    s.feedback=text;
    s.until=s.time+.48;
    if(s.score>=goal)s.finished=true;
  }
  // Hold for lift, release to descend. Score at the plane of the hoop,
  // even when a slow frame carries the ring past the player.
  function gate(x,previous=0){
    const height=(previous>0?-1:1)*(.55+random()*1.18);
    return {x,y:height};
  }
  if(id==='flying'){
    s.x=-2.6;
    s.radius=hoopRadius(level);
    s.gates=[gate(3.3),gate(9.6,1)];
  }
  function fly(dt){
    s.vy+=((s.holding?3.9:-3.4)-s.vy)*(1-Math.exp(-dt*8));
    s.y=clamp(s.y+dt*s.vy,-2.35,2.35);
    const speed=3.1+.28*s.score;
    for(const ring of s.gates){
      ring.x-=dt*speed;
      if(!ring.result && ring.x<=s.x){
        const through=Math.abs(s.y-ring.y)<=s.radius;
        ring.result=through?'hit':'miss';
        mark(through?'Through!':'Missed',through);
        if(s.misses===3)s.finished=true;
      }
    }
    if(s.gates[0].x<-5.6){
      s.gates.shift();
      const last=s.gates[0];
      s.gates.push(gate(last.x+6.3,last.y));
    }
  }

  // A pearl is always across the reef from the previous one. Stings cost
  // air and give a brief grace period so one collision can't empty a tank.
  const pearl=side=>({x:side*(2.35+random()*1.36),y:random()*3.8-1.9});
  if(id==='diving'){
    s.air=airSeconds(level);
    s.target={x:0,y:0};
    s.pearl=pearl(1);
    s.jellies=[{x:-1.4,y:-2},{x:1.4,y:2}];
    s.stung=0;
  }
  function dive(dt){
    s.air-=dt;
    const dx=s.target.x-s.x,dy=s.target.y-s.y;
    const speed=Math.min(6,4.6/Math.max(.01,Math.hypot(dx,dy)));
    s.vx+=(speed*dx-s.vx)*(1-Math.exp(-dt*10));
    s.vy+=(speed*dy-s.vy)*(1-Math.exp(-dt*10));
    s.x=clamp(s.x+s.vx*dt,-4.25,4.25);
    s.y=clamp(s.y+s.vy*dt,-2.4,2.4);
    s.jellies.forEach((j,i)=>{
      j.x=(i?1:-1)*(1.41+.32*Math.sin(s.time*1.45+i));
      j.y=2.2*Math.sin(s.time*(1.36+i*.26)+(i?1.5:-1.5));
      if(s.time>=s.stung && Math.hypot(j.x-s.x,j.y-s.y)<.78){
        s.stung=s.time+1.35;
        s.air-=3;
        mark('Sting! −3s',false);
      }
    });
    if(s.air<=0){s.air=0;s.finished=true;return;}
    if(Math.hypot(s.pearl.x-s.x,s.pearl.y-s.y)<.78){
      s.pearl=pearl(-Math.sign(s.pearl.x));
      mark('Pearl!',true);
    }
  }

  // Each note has one attempt. Pressing both sides or hammering one
  // button cannot retry a wrong input on that same beat.
  if(id==='dance'){
    s.window=beatWindow(level);
    s.beats=Array.from({length:12},(_,i)=>({
      at:1.85+i*.8-Math.max(0,i-4)*.09-Math.max(0,i-8)*.08,
      side:i<2?i*2-1:random()<.5?-1:1
    }));
    s.next=0;
  }
  function judge(side){
    const note=s.beats[s.next];
    const diff=s.time-note.at;
    if(side && diff<-.42)return;
    const hit=side===note.side && Math.abs(diff)<=s.window;
    note.result=hit?'hit':'miss';
    s.side=note.side;
    s.next++;
    mark(!side?'Missed':side!==note.side?'Other side':!hit?'Too soon':
      Math.abs(diff)<.075?'Perfect!':'On beat!',hit);
    if(s.next===s.beats.length)s.finished=true;
  }
  function press(x,y){
    if(s.finished)return;
    const first=!s.started;
    s.started=true;
    if(id==='flying')s.holding=true;
    if(id==='diving')s.target={x,y};
    if(id==='dance' && !first)judge(x<0?-1:1);
  }
  function step(seconds){
    if(!s.started || s.finished)return;
    // Short steps make steering and contact independent of display refresh.
    for(let left=seconds;left>0 && !s.finished;left-=1/100){
      const dt=Math.min(.01,left);
      s.time+=dt;
      if(id==='flying')fly(dt);
      if(id==='diving')dive(dt);
      if(id==='dance' && s.time>s.beats[s.next].at+s.window)judge(0);
    }
  }
  return {s,press,step,release(){s.holding=false;}};
}
