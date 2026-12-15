import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectPacks, original } from '../public/packs.js';
import { transferPack, verifyFile } from '../public/pack-transfer.js';

const view = bytes=>new DataView(Uint8Array.from(bytes).buffer);
const partial = {id:original,bytes:173220,checksum:0xb61bf6e3};
const complete = {id:'TU981234',bytes:845292,checksum:0xc76416ee};
function inventory(rows,active=0) {
  const mask=rows.reduce((v,_,i)=>v|(1<<i),0);
  return inspectPacks(i=>{
    if (i===undefined) return view([114,0,0,mask>>8,mask,0,0,active>>8,active]);
    if (!rows[i]) return null;
    const {id,bytes,checksum} = rows[i];
    return view([115,i,...new TextEncoder().encode(id),bytes>>16,bytes>>8,bytes,
      checksum>>>24,checksum>>>16,checksum>>>8,checksum]);
  });
}

test('restore requires a clear inventory, free space, and no active pack',async()=>{
  assert.equal((await inventory([])).restore,undefined);
  assert.equal((await inventory([partial],1)).restore,undefined);
  assert.equal((await inventory([partial,complete],2)).id,original);
  assert.equal((await inventory([partial,complete],2)).restore,undefined);
  assert.equal((await inventory([partial,complete],3)).restore,undefined);
  assert.equal((await inventory([partial],2)).restore,undefined);
  assert.equal((await inventory([{...partial,id:'UNKNOWN1'}])).restore,undefined);
  assert.equal((await inventory([partial,...Array(7).fill({...partial,id:'UNKNOWN1'})])).restore,undefined);
  assert.equal((await inventory([partial])).restore.kind,'upload');
  assert.equal((await inventory([partial,complete])).restore.kind,'activate');
  assert.equal((await inventory([{...complete,checksum:0}],1)).id,undefined);
  await assert.rejects(verifyFile(original,new Uint8Array(845292),partial),/checksum/);
});

// The transport receives synthetic bytes after the independent file check.
// Model immediate notifications, including one before the last write resolves.
async function receiver({activateOnly=false,error='',interruptAt=0,timing}={}) {
  const job = new AbortController();
  const commands=[],received=[];
  const data = Uint8Array.from({length:845292},(_,i)=>i%251);
  let rows = activateOnly ? [partial,complete] : [partial];
  let active=0, length=0;
  const initial = await inventory(rows);
  const link = {
    signal:job.signal,
    scan:async()=>inventory(rows,error==='changed' ? 1 : active),
    command:async bytes=>{
      commands.push(bytes);
      if (bytes[0]===80) {
        assert.deepEqual(bytes.slice(0,6),[80,0,12,229,236,2]);
        assert.deepEqual(bytes.slice(-2),[0,0]);
        const name=String.fromCharCode(...bytes.slice(6,-2));
        assert.match(name,/^TU98\d{4}\.DLC$/);
        assert.notEqual(name,original+'.DLC');
        link.name = name.slice(0,8);
        link.report(view([36,error==='refused'?6:2]));
      } else {
        if (bytes[0]===97 && error!=='inactive') active=2;
        link.report(view([220,0]));
      }
    },
    chunk:async bytes=>{
      assert.ok(bytes.length<=20 && bytes.length>0);
      received.push(bytes);
      if (timing) await timing.write(received.length);
      length+=bytes.length;
      if (length===interruptAt) job.abort();
      if (error==='write') throw Error('Interrupted write');
      if (error==='early') link.report(view([36,5]));
      if (error==='timeout') link.report(view([36,3]));
      if (length===data.length) {
        rows.push({...complete,id:link.name,checksum:error==='corrupt'?1:complete.checksum});
        link.report(view([36,5]));
      }
    }
  };
  const run=()=>transferPack(link,initial,original,activateOnly?null:data,()=>{},async ms=>{
    if (timing) await timing.sleep(ms);
    if (ms===1200 && error==='late') link.report(view([36,6]));
  });
  return {commands,received,run,data};
}

test('the complete file is sent once, in order, before loading the actual new slot',async()=>{
  const {run,received,commands,data}=await receiver();
  const result=await run();
  assert.equal(result.id,original);
  assert.equal(result.titles.length,5);
  assert.equal(received.length,42265);
  assert.equal(received.at(-1).length,12);
  assert.deepEqual(Buffer.concat(received),Buffer.from(data));
  assert.deepEqual(commands.slice(1),[[96,1],[97]]);
});

test('a verified inactive copy is activated without another upload',async()=>{
  const {run,received,commands}=await receiver({activateOnly:true});
  assert.equal((await run()).id,original);
  assert.deepEqual(received,[]);
  assert.deepEqual(commands,[[96,1],[97]]);
});

test('refused, interrupted, stale, premature and corrupt transfers never activate or erase',async()=>{
  for (const error of ['refused','timeout','write','changed','early','cancel']) {
    const {run,commands,received}=await receiver({error,interruptAt:60});
    await assert.rejects(run());
    assert.ok(commands.every(w=>w[0]===80));
    if (error==='cancel') assert.equal(received.length,3);
    if (error==='write') assert.equal(received.length,1);
    if (error==='changed') assert.equal(commands.length,0);
  }
  for (const error of ['late','corrupt']) {
    const {run,commands}=await receiver({error});
    await assert.rejects(run(),/confirm|verified/);
    assert.equal(commands.length,1);
  }
  const {run}=await receiver({activateOnly:true,error:'inactive'});
  await assert.rejects(run(),/confirmed the active pack/);
});

