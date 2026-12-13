import test from 'node:test';
import assert from 'node:assert/strict';
import { movies, followMovie } from '../public/cinema.js';
import { reactionFor } from '../public/packs.js';

function mockFrames(t) {
  let frame;
  t.after(()=>{
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  globalThis.requestAnimationFrame = f=>{ frame=f; return 1; };
  globalThis.cancelAnimationFrame = ()=>{ frame=null; };

  return { step:()=>frame(), idle:()=>!frame };
}

test('each movie maps to its TU011010 reactions and a single closing cue', t=>{
  const frame = mockFrames(t);
  for (const movie of movies) {
    const sent = [];
    const video = {currentTime:0};
    const stop = followMovie(video,movie.cues,part=>{
      sent.push(reactionFor('TU011010',movie.index,part));
    });
    video.onplaying();
    for (const time of movie.cues) {
      if (!time) continue;
      video.currentTime = time;
      frame.step();
    }
    video.onended();
    video.onended();
    const parts = [0,3].includes(movie.index) ? [2,3,4,5,6] : [3,4,5];
    assert.deepEqual(sent,parts.map(part=>[19,0,75,0,movie.index,part]),movie.title);
    assert.ok(frame.idle());
    stop();
  }
});

test('buffering and leaving drop pending cues, replay starts again at zero',t=>{
  mockFrames(t);
  const video = {currentTime:0};
  const sent = [];
  const stop = followMovie(video,[0,2,4],(part,signal)=>{ sent.push({part,signal}); });
  video.onplaying();
  video.onwaiting();
  assert.equal(sent[0].signal.aborted,true);
  video.currentTime=4.05;
  video.onplaying();
  video.onended();
  video.currentTime=0;
  video.onplaying();
  assert.deepEqual(sent.map(c=>c.part),[0,2,3,0]);
  stop();
  assert.ok(sent.every(c=>c.signal.aborted));
  assert.equal(video.onended,null);
});
