import { waitForCue } from './furby.js';

// Most replies replace whatever is waiting. A detective can ask for all three
// clues quickly, so queue those as complete phrases, including a trailing toot.
export function storyVoice(connection,sound,guard){
  const {toy}=connection;
  let voice,queue,invitation;
  const pending=new Set();
  function quiet(){
    clearTimeout(invitation);
    voice?.abort();
    voice=null;
    queue=null;
    pending.clear();
  }
  function begin(){
    quiet();
    voice=new AbortController();
    return voice.signal;
  }
  async function say(signal,name,colour,onSend){
    await waitForCue(toy.vocalDelay,signal);
    if(signal.aborted)return;
    if(colour)toy.colour(colour,signal);
    await toy.storyCue(name,signal,()=>{
      guard();
      onSend?.();
    });
  }
  async function react(name,colour,preview,encore){
    const signal=begin();
    if(connection.state!=='connected')return sound.cue(preview);
    await say(signal,name,colour);
    if(encore && !signal.aborted)await say(signal,encore,'Yellow');
  }
  function clue(index,{cue,colour,preview},flip,show,nextPrompt){
    if(pending.has(index))return;
    clearTimeout(invitation);
    if(connection.state!=='connected'){
      const signal=begin();
      sound.cue(preview);
      show();
      if(flip)waitForCue(680,signal).then(()=>{if(!signal.aborted)sound.cue('tail');});
      return;
    }
    if(!queue)begin();
    const {signal}=voice;
    pending.add(index);
    queue=(queue || Promise.resolve()).then(async()=>{
      if(signal.aborted)return;
      await say(signal,cue,colour,flip?null:show);
      // Keep the colour clue lit through the joke.
      if(flip && !signal.aborted)await say(signal,'toot',null,show);
      if(signal.aborted)return;
      pending.delete(index);
      // Invite one missing touch when the child pauses. Never make them
      // wait for an invitation between two quick touches.
      if(!pending.size && toy.readsTouches && nextPrompt){
        const prompt=nextPrompt();
        if(prompt)invitation=setTimeout(()=>say(signal,prompt),1800);
      }
    });
  }
  async function echo(distance,flash){
    const signal=begin();
    const connected=connection.state==='connected';
    if(connected){
      await toy.lightOff(signal);
      // A giggle means Pip is very close. Keep the voice off the light clock.
      say(signal,distance===1?'giggle':'secret');
      await waitForCue(220,signal);
    }
    for(let n=1;n<=distance && !signal.aborted;n++){
      if(connected)await toy.colour('Yellow',signal);
      else sound.cue('pick');
      if(signal.aborted)return;
      flash(n);
      await waitForCue(320,signal);
      if(connected && !signal.aborted)await toy.lightOff(signal);
      await waitForCue(250,signal);
    }
  }
  return {quiet,react,clue,echo,pending};
}
