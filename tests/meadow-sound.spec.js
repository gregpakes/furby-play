import { test, expect } from './fixtures.js';

async function trackMusic(page) {
  // Entry audio must not depend on the WebGL download or a second tap.
  await page.route('**/meadow.min.js*',route=>route.fulfill({
    contentType:'text/javascript',
    body:'export function start(){return {redraw(){},pause(){},stop(){}}}'
  }));

  await page.addInitScript(()=>{
    window.plays=[];
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      if(this.loop)plays.push(this);
      return play.call(this);
    };
  });
}

test('Preview loops audible music through every bar and changes tune at Lily Pond',async({page})=>{
  await trackMusic(page);
  await page.goto('/#remote');
  const tracks=await page.evaluate(async()=>{
    const {meadowSound}=await import('/meadow-sound.js');
    const create=URL.createObjectURL;
    const waves=new Map();
    URL.createObjectURL=blob=>{
      const url=create(blob);
      waves.set(url,blob);
      return url;
    };
    const rate=22050;
    const decoder=new OfflineAudioContext(1,1,rate);
    const sound=meadowSound(()=>undefined,{state:'preview'});
    async function measure(){
      const player=plays.at(-1);
      const audio=await decoder.decodeAudioData(await waves.get(player.src).arrayBuffer());
      const samples=audio.getChannelData(0);
      const levels=Array.from({length:8},(_,i)=>{
        const bar=samples.subarray(i*samples.length/8,(i+1)*samples.length/8);
        return Math.sqrt(bar.reduce((sum,x)=>sum+x*x,0)/bar.length);
      });
      // The opening lead is C at Apple Orchard and A at Lily Pond.
      function amplitude(hz) {
        let x=0,y=0;
        for(let i=0;i<rate/5;i++){
          const phase=2*Math.PI*i*hz/rate;
          x+=samples[i]*Math.cos(phase);
          y+=samples[i]*Math.sin(phase);
        }
        return Math.hypot(x,y);
      }
      return {duration:audio.duration,levels,first:amplitude(523)>amplitude(440)?523:440};
    }
    sound.start();
    const orchard=await measure();
    sound.location('Lily Pond');
    const pond=await measure();
    sound.silence();
    return {orchard,pond,reused:plays[0]===plays[1],paused:plays[0].paused};
  });
  expect(tracks.reused).toBe(true);
  expect(tracks.paused).toBe(true);
  for(const track of [tracks.orchard,tracks.pond]){
    expect(track.duration).toBeCloseTo(15.36,2);
    for(const level of track.levels)expect(level).toBeGreaterThan(.01);
  }
  expect(tracks.orchard.first).toBe(523);
  expect(tracks.pond.first).toBe(440);
});

test('the World tap starts Preview music, and a muted visit waits for Help to close after unmuting',async({page})=>{
  // A remembered toy without Bluetooth access still shows Preview.
  await page.addInitScript(()=>localStorage.setItem('furby.device','unavailable'));
  await trackMusic(page);
  await page.goto('/#home');
  const enter=page.locator('#home [data-launch=world]');
  const speaker=page.getByRole('button',{name:'World sounds',exact:true});
  const plays=()=>page.evaluate(()=>window.plays.length);
  await enter.tap();
  expect(await plays()).toBeGreaterThan(0);
  await expect(speaker).toHaveAttribute('aria-pressed','true');
  await speaker.tap();
  await expect(speaker).toHaveAttribute('aria-pressed','false');
  await page.locator('#worldHome').tap();
  await page.evaluate(()=>window.plays=[]);
  await enter.tap();
  await expect(speaker).toHaveAttribute('aria-pressed','false');
  await page.locator('#worldMenuButton').tap();
  await page.locator('[data-shortcut=help]').tap();
  const helpSound=page.locator('.meadowHelp [data-meadow=sound]');
  await expect(helpSound).toHaveText('World sounds off');
  await helpSound.tap();
  expect(await plays()).toBe(0);
  await page.locator('[data-meadow=close]').tap();
  await expect(speaker).toHaveAttribute('aria-pressed','true');
  expect(await plays()).toBeGreaterThan(0);
  await speaker.tap();
  await page.evaluate(()=>window.plays=[]);
  await speaker.tap();
  expect(await plays()).toBeGreaterThan(0);
});

