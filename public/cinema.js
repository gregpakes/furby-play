import { outfitArt } from './outfit-art.js';
import { meadowAppearance, headArt, coatArt } from './art.js';
import { theatreMedia } from './theatre-media.js';
import { programmes, movies, newMovies, videoOnly } from './movie-library.js';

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
  const inWorld = ()=>document.body.classList.contains('meadowMovies');
  let scan, checking, activePack, download, video, currentMovie, stopFollowing;
  const installed = new Set();
  let page=0, lastButton;
  let browsing = false;
  const shelves = new Map([['',movies],['new',newMovies],['video-only',videoOnly],...programmes]);
  shelf.add(new Option('All '+movies.length+' clips',''));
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

  // Keep the current track for shared clips. Otherwise prefer the shelf
  // the player chose, then the first verified alternative in catalogue order.
  function packFor(movie) {
    if (movie.tracks.has(activePack)) return activePack;
    if (installed.has(shelf.value) && movie.tracks.has(shelf.value)) return shelf.value;
    return [...movie.tracks.keys()].find(id=>installed.has(id));
  }

  function showPage(number) {
    const list = shelves.get(shelf.value) || movies;
    const pages = Math.ceil(list.length/3);
    page = number;
    find('.prevFilm').disabled = page===0;
    find('.nextFilm').disabled = page===pages-1;
    find('.filmShelf span').textContent = (page+1)+' / '+pages;
    posters.replaceChildren();
    for (const movie of list.slice(page*3,page*3+3)) {
      const button = document.createElement('button');
      button.dataset.film = movie.file;
      const target = packFor(movie);
      const joins = !!target;
      if (joins && target!==activePack) {
        button.classList.add('switchPack');
        button.title = 'Switch to '+target;
      }
      button.classList.toggle('withToy',joins);
      button.setAttribute('aria-label','Play '+movie.title+(joins?' with Furby':!movie.tracks.size?' · video only':'')+
        (joins && target!==activePack?' · switch to '+target:''));
      button.innerHTML = `<span><svg aria-hidden="true"><use href="posters.svg#${movie.file}"/></svg><small>0:${movie.seconds}</small></span>${movie.title}`;
      button.onclick = ()=>play(movie,button);
      posters.append(button);
    }
    if (!installed.size) return;
    if (posters.querySelector('.switchPack')) mode.textContent = '♪ Choose a clip to switch packs';
    else if (posters.querySelector('.withToy')) mode.textContent = 'Furby is ready for clips marked ♪';
    else mode.textContent = 'Video only · Choose '+preferredVideo()+' for ♪';
  }
  function browse(number) {
    error.hidden = true;
    browsing = true;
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
    if (!video || video.hidden || stopFollowing) return;
    const track = currentMovie.tracks.get(activePack);
    if (!track) return;
    const {signal} = scan;
    stopFollowing = followMovie(video,track.cues,(part,pending)=>{
      if (!signal.aborted && !room.hidden && !document.hidden)
        return connection.toy.playReaction(track.index,part,signal,pending);
    });
  }

  // The toy may have a reactions-only pack active. Keep it until the
  // player confirms a switch, even if the video finished loading first.
  function confirmSwitch(target,signal,cancel) {
    loading.hidden = true;
    switchPanel.hidden = false;
    switchPanel.querySelector('p').textContent = activePack
      ? 'Switch Furby to '+target+'? '+activePack+' will stay stored but become inactive.'
      : 'Activate the stored pack '+target+' so Furby can join in?';
    const [no,yes] = switchPanel.querySelectorAll('button');
    no.focus({preventScroll:true});
    return new Promise(resolve=>{
      function finish(approved) {
        switchPanel.hidden = true;
        no.onclick = yes.onclick = null;
        signal.removeEventListener('abort',decline);
        cancel.removeEventListener('abort',decline);
        resolve(approved);
      }
      const decline = ()=>finish(false);
      no.onclick = decline;
      yes.onclick = ()=>finish(true);
      signal.addEventListener('abort',decline);
      cancel.addEventListener('abort',decline);
    });
  }

  async function play(movie,button) {
    stop();
    browsing = true;
    lastButton = button;
    room.classList.add('showing');
    bill.hidden = true;
    loading.textContent = 'Loading '+movie.title+'…';
    loading.hidden = false;
    back.hidden = false;
    back.focus({preventScroll:true});
    const task = download = new AbortController();
    const timeout = setTimeout(failed,60000);
    task.signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true});
    let bytes;
    try {
      // Give Safari a verified MP4 blob.
      const response = await fetch(theatreMedia+movie.file+'.mp4',{
        signal:task.signal, credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
        integrity:'sha256-'+movie.hash
      });
      if (!response.ok) throw Error();
      bytes = await response.arrayBuffer();
    } catch {
      if (!task.signal.aborted) failed();
      return;
    } finally {
      clearTimeout(timeout);
    }
    if (task.signal.aborted || room.hidden) return;
    // The download can finish before the slot scan. Wait for its verdict
    // before choosing the track, including clips with a cue at time zero.
    if (checking && movie.tracks.size) {
      loading.textContent = 'Checking Furby’s reactions…';
      await checking;
      if (task.signal.aborted || room.hidden) return;
    }
    // Switch only after a deliberate play and successful MP4 download.
    // Never upload a missing pack or activate one just for browsing.
    const target = packFor(movie);
    if (target && target!==activePack) {
      const {signal} = scan;
      if (!await confirmSwitch(target,signal,task.signal)) {
        if (!task.signal.aborted) stop();
        return;
      }
      if (signal.aborted || task.signal.aborted) return;
      loading.hidden = false;
      loading.textContent = 'Switching Furby to '+target+'…';
      try {
        const result = await connection.toy.changePack(target,'activate',signal,()=>{},task.signal);
        if (signal.aborted) return;
        updatePacks(result);
      } catch {
        if (!signal.aborted) {
          clearPacks();
          sync();
        }
        if (!task.signal.aborted) {
          stop();
          error.textContent = 'Couldn’t switch packs. Check '+(inWorld()?'Furby packs':'Inside Furby')+' and retry.';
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
    scan?.abort();
    scan = checking = activePack = null;
    stopFollowing?.();
    stopFollowing = null;
    if (installed.size) {
      installed.clear();
      markPacks();
      if (!room.hidden) showPage(page);
    }
  }

  function sync() {
    if (room.hidden) return;
    if (document.hidden || document.querySelector('dialog[open]')) return pause();
    if (connection.state!=='connected') {
      clearPacks();
      mode.textContent = inWorld() ? 'Video only · Tap Furby packs to connect' : 'Video only · Connect Furby to join in.';
      return;
    }
    if (scan) return;
    const {signal} = scan = new AbortController();
    mode.textContent = 'Checking Furby’s reactions…';
    checking = checkPack(signal);
  }
  async function checkPack(signal) {
    const result = await connection.toy.checkPacks(signal);
    if (signal.aborted) return;
    checking = null;
    updatePacks(result);
    joinMovie();
  }
  function markPacks() {
    for (const option of shelf.options) {
      const label = option.textContent.replace(/^♪ /,'');
      option.textContent = installed.has(option.value) ? '♪ '+label : label;
    }
  }
  function preferredVideo() {
    return installed.has(activePack) ? activePack : installed.values().next().value;
  }
  function updatePacks(result) {
    activePack = result?.id;
    installed.clear();
    for (const item of result?.library || []) {
      if (programmes.has(item.id) && (item.id===activePack || item.kind==='activate')) installed.add(item.id);
    }
    markPacks();
    if (!installed.size) mode.textContent = result?.id ? 'Video only · '+result.id+' has reactions only'
      : inWorld() ? 'Video only · Open Furby packs for reactions' : 'Video only · See Inside Furby for packs.';
    if (!browsing) shelf.value = preferredVideo() || '';
    showPage(page);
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
    browsing = false;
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
