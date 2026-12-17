import { wave } from './sound.js';

// Stops can move along the trail when a new landmark is added.
const tunes={
  'Windmill Hill':[392,494,587,784],
  'Movie Theatre':[440,523,659,523],
  'Library':[523,392,494,587,523],
  'Apple Orchard':[523,659,784,659,587],
  'Mushroom Grove':[587,784,988,880],
  'Lily Pond':[440,523,659,784,659],
  'Toilet':[494,587,740,587],
  'Food Cannon':[523,659,784,1046],
  'Egg Machine':[587,740,880,1175],
  'Cleaning Station':[523,698,880,698],
  'Rainbow Ridge':[659,784,988,1175,784]
};

// Four beats per bar. Each stop supplies the pitches for the melody.
const bars=[
  [0,1,2,3],[-1,null,2,1],[0,2,1,3],[2,null,1,null],
  [0,1,2,3],[-1,3,2,1],[2,1,0,1],[0,null,null,null]
];

const rate=22050,beat=.48;

// Make the whole loop locally, like a piano replay. Cache each voice within
// the score so a new stop only needs a handful of distinct notes.
function render(melody) {
  const mix=new Float32Array(Math.round(bars.length*4*beat*rate));
  const voices=new Map();
  function note(at,hz,bass) {
    const key=hz+(bass?' bass':' lead');
    if(!voices.has(key)) {
      const duration=bass?1.65:1.1;
      const voice=new Float32Array(Math.round(duration*rate));
      for(let j=0;j<voice.length;j++){
        const t=j/rate,phase=2*Math.PI*hz*t;
        const body=(bass ? .061 : .105)*Math.sin(phase)*Math.exp(-6*t/duration);
        const overtone=bass?0:.034*Math.sin(2.01*phase)*Math.exp(-19*t);
        voice[j]=Math.min(1,t/.024,(duration-t)/.02)*(body+overtone);
      }
      voices.set(key,voice);
    }
    const voice=voices.get(key);
    const start=Math.round(at*rate);
    for(let j=0;j<voice.length;j++)mix[start+j]+=voice[j];
  }
  bars.forEach((bar,b)=>bar.forEach((index,i)=>{
    const at=(b*4+i)*beat;
    if(i%2===0)note(at,melody[i]/2,true);
    if(index!==null)note(at,melody.at(index),false);
  }));
  return mix;
}

// Reuse the element unlocked by the World tap when changing stops or
// returning from a dialog. Its clock is independent of Web Audio on iPad.
export function meadowMusic() {
  let player,url,melody,mix,check,backup,attempt;
  function stopBackup() {
    clearTimeout(check);
    backup?.stop();
    backup=undefined;
  }
  function pause() {
    attempt=undefined;
    if(player) {
      player.ontimeupdate=null;
      player.pause();
    }
    stopBackup();
  }
  function stop() {
    pause();
    if(url)URL.revokeObjectURL(url);
    url=melody=mix=undefined;
  }
  function play(place,ctx) {
    const next=tunes[place]??tunes['Apple Orchard'];
    if(next!==melody) {
      stop();
      melody=next;
      mix=render(melody);
    } else if(attempt && !player?.paused)return;

    // Safari may keep play() pending during WebGL startup. Let the same
    // score play on Web Audio until the media clock actually advances.
    function fallback() {
      if(attempt!==fallback || backup || !ctx)return;
      try {
        const buffer=ctx.createBuffer(1,mix.length,rate);
        buffer.copyToChannel(mix,0);
        backup=ctx.createBufferSource();
        backup.buffer=buffer;
        backup.loop=true;
        backup.connect(ctx.destination);
        backup.start();
      } catch {backup=undefined;}
    }
    attempt=fallback;
    try {
      player??=new Audio();
      if(!url) {
        url=URL.createObjectURL(new Blob([wave(mix,rate)],{type:'audio/wav'}));
        player.src=url;
        player.loop=true;
      }
      const at=player.currentTime;
      player.ontimeupdate=()=>{
        if(player.currentTime===at)return;
        player.ontimeupdate=null;
        stopBackup();
      };
      clearTimeout(check);
      check=setTimeout(()=>{if(player.currentTime===at)fallback();},2000);
      player.play().catch(fallback);
    } catch {fallback();}
  }
  return {play,pause,stop};
}
