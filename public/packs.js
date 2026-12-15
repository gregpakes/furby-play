import { packs, movieDigests } from './pack-index.js';

// Install under a fresh name. Furby chooses storage by filename.
// Never reuse a partial name or offer controls on the strength of a name alone.
export const original = 'TU011010';
const copyName = /^TU98[0-9]{4}$/;

export function freshName(slots) {
  const used = new Set(slots.map(s=>s.pack.id));
  const start = crypto.getRandomValues(new Uint16Array(1))[0] % 10000;
  for (let i=0;i<=used.size;i++) {
    const id = 'TU98'+String((start+i)%10000).padStart(4,'0');
    if (!used.has(id)) return id;
  }
}

// Slots 0–1 hold 2 MB, 2–7 hold 1 MB and 8–13 hold 0.5 MB.
// Furby chooses the actual destination. TU002560 needs one of slots 0–1.
export function capacity(slots) {
  const large = 2-slots.filter(s=>s.index<2).length;
  const medium = 6-slots.filter(s=>s.index>=2 && s.index<8).length;
  return {large,medium,small:14-slots.length-large-medium};
}

// Only built after a complete inventory. Prefer a verified copy over any
// partial copies and never offer a duplicate download of a stored pack.
function libraryFor(slots) {
  const {large,medium,small} = capacity(slots);
  const largest = large ? 2097152 : medium ? 1048576 : small ? 524288 : 0;
  return Array.from(movieDigests.keys(),id=>{
    const {bytes} = packs.get(id);
    const copies = slots.filter(s=>s.pack.catalogueId===id);
    const ready = copies.find(s=>s.active && !s.pack.issue) || copies.find(s=>!s.pack.issue);
    if (ready) return {id,bytes,index:ready.index,status:ready.active?'Active':'Stored',
      kind:ready.active ? null : 'activate'};
    const status = !copies.length ? 'Available' : copies.some(s=>s.pack.shorter) ? 'Incomplete' : 'Unverified';
    return {id,bytes,status,kind:bytes<=largest ? 'upload' : null};
  });
}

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
  // A generated name alone proves nothing. Only accept one exact match.
  const matches = copyName.test(id) ? [...movieDigests.keys()].filter(key=>{
    const entry = packs.get(key);
    return bytes===entry.bytes && checksum===entry.checksum;
  }) : [];
  const catalogueId = matches.length===1 ? matches[0] : id;
  const entry = packs.get(catalogueId);
  // The toy reports metadata only. A shorter file suggests an interrupted
  // download, but a size comparison alone cannot prove how it got there.
  const shorter = !!entry && bytes < entry.bytes;
  const issue = !entry ? 'Unknown pack' :
    shorter ? 'Download looks incomplete' :
    bytes > entry.bytes ? 'Larger than the catalogue version' :
    checksum !== entry.checksum ? 'Checksums don’t match' :
    !entry.clips.length ? 'Conflicting reactions' : '';
  const titles = issue ? [] : entry.clips.map(([title,_,first,last])=>({title,count:last-first+1}));
  return {id,catalogueId,bytes,checksum,issue,titles,shorter,expectedBytes:entry?.bytes,expectedChecksum:entry?.checksum};
}

export async function inspectPacks(read) {
  const inventory = slotsFrom(await read());
  if (!inventory) return {message:'No clear reply. Keep Furby awake and nearby, then try again.'};
  const {slots,uncertain} = inventory;
  if (!slots.length) return {slots,library:libraryFor(slots),message:'No downloaded packs found. Furby can still play all the usual games.'};
  for (const slot of slots) {
    slot.pack = packFrom(await read(slot.index),slot.index);
    if (!slot.pack) return {slots,message:'Furby didn’t finish sending the pack details. Try checking again.'};
  }
  const active = slots.find(s=>s.active);
  if (uncertain) return {slots,message:'Furby didn’t report one clear active pack. Playback is off.'};
  if (active?.pack.issue) return {slots,message:active.pack.id+' · '+active.pack.issue+'. Playback is off.'};
  const library = libraryFor(slots);
  if (!active) {
    // Retain the original recovery shortcut and its prefix check.
    const option = library.find(item=>item.id===original);
    const partial = slots.find(s=>s.pack.id===original && s.pack.shorter && s.pack.bytes>0);
    const restore = option.kind==='activate' ? {kind:'activate',index:option.index} :
      option.kind && partial ? {kind:'upload',index:partial.index} : undefined;
    const message = restore?.kind==='activate' ? 'The complete TU011010 pack is stored. Activate it to play its reactions.' :
      restore ? 'No pack is active. TU011010 looks incomplete. You can restore a complete copy.' :
      partial ?
        'There’s no free slot large enough for TU011010. Nothing was erased.' :
        'No pack is active. Only an active pack can play theatre reactions. Furby’s other games still work.';
    return {slots,message,restore,library};
  }
  return {slots,library,id:active.pack.catalogueId,titles:active.pack.titles};
}

// A button chooses a numbered reaction, never arbitrary Bluetooth bytes.
export function reactionFor(id,clip,part) {
  if (!Number.isInteger(clip) || !Number.isInteger(part) || part<0) return;
  const row = packs.get(id)?.clips[clip];
  if (!row) return;
  const [,sub,first,last] = row;
  if (first+part<=last) return [0x13,0,75,0,sub,first+part];
}
