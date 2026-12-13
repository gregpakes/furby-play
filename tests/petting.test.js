import test from 'node:test';
import assert from 'node:assert/strict';
import { pokeBreaks, trackTouch } from '../public/petting.js';

const point=(clientX,clientY=0)=>({clientX,clientY});

test('a hold only becomes a cuddle on release, with room for a shaky finger',()=>{
  const release=(x,ms)=>trackTouch(point(0),100).finish(point(x),100+ms);
  assert.equal(release(0,0),'tap');
  assert.equal(release(9,649),'tap');
  assert.equal(release(9,650),'cuddle');
  assert.equal(release(10,650),undefined);
  assert.equal(release(16,650),'stroke');
});

test('speed distinguishes a stroke from a tickle, and a scroll is neither',()=>{
  const touch=()=>trackTouch(point(50),0);
  assert.equal(touch().finish(point(94),201),'stroke');
  assert.equal(touch().finish(point(94),200),'tickle');
  assert.equal(touch().finish(point(6),200),'tickle');
  const back=touch();
  back.move(point(120));
  assert.equal(back.finish(point(50),150),'tickle');
  const scroll=touch();
  scroll.move(point(60,80));
  assert.equal(scroll.finish(point(50),800),undefined);
});

test('rapid taps offer a brief break for this friend only',()=>{
  const rest=pokeBreaks(), pip={}, mochi={};
  for (const ms of [0,100,200]) assert.equal(rest(pip,'tap',ms),false);
  assert.equal(rest(pip,'tap',300),true);
  assert.equal(rest(mochi,'tap',400),false);
  assert.equal(rest(pip,'tap',2099),true);
  assert.equal(rest(pip,'tap',2100),false);
  assert.equal(rest(pip,'stroke',2150),false);
});
