// The first two ids also unlock the existing Orchard and Grove discoveries.
export const mysteries=[
  {id:'orchard',name:'Treehouse',badge:'treeStar'},
  {id:'grove',name:'Echo Hill',badge:'echoStar'},
  {id:'sneaky',name:'Sneaky toot',badge:'tootStar'}
];
export const clues=[
  {label:'Floor',gesture:'Pat head',part:'head',prompt:'patPlease',options:[
    {text:'↑ Up!',cue:'up',colour:'Yellow',preview:'pick'},
    {text:'↓ Down!',cue:'down',colour:'Yellow',preview:'dislike'}
  ]},
  {label:'Colour',gesture:'Squeeze side',part:'side',prompt:'askSqueeze',options:[
    {text:'Blue',cue:'look',colour:'Blue',preview:'open'},
    {text:'Pink',cue:'look',colour:'Pink',preview:'open'}
  ]},
  {label:'Picture',gesture:'Tickle tummy',part:'tummy',prompt:'askBelly',options:[
    {text:'Crunch!',cue:'crunch',colour:'Green',preview:'apple'},
    {text:'Whistle!',cue:'whistle',colour:'Green',preview:'whistle'}
  ]}
];

const pick=n=>Math.floor(Math.random()*n);
function floor(){
  // Shuffle all four colour/picture combinations independently on each floor.
  const row=[0,1,2,3];
  for(let i=3;i>0;i--){
    const j=pick(i+1);
    [row[i],row[j]]=[row[j],row[i]];
  }
  return row;
}

export function newHunt(id,last){
  const hill=id==='grove',count=hill?9:8;
  const order=[...floor(),...floor()];
  let goal=pick(count);
  if(goal===last)goal=(last+1+pick(count-1))%count;
  return {id,hill,count,order,goal,flip:id==='sneaky'?pick(3):-1,
    guesses:[],limit:hill?4:2,asked:[],cursor:null};
}

export function features(hunt,i){
  const pair=hunt.order[i];
  return [i>=4,pair>=2,pair%2===1];
}

export function hint(hunt,index){
  const bit=features(hunt,hunt.goal)[index];
  return clues[index].options[Number(bit!==(hunt.flip===index))];
}

export function hops(a,b){
  return Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3));
}
