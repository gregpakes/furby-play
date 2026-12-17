import { waitForCue } from './furby.js';

const hunts={
  orchard:[['Branches','Wiggle antenna','up','Green'],['Basket','Tickle tummy','down','Orange']],
  grove:[['Left cap','Wiggle antenna','goLeft','Blue'],['Right cap','Tickle tummy','goRight','Pink']]
};
const flowers=[
  ['Whistle','Pat head','whistle','Green'],
  ['Toot','Pull tail','toot','Pink']
];
const choose=()=>Math.random()<.5?0:1;

// A round owns the toy until World is pressed. It uses no meal, trip or care
// inputs, even when the player found a secret with a visiting Furbling.
export function meadowSecrets(root,play,connection,sound,save,scene,syncChat,signal){
  const sign=root.querySelector('.storySign');
  const panel=root.querySelector('.storyGame');
  const title=panel.querySelector('h2'),status=panel.querySelector('p');
  const tip=panel.querySelector('small'),buttons=panel.querySelector('.storyChoices');
  const extra=panel.querySelector('.storyExtra');
  const canvas=root.querySelector('canvas');
  const {toy}=connection;
  const known=id=>play.secrets.includes(id);
  const pair=()=>known('whistle') && known('toot');
  let place,phase='',spot,move,turn,clue,paused=false,link,voice,until=0;
  const connected=()=>connection.state==='connected';
  function discover(id){
    if(known(id))return;
    play.secrets.push(id);
    save();
  }
  function quiet(){
    voice?.abort();
    voice=null;
  }
  signal.addEventListener('abort',quiet,{once:true});
  // Replace obsolete replies, but leave the toy time to finish a sound
  // already in progress. An old hint must never follow a successful guess.
  async function react(name,colour,preview,encore){
    quiet();
    if(!connected()){
      sound.cue(preview);
      return;
    }
    voice=new AbortController();
    const {signal}=voice;
    toy.colour(colour,signal);
    await waitForCue(toy.vocalDelay,signal);
    if(signal.aborted)return;
    // Guard only fresh antenna reports caused by motor movement. Anchor
    // the guard to the actual write, not to an earlier tap in the queue.
    const guard=()=>{until=performance.now()+1300;};
    await toy.storyCue(name,signal,guard);
    if(!signal.aborted && encore){
      toy.colour('Yellow',signal);
      await toy.storyCue(encore,signal,guard);
    }
  }
  function button(parent,id,label,gesture){
    const b=document.createElement('button');
    b.type='button';
    b.dataset.story=id;
    b.textContent=label;
    if(gesture){
      const hint=document.createElement('span');
      hint.textContent=gesture;
      b.append(hint);
    }
    parent.append(b);
  }
  function render(){
    if(!phase)return;
    const hunt=hunts[place];
    const previous=panel.contains(document.activeElement) && document.activeElement.dataset.story;
    buttons.replaceChildren();
    extra.replaceChildren();
    panel.dataset.phase=phase;
    panel.dataset.place=place;
    title.textContent=hunt?(phase==='hide'?'Hide Pip':'Where’s Pip?'):phase==='duet'?'Flower duet':'Windmill Hill';
    const show=clue && (!connected() || clue==='show');
    const hint=hunt?.[spot];
    let text='',help='';
    if(phase==='hide'){
      text='Choose a spot while your friend looks away.';
      help='Then pass Furby to your friend.';
      button(extra,'again','Cancel');
    }else if(phase==='seek'){
      text=move!=null?'An apple in Pip’s glasses! Try again.':'Pip is hiding. Ask Furby for a clue!';
      help='Pat the head to hear a clue.';
      if(clue){
        text=show?'Look '+['up','down','left','right'][spot+(place==='grove'?2:0)]+'! Try the '+hint[0].toLowerCase()+'.':'Listen to Furby and watch the antenna!';
        help=show?'Tap a spot or use Furby to guess.':'Pat to repeat, or tap Show clue.';
        if(!show)button(extra,'show','Show clue');
      }
      button(extra,'hide','Hide Pip');
      if(place==='orchard' && known('toot')){
        button(extra,'flower','Toot flower');
        if(!clue)help='Pat for a clue or pull the tail to make Pip laugh.';
      }
      button(buttons,'ask',clue?'Again':'Clue','Pat head');
    }else if(phase==='found'){
      text=place==='orchard'?'Found Pip! Next stop, Mushroom Grove.':'Found Pip on the mushroom!';
      help='Pat for another go or wiggle to switch places.';
      button(buttons,'again','Play again','Pat head');
      button(buttons,'swap',place==='orchard'?'Mushroom Grove':'Apple Orchard','Wiggle antenna');
      button(extra,'hide','Hide Pip');
    }else if(phase==='plant'){
      text=move==null?'How far can you blow the seed?':move?'A toot all the way to Apple Orchard!':'A whistle flower on Windmill Hill!';
      help=pair()?'Squeeze a side to play a duet.':known('whistle')?'Try a tail pull for a bigger gust.':known('toot')?'Try a pat for a softer breeze.':'Grow both flowers to unlock a duet.';
      if(pair()){
        button(extra,'duet','Play duet');
        if(known('duet') && move!==1)button(extra,'encore','Encore');
      }
      if(move===1)button(extra,'orchard','Find Pip');
    }else if(phase==='duet'){
      text='Copy Furby! '+(turn+1)+' of 3'+(connected()?'':' · '+flowers[spot][0]);
      help=move==null?(connected()?'Listen to Furby. Squeeze to repeat.':'Take turns with the flowers.'):'Oops! Try the other flower.';
      button(extra,'echo','Hear again');
      button(extra,'wind','Sails');
    }else if(phase==='finale'){
      text='A perfect duet! The flowers are dancing!';
      help='Pat to play again or wiggle for an encore.';
      button(buttons,'duet','Play again','Pat head');
      button(buttons,'encore','Encore','Wiggle antenna');
      button(extra,'wind','Sails');
    }
    if(!['found','finale'].includes(phase)){
      (hunt || flowers).forEach(([name,gesture],i)=>button(buttons,String(i),name,phase==='hide'?null:gesture));
    }
    status.textContent=text;
    tip.textContent=connected() && !toy.readsTouches?'Use the buttons. Furby can still play along.':help;
    if(previous) (panel.querySelector('[data-story="'+previous+'"]') || canvas).focus({preventScroll:true});
  }
  function draw(effect,side){
    scene().story({place,effect,side});
    render();
  }
  function start(id){
    if(!phase && (paused || !scene()?.free))return;
    place=id;
    link=connection.state;
    root.classList.add('playingStory');
    panel.hidden=false;
    canvas.focus({preventScroll:true});
    quiet();
    clue=false;
    move=null;
    spot=choose();
    phase=hunts[id]?'seek':'plant';
    if(id==='wind')sound.cue('spin');
    syncChat();
    draw('ready');
  }
  function close(){
    quiet();
    phase='';
    panel.hidden=true;
    root.classList.remove('playingStory');
    scene().story(null);
    canvas.focus({preventScroll:true});
    syncChat();
  }
  function echo(){
    const [,,name,colour]=flowers[spot];
    move=null;
    draw('echo',spot);
    react(name,colour,spot?'tail':'whistle');
  }
  function act(id){
    if(!phase || paused)return;
    if(id==='leave')return close();
    if(id==='again')return start(place);
    if(id==='swap')return start(place==='orchard'?'grove':'orchard');
    if(id==='wind' || id==='orchard')return start(id);
    if(id==='hide'){
      quiet();
      phase='hide';
      return draw('ready');
    }
    if(id==='duet'){
      phase='duet';
      spot=choose();
      turn=0;
      return echo();
    }
    if(id==='echo')return echo();
    if(id==='encore'){
      phase='finale';
      draw('finale');
      return react('beatbox','Aqua','prize','danceMove');
    }
    if(id==='ask' || id==='flower' || id==='show'){
      const [,,name,colour]=hunts[place][spot];
      clue=id==='ask'?'listen':'show';
      if(id==='flower')react('toot','Pink','tail','giggle');
      if(id==='ask')react(name,colour,'pick');
      return draw(clue==='show' || !connected()?'hint':'listen',spot);
    }
    const side=Number(id);
    if((side!==0 && side!==1) || phase==='found' || phase==='finale')return;
    if(phase==='hide'){
      start(place);
      spot=side;
      react('secret','Purple','pick');
      return;
    }
    move=side;
    if(phase==='seek'){
      clue=false;
      if(side!==spot){
        draw('miss',side);
        return react('giggle','Purple','bounce');
      }
      phase='found';
      const firstGrove=place==='grove' && !known('grove');
      discover(place);
      draw('found',side);
      react('found','Yellow','prize',firstGrove?'cheer':null);
    }else if(phase==='plant'){
      const [,,name,colour]=flowers[side];
      const fresh=!known(name);
      discover(name);
      draw('plant',side);
      react(name,colour,side?'tail':'whistle',fresh?(pair()?'askSqueeze':'giggle'):null);
    }else if(phase==='duet'){
      if(side!==spot){
        draw('miss',side);
        return react('giggle','Purple','bounce');
      }
      if(++turn===3){
        phase='finale';
        discover('duet');
        draw('finale');
        return react('rainbowEyes','Yellow','prize','danceMove');
      }
      spot=turn===1?1-spot:choose();
      echo();
    }
  }
  panel.addEventListener('click',event=>{
    const b=event.target.closest('button[data-story]');
    if(b)act(b.dataset.story);
  },{signal});
  sign.addEventListener('click',()=>start(sign.dataset.place),{signal});
  return {
    start,act,close,
    flower(side){
      if(!scene()?.free)return;
      start(side?'orchard':'wind');
      act(side?'flower':'0');
    },
    get active(){return !!phase;},
    sign(title,blocked){
      const id={'Apple Orchard':'orchard','Mushroom Grove':'grove','Windmill Hill':'wind'}[title];
      sign.hidden=blocked || !id || (id==='grove' && !known('orchard'));
      sign.dataset.place=id || '';
      sign.querySelector('span').textContent=id==='wind'?'Blow a seed':'Where’s Pip?';
    },
    touch(parts){
      if(paused || phase==='hide')return;
      const has=part=>parts.includes(part);
      const wiggle=has('antenna') && performance.now()>=until;
      if(phase==='seek'){
        if(has('tail') && place==='orchard' && known('toot'))act('flower');
        else if(has('head'))act('ask');
        else if(has('tummy'))act('1');
        else if(wiggle)act('0');
      }else if(phase==='found' || phase==='finale'){
        if(has('head'))act(phase==='found'?'again':'duet');
        else if(wiggle)act(phase==='found'?'swap':'encore');
      }else if(has('tail'))act('1');
      else if(has('head'))act('0');
      else if(has('side') && pair())act(phase==='duet'?'echo':'duet');
    },
    pause(value){
      paused=value;
      if(!phase)return;
      if(paused || link!==connection.state)quiet();
      link=connection.state;
      render();
    }
  };
}
