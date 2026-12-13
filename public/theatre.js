import { capacity, original } from './packs.js';
import { programmes } from './movie-library.js';

const size = bytes=>bytes.toLocaleString('en-GB');
const hex = checksum=>checksum.toString(16).toUpperCase().padStart(8,'0');

export function theatre(connection,sync) {
  const open = document.getElementById('inside');
  const dialog = document.getElementById('theatre');
  const title = dialog.querySelector('#insideTitle');
  const status = dialog.querySelector('[role=status]');
  const clips = dialog.querySelector('#packClips');
  const details = dialog.querySelector('details');
  const list = details.querySelector('ul');
  const browser = dialog.querySelector('#packBrowser');
  const browse = dialog.querySelector('#browsePacks');
  const library = dialog.querySelector('#packLibrary');
  const cards = dialog.querySelector('#packList');
  const info = dialog.querySelector('#packInfo');
  const again = dialog.querySelector('#checkPacks');
  const restore = dialog.querySelector('#packRestore');
  const offer = dialog.querySelector('#offerRestore');
  const plan = dialog.querySelector('#restorePlan');
  const start = dialog.querySelector('#startRestore');
  const progress = dialog.querySelector('#restoreProgress');
  const bar = progress.querySelector('progress');
  const amount = progress.querySelector('#restoreAmount');
  const stop = progress.querySelector('#stopRestore');
  const footer = dialog.querySelector('.packFoot');
  let lifetime, cooldown, inventory, selected, previous, running=false, interrupted=false;

  function showLibrary(show) {
    title.textContent = show ? 'Movie pack library' : 'What’s inside my Furby?';
    library.hidden = !show;
    info.hidden = show;
    browse.setAttribute('aria-expanded',String(show));
    browse.textContent = show ? '‹ Back to reactions' : 'Movie pack library';
    restore.hidden = show || !inventory?.restore;
    status.textContent = show
      ? 'Movie Theatre switches packs automatically. If the audio doesn’t change, restart Furby.'
      : inventory.message || 'Tap a number to hear Furby’s part from a video. Let Furby finish before trying another.';
    dialog.querySelector('.guide-body').scrollTop = 0;
  }
  browse.onclick = ()=>showLibrary(library.hidden);

  function confirmPlan(item,button) {
    selected = item;
    previous = button;
    const {id,kind,bytes} = item;
    const upload = kind==='upload';
    const action = !upload ? 'Activate' : button===offer ? 'Restore' : 'Download';
    browser.hidden = offer.hidden = footer.hidden = true;
    offer.setAttribute('aria-expanded','true');
    restore.hidden = plan.hidden = false;
    title.textContent = 'Movie pack setup';
    status.textContent = programmes.get(id).map(movie=>movie.title).join(' · ');
    plan.querySelector('h3').textContent = action+' '+id+'?';
    const change = inventory.id ? ' '+inventory.id+' stays stored but becomes inactive.' : '';
    plan.querySelector('p').textContent = (upload
      ? 'Download '+size(bytes)+' bytes from GitHub into a free slot, verify and activate. Allow several minutes.'
      : 'Check the saved pack and activate it without downloading again. If the audio stays the same, restart Furby.')+change;
    plan.querySelector('p + p').hidden = !upload;
    start.textContent = !upload ? 'Activate pack' : button===offer ? 'Start restore' : 'Download & activate';
    dialog.querySelector('.guide-body').scrollTop = 0;
    dialog.querySelector('#cancelPlan').focus({preventScroll:true});
  }
  offer.onclick = ()=>confirmPlan(inventory.library.find(item=>item.id===original),offer);
  dialog.querySelector('#cancelPlan').onclick = ()=>{
    plan.hidden = true;
    browser.hidden = offer.hidden = footer.hidden = false;
    offer.setAttribute('aria-expanded','false');
    showLibrary(!library.hidden);
    previous.focus();
    previous.scrollIntoView({block:'nearest'});
  };

  function showCard(item) {
    const films = programmes.get(item.id);
    const card = document.createElement('article');
    card.dataset.pack = item.id;
    const art = document.createElementNS('http://www.w3.org/2000/svg','svg');
    art.setAttribute('aria-hidden','true');
    art.innerHTML = '<use href="posters.svg#'+films[0].file+'"/>';
    const heading = document.createElement('h3');
    heading.textContent = item.id;
    const detail = document.createElement('small');
    detail.textContent = item.status+' · '+size(item.bytes)+' bytes';
    const titles = document.createElement('p');
    titles.textContent = films.map(movie=>movie.title).join(' · ');
    card.append(art,heading,detail,titles);
    if (item.kind) {
      const action = document.createElement('button');
      action.textContent = item.kind==='upload' ? 'Download' : 'Activate';
      action.setAttribute('aria-label',action.textContent+' '+item.id);
      action.onclick = ()=>confirmPlan(item,action);
      card.append(action);
    } else if (item.status==='Active') card.className='activePack';
    else {
      const full = document.createElement('strong');
      full.textContent = 'No free slot large enough';
      card.append(full);
    }
    cards.append(card);
  }

  function reset() {
    title.textContent = 'What’s inside my Furby?';
    lifetime?.abort();
    clearTimeout(cooldown);
    clips.replaceChildren();
    list.replaceChildren();
    cards.replaceChildren();
    inventory = selected = previous = null;
    running = interrupted = false;
    restore.hidden = progress.hidden = plan.hidden = browse.hidden = library.hidden = true;
    browser.hidden = offer.hidden = footer.hidden = false;
    offer.setAttribute('aria-expanded','false');
    details.open = false;
    details.hidden = true;
  }

  function showPack(slot) {
    const item = document.createElement('li');
    const pack = slot.pack;
    const name = document.createElement('b');
    const copy = pack && pack.catalogueId!==pack.id && !pack.issue;
    name.textContent = (copy ? pack.catalogueId+' · Installed copy' : pack?.id || 'Slot '+slot.index)+' · '+(slot.active?'Active':'Stored');
    item.append(name);
    if (pack) {
      const info = document.createElement('small');
      if (pack.shorter) {
        const amount = document.createElement('div');
        const ratio = pack.bytes / pack.expectedBytes;
        const percent = ratio>0 && ratio<.01 ? '<1' : Math.min(99,Math.round(100*ratio));
        amount.className = 'packSize';
        amount.textContent = percent+'% of the expected size';
        const meter = document.createElement('meter');
        meter.max = pack.expectedBytes;
        meter.value = pack.bytes;
        meter.setAttribute('aria-label',pack.id+' stored bytes');
        amount.append(meter);
        item.append(amount);
        info.textContent = size(pack.bytes)+' of '+size(pack.expectedBytes)+' bytes · Checksum '+hex(pack.checksum);
      } else {
        const actual = size(pack.bytes)+' bytes · '+hex(pack.checksum);
        info.textContent = [pack.issue,actual].filter(Boolean).join(' · ');
        if (pack.expectedBytes!==undefined &&
            (pack.bytes!==pack.expectedBytes || pack.checksum!==pack.expectedChecksum)) {
          info.append(document.createElement('br'),'Catalogue · '+size(pack.expectedBytes)+' bytes · '+hex(pack.expectedChecksum));
        }
      }
      if (!slot.active && pack.titles.length) {
        const titles = document.createElement('div');
        titles.textContent = pack.titles.map(c=>c.title).join(' · ');
        item.append(titles);
      }
      if (copy) info.prepend(pack.id+' · ');
      item.append(info);
    } else item.append(' · Unread');
    list.append(item);
  }

  function addClip({title,count},index) {
    const row = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = title;
    row.append(heading);
    const {signal} = lifetime;
    for (let n=0;n<count;n++) {
      const button = document.createElement('button');
      button.textContent = '▶ '+(n+1);
      button.setAttribute('aria-label',title+', reaction '+(n+1));
      button.onclick = ()=>{
        if (signal.aborted || !dialog.open || document.hidden) return;
        connection.toy.playReaction(index,n,signal);
        button.classList.add('playing');
        const buttons = clips.querySelectorAll('button');
        for (const b of buttons) b.disabled = true;
        cooldown = setTimeout(()=>{
          button.classList.remove('playing');
          for (const b of buttons) b.disabled = false;
        },1500);
      };
      row.append(button);
    }
    clips.append(row);
  }

  async function check() {
    reset();
    lifetime = new AbortController();
    const {signal} = lifetime;
    again.disabled = true;
    status.textContent = 'Checking Furby’s saved songs and reactions…';
    const result = await connection.toy.checkPacks(signal);
    if (signal.aborted || !dialog.open) return;
    again.disabled = false;
    if (!result) {
      status.textContent = 'Couldn’t finish the check. Try again.';
      return;
    }
    display(result);
  }

  function display(result) {
    inventory = result;
    list.replaceChildren();
    clips.replaceChildren();
    cards.replaceChildren();
    browser.hidden = offer.hidden = false;
    offer.setAttribute('aria-expanded','false');
    browse.hidden = !result.library;
    if (result.library) {
      const {large,small} = capacity(result.slots);
      dialog.querySelector('#packSpace').textContent = (large+small)+' of 14 slots free. '+large+' large, '+small+' small.';
      result.library.forEach(showCard);
    }
    if (result.restore) offer.textContent = result.restore.kind==='upload' ? 'Restore complete pack' : 'Activate saved pack';
    showLibrary(false);
    if (result.slots?.length) {
      details.hidden = false;
      result.slots.forEach(showPack);
      details.open = !result.id;
    }
    dialog.querySelector('.packFoot small').textContent = !result.id && result.slots?.some(slot=>slot.pack?.shorter)
      ? 'Checking again reads Furby’s storage. It can’t resume a download.'
      : 'Checking leaves Furby’s stored packs unchanged.';
    result.titles?.forEach(addClip);
  }

  function updateProgress(message,sent,total,elapsed) {
    if (message!==status.textContent) status.textContent = message;
    if (total) {
      bar.max = total;
      bar.value = sent;
      amount.textContent = Math.floor(100*sent/total)+'% sent · '+size(sent)+' of '+size(total)+' bytes';
      if (elapsed>=1000 && sent<total) {
        const seconds = Math.ceil((total-sent)*elapsed/(sent*1000));
        const remaining = seconds<60 ? seconds+' s' : Math.ceil(seconds/60)+' min';
        amount.textContent += ' · '+(sent/elapsed).toFixed(1)+' kB/s · about '+remaining+' left';
      }
    } else {
      bar.removeAttribute('value');
      amount.textContent = 'Keep this tab open and Furby nearby.';
    }
  }
  function failed(message) {
    running = false;
    interrupted = true;
    restore.hidden = true;
    footer.hidden = false;
    again.disabled = connection.state!=='connected';
    status.textContent = message;
    footer.querySelector('small').textContent = 'Check again before retrying. A partial copy may remain.';
  }
  stop.onclick = ()=>{
    lifetime.abort();
    failed('Pack change stopped. Any file already sent may still be saved on Furby.');
  };
  start.onclick = async()=>{
    if (running || plan.hidden || restore.hidden || !dialog.open || document.hidden) return;
    const {signal} = lifetime;
    running = true;
    again.disabled = true;
    dialog.querySelector('.guide-body').scrollTop = 0;
    plan.hidden = details.hidden = true;
    progress.hidden = false;
    stop.textContent = selected.kind==='upload' ? 'Stop download' : 'Stop activation';
    let lock;
    try {
      navigator.wakeLock?.request('screen').then(lease=>{
        if (running && lifetime.signal===signal) lock=lease;
        else lease.release();
      }).catch(()=>{});
      const result = await connection.toy.changePack(selected.id,selected.kind,signal,(...args)=>{
        if (!signal.aborted) updateProgress(...args);
      });
      if (signal.aborted) return;
      running = false;
      restore.hidden = progress.hidden = true;
      footer.hidden = again.disabled = false;
      display(result);
      status.textContent = result.id+' is verified and active! Tap a number to hear a reaction. If the audio hasn’t changed, restart Furby.';
      dialog.querySelector('.guide-body').scrollTop = 0;
    } catch (error) {
      if (!signal.aborted) failed(error.message);
    } finally {
      lock?.release().catch(()=>{});
    }
  };

  function close() {
    reset();
    dialog.close();
  }
  open.onclick = ()=>{
    dialog.showModal();
    sync();
    check();
    dialog.querySelector('.guide-body').scrollTop = 0;
  };
  again.onclick = check;
  dialog.querySelector('[data-close]').onclick = close;
  dialog.oncancel = ()=>lifetime?.abort();
  dialog.onclose = ()=>{ reset(); sync(); };
  document.addEventListener('visibilitychange',()=>{ if (document.hidden && dialog.open) close(); });
  window.addEventListener('pagehide',()=>{ if (dialog.open) close(); });
  return ()=>{
    open.hidden = connection.state!=='connected';
    if (!dialog.open) return;
    // Preserve the error and let the owner of the aborted job finish.
    if (running) return;
    if (interrupted) again.disabled = open.hidden;
    else if (open.hidden) close();
  };
}
