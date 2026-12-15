import { test, expect } from './fixtures.js';

test('Preview plays music across several bars, including at Lily Pond, without another tap',async({page})=>{
  await page.clock.install();
  await page.goto('/#remote');
  await page.evaluate(async()=>{
    const {meadowSound}=await import('/meadow-sound.js');
    // Schedule against the test clock, then render the actual Web Audio mix.
    const rate=22050;
    const output=new OfflineAudioContext(1,rate*10,rate);
    const start=performance.now();
    const audio={
      get currentTime(){return (performance.now()-start)/1000;},
      state:'running',sampleRate:rate,destination:output.destination,
      createGain:()=>output.createGain(),
      createOscillator:()=>output.createOscillator(),
      createBuffer:(...args)=>output.createBuffer(...args),
      createBufferSource:()=>output.createBufferSource(),
      createBiquadFilter:()=>output.createBiquadFilter()
    };
    const sound=meadowSound(()=>audio,{state:'preview'});
    sound.start();
    setTimeout(()=>sound.location('Lily Pond'),4000);
    window.levels=async()=>{
      const samples=(await output.startRendering()).getChannelData(0);
      return Array.from({length:10},(_,i)=>{
        const second=samples.subarray(i*rate,(i+1)*rate);
        return Math.sqrt(second.reduce((sum,x)=>sum+x*x,0)/rate);
      });
    };
  });
  await page.clock.runFor(10000);
  const levels=await page.evaluate(()=>levels());
  for(const level of levels)expect(level).toBeGreaterThan(.004);
});

test('the World tap starts Preview music, and a muted visit waits for Help to close after unmuting',async({page})=>{
  // Entry audio must not depend on the WebGL download or a second tap.
  await page.route('**/meadow.min.js*',route=>route.fulfill({
    contentType:'text/javascript',
    body:'export function start(){return {redraw(){},pause(){},stop(){}}}'
  }));
  // A remembered toy without Bluetooth access still shows Preview.
  await page.addInitScript(()=>localStorage.setItem('furby.device','unavailable'));
  await page.goto('/#home');
  await page.evaluate(()=>{
    window.notes=0;
    const create=AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator=function(){
      window.notes++;
      return create.call(this);
    };
  });
  const enter=page.locator('#home [data-launch=world]');
  const speaker=page.getByRole('button',{name:'World sounds',exact:true});
  const notes=()=>page.evaluate(()=>window.notes);
  await enter.tap();
  expect(await notes()).toBeGreaterThan(0);
  await expect(speaker).toHaveAttribute('aria-pressed','true');
  await speaker.tap();
  await expect(speaker).toHaveAttribute('aria-pressed','false');
  await page.locator('#worldHome').tap();
  await page.evaluate(()=>window.notes=0);
  await enter.tap();
  await expect(speaker).toHaveAttribute('aria-pressed','false');
  await page.locator('#worldMenuButton').tap();
  await page.locator('[data-shortcut=help]').tap();
  const helpSound=page.locator('.meadowHelp [data-meadow=sound]');
  await expect(helpSound).toHaveText('World sounds off');
  await helpSound.tap();
  expect(await notes()).toBe(0);
  await page.locator('[data-meadow=close]').tap();
  await expect(speaker).toHaveAttribute('aria-pressed','true');
  expect(await notes()).toBeGreaterThan(0);
  await speaker.tap();
  await page.evaluate(()=>window.notes=0);
  await speaker.tap();
  expect(await notes()).toBeGreaterThan(0);
});

test('a suspended audio clock queues one bar and pairing cuts it off',async({page})=>{
  await page.clock.install();
  await page.goto('/#remote');
  await page.evaluate(async()=>{
    const {meadowSound}=await import('/meadow-sound.js');
    const ctx=new OfflineAudioContext(1,22050,22050);
    const connection={state:'preview'};
    const create=ctx.createOscillator.bind(ctx);
    let notes=0,disconnects=0;
    ctx.createOscillator=()=>{notes++;return create();};
    const disconnect=AudioNode.prototype.disconnect;
    AudioNode.prototype.disconnect=function(...args){
      disconnects++;
      return disconnect.apply(this,args);
    };
    const sound=meadowSound(()=>ctx,connection);
    sound.start();
    window.counts=()=>({notes,disconnects});
    window.connectToy=()=>{
      connection.state='connected';
      sound.pause(false);
    };
  });
  const counts=()=>page.evaluate(()=>window.counts());
  const initial=await counts();
  expect(initial.notes).toBeGreaterThan(0);
  await page.clock.runFor(8000);
  expect(await counts()).toEqual(initial);
  await page.evaluate(()=>window.connectToy());
  await page.clock.runFor(8000);
  expect(await counts()).toEqual({notes:initial.notes,disconnects:1});
});