test('library plans every mapped pack from verified slots and all three slot sizes',async()=>{
  const {ids,entries} = await movieEntries();
  const empty = await inventory([]);
  assert.deepEqual(empty.library.map(item=>item.id),ids);
  assert.ok(empty.library.every(item=>item.kind==='upload'));
  for (const pack of entries) {
    const copy = {...pack,id:'TU980123'};
    const stored = (await inventory([copy])).library.find(item=>item.id===pack.id);
    assert.equal(stored.kind,'activate');
    assert.equal(stored.index,0);
    const active = await inventory([copy],1);
    assert.equal(active.id,pack.id);
    assert.equal(active.library.find(item=>item.id===pack.id).kind,null);
    assert.equal((await inventory([{...copy,checksum:0}],1)).library,undefined);
  }
  const occupied=Array.from({length:14},(_,i)=>({...partial,id:'TEST'+String(i).padStart(4,'0')}));
  const medium = await inventory(occupied.slice(0,2));
  assert.deepEqual(medium.library.filter(item=>!item.kind).map(item=>item.id),['TU002560']);
  const small = await inventory(occupied.slice(0,8));
  assert.equal(small.library.filter(item=>item.kind).length,10);
  assert.deepEqual(small.library.filter(item=>item.kind).map(item=>item.id),
    entries.filter(item=>item.bytes<=524288).map(item=>item.id));
  assert.ok((await inventory(occupied)).library.every(item=>!item.kind));
  assert.equal((await inventory([complete,complete],3)).library,undefined);
  assert.equal((await inventory([partial],2)).library,undefined);
  for (const id of ['TU011840','TU012770','TU011940'])
    await assert.rejects(verifyFile(id,new Uint8Array()),/Unsupported/);
  await assert.rejects(verifyFile('TU022120',new Uint8Array(453934)),/checksum/);
});

async function movieEntries() {
  const {packs,movieDigests} = await import('../public/pack-index.js');
  const {programmes} = await import('../public/movie-library.js');
  const ids = [...movieDigests.keys()];
  assert.deepEqual(new Set(ids),new Set([...packs.keys()].filter(id=>packs.get(id).clips.length)));
  assert.ok([...programmes.keys()].every(id=>movieDigests.has(id)));
  assert.equal(new Set(movieDigests.values()).size,38);
  for (const digest of movieDigests.values()) assert.match(digest,/^[a-f0-9]{64}$/);
  return {ids,entries:ids.map(id=>({id,...packs.get(id)}))};
}

test('each movie pack installs alongside an active pack without replacing or deleting it',async()=>{
  const {entries} = await movieEntries();
  for (const pack of entries) {
    const current = entries.find(other=>other.id!==pack.id);
    const rows=[current], commands=[];
    let active=1, length=0, name;
    const link={
      signal:new AbortController().signal,
      scan:()=>inventory(rows,active),
      command:async command=>{
        commands.push(command);
        if (command[0]===80) {
          name=String.fromCharCode(...command.slice(6,14));
          assert.match(name,/^TU98\d{4}$/);
          link.report(view([36,2]));
        } else {
          if (command[0]===97) active=2;
          link.report(view([220,0]));
        }
      },
      chunk:async bytes=>{
        length+=bytes.length;
        if (length===pack.bytes) {
          rows.push({...pack,id:name});
          link.report(view([36,5]));
        }
      }
    };
    const initial=await link.scan();
    const result=await transferPack(link,initial,pack.id,new Uint8Array(pack.bytes),()=>{},async()=>{});
    assert.equal(result.id,pack.id);
    assert.equal(result.slots[0].pack.id,current.id);
    assert.equal(result.slots[0].active,false);
    assert.equal(result.library.find(item=>item.id===pack.id).kind,null);
    assert.equal(result.library.find(item=>item.id===current.id).kind,'activate');
    await assert.rejects(transferPack(link,result,pack.id,new Uint8Array(pack.bytes),()=>{}),/stored packs changed/);
    assert.deepEqual(commands.map(c=>c[0]),[80,96,97]);
    assert.equal(commands[1][1],1);
  }
});

test('pack pacing overlaps the bridge delay but never overlaps two writes',async()=>{
  const events=[];
  let busy=false;
  const timing={
    async write(n) {
      assert.equal(busy,false);
      busy=true;
      events.push('write '+n);
      // The first write is slower than the timer. The second is faster.
      if (n===1) await new Promise(resolve=>setImmediate(resolve));
      events.push('done '+n);
      busy=false;
    },
    async sleep(ms) {
      assert.equal(ms,5);
      events.push('pace');
      if (events.includes('write 2')) await new Promise(resolve=>setImmediate(resolve));
      events.push('paced');
    }
  };
  const {run}=await receiver({timing,interruptAt:60});
  await assert.rejects(run(),/stopped/);
  assert.deepEqual(events,[
    'write 1','pace','paced','done 1',
    'write 2','done 2','pace','paced',
    'write 3','done 3','pace','paced'
  ]);
});
