const size = bytes=>bytes.toLocaleString('en-GB');
const hex = checksum=>checksum.toString(16).toUpperCase().padStart(8,'0');

export function theatre(connection,sync) {
  const open = document.getElementById('inside');
  const dialog = document.getElementById('theatre');
  const status = dialog.querySelector('[role=status]');
  const clips = dialog.querySelector('#packClips');
  const details = dialog.querySelector('details');
  const list = details.querySelector('ul');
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
  let lifetime, cooldown, running=false, interrupted=false;

  function confirmPlan(show) {
    offer.hidden = show;
    offer.setAttribute('aria-expanded',String(show));
    plan.hidden = !show;
    footer.hidden = show;
  }
  offer.onclick = ()=>{
    confirmPlan(true);
    plan.scrollIntoView({block:'nearest'});
  };
  dialog.querySelector('#cancelPlan').onclick = ()=>confirmPlan(false);

  function reset() {
    lifetime?.abort();
    clearTimeout(cooldown);
    clips.replaceChildren();
    list.replaceChildren();
    running = interrupted = false;
    restore.hidden = progress.hidden = true;
    confirmPlan(false);
    details.open = false;
    details.hidden = true;
  }

  function showPack(slot) {
    const item = document.createElement('li');
    const pack = slot.pack;
    const name = document.createElement('b');
    const copy = pack && pack.catalogueId!==pack.id && !pack.issue;
    name.textContent = (copy ? pack.catalogueId+' · Restored copy' : pack?.id || 'Slot '+slot.index)+' · '+(slot.active?'Active':'Stored');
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
    if (result.restore) {
      const upload = result.restore.kind==='upload';
      restore.hidden = false;
      offer.textContent = upload ? 'Restore complete pack' : 'Activate saved pack';
      plan.querySelector('h3').textContent = upload ? 'Restore TU011010?' : 'Activate TU011010?';
      plan.querySelector('p').textContent = upload ?
        'Download the original English pack from GitHub, send a new copy to Furby and activate it after checking it. The partial copy stays on Furby. This can take several minutes.' :
        'Furby already has a complete copy. Check it again and activate its theatre reactions.';
      plan.querySelector('p + p').hidden = !upload;
      start.textContent = upload ? 'Start restore' : 'Activate pack';
    }
    if (result.slots?.length) {
      details.hidden = false;
      result.slots.forEach(showPack);
      details.open = !result.id;
    }
    dialog.querySelector('.packFoot small').textContent = !result.id && result.slots?.some(slot=>slot.pack?.shorter)
      ? 'Checking again reads Furby’s storage. It can’t resume a download.'
      : 'Checking leaves Furby’s stored packs unchanged.';
    status.textContent = result.message || 'Tap a number to hear Furby’s part from a video. Let Furby finish before trying another.';
    result.titles?.forEach(addClip);
  }

  function updateProgress(message,sent,total) {
    if (message!==status.textContent) status.textContent = message;
    if (total) {
      bar.max = total;
      bar.value = sent;
      amount.textContent = Math.floor(100*sent/total)+'% sent · '+size(sent)+' of '+size(total)+' bytes';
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
    failed('Restore stopped. A file already sent may still be saved on Furby.');
  };
  start.onclick = async()=>{
    if (running || plan.hidden || restore.hidden || !dialog.open || document.hidden) return;
    const {signal} = lifetime;
    running = true;
    again.disabled = true;
    dialog.querySelector('.guide-body').scrollTop = 0;
    plan.hidden = details.hidden = true;
    progress.hidden = false;
    let lock;
    try {
      navigator.wakeLock?.request('screen').then(lease=>{
        if (running && lifetime.signal===signal) lock=lease;
        else lease.release();
      }).catch(()=>{});
      const result = await connection.toy.restorePack(signal,(...args)=>{
        if (!signal.aborted) updateProgress(...args);
      });
      if (signal.aborted) return;
      running = false;
      restore.hidden = true;
      footer.hidden = again.disabled = false;
      list.replaceChildren();
      display(result);
      status.textContent = 'TU011010 is verified and active! Tap a number to hear a reaction.';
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
