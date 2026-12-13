import test from 'node:test';
import assert from 'node:assert/strict';
import { followMovie } from '../public/cinema.js';
import { movies, programmes } from '../public/movie-library.js';
import { packs } from '../public/pack-index.js';
import { readFileSync } from 'node:fs';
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

test('35 media files have distinct artwork, integrity hashes and matching pack labels',()=>{
  const posters = readFileSync(new URL('../public/posters.svg',import.meta.url),'utf8');
  assert.equal(programmes.size,11);
  assert.equal(movies.length,35);
  assert.equal(new Set(movies.map(m=>m.hash)).size,35);
  for (const movie of movies) {
    assert.ok(posters.includes(`<symbol id="${movie.file}"`));
    assert.equal(movie.file,movie.title.toLowerCase().replace(/[^a-z]/g,''));
    assert.equal(Buffer.from(movie.hash,'base64').length,32);
  }
});

test('every pack uses its own reaction numbers, timings and single closing cue',t=>{
  const frame = mockFrames(t);
  for (const [id,films] of programmes) {
    const clips = packs.get(id).clips;
    assert.equal(films.length,5);
    for (const [index,movie] of films.entries()) {
      const [title,sub,first,last] = clips[index];
      const track = movie.tracks.get(id);
      assert.equal(movie.title,title);
      assert.equal(track.index,index);
      const sent = [];
      const video = {currentTime:0};
      const stop = followMovie(video,track.cues,part=>{
        sent.push(reactionFor(id,track.index,part));
      });
      video.onplaying();
      for (const time of track.cues) {
        if (!time) continue;
        assert.ok(time>video.currentTime && time<movie.seconds);
        video.currentTime = time;
        frame.step();
      }
      video.onended();
      video.onended();
      assert.deepEqual(sent,Array.from({length:last-first+1},(_,i)=>[19,0,75,0,sub,first+i]),id+' '+title);
      assert.ok(frame.idle());
      stop();
    }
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

test('media time updates cover delayed animation frames without duplicate reactions',t=>{
  const frame = mockFrames(t);
  const video = {currentTime:0};
  const sent = [];
  const stop = followMovie(video,[1,2,3],part=>sent.push(part));
  video.onplaying();
  video.currentTime=1.05;
  video.ontimeupdate();
  video.currentTime=1.7;
  frame.step();
  video.currentTime=2.1;
  frame.step();
  video.ontimeupdate();
  assert.deepEqual(sent,[0,1]);
  video.onwaiting();
  assert.equal(video.ontimeupdate,null);
  video.onplaying();
  stop();
  assert.equal(video.ontimeupdate,null);
  assert.ok(frame.idle());
});
