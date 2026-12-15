// A nap reserves a place in the playing group. "Send home" is a separate,
// permanent choice, so waking never evicts another player.
export const napLength=45000;
export const hatchWait='All six are sleeping. Your egg is ready to hatch when one wakes up.';
export const inBed=p=>!!p.sleep && p.sleep.x===undefined;
export const tired=p=>p.energy<=25 && !p.sleep;

export function fallAsleep(p,spot,now=Date.now()) {
  p.sleep={until:now+napLength, ...(spot ? {x:spot.x,d:spot.d} : {})};
}

export function wake(p) {
  if(!p.sleep)return;
  p.energy=100;
  delete p.sleep;
}

export function restoreSleep(p,saved,now) {
  if(p.away || !Number.isSafeInteger(saved?.until) || saved.until<=0)return;
  const {until,x,d}=saved;
  if(until>now+napLength)return;
  if(x===undefined && d===undefined)p.sleep={until};
  else if(Number.isFinite(x) && Number.isFinite(d))p.sleep={until,x,d};
}

// Only count visible trail play with the selected resident. Ignore time in
// activities, in the background and offline. Batch writes by whole points.
export function energyClock() {
  const seconds=new WeakMap();
  return p=>{
    if(!p || p.sleep || !p.energy)return false;
    const elapsed=(seconds.get(p) || 0)+1;
    seconds.set(p,elapsed%60);
    if(elapsed<60)return false;
    p.energy=Math.max(0,p.energy-1);
    return true;
  };
}
