import { outfitArt } from './outfit-art.js';
import { meadowAppearance, headArt, coatArt } from './art.js';
import { theatreMedia } from './theatre-media.js';
import { programmes, movies, newMovies, videoOnly } from './movie-library.js';

// Only synced tracks count. Some packs also contain manual reactions for
// the same title. Prefer any verified copy over offering a new transfer.
export function moviePack(movie,inventory,preferred) {
  if (!movie.tracks.size || !inventory?.library) return;
  const matches = inventory.library.filter(item=>movie.tracks.has(item.id));
  const active = matches.find(item=>item.id===inventory.id);
  if (active) return active;
  const chosen = matches.find(item=>item.id===preferred);
  for (const kind of ['activate','upload']) {
    const pack = chosen?.kind===kind ? chosen : matches.find(item=>item.kind===kind);
    if (pack) return pack;
  }
}

// Use media time so loading and buffering don't advance the performance.
// Drop missed reactions rather than sending a burst after a seek or slow frame.
export function followMovie(video, cues, react) {
  let frame, pending, next=0, finished=false;
  function pause() {
    cancelAnimationFrame(frame);
    video.ontimeupdate = null;
    pending?.abort();
  }
  function send(part) {
    pending?.abort();
    const cue = pending = new AbortController();
    // A busy Bluetooth writer mustn't play an old line over the next one.
    const expiry = setTimeout(()=>cue.abort(),400);
    Promise.resolve(react(part,cue.signal)).finally(()=>clearTimeout(expiry));
  }
  // Native playback can keep advancing while animation frames slow down.
  // Both events consume the same cursor so a cue can only be sent once.
  function advance() {
    if (video.paused || video.seeking || video.ended) return;
    const time = video.currentTime;
    while (next<cues.length && cues[next]<=time) {
      if (time-cues[next]<0.4) send(next);
      next++;
    }
  }
  function tick() {
    advance();
    if (next<cues.length) frame = requestAnimationFrame(tick);
  }
  function start() {
    if (video.ontimeupdate) return;
    video.ontimeupdate = advance;
    tick();
  }
  video.onplaying = ()=>{
    if (finished) next = 0;
    finished = false;
    start();
  };
  video.onpause = video.onwaiting = video.onseeking = pause;
  function align() {
    pause();
    next = cues.filter(time=>time<video.currentTime).length;
    if (!video.paused) start();
  }
  video.onseeked = align;
  video.onended = ()=>{
    if (finished) return;
    pause();
    finished = true;
    send(cues.length);
  };
  // A new Bluetooth session may join a movie already in progress.
  if (video.currentTime>0 || video.paused===false) align();
  return ()=>{
    pause();
    video.onplaying = video.onpause = video.onwaiting = video.onseeking =
      video.onseeked = video.onended = null;
  };
}

// Draw each row between two perspective lines so the illuminated tiles meet
// the same horizon on Safari and Chromium.
function floorTiles() {
  let tiles = '';
  const edges = [[0,145],[56,174],[147,218],[280,274]];
  for (let row=0; row<edges.length-1; row++) {
    const [y,w] = edges[row], [bottom,width] = edges[row+1];
    for (let col=-4; col<4; col++) {
      tiles += `<path d="M${col*w} ${y}h${w}L${(col+1)*width} ${bottom}h-${width}Z"/>`;
    }
  }
  return `<svg viewBox="-540 0 1080 280" preserveAspectRatio="none">${tiles}</svg>`;
}

// The garden friends face the screen. Keep their individual silhouettes,
// with cool rim light from the TV and a warm reflection from the floor.
function spectator(index) {
  const look=meadowAppearance(index);
  const {coat,accent:shade}=look;
  return `<div class="spectator">
    <svg viewBox="0 0 180 170">
      <defs>
        <radialGradient id="coat${index}" cx=".35" cy=".22" r=".8">
          <stop stop-color="#deffff"/><stop offset=".24" stop-color="${coat}"/>
          <stop offset=".65" stop-color="${shade}"/><stop offset="1" stop-color="#241040"/>
        </radialGradient>
      </defs>
      <g fill="url(#coat${index})" stroke="${shade}" stroke-width="3">
        <g class="tuft">${headArt(look)}</g>
        <ellipse cx="55" cy="147" rx="22" ry="12"/><ellipse cx="125" cy="147" rx="22" ry="12"/>
        <path d="M90 35C47 35 25 65 22 101Q17 156 90 153Q163 156 158 101C155 65 133 35 90 35"/>
      </g>
      <g opacity=".42">${coatArt(look)}</g>
      <path d="M31 77Q55 15 124 45Q58 26 31 77" fill="#ccffff" opacity=".8"/>
      <path d="M39 130Q76 162 139 138Q74 166 39 130" fill="${coat}" opacity=".42"/>
      <path d="m56 80 7 6 4-10m22 26 6 6 5-8m14-36 6 5 2-7m1 54 5 5 5-8m-81 0 7 6 2-7" stroke="white" stroke-width="4" stroke-linecap="round" fill="none" opacity=".17"/>
      ${outfitArt(look.outfit,true)}
    </svg><i>♫</i><i>♪</i></div>`;
}

