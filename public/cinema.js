import { friends } from './progress.js';
import { crests } from './art.js';
import { programmes, movies } from './movie-library.js';

const archive = 'https://raw.githubusercontent.com/Furby-ReConnect/Furby-Connect-World-CDN/524043ed2bd3be3f65a40a2b8373491ea4afc4df/output/live/dlc/';
// Use media time so loading and buffering don't advance the performance.
// Drop missed reactions rather than sending a burst after a seek or slow frame.
export function followMovie(video, cues, react) {
  let frame, pending, next=0, finished=false;
  function pause() {
    cancelAnimationFrame(frame);
    pending?.abort();
  }
  function send(part) {
    pending?.abort();
    const cue = pending = new AbortController();
    // A busy Bluetooth writer mustn't play an old line over the next one.
    const expiry = setTimeout(()=>cue.abort(),400);
    Promise.resolve(react(part,cue.signal)).finally(()=>clearTimeout(expiry));
  }
  function tick() {
    if (video.paused || video.seeking || video.ended) return;
    const time = video.currentTime;
    while (next<cues.length && cues[next]<=time) {
      if (time-cues[next]<0.4) send(next);
      next++;
    }
    if (next<cues.length) frame = requestAnimationFrame(tick);
  }
  video.onplaying = ()=>{
    pause();
    if (finished) next = 0;
    finished = false;
    tick();
  };
  video.onpause = video.onwaiting = video.onseeking = pause;
  video.onseeked = ()=>{
    pause();
    next = cues.filter(time=>time<video.currentTime).length;
    if (!video.paused) tick();
  };
  video.onended = ()=>{
    if (finished) return;
    pause();
    finished = true;
    send(cues.length);
  };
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
  const [,,,,coat,shade] = friends[index];
  return `<div class="spectator">
    <svg viewBox="0 0 180 170">
      <defs>
        <radialGradient id="coat${index}" cx=".35" cy=".22" r=".8">
          <stop stop-color="#deffff"/><stop offset=".24" stop-color="${coat}"/>
          <stop offset=".65" stop-color="${shade}"/><stop offset="1" stop-color="#241040"/>
        </radialGradient>
      </defs>
      <g fill="url(#coat${index})" stroke="${shade}" stroke-width="3">
        <g class="tuft">${crests[index]}</g>
        <ellipse cx="55" cy="147" rx="22" ry="12"/><ellipse cx="125" cy="147" rx="22" ry="12"/>
        <path d="M90 35C47 35 25 65 22 101Q17 156 90 153Q163 156 158 101C155 65 133 35 90 35"/>
      </g>
      <path d="M31 77Q55 15 124 45Q58 26 31 77" fill="#ccffff" opacity=".8"/>
      <path d="M39 130Q76 162 139 138Q74 166 39 130" fill="${coat}" opacity=".42"/>
      <path d="m56 80 7 6 4-10m22 26 6 6 5-8m14-36 6 5 2-7m1 54 5 5 5-8m-81 0 7 6 2-7" stroke="white" stroke-width="4" stroke-linecap="round" fill="none" opacity=".17"/>
    </svg><i>♫</i><i>♪</i></div>`;
}

