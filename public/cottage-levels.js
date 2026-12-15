// Zero means the player hasn't started the upgrade yet. Missing deadlines
// include fully built old saves.
export const needsRoom=pet=>pet?.buildUntil===0;
const minutes=[1,3,5];
export const buildTime=level=>minutes[level-1]*60000;
export const maxBuildTime=minutes.reduce((total,n)=>total+n*60000,0);

// Show the same queue we'll commit on confirmation. A sibling can join
// an existing project without restarting its timer.
export function planBuilds(residents) {
  const waiting=residents.filter(needsRoom);
  const level=residents.length-waiting.length;
  return waiting.map((pet,i)=>({pet,duration:buildTime(level+i+1)}));
}

export function startBuilds(residents,now) {
  let until=Math.max(now,...residents.map(p=>p.buildUntil ?? 0));
  for(const {pet,duration} of planBuilds(residents)){
    until+=duration;
    pet.buildUntil=until;
  }
}

export function cottageLevel(residents,now=Date.now()) {
  let level=0,builder;
  for(const pet of residents){
    if(needsRoom(pet))continue;
    if(pet.buildUntil>now)builder??=pet;
    else level++;
  }
  if(!builder)return {level,progress:0};
  const duration=buildTime(level+1);
  const remaining=Math.min(duration,builder.buildUntil-now);
  const elapsed=duration-remaining;
  return {level,builder,progress:elapsed/duration,elapsed,remaining};
}
