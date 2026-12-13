import { friendshipLevel, signatureMove } from './progress.js';
import { rank, specialty, places, sources } from './village.js';

const play = {
  catch:{name:'Ball star',icon:'🏐',action:'Play catch',effect:'Throws a sparkling ball.'},
  hug:{name:'Cuddle bug',icon:'🤗',action:'Tap Group hug',effect:'Invites everyone for a hug.'},
  dance:{name:'Music lover',icon:'🎵',action:'Tap Dance',effect:'Starts dances with the whole village.'}
};

// These counters never fall. Deriving discoveries from them also credits
// older worlds, regardless of the order friends joined or what they’re called.
export function friendTraits(p,solo=false) {
  const move=signatureMove(p.kind);
  const game=play[move];
  const action=solo && move==='hug'?'Tap Hug under the map':game.action;
  const left=3-p.moves[move];
  const item=specialty(p);
  return [
    {id:move,...game,earned:left<=0,
      hint:action+(left===1?' once more':left===2?' twice more':' 3 times')},
    {id:'caring',name:'Caring',icon:'💝',earned:friendshipLevel(p)>=2,
      hint:'Reach level 2 with snacks and hugs',effect:'Visits a poorly friend to cheer them up.'},
    {id:'explorer',name:'Explorer',icon:'🧭',earned:rank(p)>=2,
      hint:p.trips>=2?'Collect 1 more trip gift':'Collect '+(3-p.trips)+' trip gifts',
      effect:'Explores the '+places[sources[item]].name+' for '+item+'.'}
  ];
}

// Take a baseline when a world opens. A group hug can teach several friends
// at once, and collecting gifts can teach a helper who isn't selected.
export function watchTraits(state) {
  const known=new WeakMap();
  function changes() {
    const found=[];
    for (const p of state.pets) {
      const traits=friendTraits(p).filter(t=>t.earned);
      const previous=known.get(p);
      for (const trait of traits) {
        if (!previous?.has(trait.id)) found.push({pet:p,trait});
      }
      known.set(p,new Set(traits.map(t=>t.id)));
    }
    return found;
  }
  changes();
  return changes;
}
