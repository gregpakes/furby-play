import { clues, features, hint, hops, mysteries, newHunt } from './pip-hunt.js';
import { drawSpots } from './pip-board.js';
import { storyVoice } from './story-voice.js';

const flowers=[
  {label:'Whistle',gesture:'Pat head',cue:'whistle',colour:'Green'},
  {label:'Toot',gesture:'Pull tail',cue:'toot',colour:'Pink'}
];
const choose=()=>Math.random()<.5?0:1;

// During a round, toy touches are guesses and musical responses. They
// should never feed, move or care for the selected Furbling.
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
  let place,phase='',spot,move,turn,paused=false,link,until=0;
  let hunt,beforeHide,wiggleTimer;
  const voice=storyVoice(connection,sound,guard);
  const {quiet,react}=voice;
  const connected=()=>connection.state==='connected';
  const physical=()=>connected() && toy.readsTouches;
  function discover(...ids){
    const fresh=ids.filter(id=>id && !known(id));
    if(!fresh.length)return;
    play.secrets.push(...fresh);
    save();
  }
  signal.addEventListener('abort',()=>{
    quiet();
    clearTimeout(wiggleTimer);
  },{once:true});
  function wiggleHint(){
    const waiting=performance.now()<until;
    const hint=buttons.querySelector('[data-wiggle]');
    if(hint)hint.textContent=waiting?'Wait to wiggle':'Wiggle antenna';
    if(phase==='seek' && physical() && ready() && !hunt.counting && !hunt.flower && hunt.cursor===null){
      if(hunt.hill)tip.textContent=(waiting?'Wait to wiggle. ':'Tap or wiggle to choose. ')+
        (hunt.guesses.length?'Follow the paths. No diagonal hops.':'Count one flash per hop along the paths.');
      else if(!hunt.guesses.length)status.textContent=waiting?'Tap a door or wait to wiggle.':'Tap a door or wiggle to choose.';
    }
  }
  // Keep the screen button usable while the motors can trigger a false guess.
  function guard(){
    until=performance.now()+1300;
    wiggleHint();
    clearTimeout(wiggleTimer);
    wiggleTimer=setTimeout(wiggleHint,1310);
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
    return b;
  }
  const field=panel.querySelector('.pipField'),modes=panel.querySelector('.pipModes');
  const game=panel.querySelector('.pipGame');
  const lights=panel.querySelector('.pipLights');
  const canPlay=i=>!i || known(mysteries[i-1].id);
  const nextMystery=()=>mysteries[(mysteries.findIndex(m=>m.id===place)+1)%mysteries.length];
  const ready=()=>hunt.hill || hunt.asked.length===3;
  const finished=()=>phase==='found' || phase==='lost';
  const flowerReady=()=>place==='orchard' && known('toot');
  function renderHunt(){
    const {hill,asked,guesses,limit,goal,flip,cursor}=hunt;
    const recent=guesses.at(-1);
    const thing=hill?'mushroom':'door';
    const useToy=physical();
    modes.replaceChildren();
    mysteries.forEach(({id,name,badge},i)=>{
      const lock=!canPlay(i);
      const b=button(modes,id,(lock?'🔒 ':known(badge)?'★ ':'')+name);
      b.disabled=lock || phase==='hide';
      b.setAttribute('aria-pressed',id===place);
      if(lock)b.setAttribute('aria-label',name+' · Find Pip in '+mysteries[i-1].name+' to unlock');
    });
    drawSpots(field,phase==='hide'?{...hunt,guesses:[],cursor:null}:hunt,finished());
    if(phase==='hide'){
      button(buttons,'cancel','Cancel');
      return ['Ask your friend to look away.','Choose a '+thing+' for Pip. Keep it a secret!'];
    }
    button(extra,'hide','Hide Pip');
    if(finished()){
      const win=phase==='found',first=win && guesses.length===1;
      const next=nextMystery();
      button(buttons,'again','Play again','Pat head');
      if(win)button(buttons,'next',next.name,'Wiggle antenna');
      if(!win)return ['Pip got away!','Look at '+thing+' '+(goal+1)+'. Try a new hiding place!'];
      button(buttons,'dance','Dance!','Tickle tummy');
      return [first?'★ First try! Detective star!':'You found Pip!',
        hunt.unlocked?'You unlocked '+next.name+'!':useToy?'Tickle Furby’s tummy for a victory dance!':'Tap Dance! to celebrate with Pip.'];
    }
    if(flowerReady())button(extra,'flower','Toot flower');
    if(hill){
      if(guesses.length)button(buttons,'repeat','Count again','Pat head');
    }else{
      clues.forEach(({label,gesture},i)=>{
        const shown=asked.includes(i);
        const caption=shown?hint(hunt,i).text+(flip===i?' Pffft!':''):voice.pending.has(i)?'Listen…':label+'?';
        const b=button(buttons,'clue'+i,caption,gesture);
        if(shown){
          b.classList.add('answered');
          if(i===1)b.dataset.light=hint(hunt,i).colour;
          if(flip===i)b.classList.add('backwards');
        }
      });
    }
    if(cursor!==null && useToy)return ['Spot '+(cursor+1)+' · Press the tongue to guess','Wiggle again to move, or tap a '+thing+'.'];
    if(hunt.flower)return ['Pip heard that toot!','A giggle from the pink flower. Keep hunting!'];
    if(hunt.handoff && !hunt.early && !asked.length && !guesses.length && !voice.pending.size)
      return [useToy?'Pass Furby to your friend!':'Your friend’s turn!',hill?'Choose a mushroom. You get four tries.':'Get three clues, then choose a door.'];
    if(hill){
      if(!guesses.length)return ['Find Pip in four tries!','Pick a mushroom. Count one flash per hop along the paths.'];
      const distance=hops(recent,goal),left=limit-guesses.length;
      if(hunt.counting)return ['Count Furby’s flashes!',left+(left===1?' try':' tries')+' left · One flash per hop.'];
      return [(distance===1?'1 hop':distance+' hops')+' from '+(recent+1)+' · '+left+(left===1?' try':' tries')+' left',
        'Follow the paths. No diagonal hops.'];
    }
    if(!ready()){
      const text=flip>=0?'One clue is backwards!':asked.length?asked.length+' of 3 clues':'Eight doors, three clues';
      const help=flip>=0?'Get three clues. A toot means the opposite!':
        useToy?'Pat, squeeze and tickle. You get two guesses!':
          'Tap Floor, Colour and Picture. You get two guesses!';
      return [text,hunt.early?'Get all three clues before you guess.':help];
    }
    if(guesses.length){
      const wrong=features(hunt,recent);
      const mismatch=features(hunt,goal).findIndex((v,i)=>v!==wrong[i]);
      return ['Hee hee! One guess left.',mismatch===flip?'Reverse the clue with the toot.':
        'Check the '+clues[mismatch].label.toLowerCase()+' clue again.'];
    }
    return ['Which door hides Pip?',
      flip>=0?'Reverse only the clue with the toot!':'Crunch means apple. Whistle means music.'];
  }
  function render(){
    if(!phase)return;
    const useToy=physical();
    const previous=panel.contains(document.activeElement) && document.activeElement.dataset.story;
    buttons.replaceChildren();
    extra.replaceChildren();
    panel.dataset.phase=phase;
    panel.dataset.place=place;
    game.hidden=!hunt;
    title.textContent=hunt?'Where’s Pip?':phase==='plant'?'Windmill Hill':'Flower duet';
    let text='',help='';
    if(hunt){
      [text,help]=renderHunt();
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
    if(!hunt && phase!=='finale'){
      flowers.forEach(({label,gesture},i)=>button(buttons,String(i),label,gesture));
      if(phase==='plant' && pair())button(buttons,'duet','Play duet','Squeeze side');
    }
    status.textContent=text;
    tip.textContent=help;
    wiggleHint();
    canvas.setAttribute('aria-label',title.textContent);
    if(previous) (panel.querySelector('[data-story="'+previous+'"]') || canvas).focus({preventScroll:true});
  }
  function draw(effect,side){
    scene().story({place:hunt && !hunt.hill?'orchard':place,effect,side});
    render();
  }
  function start(id){
    if(!phase && (paused || !scene()?.free))return;
    place=id;
    link=connection.state;
    root.classList.add('playingStory');
    panel.hidden=false;
    // Never carry keyboard focus from the hider's choice into the next turn.
    canvas.focus({preventScroll:true});
    quiet();
    hunt=id==='wind'?null:newHunt(id,hunt?.id===id?hunt.goal:undefined);
    move=null;
    phase=hunt?'seek':'plant';
    lights.replaceChildren();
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
  function countHops(){
    const {guesses,goal}=hunt;
    const distance=hops(guesses.at(-1),goal);
    lights.replaceChildren();
    voice.echo(distance,n=>{
      lights.append(document.createElement('i'));
      if(n===distance && hunt.counting){
        hunt.counting=false;
        render();
      }
    });
  }
  function guess(i){
    if(i<0 || i>=hunt.count || finished())return;
    if(phase==='hide'){
      // Keep the shuffled doors in place, but leave no trace of the hider's selection.
      const {order}=hunt;
      hunt=newHunt(place);
      Object.assign(hunt,{order,goal:i,handoff:true});
      lights.replaceChildren();
      phase='seek';
      canvas.focus({preventScroll:true});
      draw('ready');
      return react('secret','Purple','pick');
    }
    if(!ready()){
      hunt.early=true;
      return render();
    }
    if(hunt.guesses.includes(i))return;
    hunt.guesses.push(i);
    hunt.cursor=null;
    hunt.flower=false;
    if(i===hunt.goal){
      phase='found';
      const first=hunt.guesses.length===1;
      hunt.unlocked=place!=='sneaky' && !known(place);
      const {badge}=mysteries.find(m=>m.id===place);
      discover(place,first?badge:null);
      draw('found');
      return react('found','Yellow','prize',first?'danceMove':'cheer');
    }
    if(hunt.guesses.length===hunt.limit){
      phase='lost';
      draw('lost');
      return react('giggle','Purple','dislike','secret');
    }
    hunt.counting=hunt.hill && connected();
    draw('miss');
    if(hunt.hill)return countHops();
    react('giggle','Purple','bounce');
  }
  function huntAction(id){
    if(id==='cancel'){
      phase=beforeHide;
      return render();
    }
    if(id.startsWith('spot'))return guess(Number(id.slice(4)));
    if(phase==='hide')return;
    const mode=mysteries.findIndex(m=>m.id===id);
    if(mode>=0){
      if(canPlay(mode) && id!==place)start(id);
      return;
    }
    if(id==='hide'){
      quiet();
      hunt.counting=false;
      beforeHide=phase;
      phase='hide';
      return render();
    }
    if(id==='again')return start(place);
    if(id==='next' && phase==='found')return start(nextMystery().id);
    if(id==='dance' && phase==='found'){
      draw('dance');
      return react('rainbowEyes','Aqua','prize','danceMove');
    }
    if(finished())return;
    if(id==='repeat' && hunt.hill && hunt.guesses.length)return countHops();
    if(id==='flower' && flowerReady()){
      hunt.flower=true;
      hunt.cursor=null;
      react('toot','Pink','tail','giggle');
      return render();
    }
    if(!hunt.hill && id.startsWith('clue')){
      const i=Number(id.slice(4));
      hunt.flower=hunt.early=false;
      hunt.cursor=null;
      const invite=hunt.asked.includes(i)?null:()=>clues.find((_,j)=>!hunt.asked.includes(j))?.prompt;
      voice.clue(i,hint(hunt,i),hunt.flip===i,()=>{
        if(!hunt.asked.includes(i))hunt.asked.push(i);
        render();
      },invite);
      if(connected())render();
    }
  }
  function huntTouch(parts,wiggle){
    if(finished()){
      if(parts.includes('head'))act('again');
      else if(parts.includes('tummy'))act('dance');
      else if(wiggle && phase==='found')act('next');
      return;
    }
    // A motor wobble must never spend a guess. Point first, then confirm
    // with a separate tongue press. Only visit spots that are still in play.
    if(parts.includes('mouth') && hunt.cursor!==null)return guess(hunt.cursor);
    if(parts.includes('tail') && flowerReady())return act('flower');
    const i=clues.findIndex(c=>parts.includes(c.part));
    if(!hunt.hill && i>=0)return act('clue'+i);
    if(hunt.hill && parts.includes('head'))return act('repeat');
    if(wiggle && ready()){
      do hunt.cursor=((hunt.cursor??-1)+1)%hunt.count;
      while(hunt.guesses.includes(hunt.cursor));
      render();
    }
  }
  function act(id){
    if(!phase || paused)return;
    if(id==='leave')return close();
    if(hunt)return huntAction(id);
    if(id==='wind' || id==='orchard')return start(id);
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
    const side=Number(id);
    if((side!==0 && side!==1) || phase==='finale')return;
    move=side;
    if(phase==='plant'){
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
      if(hunt)return huntTouch(parts,wiggle);
      if(phase==='finale'){
        if(has('head'))act('duet');
        else if(wiggle)act('encore');
      }else if(has('tail'))act('1');
      else if(has('head'))act('0');
      else if(has('side') && pair())act(phase==='duet'?'echo':'duet');
    },
    pause(value){
      paused=value;
      if(!phase)return;
      if(paused || link!==connection.state){
        quiet();
        if(hunt){
          hunt.counting=false;
          hunt.cursor=null;
        }
      }
      link=connection.state;
      render();
    }
  };
}
