import { waitForCue } from './furby.js';

const hunts={
  orchard:[
    {label:'Branches',gesture:'Wiggle antenna',cue:'up',colour:'Green',direction:'up'},
    {label:'Basket',gesture:'Tickle tummy',cue:'down',colour:'Orange',direction:'down'}
  ],
  grove:[
    {label:'Left cap',gesture:'Wiggle antenna',cue:'goLeft',colour:'Blue',direction:'left'},
    {label:'Right cap',gesture:'Tickle tummy',cue:'goRight',colour:'Pink',direction:'right'}
  ]
};
const flowers=[
  {label:'Whistle',gesture:'Pat head',cue:'whistle',colour:'Green'},
  {label:'Toot',gesture:'Pull tail',cue:'toot',colour:'Pink'}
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
  const trailLabel=canvas.getAttribute('aria-label');
  const {toy}=connection;
  const known=id=>play.secrets.includes(id);
  const pair=()=>known('whistle') && known('toot');
  let place,phase='',spot,move,turn,clue,paused=false,link,voice,until=0;
  let handoff,beforeHide,view,wiggleTimer;
  const connected=()=>connection.state==='connected';
  const physical=()=>connected() && toy.readsTouches;
  function discover(id){
    if(known(id))return;
    play.secrets.push(id);
    save();
  }
  function quiet(){
    voice?.abort();
    voice=null;
  }
  signal.addEventListener('abort',()=>{
    quiet();
    clearTimeout(wiggleTimer);
  },{once:true});
  function wiggleHint(){
    const hint=buttons.querySelector('[data-wiggle]');
    if(hint)hint.textContent=performance.now()<until?'Wait to wiggle':'Wiggle antenna';
  }
  // Keep the screen button usable while the motors can trigger a false guess.
  function guard(){
    until=performance.now()+1300;
    wiggleHint();
    clearTimeout(wiggleTimer);
    wiggleTimer=setTimeout(wiggleHint,1310);
  }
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
    if(gesture && physical()){
      const hint=document.createElement('span');
      hint.textContent=gesture;
      if(gesture==='Wiggle antenna')hint.dataset.wiggle='';
      b.append(hint);
    }
    parent.append(b);
  }
  function render(){
    if(!phase)return;
    const hunt=hunts[place],useToy=physical();
    const previous=panel.contains(document.activeElement) && document.activeElement.dataset.story;
    buttons.replaceChildren();
    extra.replaceChildren();
    panel.dataset.phase=phase;
    panel.dataset.place=place;
    title.textContent=hunt?(phase==='hide'?'Hide Pip':'Where’s Pip?'):phase==='plant'?'Windmill Hill':'Flower duet';
    let text='',help='';
    if(phase==='hide'){
      text='Ask your friend to look away.';
      help='Tap a star to hide Pip. Keep it a secret!';
      button(extra,'cancel','Cancel');
    }else if(phase==='seek'){
      const flower=place==='orchard' && known('toot');
      if(clue){
        const {label,direction}=hunt[spot];
        if(clue==='show'){
          text='Look '+direction+'! Try the '+label.toLowerCase()+'.';
          help='Tap the big star or choose '+label+'.';
        }else{
          text=connected()?'Listen for Furby’s clue!':'Look '+direction+'!';
          help=connected()?'Match the antenna colour or tap Show clue.':'Tap a star to guess, or tap Show spot for help.';
          button(extra,'show',connected()?'Show clue':'Show spot');
        }
      }else if(move!=null){
        text='An apple in Pip’s glasses!';
        help='Try the other spot or ask for a clue.';
      }else{
        text=handoff?(useToy?'Pip’s hidden! Pass Furby to your friend.':'Pip’s hidden! Your friend’s turn.'):'Where’s Pip hiding?';
        help=useToy?'Pat Furby’s head for a clue, then guess.':
          connected()?'Tap Clue to hear Furby, then pick a spot.':'Tap Clue, then tap a star to guess.';
        if(flower && !handoff)help=useToy?'Pat for a clue or pull the tail to make Pip laugh.':'Tap Clue or the pink flower, then pick a star.';
      }
      button(extra,'hide','Hide Pip');
      if(flower)button(extra,'flower','Toot flower');
      button(buttons,'ask',clue?'Clue again':'Clue','Pat head');
    }else if(phase==='found'){
      text=place==='orchard'?'You found Pip in the orchard!':'You found Pip on the mushroom!';
      help=place==='orchard'?'Now you can play in Mushroom Grove.':'Play again or go back to the orchard.';
      button(buttons,'again','Play again','Pat head');
      button(buttons,'swap',place==='orchard'?'Mushroom Grove':'Apple Orchard','Wiggle antenna');
      button(extra,'hide','Hide Pip');
    }else if(phase==='plant'){
      if(pair()){
        text=move==null?'Both flowers are ready!':'You grew both flowers!';
        help=useToy?'Squeeze Furby’s side to start the duet.':'Tap Play duet to copy three sounds.';
        if(known('duet'))button(extra,'encore','Encore');
      }else if(known('whistle') || known('toot')){
        const near=known('whistle');
        text='1 of 2 flowers · '+(near?'Windmill Hill':'Apple Orchard');
        help=near?(useToy?'Gently pull the tail for a toot.':'Tap Toot to grow the other flower.'):
          (useToy?'Pat Furby’s head for a whistle.':'Tap Whistle to grow the other flower.');
      }else{
        text='Grow two flowers to play a duet!';
        help=useToy?'Pat Furby’s head, then gently pull the tail.':'Tap Whistle, then Toot. Each grows a flower.';
      }
      if(move===1)button(extra,'orchard','Find Pip');
    }else if(phase==='duet'){
      const prompt=connected()?'Copy Furby’s sound':'Your turn! '+flowers[spot].label;
      text=prompt+' · '+(turn+1)+' of 3';
      help=move!=null?'Oops! Try the other flower.':useToy?'Pat the head or pull the tail. Squeeze to repeat.':
        connected()?'Listen to Furby, then tap the matching sound.':'Tap the matching sound or the bigger flower.';
      button(extra,'echo','Hear again');
      button(extra,'wind','Back to seeds');
    }else if(phase==='finale'){
      text=move==='encore'?'Encore! The flowers are dancing!':'You matched all three sounds!';
      help=useToy?'Pat to play again or wiggle for an encore.':'Play again or tap Encore for another dance.';
      button(buttons,'duet','Play again','Pat head');
      button(buttons,'encore','Encore','Wiggle antenna');
      button(extra,'wind','Back to seeds');
    }
    if(phase!=='found' && phase!=='finale'){
      (hunt || flowers).forEach(({label,gesture},i)=>button(buttons,String(i),label,phase==='hide'?null:gesture));
      if(phase==='plant' && pair())button(buttons,'duet','Play duet','Squeeze side');
    }
    wiggleHint();
    status.textContent=text;
    tip.textContent=help;
    canvas.setAttribute('aria-label',title.textContent);
    if(previous) (panel.querySelector('[data-story="'+previous+'"]') || canvas).focus({preventScroll:true});
  }
  function draw(effect,side){
    view={place,effect,side};
    scene().story(view);
    render();
  }
  function start(id,hiddenSpot){
    if(!phase && (paused || !scene()?.free))return;
    place=id;
    link=connection.state;
    root.classList.add('playingStory');
    panel.hidden=false;
    // Never carry keyboard focus from the hider's choice into the next turn.
    canvas.focus({preventScroll:true});
    quiet();
    clue=false;
    move=null;
    handoff=hiddenSpot!==undefined;
    spot=hiddenSpot ?? choose();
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
    canvas.setAttribute('aria-label',trailLabel);
    canvas.focus({preventScroll:true});
    syncChat();
  }
  function echo(){
    const {cue,colour}=flowers[spot];
    move=null;
    draw('echo',spot);
    react(cue,colour,spot?'tail':'whistle');
  }
  function act(id){
    if(!phase || paused)return;
    if(id==='leave')return close();
    if(id==='again')return start(place);
    if(id==='swap')return start(place==='orchard'?'grove':'orchard');
    if(id==='wind' || id==='orchard')return start(id);
    if(id==='hide'){
      quiet();
      beforeHide={phase,view};
      phase='hide';
      return draw('ready');
    }
    if(id==='cancel'){
      phase=beforeHide.phase;
      return draw(beforeHide.view.effect,beforeHide.view.side);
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
      move='encore';
      draw('finale');
      return react('beatbox','Aqua','prize','danceMove');
    }
    if(id==='ask' || id==='flower' || id==='show'){
      if(phase!=='seek')return;
      const {cue,colour}=hunts[place][spot];
      clue=id==='ask'?'listen':'show';
      if(id==='flower')react('toot','Pink','tail','giggle');
      if(id==='ask')react(cue,colour,'pick');
      return draw(clue==='show'?'hint':'listen',spot);
    }
    const side=Number(id);
    if((side!==0 && side!==1) || phase==='found' || phase==='finale')return;
    if(phase==='hide'){
      start(place,side);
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
      const {cue,colour}=flowers[side];
      const fresh=!known(cue);
      discover(cue);
      draw('plant',side);
      react(cue,colour,side?'tail':'whistle',fresh?(pair()?'askSqueeze':'giggle'):null);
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
