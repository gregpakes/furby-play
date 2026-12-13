// Each group has three built-in Personality Dreams (input 74). Popstar is
// group 4 and Cat is group 5, regardless of the order in the picker.
function style(id,name,icon,colour,group,greeting,head,tummy,first,second) {
  return {id,name,icon,colour,group,greeting,head,tummy,secrets:[first,second]};
}
export const styles = [
  {id:'default',name:'Default',icon:'🐾',colour:'Pink',greeting:['Hey, hey!'],secrets:[]},
  style('dj','DJ','🎧','Aqua',0,['DJ time!',0],['Beatbox!',[18,0,1,5]],['Ba-dum!',[18,0,1,7]],
    ['Sleepy beats',1,'head','tummy'],['In the house',2,'tummy','tummy']),
  style('princess','Princess','👑','Pink',1,['Rainbows!',0],['Lovely!',[1,3,0,3]],['Besties!',[1,3,0,5]],
    ['Banana cake',1,'head','tummy'],['Royal snooze',2,'head','head']),
  style('ninja','Ninja','🥷','Blue',2,['Hi-yah!',0],['Smooth!',[39,4,6,2]],['Your turn!',[18,0,1,8]],
    ['Sneak attack',1,'head','tummy'],['Night ninja',2,'tummy','head']),
  style('pirate','Pirate','🏴‍☠️','Orange',3,['Ahoy!',2],['Treasure!',[39,0,4,1]],['Rare find!',[39,0,4,2]],
    ['Parrot pal',0,'head','tummy'],['Eye patch',1,'tummy','tummy']),
  style('cat','Cat','🐱','Green',5,['Meow!',0],['Mew mew!',[1,3,0,12]],['Purrr!',[1,3,0,8]],
    ['Kitten joke',1,'head','tummy'],['Sleepy purr',2,'head','head']),
  style('popstar','Popstar','🎤','Purple',4,['Showtime!',2],['My moves!',[17,0,0,4]],['My jam!',[17,0,1,3]],
    ['Wake-up hit',0,'head','tummy'],['Applause',1,'tummy','head'])
];
export const findStyle = id=>styles.find(s=>s.id===id) || styles[0];

export function restoreStyle(data) {
  const found = Array.isArray(data?.found) ? data.found : [];
  const keys = styles.flatMap(s=>s.secrets.map((_,i)=>s.id+'-'+i));
  return {id:findStyle(data?.id).id, found:keys.filter(key=>found.includes(key))};
}

export function hint(style,found) {
  const secret = style.secrets.find((_,i)=>!found.includes(style.id+'-'+i));
  if (!secret) return 'Both surprises found!';
  return secret[2]===secret[3] ? 'Tap the '+secret[2]+' twice' : 'Tap '+secret[2]+', then '+secret[3];
}

export function styleLabel(saved) {
  const active = findStyle(saved.id);
  return active===styles[0] ? '🎭 Personality' : active.icon+' '+active.name+' · '+hint(active,saved.found);
}

export function matchSecret(style,previous,part,now) {
  if (!previous || now-previous.time>6500 || previous.id!==style.id) return -1;
  return style.secrets.findIndex(([, ,a,b])=>previous.part===a && part===b);
}
