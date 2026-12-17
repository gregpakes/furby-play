import test from 'node:test';
import assert from 'node:assert/strict';
import { followMovie, moviePack } from '../public/cinema.js';
import { movies, newMovies, videoOnly, programmes } from '../public/movie-library.js';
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

test('all 66 media files have artwork, distinct integrity hashes and matching pack labels',()=>{
  const posters = readFileSync(new URL('../public/posters.svg',import.meta.url),'utf8');
  assert.equal(programmes.size,15);
  assert.equal(movies.length,66);
  assert.equal(new Set(movies.map(m=>m.hash)).size,66);
  assert.deepEqual(new Set(movies.map(m=>m.title)),new Set([...packs.values()].flatMap(p=>p.clips.map(c=>c[0]))));
  assert.equal(newMovies.length,31);
  assert.equal(videoOnly.length,23);
  assert.ok(videoOnly.every(m=>newMovies.includes(m) && !m.tracks.size));
  for (const movie of movies) {
    assert.ok(posters.includes(`<symbol id="${movie.file}"`));
    assert.equal(movie.file,movie.title.toLowerCase().replace(/[^a-z]/g,''));
    assert.equal(Buffer.from(movie.hash,'base64').length,32);
  }
});

test('recovered clips use only the pack-specific schedules supported by the archive',()=>{
  assert.deepEqual(Object.fromEntries(newMovies.filter(m=>m.tracks.size).map(m=>[m.file,[...m.tracks.keys()]])),{
    boyweightlifter:['TU011090','TU011100'],cattakesbath:['TU002560'],jump:['TU013390'],
    mlpvalentine:['TU013390'],myhouse:['TU002560'],nunchucks:['TU002560'],
    pommelmushroom:['TU011100'],wedonttalkanymore:['TU011090']
  });
  const track=(file,id)=>movies.find(m=>m.file===file).tracks.get(id);
  assert.deepEqual(track('myhouse','TU002560'),{index:2,cues:[0,11.35]});
  assert.deepEqual(track('jump','TU013390'),{index:2,cues:[1.39,19.9]});
  assert.equal(track('partyrock','TU011090'),undefined);
  assert.equal(track('starving','TU011100'),undefined);
});

test('shared clips use the active pack, then stored copies, then a download that fits',()=>{
  const cake = movies.find(m=>m.file==='cakebytheocean');
  const first = {id:'TU011010',kind:'activate'};
  const second = {id:'TU010950',kind:'activate'};
  const third = {id:'TU011920',kind:'upload'};
  const library = [first,second,third];
  assert.equal(moviePack(cake,{library,id:first.id},second.id),first);
  assert.equal(moviePack(cake,{library},second.id),second);
  assert.equal(moviePack(cake,{library},third.id),first);
  first.kind = second.kind = 'upload';
  assert.equal(moviePack(cake,{library},third.id),third);
  third.kind = null;
  assert.equal(moviePack(cake,{library},third.id),first);
  assert.equal(moviePack(cake,{message:'Unclear'},first.id),undefined);
  assert.equal(moviePack(videoOnly[0],{library}),undefined);
});

test('every pack uses its own reaction numbers, timings and single closing cue',t=>{
  const frame = mockFrames(t);
  for (const [id,films] of programmes) {
    const clips = packs.get(id).clips;
    for (const movie of films) {
      const index = clips.findIndex(([title])=>title===movie.title);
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