test('a blocked media player falls back to one Web Audio loop until Furby connects',async({page})=>{
  await page.goto('/#remote');
  const levels=await page.evaluate(async()=>{
    const {meadowSound}=await import('/meadow-sound.js');
    const rate=22050;
    const ctx=new OfflineAudioContext(1,rate*2,rate);
    const connection={state:'retrying',busy:true};
    HTMLMediaElement.prototype.play=async()=>{throw Error('Blocked');};
    const sound=meadowSound(()=>ctx,connection);
    sound.start();
    const suspended=ctx.suspend(1);
    await Promise.resolve();
    const rendered=ctx.startRendering();
    await suspended;
    connection.state='connected';
    connection.busy=false;
    sound.pause(false);
    await ctx.resume();
    const samples=(await rendered).getChannelData(0);
    sound.silence();
    return [0,1].map(i=>samples.subarray(i*rate+1024,(i+1)*rate).reduce((peak,x)=>Math.max(peak,Math.abs(x)),0));
  });
  expect(levels[0]).toBeGreaterThan(.05);
  expect(levels[1]).toBe(0);
});

test('the World tune plays through the media player even with a frozen Web Audio clock',async({page})=>{
  await trackMusic(page);
  await page.goto('/#home');
  await page.evaluate(()=>{
    window.AudioContext=class extends AudioContext {
      get currentTime(){return 0;}
      get state(){return 'interrupted';}
      resume(){return new Promise(()=>{});}
    };
  });
  await page.locator('#home [data-launch=world]').tap();
  const seconds=()=>page.evaluate(()=>plays.at(-1)?.currentTime||0);
  await expect.poll(seconds,{timeout:10000}).toBeGreaterThan(.3);
  const speaker=page.getByRole('button',{name:'World sounds',exact:true});
  await speaker.tap();
  expect(await page.evaluate(()=>plays.at(-1).paused)).toBe(true);
  const muted=await seconds();
  await speaker.tap();
  await expect.poll(seconds).toBeGreaterThan(muted);
  await page.locator('#worldHome').tap();
  expect(await page.evaluate(()=>plays.at(-1).paused)).toBe(true);
});

test('slow media can take over from Web Audio and a stale rejection cannot unmute World',async({page})=>{
  await page.clock.install();
  await page.goto('/#remote');
  await page.evaluate(async()=>{
    const {meadowSound}=await import('/meadow-sound.js');
    window.Audio=class {
      currentTime=0;
      play(){
        this.paused=false;
        window.player=this;
        return new Promise((resolve,reject)=>window.rejectPlay=reject);
      }
      pause(){this.paused=true;}
    };
    const ctx=new OfflineAudioContext(1,22050,22050);
    window.events=[];
    const create=ctx.createBufferSource.bind(ctx);
    ctx.createBufferSource=()=>{
      const node=create();
      node.start=()=>events.push('started');
      node.stop=()=>events.push('stopped');
      return node;
    };
    window.sound=meadowSound(()=>ctx,{state:'preview'});
    sound.start();
  });
  await page.clock.runFor(3000);
  expect(await page.evaluate(()=>[events,player.paused])).toEqual([['started'],false]);
  await page.evaluate(()=>{
    player.currentTime=.2;
    player.ontimeupdate();
  });
  expect(await page.evaluate(()=>events)).toEqual(['started','stopped']);
  await page.evaluate(()=>{
    sound.location('Lily Pond');
    sound.toggle();
    rejectPlay(Error('Cancelled'));
  });
  await page.clock.runFor(3000);
  expect(await page.evaluate(()=>[events,player.paused])).toEqual([['started','stopped'],true]);
});
