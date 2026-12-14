import { worldKey, linkKey, saveVersion, restore, save } from './progress.js';

const quietPeriod = 3000;
const maxWait = 15000;
const checkInterval = 60000;
class MissingBackup extends Error {}
const enc = new TextEncoder();
const bytes = n => crypto.getRandomValues(new Uint8Array(n));
const hex = array => Array.from(array,b => b.toString(16).padStart(2,'0')).join('');
const format = code => code.match(/.{4}/g).join('-').toUpperCase();
const digest = text => crypto.subtle.digest('SHA-256',enc.encode(text));
const $ = id => document.getElementById(id);

// The recovery secret stays in the browser. Use distinct derived values for
// encryption and API access. A new nonce is generated for every snapshot.
async function profile(code) {
  if (!/^[a-f0-9]{32}$/.test(code)) throw Error('Check all 32 letters and numbers in the code.');
  const token = hex(new Uint8Array(await digest('access:'+code)));
  const key = await crypto.subtle.importKey('raw', await digest('encrypt:'+code),'AES-GCM',false,['encrypt','decrypt']);
  return {
    async request(method,revision,body) {
      const headers = {Authorization:'Bearer '+token, 'X-Furby-Save-Version':String(saveVersion)};
      if (revision !== undefined) headers['If-Match'] = String(revision);
      const res = await fetch('/api/save', {method, headers,body,cache:'no-store',
        keepalive:true, signal:AbortSignal.timeout(12000)});
      if (res.status === 409) throw Error('Another save exists. Review cloud versions before continuing.');
      if (res.status === 404) throw new MissingBackup('No backup found. Check the recovery code.');
      if (!res.ok) throw Error('Cloud unavailable. Your local progress is unchanged.');
      return res.json();
    },
    async seal(text) {
      const iv = bytes(12);
      const clear = enc.encode(JSON.stringify({version:saveVersion,time:Date.now(),state:JSON.parse(text)}));
      const data = await crypto.subtle.encrypt({name:'AES-GCM',iv},key,clear);
      return btoa(String.fromCharCode(...iv,...new Uint8Array(data)));
    },
    async open(snapshot) {
      const all = Uint8Array.from(atob(snapshot),c=>c.charCodeAt(0));
      const data = await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12)},key,all.slice(12));
      return check(JSON.parse(new TextDecoder().decode(data)));
    }
  };
}

function check(record) {
  if (!Number.isInteger(record?.version) || record.version<1 || record.version>saveVersion ||
      !Number.isFinite(record.time) || !Array.isArray(record.state?.pets) ||
      !record.state.pets.length || !Number.isSafeInteger(record.state.stars)) {
    throw Error('This is not a supported Furby World save.');
  }
  return {time:record.time, state:restore(record.state)};
}

function readLink() {
  try { return JSON.parse(localStorage.getItem(linkKey)); } catch { return null; }
}

