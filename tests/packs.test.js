import test from 'node:test';
import assert from 'node:assert/strict';
import { packs } from '../public/pack-index.js';
import { inspectPacks, packFrom, slotsFrom, reactionFor } from '../public/packs.js';

// Model a bridge that exposes a view onto a larger buffer.
function packet(bytes) {
  return new DataView(Uint8Array.of(9,9,...bytes,0,0).buffer,2,bytes.length);
}
function summary(filled,active) {
  return packet([0x72,0,0,filled>>8,filled,0,0,active>>8,active]);
}
function slot(id,index=12) {
  const {bytes,checksum} = packs.get(id);
  const data=packet([0x73,index,...new TextEncoder().encode(id.toLowerCase()),bytes>>16,bytes>>8,bytes,0,0,0,0]);
  data.setUint32(13,checksum);
  return data;
}
const inspect = (data,info)=>inspectPacks(i=>i===undefined?data:info);

test('only known, consistent English packs expose numbered theatre reactions',async()=>{
  assert.equal(packs.size,40);
  let playable=0;
  for (const [id,entry] of packs) {
    const result = await inspect(summary(4096,4096),slot(id));
    if (['TU011840','TU012770'].includes(id)) {
      assert.match(result.message,/Conflicting/);
      assert.equal(reactionFor(id,0,0),undefined);
      continue;
    }
    assert.equal(result.id,id);
    playable++;
    assert.equal(result.titles.length,entry.clips.length);
    const seen=new Set();
    for (const [i,{count}] of result.titles.entries()) {
      assert.ok([3,5].includes(count));
      for(let j=0;j<count;j++) {
        const code = reactionFor(id,i,j);
        assert.deepEqual(code.slice(0,4),[19,0,75,0]);
        assert.ok(code[4]>=0 && code[4]<=4 && code[5]>=2 && code[5]<=6);
        assert.ok(!seen.has(String(code)));
        seen.add(String(code));
      }
      for(const bad of [-1,0.5,count,NaN]) assert.equal(reactionFor(id,i,bad),undefined);
    }
  }
  assert.equal(playable,38);
  assert.deepEqual(reactionFor('TU002560',0,0),[19,0,75,0,2,2]);
  assert.deepEqual(reactionFor('TU022120',2,1),[19,0,75,0,2,4]);
  assert.equal(reactionFor('TU011940',0,0),undefined);
});

test('missing, conflicting, corrupt or inactive pack reports leave playback off',async()=>{
  const active = summary(4096,4096);
  for (const info of [null,packet([0x72]),summary(0,0),summary(4096,0),summary(0,4096),summary(16384,0)]) {
    assert.equal((await inspect(info,slot('TU022140'))).id,undefined);
  }
  assert.equal(slotsFrom(summary(0,0x8000)),null);
  const both=await inspectPacks(i=>i===undefined?summary(3,3):slot('TU022140',i));
  assert.match(both.message,/one clear active/);
  for(let i=0;i<17;i++) {
    const data=slot('TU022140');
    assert.equal(packFrom(new DataView(data.buffer,2,i),12),null);
    data.setUint8(i,data.getUint8(i)^1);
    assert.equal((await inspect(active,data)).id,undefined);
  }
});

test('a short, oversized or changed theatre pack cannot authorise playback',async()=>{
  // Adler-32 of the first 173,220 bytes of the English TU011010 file.
  const partial=packet([0x73,12,...new TextEncoder().encode('TU011010'),2,164,164,0xb6,0x1b,0xf6,0xe3]);
  const result=await inspect(summary(4096,0),partial);
  const pack=result.slots[0].pack;
  assert.equal(pack.bytes,173220);
  assert.equal(pack.expectedBytes,845292);
  assert.equal(pack.checksum,0xb61bf6e3);
  assert.equal(pack.shorter,true);
  assert.match(result.message,/incomplete/);
  assert.equal(result.id,undefined);
  assert.deepEqual(pack.titles,[]);
  const active=await inspect(summary(4096,4096),partial);
  assert.match(active.message,/incomplete/);
  assert.equal(active.id,undefined);

  const report=slot('TU011010');
  report.setUint8(12,report.getUint8(12)+1);
  assert.match((await inspect(summary(4096,4096),report)).message,/Larger/);
  const changed=slot('TU011010');
  changed.setUint32(13,0xb61bf6e3);
  assert.match((await inspect(summary(4096,4096),changed)).message,/Checksum/);
  const mixed=await inspectPacks(i=>i===undefined ? summary(4097,1) :
    i===0 ? slot('TU022140',0) : partial);
  assert.equal(mixed.id,'TU022140');
  assert.equal(mixed.slots[1].pack.shorter,true);
});