export function cinema(connection,sync,gardenFriends) {
  const dialog = document.getElementById('cinema');
  const find = selector=>dialog.querySelector(selector);
  const posters = find('.posters');
  const screen = find('.screen');
  const bill = find('.bill');
  const loading = find('.loadingFilm');
  const back = find('[data-close]');
  const error = find('.movieError');
  const mode = find('.movieMode');
  const shelf = find('.filmShelf select');
  let scan, activePack, download, video, stopFollowing, page=0, lastButton;
  let browsing = false;
  shelf.add(new Option('All '+movies.length+' clips',''));
  for (const [id,films] of programmes)
    shelf.add(new Option(id+' · '+films[0].title,id));
  find('.danceFloor').innerHTML = floorTiles();

  function menu() {
    dialog.classList.remove('dancing','showing');
    back.setAttribute('aria-label','Close Movie Theatre');
    loading.hidden = true;
    bill.hidden = false;
    if (dialog.open && lastButton?.isConnected) lastButton.focus({preventScroll:true});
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
      video = null;
    }
    error.hidden = true;
    menu();
  }

  function showPage(number) {
    const list = programmes.get(shelf.value) || movies;
    const pages = Math.ceil(list.length/3);
    page = number;
    error.hidden = true;
    find('.prevFilm').disabled = page===0;
    find('.nextFilm').disabled = page===pages-1;
    find('.filmShelf span').textContent = (page+1)+' / '+pages;
    posters.replaceChildren();
    for (const movie of list.slice(page*3,page*3+3)) {
      const button = document.createElement('button');
      button.dataset.film = movie.file;
      const joins = movie.tracks.has(activePack);
      button.classList.toggle('withToy',joins);
      button.setAttribute('aria-label','Play '+movie.title+(joins?' with Furby':''));
      button.innerHTML = `<span><svg aria-hidden="true"><use href="posters.svg#${movie.file}"/></svg><small>0:${movie.seconds}</small></span>${movie.title}`;
      button.onclick = ()=>play(movie,button);
      posters.append(button);
    }
  }
  function browse(number) {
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
  async function play(movie,button) {
    stop();
    browsing = true;
    lastButton = button;
    dialog.classList.add('showing');
    bill.hidden = true;
    loading.textContent = 'Loading '+movie.title+'…';
    loading.hidden = false;
    back.setAttribute('aria-label','Back to clips');
    back.focus({preventScroll:true});
    const task = download = new AbortController();
    const timeout = setTimeout(failed,60000);
    task.signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true});
    let bytes;
    try {
      // The archive serves octet-stream. Give Safari a verified MP4 blob.
      const response = await fetch(archive+movie.file+'.mp4',{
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
    if (task.signal.aborted || !dialog.open) return;
    const player = video = document.createElement('video');
    player.controls = player.playsInline = true;
    player.setAttribute('aria-label',movie.title);
    player.onerror = failed;
    player.src = URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
    // Browsing another programme never changes the toy. Match the clip
    // to the verified slot and keep that scan for the entire performance.
    const track = movie.tracks.get(activePack);
    if (track) {
      const {signal} = scan;
      stopFollowing = followMovie(player,track.cues,(part,pending)=>{
        if (!signal.aborted && dialog.open && !document.hidden)
          return connection.toy.playReaction(track.index,part,signal,pending);
      });
    }
    const dance = ()=>dialog.classList.add('dancing');
    const rest = ()=>dialog.classList.remove('dancing');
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

  async function check() {
    if (!dialog.open) return;
    if (connection.state!=='connected') {
      scan?.abort();
      scan = null;
      if (activePack) {
        activePack = null;
        stopFollowing?.();
        stopFollowing = null;
        showPage(page);
      }
      mode.textContent = 'Video only · Connect Furby to join in.';
      return;
    }
    if (scan) return;
    const {signal} = scan = new AbortController();
    mode.textContent = 'Checking Furby’s reactions…';
    const result = await connection.toy.checkPacks(signal);
    if (signal.aborted) return;
    if (!programmes.has(result?.id)) {
      mode.textContent = 'Video only · Check stored packs in Inside Furby.';
      return;
    }
    activePack = result.id;
    mode.textContent = 'Furby is ready for clips marked ♪';
    if (!browsing) shelf.value = activePack;
    showPage(page);
  }
  function close() {
    scan?.abort();
    scan = null;
    activePack = null;
    stop();
    dialog.close();
  }
  document.getElementById('world').addEventListener('click',event=>{
    if (!event.target.closest('[data-cinema]')) return;
    const present = gardenFriends();
    find('.audience').innerHTML = [2,1,0,3,5,4].filter(i=>present.includes(i)).map(spectator).join('');
    lastButton = null;
    browsing = false;
    shelf.value = '';
    showPage(0);
    dialog.showModal();
    sync();
    check();
  });
  back.onclick = ()=>bill.hidden ? stop() : close();
  dialog.oncancel = event=>{ event.preventDefault(); back.click(); };
  dialog.onclose = sync;
  const leave = ()=>{ if (dialog.open) close(); };
  window.addEventListener('hashchange',leave);
  window.addEventListener('pagehide',leave);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) leave(); });
  return check;
}
