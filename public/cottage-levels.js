// Each new member earns a longer project. Zero is a hatch that hasn't
// been seen in World yet. Missing deadlines include fully built old saves.
const minutes=[1,3,5];
export const buildTime=level=>minutes[level-1]*60000;
export const maxBuildTime=minutes.reduce((total,n)=>total+n*60000,0);

// Reserve consecutive finish times, even when several eggs hatched
// together. Once the work starts there's no need to return between levels.
export function startBuilds(residents,now) {
  let until=now,level=0;
  for(const pet of residents){
    if(pet.buildUntil===0)continue;
    level++;
    if(pet.buildUntil>until)until=pet.buildUntil;
  }
  for(const pet of residents){
    if(pet.buildUntil!==0)continue;
    until+=buildTime(++level);
    pet.buildUntil=until;
  }
}

export function cottageLevel(residents,now=Date.now()) {
  let level=0,builder;
  for(const pet of residents){
    if(pet.buildUntil===0 || pet.buildUntil>now)builder??=pet;
    else level++;
  }
  if(!builder)return {level,progress:0};
  const duration=buildTime(level+1);
  const remaining=builder.buildUntil?Math.min(duration,builder.buildUntil-now):duration;
  const elapsed=duration-remaining;
  return {level,builder,progress:elapsed/duration,elapsed,remaining};
}
