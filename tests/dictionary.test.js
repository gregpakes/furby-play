import test from 'node:test';
import assert from 'node:assert/strict';
import { lookup } from '../public/dictionary.js';

test('dictionary searches both languages and keeps name and word meanings separate',()=>{
  assert.equal(lookup(' NOO lah ')[0].english,'Friend');
  assert.equal(lookup('I LOVE YOU')[0].term,'Kah may-may oo-nye');
  assert.equal(lookup('ah tah','Words')[0].english,'Food');
  assert.equal(lookup('AHTAH','Names')[0].english,'Big Eats');
  assert.equal(lookup('Not a real word').length,0);
});

test('name recordings skip Tay-Tah without shifting the remaining names',()=>{
  const names=lookup('','Names');
  assert.equal(names.length,130);
  assert.equal(new Set(names.map(n=>n.term)).size,130);
  assert.equal(lookup('Tay-Tah','Names')[0].recording,null);
  assert.equal(lookup('Tay-Toh','Names')[0].recording,108);
  assert.equal(lookup('Way-Toh','Names')[0].recording,128);
  assert.deepEqual(names.map(n=>n.recording).filter(Number.isInteger),Array.from({length:129},(_,i)=>i));
  assert.ok(lookup('').filter(e=>e.group!=='Names').every(e=>e.recording===null));
});
