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
  let lifetime, cooldown;

  function reset() {
    lifetime?.abort();
    clearTimeout(cooldown);
    clips.replaceChildren();
    list.replaceChildren();
    details.open = false;
    details.hidden = true;
  }

  function showPack(slot) {
    const item = document.createElement('li');
    const pack = slot.pack;
    const name = document.createElement('b');
    name.textContent = (pack?.id || 'Slot '+slot.index)+' · '+(slot.active?'Active':'Stored');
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
    if (result.slots?.length) {
      details.hidden = false;
      result.slots.forEach(showPack);
      details.open = !result.id;
    }
    dialog.querySelector('.packFoot small').textContent = result.slots?.some(slot=>slot.pack?.shorter)
      ? 'Checking again reads Furby’s storage. It can’t resume a download.'
      : 'Checking leaves Furby’s stored packs unchanged.';
    status.textContent = result.message || 'Tap a number to hear Furby’s part from a video. Let Furby finish before trying another.';
    result.titles?.forEach(addClip);
  }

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
  dialog.onclose = ()=>{ reset(); sync(); };
  document.addEventListener('visibilitychange',()=>{ if (document.hidden && dialog.open) close(); });
  window.addEventListener('pagehide',()=>{ if (dialog.open) close(); });
  return ()=>{
    open.hidden = connection.state!=='connected';
    if (open.hidden && dialog.open) close();
  };
}
