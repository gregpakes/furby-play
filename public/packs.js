import { packs } from './pack-index.js';

// GeneralPlus status reports, as documented by pdjstone/furby-web-bluetooth.
// Read relative to the DataView, as the bridge can supply a slice of a buffer.
export function slotsFrom(data) {
  if (!data || data.byteLength < 9 || data.getUint8(0)!==0x72) return null;
  const filled = data.getUint16(3);
  const active = data.getUint16(7);
  if ((filled | active) & ~0x3fff) return null;
  const slots = [];
  for (let i=0;i<14;i++) {
    const bit = 1<<i;
    if ((filled | active) & bit) slots.push({index:i,active:!!(active & bit)});
  }
  const uncertain = !!((active & ~filled) || (active & (active-1)));
  return {slots,uncertain};
}

export function packFrom(data,index) {
  if (!data || data.byteLength<17 || data.getUint8(0)!==0x73 || data.getUint8(1)!==index) return null;
  let id = '';
  for (let i=2;i<10;i++) id+=String.fromCharCode(data.getUint8(i));
  if (!/^[a-zA-Z0-9_-]{8}$/.test(id)) return null;
  id = id.toUpperCase();
  const bytes = data.getUint8(10)*65536 + data.getUint16(11);
  const checksum = data.getUint32(13);
  const entry = packs.get(id);
  // The toy reports metadata only. A shorter file suggests an interrupted
  // download, but a size comparison alone cannot prove how it got there.
  const shorter = !!entry && bytes < entry.bytes;
  const issue = !entry ? 'Unknown pack' :
    shorter ? 'Download looks incomplete' :
    bytes > entry.bytes ? 'Larger than the catalogue version' :
    checksum !== entry.checksum ? 'Checksums don’t match' :
    !entry.clips.length ? 'Conflicting reactions' : '';
  const titles = issue ? [] : entry.clips.map(([title,_,first,last])=>({title,count:last-first+1}));
  return {id,bytes,checksum,issue,titles,shorter,expectedBytes:entry?.bytes,expectedChecksum:entry?.checksum};
}

export async function inspectPacks(read) {
  const inventory = slotsFrom(await read());
  if (!inventory) return {message:'No clear reply. Keep Furby awake and nearby, then try again.'};
  const {slots,uncertain} = inventory;
  if (!slots.length) return {slots,message:'No downloaded packs found. Furby can still play all the usual games.'};
  for (const slot of slots) {
    slot.pack = packFrom(await read(slot.index),slot.index);
    if (!slot.pack) return {slots,message:'Furby didn’t finish sending the pack details. Try checking again.'};
  }
  const active = slots.find(s=>s.active);
  if (uncertain) return {slots,message:'Furby didn’t report one clear active pack. Playback is off.'};
  if (!active && slots.every(s=>s.pack.shorter)) {
    return {slots,message:'No pack is active. The stored data looks incomplete, so theatre reactions are unavailable. Furby’s other games still work.'};
  }
  if (!active) return {slots,message:'No pack is active. Only an active pack can play theatre reactions. Furby’s other games still work.'};
  const {id,issue} = active.pack;
  if (issue) return {slots,message:id+' · '+issue+'. Playback is off.'};
  return {slots,id,titles:active.pack.titles};
}

// A button chooses a numbered reaction, never arbitrary Bluetooth bytes.
export function reactionFor(id,clip,part) {
  if (!Number.isInteger(clip) || !Number.isInteger(part) || part<0) return;
  const row = packs.get(id)?.clips[clip];
  if (!row) return;
  const [,sub,first,last] = row;
  if (first+part<=last) return [0x13,0,75,0,sub,first+part];
}