export function cinema(connection,gardenFriends) {
  const room = document.getElementById('cinema');
  const find = selector=>room.querySelector(selector);
  const posters = find('.posters');
  const screen = find('.screen');
  const bill = find('.bill');
  const loading = find('.loadingFilm');
  const switchPanel = find('.movieSwitch');
  const back = find('[data-close]');
  const error = find('.movieError');
  const mode = find('.movieMode');
  const shelf = find('.filmShelf select');
  let scan, checking, inventory, download, video, currentMovie, watchOnly, stopFollowing;
  let page=0, lastButton;
  let chosenShelf;
  const shelves = new Map([['',movies],['new',newMovies],['video-only',videoOnly],...programmes]);
  shelf.add(new Option('All '+movies.length+' clips',''));
  const onFurby = new Option('On Furby','installed');
  shelf.add(new Option(newMovies.length+' new clips','new'));
  shelf.add(new Option('Video only · '+videoOnly.length+' clips','video-only'));
  for (const [id,films] of programmes)
    shelf.add(new Option(id+' · '+films[0].title,id));
  find('.danceFloor').innerHTML = floorTiles();

  function menu() {
    room.classList.remove('dancing','showing');
    back.hidden = true;
    loading.hidden = true;
    bill.hidden = false;
    updateMode();
    if (!room.hidden && lastButton?.isConnected) lastButton.focus({preventScroll:true});
  }
  function stop() {
    download?.abort();
    download = null;
    stopFollowing?.();
    stopFollowing = null;
    if (video) {
      video.onerror = null;
      video.pause();
      URL.revokeObjectURL(video.src);
      video.removeAttribute('src');
      video.load();
      video.remove();
      video = currentMovie = null;
    }
    error.hidden = true;
    menu();
  }

  function reaction(movie) {
    if (!movie.tracks.size) return ['only','Video only'];
    if (checking) return ['checking','Checking…'];
    if (!scan) return ['offline','Furby offline'];
    if (!inventory?.library) return ['unknown','Unchecked'];
    const pack = moviePack(movie,inventory,shelf.value);
    if (!pack) return ['full','No space'];
    if (pack.kind==='upload') return ['install','Install pack',pack.id];
    if (pack.kind==='activate') return ['switch','Switch pack',pack.id];
    return ['active','Furby reacts',pack.id];
  }

  function updateMode() {
    const playing = video && !video.hidden;
    const active = inventory?.id;
    if (playing && (watchOnly || !currentMovie.tracks.size)) mode.textContent = 'Video only · No Furby reactions';
    else if (checking) mode.textContent = 'Checking Furby’s packs…';
    else if (!scan) mode.textContent = playing ? 'Video only · Furby disconnected' : 'Video only · Connect Furby for reactions';
    else if (!inventory?.library) mode.textContent = 'Video only · Couldn’t check packs';
    else if (playing) {
      const [state,,id] = reaction(currentMovie);
      mode.textContent = state==='active' ? 'Furby reacts · '+id :
        state==='full' ? 'Video only · No space for a pack' :
        state==='switch' ? 'Video only · '+id+' inactive' : 'Video only · '+id+' missing';
    } else {
      const count = inventory.library.filter(item=>item.index!==undefined).length;
      const status = !active ? 'No active pack' : active+' active'+(programmes.has(active)?'':' (manual only)');
      mode.textContent = count ? status+' · '+count+' pack'+(count===1?'':'s')+' installed' : 'No packs installed on Furby';
    }
  }

  function focusPoster(file) {
    if (room.hidden || document.hidden || bill.hidden) return;
    const poster = posters.querySelector('[data-film="'+file+'"]');
    (poster || shelf).focus({preventScroll:true});
  }

  // Opening setup pauses playback and hides the opener. Capture the film
  // before then so closing the dialog can focus its replacement poster.
  find('#installPack').addEventListener('click',()=>{
    const file = lastButton.dataset.film;
    document.getElementById('theatre').addEventListener('close',()=>focusPoster(file),{once:true});
  },{capture:true});

  function showPage(number) {
    const focused = posters.contains(document.activeElement) && document.activeElement.dataset.film;
    const list = shelves.get(shelf.value) || movies;
    const pages = Math.ceil(list.length/3);
    page = Math.min(number,pages-1);
    find('.prevFilm').disabled = page===0;
    find('.nextFilm').disabled = page===pages-1;
    find('.filmShelf span').textContent = (page+1)+' / '+pages;
    posters.replaceChildren();
    for (const movie of list.slice(page*3,page*3+3)) {
      const button = document.createElement('button');
      button.dataset.film = movie.file;
      const [state,label,id] = reaction(movie);
      button.dataset.reaction = state;
      const joins = state==='active' || state==='switch';
      button.classList.toggle('withToy',joins);
      button.classList.toggle('switchPack',state==='switch');
      const detail = label+(id?' · '+id:'');
      button.title = detail;
      button.setAttribute('aria-label','Play '+movie.title+(joins?' with Furby':'')+' · '+detail);
      button.innerHTML = `<span><svg aria-hidden="true"><use href="posters.svg#${movie.file}"/></svg><small>0:${movie.seconds}</small><b>${label}</b></span>${movie.title}`;
      button.onclick = ()=>play(movie,button);
      posters.append(button);
    }
    if (focused) focusPoster(focused);
  }
  function browse(number) {
    error.hidden = true;
    chosenShelf = shelf.value;
    showPage(number);
  }
  shelf.onchange = ()=>browse(0);
  find('.nextFilm').onclick = ()=>browse(page+1);
  find('.prevFilm').onclick = ()=>browse(page-1);

  function failed() {
    stop();
    error.textContent = 'Couldn’t load the clip. Tap it to retry.';
    error.hidden = false;
  }

  function joinMovie() {
    if (!video || video.hidden || watchOnly || stopFollowing) return;
    const track = currentMovie.tracks.get(inventory?.id);
    if (!track) return;
    const {signal} = scan;
    stopFollowing = followMovie(video,track.cues,(part,pending)=>{
      if (!signal.aborted && !room.hidden && !document.hidden)
        return connection.toy.playReaction(track.index,part,signal,pending);
    });
  }

  // The toy may have a reactions-only pack active. Keep it until the
  // player confirms a switch, even if the video finished loading first.
  function confirmPack(movie,pack,signal,cancel) {
    const upload = pack.kind==='upload';
    const active = inventory.id;
    loading.hidden = true;
    switchPanel.hidden = false;
    switchPanel.querySelector('p').textContent = upload
      ? 'Furby needs pack '+pack.id+' to react to '+movie.title+'. Install it or watch without reactions?'
      : 'Switch to installed pack '+pack.id+' so Furby can react?'+(active?' '+active+' will stay stored but become inactive.':'');
    const [first,activate,install] = switchPanel.querySelectorAll('button');
    first.textContent = upload ? 'Watch only' : 'Cancel';
    activate.hidden = upload;
    install.hidden = !upload;
    install.value = pack.id;
    first.focus({preventScroll:true});
    return new Promise(resolve=>{
      function finish(approved) {
        switchPanel.hidden = true;
        first.onclick = activate.onclick = null;
        signal.removeEventListener('abort',decline);
        cancel.removeEventListener('abort',decline);
        resolve(approved);
      }
      const decline = ()=>finish(false);
      const proceed = ()=>finish(true);
      first.onclick = upload ? proceed : decline;
      activate.onclick = proceed;
      signal.addEventListener('abort',decline);
      cancel.addEventListener('abort',decline);
    });
  }

  async function loadMovie(movie,task) {
    loading.textContent = 'Loading '+movie.title+'…';
    loading.hidden = false;
    const timeout = setTimeout(failed,60000);
    task.signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true});
    try {
      // Give Safari a verified MP4 blob.
      const response = await fetch(theatreMedia+movie.file+'.mp4',{
        signal:task.signal, credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
        integrity:'sha256-'+movie.hash
      });
      if (!response.ok) throw Error();
      return await response.arrayBuffer();
    } catch {
      if (!task.signal.aborted) failed();
      return;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function play(movie,button) {
    stop();
    chosenShelf = shelf.value;
    lastButton = button;
    room.classList.add('showing');
    bill.hidden = true;
    back.hidden = false;
    back.focus({preventScroll:true});
    const task = download = new AbortController();
    // Offer a known missing pack before spending data on the video.
    let bytes;
    if (moviePack(movie,inventory,shelf.value)?.kind!=='upload') {
      bytes = await loadMovie(movie,task);
      if (task.signal.aborted || room.hidden) return;
    }
    // The download can finish before the slot scan. Wait for its verdict
    // before choosing the track, including clips with a cue at time zero.
    if (checking && movie.tracks.size) {
      loading.textContent = 'Checking Furby’s reactions…';
      await checking;
      if (task.signal.aborted || room.hidden) return;
    }
    // Switch only after a deliberate play and successful MP4 download.
    // Never upload a missing pack or activate one just for browsing.
    const pack = moviePack(movie,inventory,shelf.value);
    if (pack?.kind) {
      const {signal} = scan;
      if (!await confirmPack(movie,pack,signal,task.signal)) {
        if (!task.signal.aborted) stop();
        return;
      }
      if (signal.aborted || task.signal.aborted) return;
    }
    if (!bytes) {
      bytes = await loadMovie(movie,task);
      if (task.signal.aborted || room.hidden) return;
    }
    if (pack?.kind==='activate') {
      const {signal} = scan;
      loading.hidden = false;
      loading.textContent = 'Switching Furby to '+pack.id+'…';
      try {
        const result = await connection.toy.changePack(pack.id,'activate',signal,()=>{},task.signal);
        if (signal.aborted) return;
        updatePacks(result);
      } catch {
        if (!signal.aborted) {
          clearPacks();
          sync();
        }
        if (!task.signal.aborted) {
          stop();
          error.textContent = 'Couldn’t switch packs. Check Furby packs and retry.';
          error.hidden = false;
        }
        return;
      }
      if (task.signal.aborted || room.hidden) return;
    }
    const player = video = document.createElement('video');
    player.controls = player.playsInline = true;
    player.setAttribute('aria-label',movie.title);
    player.onerror = failed;
    player.src = URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
    currentMovie = movie;
    // Opening setup cancels this playback task. Reaching here after an
    // install offer means “Watch only”, even if Furby reconnects mid-clip.
    watchOnly = pack?.kind==='upload';
    updateMode();
    joinMovie();
    const dance = ()=>room.classList.add('dancing');
    const rest = ()=>room.classList.remove('dancing');
    player.addEventListener('playing',dance);
    for (const event of ['pause','waiting','seeking']) player.addEventListener(event,rest);
    player.addEventListener('ended',()=>{
      // Keep the last queued reaction alive until the next selection or exit.
      if (video!==player) return;
      player.hidden = true;
      menu();
    },{once:true});
    loading.hidden = true;
    screen.append(player);
    player.focus({preventScroll:true});
    try {
      await player.play();
    } catch (e) {
      // Safari may need a fresh tap on the native controls after downloading.
      if (player===video && e.name!=='NotAllowedError' && e.name!=='AbortError') failed();
    }
  }

  function clearPacks() {
    if (!scan) return;
    scan.abort();
    scan = checking = null;
    stopFollowing?.();
    stopFollowing = null;
    updatePacks();
  }

  function sync() {
    if (room.hidden) return;
    if (document.hidden || document.querySelector('dialog[open]')) return pause();
    if (connection.state!=='connected') {
      clearPacks();
      updateMode();
      return;
    }
    if (scan) return;
    const {signal} = scan = new AbortController();
    checking = checkPack(signal);
    updateMode();
    showPage(page);
  }
  async function checkPack(signal) {
    const result = await connection.toy.checkPacks(signal);
    if (signal.aborted) return;
    checking = null;
    updatePacks(result);
    joinMovie();
  }
  function updatePacks(result) {
    inventory = result;
    const library = result?.library || [];
    const installed = library.filter(item=>item.index!==undefined && programmes.has(item.id));
    const clips = movies.filter(movie=>installed.some(item=>movie.tracks.has(item.id)));
    if (clips.length) {
      shelves.set('installed',clips);
      onFurby.textContent = 'On Furby · '+clips.length+' clips';
      if (!onFurby.parentElement) shelf.add(onFurby,1);
    } else {
      onFurby.remove();
      shelves.delete('installed');
    }
    for (const option of shelf.options) {
      const films = programmes.get(option.value);
      if (!films) continue;
      const item = library.find(item=>item.id===option.value);
      const status = !item ? '' : item.id===result.id ? 'Active' :
        item.kind==='activate' ? 'Installed' : !item.kind ? 'No space' :
        item.status==='Available' ? 'Not installed' : item.status;
      option.textContent = [status,option.value,films[0].title].filter(Boolean).join(' · ');
    }
    // Reattaching On Furby can restore its old selected state. Honour the
    // latest choice, including All clips, even after a temporary disconnect.
    const preferred = programmes.has(result?.id) ? result.id : installed[0]?.id;
    const selection = chosenShelf ?? preferred;
    shelf.value = shelves.has(selection) ? selection : '';
    updateMode();
    if (!room.hidden) showPage(page);
  }
  function pause() {
    lastButton = null;
    clearPacks();
    stop();
  }
  function show(visible) {
    if (!visible && room.hidden) return;
    room.hidden = !visible;
    if (!visible) return pause();
    const present = gardenFriends();
    find('.audience').innerHTML = [2,1,0,3,5,4].map(i=>present[i]).filter(i=>i!==undefined).map(spectator).join('');
    chosenShelf = undefined;
    shelf.value = '';
    showPage(0);
    sync();
  }
  back.onclick = stop;
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape' && !back.hidden && !document.querySelector('dialog[open]')) stop();
  });
  return {show, sync, pause};
}
