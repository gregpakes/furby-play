import { freshName } from './packs.js';
import { packs, movieDigests } from './pack-index.js';

const source = 'https://raw.githubusercontent.com/Furby-ReConnect/Furby-Connect-World-CDN/524043ed2bd3be3f65a40a2b8373491ea4afc4df/output/live/dlc/';
const pause = ms=>new Promise(resolve=>setTimeout(resolve,ms));

function adler32(bytes) {
  let a=1,b=0;
  for (const byte of bytes) {
    a=(a+byte)%65521;
    b=(b+a)%65521;
  }
  return (b*65536+a)>>>0;
}

export async function verifyFile(id,bytes,partial) {
  const digest = movieDigests.get(id);
  if (!digest) throw Error('Unsupported movie pack.');
  const expected = packs.get(id);
  if (bytes.length!==expected.bytes || adler32(bytes)!==expected.checksum)
    throw Error('The archived file has the wrong size or checksum.');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==digest)
    throw Error('The archived file failed verification.');
  if (!partial) return;
  if (partial.id!==id || !partial.shorter || !partial.bytes ||
      adler32(bytes.subarray(0,partial.bytes))!==partial.checksum)
    throw Error('The stored data doesn’t match the beginning of this pack. Nothing was written.');
}

export async function fetchPack(id,signal,partial) {
  if (!movieDigests.has(id)) throw Error('Unsupported movie pack.');
  const controller = new AbortController();
  const stop = ()=>controller.abort();
  const timeout = setTimeout(stop,30000);
  signal.addEventListener('abort',stop,{once:true});
  let bytes;
  try {
    const response = await fetch(source+id.toLowerCase()+'.dlc',{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
    if (!response.ok) throw Error();
    bytes = new Uint8Array(await response.arrayBuffer());
  } catch {
    throw Error('The original pack couldn’t be downloaded. Check your internet connection and try again.');
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort',stop);
  }
  await verifyFile(id,bytes,partial);
  return bytes;
}

function unchanged(before,after,includeActive=true) {
  return before.every(({index,pack,active})=>{
    const slot = after.find(s=>s.index===index);
    if (includeActive && active!==slot?.active) return false;
    const current = slot?.pack;
    return current && current.id===pack.id && current.bytes===pack.bytes && current.checksum===pack.checksum;
  });
}

// The GP listener stays attached throughout the transfer. Notifications may
// precede the write promise resolving, including the last packet's receipt.
export async function transferPack(link,initial,id,bytes,progress,sleep=pause) {
  const {signal,scan,command,chunk} = link;
  let failure,ready=false,received=false,finalChunk=false,ack=false,phase='scan';
  function check() {
    if (signal.aborted) throw Error('Pack change stopped. Check the stored packs before trying again.');
    if (failure) throw Error(failure);
  }
  async function until(predicate,ms,message) {
    const end = performance.now()+ms;
    check();
    while (!predicate()) {
      if (performance.now()>=end) throw Error(message);
      await sleep(50);
      check();
    }
  }
  link.report = data=>{
    const type = data.getUint8(0);
    if (type===0xdc && phase==='activate') ack=true;
    if (type!==0x24 || phase==='scan') return;
    const mode = data.byteLength>1 ? data.getUint8(1) : 0;
    if (mode===2 && phase==='announce') ready=true;
    else if (mode===5 && finalChunk) received=true;
    else failure = mode===3 ? 'Furby timed out during the transfer.' :
      'Furby didn’t confirm the transfer. Check the stored packs before trying again.';
  };

  progress('Checking Furby’s storage…');
  check();
  const before = await scan();
  check();
  const option = before?.library?.find(item=>item.id===id);
  if (!option?.kind || option.kind!==(bytes ? 'upload' : 'activate') ||
      before.slots.length!==initial.slots.length || !unchanged(initial.slots,before.slots))
    throw Error('Furby’s stored packs changed. Check again before continuing.');
  let target = before.slots.find(s=>s.index===option.index);
  let installed = before;
  if (bytes) {
    if (bytes.length!==option.bytes) throw Error('Unexpected pack size.');
    const name = freshName(before.slots);
    const n = bytes.length;
    phase='announce';
    progress('Waiting for Furby to accept the pack…');
    await command([0x50,0,n>>16,(n>>8)&255,n&255,2,...new TextEncoder().encode(name+'.DLC'),0,0]);
    await until(()=>ready,12000,'Furby didn’t get ready to receive the file.');
    phase='sending';
    // One 20-byte GATT operation at a time. Never replay an unnumbered
    // chunk on a failed write because Furby may already have appended it.
    const started = performance.now();
    for (let offset=0;offset<n;offset+=20) {
      check();
      finalChunk = offset+20>=n;
      // Count the bridge's write latency towards the 5 ms pacing interval.
      // Both the timer and the write must finish before the next chunk.
      const write = chunk(bytes.subarray(offset,offset+20));
      if (finalChunk) await write;
      else await Promise.all([write,sleep(5)]);
      check();
      if (offset%2000===0 || finalChunk)
        progress('Sending the complete pack…',Math.min(n,offset+20),n,performance.now()-started);
    }
    progress('Waiting for Furby to finish saving…');
    await until(()=>received,30000,'Furby didn’t confirm saving the complete file.');
    // Some toys report failure immediately after an initial success.
    await sleep(1200);
    check();
    progress('Checking the copy on Furby…');
    const after = await scan();
    check();
    target = after?.slots?.find(s=>s.pack?.id===name);
    if (!after?.library || !target || target.pack.issue || target.pack.catalogueId!==id || target.active ||
        after.slots.length!==before.slots.length+1 || !unchanged(before.slots,after.slots))
      throw Error('The new copy couldn’t be verified. It wasn’t activated. Check again.');
    installed = after;
  }

  check();
  phase='activate';
  progress('Activating the verified pack…');
  for (const request of [[0x60,target.index],[0x61]]) {
    ack=false;
    await command(request);
    await until(()=>ack,15000,'Activation wasn’t confirmed. Check again to see what Furby saved.');
  }
  await sleep(600);
  check();
  const final = await scan();
  check();
  if (final?.id!==id || final.slots.length!==installed.slots.length ||
      !unchanged(installed.slots,final.slots,false) || !final.slots.some(s=>s.active && s.index===target.index))
    throw Error('Furby hasn’t confirmed the active pack. Check again.');
  return final;
}
