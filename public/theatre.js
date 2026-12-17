import { capacity, original } from './packs.js';
import { packs, movieDigests } from './pack-index.js';
import { programmes } from './movie-library.js';

const size = bytes=>bytes.toLocaleString('en-GB');
const hex = checksum=>checksum.toString(16).toUpperCase().padStart(8,'0');
const titlesFor = id=>packs.get(id).clips.map(([title])=>title);
const searchable = value=>value.toLowerCase().replace(/[’']/g,'').trim();

export function theatre(connection,sync) {
  const open = document.getElementById('inside');
  const moviePacks = document.getElementById('moviePacks');
  const install = document.getElementById('installPack');
  const shelf = document.querySelector('#cinema .filmShelf select');
  const dialog = document.getElementById('theatre');
  const dismiss = dialog.querySelector('[data-close]');
  const connect = dialog.querySelector('#packConnect');
  const space = dialog.querySelector('#packSpace');
  const title = dialog.querySelector('#insideTitle');
  const status = dialog.querySelector('[role=status]');
  const clips = dialog.querySelector('#packClips');
  const details = dialog.querySelector('details');
  const list = details.querySelector('ul');
  const browser = dialog.querySelector('#packBrowser');
  const browse = dialog.querySelector('#browsePacks');
  const library = dialog.querySelector('#packLibrary');
  const cards = dialog.querySelector('#packList');
  const search = dialog.querySelector('#packSearch');
  const filter = dialog.querySelector('#packFilter');
  const count = dialog.querySelector('#packCount');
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
  let fromMovies=false;

  function selectClips(id) {
    shelf.value = id;
    shelf.dispatchEvent(new Event('change'));
  }

  function showLibrary(show) {
    title.textContent = show ? 'Movie pack library' : fromMovies ? 'Furby reactions' : 'What’s inside my Furby?';
    library.hidden = !show;
    info.hidden = show;
    browse.setAttribute('aria-expanded',String(show));
    browse.hidden = !inventory.library || (fromMovies && show);
    browse.textContent = show ? '‹ Back to reactions' : 'Movie pack library';
    restore.hidden = show || !inventory?.restore;
    if (!show) {
      status.textContent = inventory.message || inventory.id+' is active. Tap a number to hear a reaction. Let Furby finish before trying another.';
    } else if (fromMovies) {
      const installed = inventory.library.filter(item=>item.index!==undefined).length;
      const active = inventory.id ? inventory.id+' is active.' : 'No pack is active.';
      const summary = installed ? installed+' pack'+(installed===1?'':'s')+' installed. '+active : 'No packs installed yet.';
      const canSend = inventory.library.some(item=>item.kind==='upload');
      status.textContent = summary+(!canSend ? ' There’s no room for another pack.' :
        installed ? ' Choose On Furby to see installed packs or Send to Furby to add one.' :
        ' Choose With video, then Send to Furby to add reactions.');
    } else {
      status.textContent = 'Every pack has numbered reactions. Packs marked With video also work with the movie posters.';
    }
    dialog.querySelector('.guide-body').scrollTop = 0;
  }
  browse.onclick = ()=>showLibrary(library.hidden);

  function confirmPlan(item,button) {
    selected = item;
    previous = button;
    const {id,kind,bytes} = item;
    const upload = kind==='upload';
    browser.hidden = offer.hidden = footer.hidden = true;
    offer.setAttribute('aria-expanded','true');
    restore.hidden = plan.hidden = false;
    title.textContent = 'Movie pack setup';
    status.textContent = titlesFor(id).join(' · ');
    const heading = plan.querySelector('h3');
    if (upload && fromMovies) {
      heading.textContent = 'Send '+id+' to Furby?';
      start.textContent = 'Send & activate';
    } else if (upload) {
      heading.textContent = (button===offer?'Restore ':'Download ')+id+'?';
      start.textContent = button===offer ? 'Start restore' : 'Download & activate';
    } else {
      heading.textContent = 'Activate '+id+'?';
      start.textContent = 'Activate pack';
    }
    const change = inventory.id ? ' '+inventory.id+' stays stored but becomes inactive.' : '';
    const films = programmes.get(id);
    const playback = !films ? ' Play numbered reactions on Furby. This pack has no synced video.' :
      films.length < titlesFor(id).length ? ' Furby joins in for '+films.map(f=>f.title).join(', ')+'.' : '';
    plan.querySelector('p').textContent = (upload
      ? 'We’ll download the pack from media.furby-play.com ('+Math.ceil(bytes/1000)+' kB), send it to a free slot on Furby and check it before activation. This takes several minutes.'
      : 'Check the saved pack and activate it without downloading again. If the audio stays the same, restart Furby.')+change+playback;
    plan.querySelector('p + p').hidden = !upload;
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

  function filterCards() {
    const term = searchable(search.value);
    let matches = 0;
    for (const card of cards.children) {
      const {pack,group} = card.dataset;
      const type = programmes.has(pack) ? 'video' : 'toy';
      card.hidden = (!!filter.value && filter.value!==type && filter.value!==group) ||
        !searchable([pack,...titlesFor(pack)].join(' ')).includes(term);
      if (!card.hidden) matches++;
    }
    count.textContent = matches ? matches+' of '+cards.childElementCount+' packs' : 'No matches. Try another title or filter.';
  }
  search.oninput = filter.onchange = filterCards;

  function showCards(items,preferred) {
    filter.querySelector('[value=installed]').disabled = !inventory?.library;
    filter.querySelector('[value=upload]').disabled = !inventory?.library;
    if (filter.selectedOptions[0].disabled) filter.value = '';
    // Keep the TV selection and active pack in easy reach.
    const chosen = items.find(item=>item.id===preferred);
    const active = items.find(item=>item.status==='Active');
    if (chosen) showCard(chosen);
    if (active && active!==chosen) showCard(active);
    const rest = items.filter(item=>item!==chosen && item!==active);
    if (fromMovies) rest.sort((a,b)=>Number(b.index!==undefined)-Number(a.index!==undefined));
    for (const item of rest) showCard(item);
    filterCards();
  }

  function showCard(item) {
    const video = programmes.get(item.id);
    const names = titlesFor(item.id);
    const synced = video?.map(movie=>movie.title);
    const partial = video && video.length<names.length;
    const featured = synced?.[0] || names[0];
    const card = document.createElement('article');
    card.dataset.pack = item.id;
    card.dataset.group = item.kind==='upload' ? 'upload' : item.index!==undefined ? 'installed' : '';
    card.classList.toggle('toyOnly',!video);
    const art = document.createElementNS('http://www.w3.org/2000/svg','svg');
    art.setAttribute('aria-hidden','true');
    art.innerHTML = '<use href="posters.svg#'+(video?.[0].file || 'reaction')+'"/>';
    const heading = document.createElement('h3');
    heading.textContent = fromMovies ? featured : item.id;
    const detail = document.createElement('small');
    const status = item.kind==='activate' ? 'Installed' : item.status==='Available' ? 'Not installed' : item.status;
    detail.textContent = fromMovies
      ? [status,item.id,Math.ceil(item.bytes/1000)+' kB'].filter(Boolean).join(' · ')
      : item.status+' · '+size(item.bytes)+' bytes';
    const titles = document.createElement('p');
    const type = document.createElement('b');
    type.textContent = video ? 'With video' : 'Reactions only';
    titles.append(type,' · '+(synced || names).slice(fromMovies && !partial?1:0).join(' · '));
    if (partial) {
      const manual = document.createElement('b');
      manual.textContent = 'Reactions only';
      titles.append(document.createElement('br'),manual,' · '+names.filter(name=>!synced.includes(name)).join(' · '));
    }
    card.append(art,heading,detail,titles);
    if (item.kind) {
      const action = document.createElement('button');
      action.textContent = item.kind==='upload' ? (fromMovies?'Send to Furby':'Download') : 'Activate';
      action.setAttribute('aria-label',action.textContent+' '+(fromMovies?featured+' ':'')+item.id);
      action.onclick = ()=>confirmPlan(item,action);
      card.append(action);
    } else if (item.status==='Active') {
      card.classList.add('activePack');
      if (fromMovies) {
        const actions = document.createElement('div');
        if (video) {
          const play = document.createElement('button');
          play.textContent = 'Show clips';
          play.onclick = ()=>{ selectClips(item.id); close(); };
          actions.append(play);
        }
        const tryPack = document.createElement('button');
        tryPack.textContent = 'Try reactions';
        tryPack.onclick = ()=>{
          showLibrary(false);
          browse.focus({preventScroll:true});
        };
        actions.append(tryPack);
        card.append(actions);
      }
    } else if (item.status) {
      const full = document.createElement('strong');
      full.textContent = item.bytes>1048576 ? 'Needs a free 2 MB slot' : 'No free slot large enough';
      card.append(full);
    }
    cards.append(card);
  }

  function reset() {
    title.textContent = fromMovies ? 'Movie pack library' : 'What’s inside my Furby?';
    dismiss.disabled = false;
    connect.hidden = true;
    info.hidden = fromMovies;
    space.hidden = false;
    lifetime?.abort();
    clearTimeout(cooldown);
    clips.replaceChildren();
    list.replaceChildren();
    cards.replaceChildren();
    if (library.parentElement!==browser) info.before(library);
    inventory = selected = previous = null;
    running = interrupted = false;
    restore.hidden = progress.hidden = plan.hidden = browse.hidden = library.hidden = true;
    browser.hidden = offer.hidden = footer.hidden = false;
    offer.setAttribute('aria-expanded','false');
    details.open = false;
    details.hidden = true;
    footer.querySelector('small').textContent = 'Checking leaves Furby’s stored packs unchanged.';
    dialog.querySelector('.guide-body').scrollTop = 0;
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

  function showCatalogue() {
    title.textContent = 'Movie pack library';
    space.hidden = true;
    library.hidden = false;
    showCards(Array.from(movieDigests.keys(),id=>({id,bytes:packs.get(id).bytes})),shelf.value);
  }

  function preview() {
    // Repeated connection attempts only change the notice and button.
    if (connect.hidden) {
      reset();
      footer.hidden = true;
      connect.hidden = false;
      showCatalogue();
    }
    connect.textContent = document.querySelector('#connect span').textContent;
    status.textContent = document.getElementById('notice').textContent || (connection.busy
      ? 'Connecting… Keep Furby awake and nearby.'
      : 'Connect your Furby to send songs and reactions for these clips. You can still watch without a toy.');
  }
  connect.onclick = ()=>document.getElementById('connect').click();

  async function check(requested) {
    reset();
    lifetime = new AbortController();
    const {signal} = lifetime;
    again.disabled = true;
    status.textContent = 'Checking Furby’s saved songs and reactions…';
    const result = await connection.toy.checkPacks(signal);
    if (signal.aborted || !dialog.open) return;
    again.disabled = false;
    display(result || {message:'Couldn’t finish the check. Try again.'},requested);
  }

  function display(result,requested) {
    inventory = result;
    list.replaceChildren();
    clips.replaceChildren();
    cards.replaceChildren();
    browser.hidden = offer.hidden = false;
    offer.setAttribute('aria-expanded','false');
    if (result.library) {
      const {large,medium,small} = capacity(result.slots);
      space.textContent = (large+medium+small)+' of 14 slots free · '+large+' large, '+medium+' medium, '+small+' small';
      showCards(result.library,fromMovies && (requested || selected?.id || shelf.value || result.id));
    }
    if (result.restore) offer.textContent = result.restore.kind==='upload' ? 'Restore complete pack' : 'Activate saved pack';
    showLibrary(fromMovies && !!result.library);
    result.titles?.forEach(addClip);
    if (fromMovies && result.library) {
      // Recheck the exact offer before opening setup. A changed inventory
      // must never turn an install request into a different operation.
      const item = result.library.find(item=>item.id===requested);
      if (item?.kind==='upload') confirmPlan(item,cards.querySelector('[data-pack="'+item.id+'"] button'));
      return;
    }
    if (result.slots?.length) {
      details.hidden = false;
      result.slots.forEach(showPack);
      details.open = !result.id && !fromMovies;
    }
    if (!result.id && result.slots?.some(slot=>slot.pack?.shorter))
      footer.querySelector('small').textContent = 'Checking again reads Furby’s storage. It can’t resume a download.';
    if (fromMovies) {
      // Keep the warning, storage details and retry above the read-only list.
      footer.after(library);
      showCatalogue();
    }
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
    running = dismiss.disabled = false;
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
    running = dismiss.disabled = true;
    again.disabled = true;
    dialog.querySelector('.guide-body').scrollTop = 0;
    plan.hidden = details.hidden = true;
    progress.hidden = false;
    stop.textContent = selected.kind==='upload' ? (fromMovies?'Stop transfer':'Stop download') : 'Stop activation';
    progress.focus({preventScroll:true});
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
      running = dismiss.disabled = false;
      restore.hidden = progress.hidden = true;
      footer.hidden = again.disabled = false;
      search.value = filter.value = '';
      const video = programmes.has(result.id);
      if (fromMovies && video) selectClips(result.id);
      display(result);
      const next = !fromMovies ? 'Tap a number to hear a reaction.' :
        video ? 'Tap Show clips to watch with Furby.' : 'Tap Try reactions to hear your new pack.';
      status.textContent = result.id+' is verified and active! '+next+' If the audio hasn’t changed, restart Furby.';
      if (fromMovies) cards.querySelector('.activePack button').focus({preventScroll:true});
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
  function openDialog(movies,requested) {
    fromMovies = movies;
    search.value = filter.value = '';
    dismiss.setAttribute('aria-label',fromMovies?'Close movie pack library':'Close Inside Furby');
    dialog.showModal();
    sync();
    if (fromMovies && connection.state!=='connected') preview();
    else check(requested);
  }
  open.onclick = ()=>openDialog(false);
  moviePacks.onclick = ()=>openDialog(true);
  install.onclick = ()=>openDialog(true,install.value);
  again.onclick = ()=>check();
  dismiss.onclick = close;
  dialog.oncancel = event=>{
    if (running) event.preventDefault();
    else lifetime?.abort();
  };
  dialog.onclose = ()=>{ reset(); sync(); };
  document.addEventListener('visibilitychange',()=>{ if (document.hidden && dialog.open) close(); });
  window.addEventListener('pagehide',()=>{ if (dialog.open) close(); });
  return ()=>{
    open.hidden = connection.state!=='connected';
    if (!dialog.open) return;
    // Preserve the error and let the owner of the aborted job finish.
    if (running) return;
    if (interrupted) again.disabled = open.hidden;
    else if (fromMovies && open.hidden) preview();
    else if (fromMovies && !connect.hidden) check();
    else if (open.hidden) close();
  };
}