export function backups(current, apply) {
  document.body.insertAdjacentHTML('beforeend',`
    <dialog id="backups" aria-labelledby="saveTitle">
      <div class="guide-head">
        <h2 id="saveTitle">Save &amp; restore</h2>
        <button id="closeSaves" aria-label="Close save settings" autofocus>×</button>
      </div>
      <div class="saveBody">
        <div id="cloudState" role="status"></div>
        <p id="cloudInfo">For parents · Keep this world safe if Safari data is cleared. Cloud saves encrypt Furbling names and progress on this device before sending them to Cloudflare. Bluetooth details stay here.</p>
        <p id="saveAdvice"></p>
        <div id="unlinked">
          <button id="enableBackup">Enable cloud saves</button>
          <form id="recover"><label for="recovery">Already have a recovery code?</label>
            <input id="recovery" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="65" placeholder="Paste recovery code">
            <button>Find backup</button>
          </form>
        </div>
        <div id="linked" hidden>
          <div class="saveRow"><button id="showCode">Show recovery code</button><button id="syncSave">Sync now</button>
            <button id="versions">Cloud versions</button></div>
          <div id="secret" hidden>
            <p><strong>Save this code outside Safari.</strong> Anyone with it can read or change this world. If you lose it and clear this device, we can’t recover your save.</p>
            <code id="recoveryCode"></code><button id="copyCode">Copy code</button>
          </div>
        </div>
        <p id="saveFeedback" role="status"></p>
        <div id="choices" hidden></div>
        <div class="saveRow">
          <button id="exportSave">Download save</button>
          <label class="fileLabel">Open save file<input type="file" id="importSave" accept=".json,application/json"></label>
        </div>
        <small>Downloaded files include names and progress in plain text. Keep them private.</small>
        <div class="saveRow" id="manageSave" hidden>
          <button id="unlink">Stop syncing here</button>
          <button id="erase">Delete cloud copies</button>
        </div>
      </div>
    </dialog>`);
  let timer, deadline, nextCheck = 0, busy = false, conflict = false;
  const tip = document.querySelector('.saveTip');
  tip.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 26a7 7 0 0 1-1-14 9 9 0 0 1 17 1 6.5 6.5 0 0 1 0 13Z" fill="white"/><path d="M16 22V12m-4 4 4-4 4 4"/></svg><span><b></b><small></small></span>';
  const hints = {
    'Local only':'Back up your Furblings and stars.',
    'Cloud saved':'Keep your recovery code private.',
    'Sync pending':'Wait for Cloud saved before switching devices.',
    'Syncing…':'Keep this page open until it’s saved.',
    'Review saves':'Choose which World to keep before playing on.'
  };
  function status(text) {
    $('cloudState').textContent = text;
    tip.querySelector('b').textContent = text==='Local only' ? 'Cloud saves' : text;
    tip.querySelector('small').textContent = hints[text];
  }
  const say = text => { $('saveFeedback').textContent = text; };
  const local = () => localStorage.getItem(worldKey);
  function controls() {
    const link = readLink();
    $('saveAdvice').textContent = !crypto.subtle
      ? 'Cloud saves need a secure connection. Choose Download save here, then use Open save file on the HTTPS site.'
      : link ? 'Keep your recovery code private. Wait for Cloud saved, then use Find backup with your code on another device.'
      : 'Your World stays in this browser. Choose Enable cloud saves to back it up. Keep your recovery code private and wait for Cloud saved before changing devices.';
    $('unlinked').hidden = !!link || !crypto.subtle;
    $('linked').hidden = $('manageSave').hidden = !link;
    $('secret').hidden = true;
    $('recoveryCode').textContent = '';
    $('showCode').textContent = 'Show recovery code';
    status(link ? (link.base === local() ? 'Cloud saved' : 'Sync pending') : 'Local only');
  }
  function reveal() {
    const link = readLink();
    if (!link) return;
    $('secret').hidden = !$('secret').hidden;
    $('recoveryCode').textContent = $('secret').hidden ? '' : format(link.code);
    $('showCode').textContent = $('secret').hidden ? 'Show recovery code' : 'Hide code';
  }
  function link(code,revision,base) {
    localStorage.setItem(linkKey,JSON.stringify({code,revision,base}));
    nextCheck = Date.now() + checkInterval;
    conflict = false;
  }
  function cancelScheduled() {
    clearTimeout(timer);
    deadline = undefined;
  }
  function unpair() {
    cancelScheduled();
    localStorage.removeItem(linkKey);
    $('choices').hidden = true;
    conflict = false;
    controls();
  }
  // Local progress is already saved. Group nearby changes, but still take
  // periodic snapshots during continuous play.
  function queueBackup() {
    if (!readLink() || conflict) return;
    const now = Date.now();
    deadline ??= now + maxWait;
    schedule(Math.min(quietPeriod, deadline - now));
  }
  function resume() {
    const ref = readLink();
    if (!ref) return;
    const unchanged = ref.base === local();
    if (unchanged && Date.now() < nextCheck) return;
    schedule(100, unchanged);
  }
  function synced(value) {
    nextCheck = Date.now() + checkInterval;
    if (local() !== value) return queueBackup();
    // A resume event may have queued another check while the request ran.
    cancelScheduled();
    status('Cloud saved');
  }
  function schedule(delay, checkCloud = false) {
    if (!readLink() || conflict) return;
    status('Sync pending');
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (busy) schedule(500, checkCloud);
      else run(() => sync(checkCloud));
    },delay);
  }
  async function run(fn) {
    if (busy) return;
    busy = true;
    const panel = $('backups').querySelector('.saveBody');
    panel.querySelectorAll('button,input').forEach(b=>b.disabled=true);
    say('');
    try { await fn(); }
    catch (e) {
      if (readLink()) {
        status(conflict ? 'Review saves' : 'Sync pending');
        if (!conflict && !(e instanceof MissingBackup)) schedule(checkInterval, true);
      }
      say(e.name === 'Error' ? e.message : 'Couldn’t complete that step. Check your connection and Safari storage.');
    } finally {
      busy = false;
      panel.querySelectorAll('button,input').forEach(b=>b.disabled=false);
    }
  }
  async function sync(checkCloud = true) {
    cancelScheduled();
    const ref = readLink();
    if (!ref || conflict) return;
    const value = local();
    if (!value) return;
    // A local change may have been undone or uploaded by another tab.
    if (!checkCloud && value === ref.base) return status('Cloud saved');
    status('Syncing…');
    const api = await profile(ref.code);
    if (value === ref.base) {
      const cloud = await api.request('GET');
      if (readLink()?.code !== ref.code) return;
      if (cloud.revision === ref.revision) return synced(value);
      // A second device has moved on. Never replace a child's game in progress.
      conflict = true;
      status('Review saves');
      await versions(ref.code,cloud);
      return;
    }
    const payload = await api.seal(value);
    let revision;
    try {
      ({revision} = await api.request('PUT',ref.revision,payload));
    } catch (e) {
      if (e.message.startsWith('Another save')) {
        conflict = true;
        status('Review saves');
        await versions(ref.code);
        return;
      }
      throw e;
    }
    const latest = readLink();
    if (latest?.code !== ref.code || latest.revision > revision) return;
    link(ref.code,revision,value);
    synced(value);
  }
  async function versions(code,existing) {
    const api = await profile(code);
    const cloud = existing || await api.request('GET');
    const records = await Promise.all(cloud.snapshots.map(api.open));
    choose(records,code,cloud.revision);
  }
  const furblingCount = ({pets}) => pets.length+(pets.length===1?' Furbling':' Furblings');
  function choose(records,code,revision) {
    const choices = $('choices');
    choices.replaceChildren();
    choices.hidden = false;
    say('Choose a save to restore. This device has '+current().stars+' stars and '+furblingCount(current())+'.');
    for (const [i,record] of records.entries()) {
      const btn = document.createElement('button');
      btn.textContent = 'Restore · '+record.state.stars+' ★ · '+furblingCount(record.state)+' · '+new Date(record.time).toLocaleString();
      btn.onclick = () => run(async()=>{
        if (!confirm('Replace the world on this device with the selected save? Download your current save first if you want to keep it.')) return;
        if (!save(record.state)) throw Error('Safari could not save this world.');
        if (code) link(code,revision,i === 0 ? local() : '');
        else unpair();
        apply(record.state);
        $('recovery').value = '';
        choices.hidden = true;
        controls();
        say('Restored. Your Bluetooth settings are unchanged.');
        if (code && i > 0) schedule(0);
      });
      choices.append(btn);
    }
    if (conflict && code) {
      const keep = document.createElement('button');
      keep.textContent = 'Keep this device’s world';
      keep.onclick = () => run(async()=>{
        if (!confirm('Use the world on this device as the latest cloud save?')) return;
        link(code,revision,'');
        choices.hidden = true;
        schedule(0);
      });
      choices.append(keep);
    }
  }
  $('enableBackup').onclick = () => run(async()=>{
    if (!save(current())) throw Error('Allow Safari storage on this site before enabling cloud saves.');
    const code = hex(bytes(16));
    link(code,0,'');
    controls();
    reveal();
    $('choices').hidden = true;
    await sync();
  });
  $('showCode').onclick = reveal;
  $('copyCode').onclick = () => run(async()=>{
    await navigator.clipboard.writeText($('recoveryCode').textContent);
    say('Copied. Keep it somewhere private outside Safari.');
  });
  $('recover').onsubmit = event => {
    event.preventDefault();
    $('choices').hidden = true;
    run(()=>versions($('recovery').value.toLowerCase().replace(/[\s-]/g,'')));
  };
  $('versions').onclick = () => run(()=>versions(readLink().code));
  $('syncSave').onclick = () => run(()=>conflict ? versions(readLink().code) : sync());
  $('unlink').onclick = () => {
    if (!confirm('Stop syncing and remove the code here? Keep the recovery code elsewhere first. Local progress stays here.')) return;
    unpair();
    say('Sync stopped. Cloud copies remain available with the code.');
  };
  $('erase').onclick = () => run(async()=>{
    if (!confirm('Permanently delete all cloud versions for this code? The local world will remain.')) return;
    const ref = readLink();
    await (await profile(ref.code)).request('DELETE',ref.revision);
    unpair();
    say('Cloud copies deleted. Local progress kept.');
  });
  $('exportSave').onclick = () => {
    const file = JSON.stringify({version:saveVersion,time:Date.now(),state:current()});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([file],{type:'application/json'}));
    a.download = 'furby-world-'+Date.now()+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  $('importSave').onchange = event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    run(async()=>{
      if (file.size > 16384) throw Error('This file is too large for a Furby save.');
      const record = check(JSON.parse(await file.text()));
      choose([record]);
      say('Restoring this file stops cloud sync on this device and keeps existing cloud copies.');
    });
  };
  $('closeSaves').onclick = () => $('backups').close();
  $('backups').onclose = () => {
    $('recovery').value = '';
    if (!$('secret').hidden) reveal();
  };
  window.addEventListener('storage',e=>{
    if (e.key === linkKey || e.key === null) {
      nextCheck = 0;
      conflict = false;
      $('choices').hidden = true;
      controls();
    }
  });
  window.addEventListener('online',resume);
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden) resume();
    else if (readLink() && !conflict && !busy) {
      if (deadline !== undefined || local() !== readLink()?.base) run(() => sync(false));
      else cancelScheduled();
    }
  });
  controls();
  resume();
  return queueBackup;
}
