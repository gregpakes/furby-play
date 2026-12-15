// A new resident earns one build. Zero means their cottage hasn't come
// into view yet. Once work begins the deadline survives leaving World.
export const buildTime=8000;

export function cottageLevel(residents,now=Date.now()) {
  let level=0,builder;
  for(const pet of residents){
    if(pet.buildUntil===0 || pet.buildUntil>now)builder??=pet;
    else level++;
  }
  const progress=builder?.buildUntil ? Math.max(0,1-(builder.buildUntil-now)/buildTime) : 0;
  return {level,builder,progress};
}
