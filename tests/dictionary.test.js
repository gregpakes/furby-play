import test from 'node:test';
import assert from 'node:assert/strict';
import { examples, mastered, nextWord, restoreWords } from '../public/furbish.js';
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

test('spoken examples are allowlisted words and never a same-sounding name',()=>{
  const entries = lookup('').filter(e=>e.example);
  assert.equal(entries.length,12);
  for (const {term,code,hint} of examples) {
    assert.equal(lookup(term,'Words')[0].example.term,term);
    assert.ok(hint && code.length===4 && code[0]!==33);
  }
  assert.deepEqual(lookup('ah tah','Words')[0].example.code,[15,0,2,2]);
  assert.equal(lookup('ah tah','Names')[0].recording,8);
  assert.ok(!lookup('ah tah','Names')[0].example);
  assert.ok(!lookup('I love you')[0].example);
});

test('two spaced rounds cover every word and only bounded scores survive restore',()=>{
  assert.deepEqual(restoreWords(),{});
  assert.deepEqual(restoreWords({'Noo-lah':2,'May-may':1,'Ah-may':50,'Ee-tay':'2',unknown:2}),
    {'Noo-lah':2,'May-may':1});
  const scores={}, recent=[];
  for (let i=0;i<examples.length*2;i++) {
    const {term}=nextWord(scores,recent);
    assert.ok(!recent.includes(term));
    recent.push(term);
    if (recent.length>2) recent.shift();
    scores[term]=(scores[term] || 0)+1;
  }
  assert.equal(mastered(scores),examples.length);
  assert.ok(!recent.includes(nextWord(scores,recent).term));
});
