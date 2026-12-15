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

// Short synthesised voices and foley, all on the app's existing audio clock.
// Disconnecting the meadow bus also silences notes scheduled ahead of time.
export function meadowSound(enableSound,connection) {
  let ctx,bus,noise,timer,place='Apple Orchard',phrase=0,enabled=true,paused=false;
  let nextNote=0,nextBar=0;
  const key='furby.meadow.sound';
  try {enabled=localStorage.getItem(key)!=='off';} catch { /* Session only. */ }
  function silence() {
    clearTimeout(timer);
    timer=undefined;
    bus?.disconnect?.();
    bus=null;
    nextNote=0;
  }
  function preview() {
    // A declined Bluetooth prompt still leaves the player in Preview.
    return !connection.busy && connection.state!=='connected';
  }
  function start() {
    if(preview() || ctx)startMusic();
  }
  function startMusic() {
    if(!enabled || paused || document.hidden)return;
    const audio=enableSound();
    // Rebuild on pairing as well as on a new clock so queued music stops.
    const playing=timer!==undefined;
    if(!audio || (bus && ctx===audio && playing===preview()))return;
    silence();
    ctx=audio;
    try {
      bus=ctx.createGain();
      bus.gain.value=.48;
      bus.connect(ctx.destination);
      noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.62),ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      if(preview()){
        nextBar=ctx.currentTime+.12;
        background();
      }
    } catch {silence();}
  }
  function note(at,duration,from,to,volume,wave='sine') {
    const env=ctx.createGain(),t=ctx.currentTime+.008+at;
    let source,pitch;
    if(wave==='noise') {
      source=ctx.createBufferSource();
      source.buffer=noise;
      const filter=ctx.createBiquadFilter();
      filter.type='bandpass';
      filter.Q.value=1.35;
      source.connect(filter).connect(env);
      pitch=filter.frequency;
    } else {
      source=ctx.createOscillator();
      source.type=wave;
      source.connect(env);
      pitch=source.frequency;
    }
    pitch.setValueAtTime(from,t);
    pitch.exponentialRampToValueAtTime(to,t+duration*.8);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(volume,t+Math.min(.024,duration*.13));
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    env.connect(bus);
    source.start(t);
    source.stop(t+duration);
  }
  function bells(notes,gap=.11,level=.1) {
    notes.forEach((f,i)=>{
      note(gap*i,.53,f,f,level);
      note(gap*i,.19,2.01*f,2*f,level*.34);
    });
  }
  function background() {
    if(!bus || document.hidden || !preview())return;
    // Schedule on the audio clock, ahead of the next render. A suspended
    // clock holds the first bar until Safari resumes, without queuing more.
    const now=ctx.currentTime;
    if(nextBar<=now+.6) {
      const beat=.48,at=Math.max(0,nextBar-now);
      const melody=tunes[place]??tunes['Apple Orchard'];
      const bar=bars[phrase%bars.length];
      for(const [i,index] of bar.entries()) {
        const time=at+i*beat;
        if(i%2===0) {
          const bass=melody[i]/2;
          note(time,1.65,bass,bass,.059);
        }
        if(index===null)continue;
        const f=melody.at(index);
        note(time,1.1,f,f,.096);
        note(time,.32,2.01*f,2*f,.032);
      }
      // Keep the water and birdsong between phrases, over the music.
      if(phrase%4===3) {
        if(place==='Lily Pond') {
          note(at+.6,.62,660,1300,.065,'noise');
          for(let i=0;i<5;i++)note(at+.6+.12*i,.14,310+Math.random()*300,1290,.043);
        } else {
          for(const i of [0,1,3])note(at+.6+.16*i,.19,1330+Math.random()*220,2410,.025);
        }
      }
      phrase++;
      nextBar=now+at+4*beat;
    }
    timer=setTimeout(background,(nextBar-now-.55)*1000);
  }
  function cue(kind,index=0) {
    // Unlock the instrument on the actual press, even when the arch is
    // visible from a neighbouring stop or a star hold has yet to fire.
    if(kind==='rainbow')return startMusic();
    if (!bus || document.hidden)return;
    // The toy sings one pitch at a time. Keep the instrument and its backing
    // beat playable on screen while it sings or dances along.
    if(kind==='stripe' || kind==='beat') {
      const f=[523.25,587.33,659.25,784,880,1046.5][index];
      const delay=kind==='beat'?0:Math.max(0,nextNote-ctx.currentTime);
      if(kind==='stripe')nextNote=ctx.currentTime+Math.min(.24,delay+.042);
      note(delay,.64,f,f,.16);
      note(delay,.21,2.01*f,2*f,.058);
      if(kind==='beat') {
        note(0,.24,f/4,f/4,.12,'triangle');
        note(0,.14,168,63,.24);
        note(.2,.08,5100,3200,.08,'noise');
      }
      return;
    }
    if(!preview())return;
    const pitch=[1,1.24,.84,1.12,.94,1.36][index]??1;
    function voice(t,f,g,length=.23) {
      note(t,length,f*pitch,g*pitch,.17,'triangle');
      note(t,length*.84,2*f*pitch,2*g*pitch,.052);
    }
    switch(kind) {
      case 'danceBeat': {
        const f=[392,494,587,784,659,587,494,440,523,659,784,988][index%12];
        note(0,.15,178,54,.21);
        note(0,.32,f,f,.12,'triangle');
        note(.08,.16,2*f,2*f,.052);
        break;
      }
      case 'open': bells([494,587,740],.086);break;
      case 'hairdryer':
        for(let i=0;i<6;i++)note(.21*i,.57,580+165*i,3200,.165,'noise');
        voice(.23,294,735,.61);voice(.82,730,315,.49);
        note(1.36,.32,240,977,.19,'triangle');
        for(const [i,f] of [784,988,1319].entries())note(1.51+i*.09,.37,f,f,.081);
        break;
      case 'cold':
        for(let i=0;i<5;i++)voice(.087*i,516,338,.11);
        break;
      case 'steam':
        note(0,.55,810,4750,.35,'noise');voice(.09,394,925);voice(.29,911,486);break;
      case 'comfy':
        note(0,.53,3600,1630,.21,'noise');voice(.1,441,668);voice(.31,665,832);break;
      case 'gargle':
        for(let i=0;i<11;i++)note(.085*i,.13,215+(i%3)*65,539,.18,'triangle');
        break;
      case 'bubbles':
        for(let i=0;i<7;i++)note(.079*i,.14,145+i*32,492+i*94,.141);
        break;
      case 'prize': voice(0,482,843);bells([784,988,1175]);break;
      case 'flush':
        for(let i=0;i<4;i++)note(i*.21,.59,2010-i*340,350,.29,'noise');
        for(let i=0;i<9;i++)note(.12*i,.176,550-i*43,138,.097);
        break;
      case 'dislike': voice(0,568,309);voice(.21,401,164,.35);break;
      case 'pick': note(0,.16,370,1140,.18);break;
      case 'hungry': voice(0,335,710);voice(.14,534,798,.28);break;
      case 'apple':
        for(const t of [0,.144,.285]) {
          note(t,.13,2850,470,.34,'noise');
          note(t,.109,224,87,.18);
        }
        voice(.41,410,560);voice(.56,490,294,.33);
        break;
      case 'ratchet':
        note(0,.059,940,155,.18);note(0,.043,3800,870,.27,'noise');break;
      case 'wipe': note(0,.21,510,3190,.29,'noise');break;
      case 'wiped': bells([784,1046],.088);break;
      case 'iceCream': bells([2093,1661,1397,1175],.09);voice(.26,595,294);break;
      case 'better': voice(0,348,583);voice(.136,591,922);bells([784,1175],.195);break;
      case 'melon': voice(0,378,174,.38);voice(.31,253,294);break;
      case 'chilli':
        note(0,.49,250,2360,.41,'noise');
        voice(.07,316,889,.32);voice(.39,943,555,.19);break;
      case 'soup':
        note(0,.61,420,2310,.52,'noise');note(.24,.36,916,1419,.11);break;
      case 'beans': voice(0,256,231);voice(.21,262,179,.38);break;
      case 'juice':
      case 'fizz':
        for(let i=0;i<8;i++)note(i*.055,.098,364+i*47,955+i*107,.15);
        note(.11,.43,660,3250,.16,'noise');break;
      case 'tail':
      case 'burp':
        for(let i=0;i<12;i++){
          const f=kind==='burp'?194-8*i:123+Math.sin(i*.86)*32;
          note(.043*i,.11,f,f*.54,.145,'sawtooth');
        }
        voice(.63,443,658);break;
      case 'spray':
      case 'spit':
        note(0,.43,4100,797,.44,'noise');
        for(let i=0;i<7;i++)note(.051*i,.138,684-i*36,124,.144);
        voice(.384,603,451);break;
      case 'pop':
        note(0,.26,320,58,.48);note(0,.36,450,2340,.29,'noise');
        note(.065,.51,380,1390,.11);
        break;
      case 'lift': voice(0,257,670,.32);break;
      case 'throw': note(0,.43,460,2450,.24,'noise');voice(.07,814,310,.47);break;
      case 'land': note(0,.13,169,62,.16);break;
      case 'tickle':
        for(let i=0;i<5;i++)voice(i*.126,540+i*58,890-i*19,.115);
        break;
      case 'nap': voice(0,460,285,.52);voice(.54,285,196,.68);break;
      case 'hug': voice(0,480,640);voice(.16,580,380,.4);bells([784,988],.16,.058);break;
      case 'bounce':
        note(0,.4,128,850,.26,'triangle');
        for(const t of [.16,.29,.42])voice(t,624,411,.13);
        break;
      case 'splash':
        note(0,.56,2600,350,.32,'noise');
        for(let i=0;i<7;i++)note(.05*i,.16,260+i*72,930+i*40,.094);
        break;
      case 'slide':
        note(0,.62,360,1140,.13);
        note(.64,1.22,1330,405,.1);
        for(const t of [1.39,1.57,1.73,1.94])voice(t,710,429,.14);
        break;
      case 'shine': bells([659,784,988,1175,1319]);break;
      case 'spin': for(let i=0;i<4;i++)note(i*.163,.24,540,1630,.18,'noise');break;
      case 'call': bells([587,784,784],.125);break;
      case 'place': note(0,.18,338,514,.068);break;
    }
  }
  return {cue,start,silence,
    get enabled(){return enabled;},
    toggle(){
      enabled=!enabled;
      try {localStorage.setItem(key,enabled?'on':'off');} catch { /* Session only. */ }
      if(!enabled)silence();
      // Help pauses the scene. Unlock on the toggle itself so closing Help
      // can start the tune even if this visit began muted.
      else if(paused && preview())ctx=enableSound();
      else start();
    },
    location(title){if(title!==place)cue('place');place=title;},
    pause(value){paused=value;if(value)silence();else if(ctx)start();}
  };
}
