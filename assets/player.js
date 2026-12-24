'use strict';

const tracks = ['Last Christmas', 'Jingle Bells', 'All I Want for Christmas Is You', 'We Wish You a Merry Christmas']
  .map((title, i) => ({title, id:'0' + (i+1)}));

const player = (() => {
  const $ = selector => document.querySelector(selector);
  const song = $('#song'), slip = $('#slip'), seek = $('.progress input');
  const playButton = $('[data-do="play"]'), refresh = $('.refresh');
  const elapsed = $('.elapsed'), duration = $('.duration'), message = $('.message');
  const bonus = {id:'05', title:'圣诞结', revealAt:4};
  const embedded = window.localPressing;
  const loopback = ['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  const valid = seconds => Number.isFinite(seconds) && seconds > 0;
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');
  let index = -1, available = [], expected = 0, revealed = false;
  let revision = 0, activeRequest, objectURL, stream, wantsPlay = false, loading = false;
  let lastRelease, checking = false, timer, failure = false;
  const current = () => index === tracks.length ? bonus : tracks[index];
  const between = () => current() === bonus && !revealed;

  function printWave(levels) {
    const path = $('#wave');
    if (!levels?.length) {
      path.setAttribute('d','M0 50H480');
      path.setAttribute('stroke-width','7');
      return;
    }
    // Five adjacent measurements share one printed stroke.
    let d = '';
    for (let i = 0; i < levels.length; i += 5) {
      const amplitude = levels.slice(i,i+5).reduce((a,b)=>a+b,0)/500;
      const h = Math.max(3,Math.round(47*amplitude**1.65));
      d += 'M'+(i+2.5)+' '+(50-h)+'v'+(2*h);
    }
    path.setAttribute('stroke-width','3.1');
    path.setAttribute('d',d);
  }
  function render() {
    // Until the lead-in ends, leave the preceding record and title on display.
    const shown = between() ? tracks[3] : current();
    const title = shown?.title || 'A Star Is Bored';
    const ready = !!shown?.src;
    $('.currentSong').textContent = title;
    $('.currentSong').classList.toggle('long',title.length>20);
    $('.number').textContent = shown?.id || '✦';
    $('.progress').hidden = $('.transport').hidden = !ready;
    message.hidden = refresh.hidden = ready;
    $('[data-do="prev"]').disabled = $('[data-do="next"]').disabled = available.length < 2;
    for (const hit of document.querySelectorAll('.song-hit')) {
      const on = tracks[+hit.dataset.track] === shown;
      hit.setAttribute('aria-current',String(on));
      hit.parentNode.querySelector('g[data-track="'+hit.dataset.track+'"]').classList.toggle('selected',on);
    }
    if (ready) printWave(shown.levels);
    if (ready && navigator.mediaSession && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title, artist:shown.artist || 'aichtrl boy', album:'A Star Is Bored',
        artwork:location.protocol==='file:' ? [] :
          [{src:new URL('assets/media.jpg',document.baseURI).href,sizes:'360x360',type:'image/jpeg'}]
      });
    }
    if (!ready && !checking) message.textContent = '这首歌暂未收录。';
    updateButtons();
  }
  function updateButtons() {
    const running = wantsPlay || (!song.paused && !song.ended && !song.error);
    playButton.querySelector('path').setAttribute('d',running ? 'M6 5h3v14H6ZM15 5h3v14h-3Z' : 'M7 4v16l13-8Z');
    playButton.title = running ? '暂停' : failure ? '重新播放' : '播放';
    playButton.setAttribute('aria-label',playButton.title);
    playButton.setAttribute('aria-busy',String(running && (loading || song.readyState < 3)));
    if (navigator.mediaSession) navigator.mediaSession.playbackState = running ? 'playing' : 'paused';
  }
  function progress() {
    if (!current()?.src) return;
    if (between() && song.currentTime >= bonus.revealAt) {
      revealed = true;
      render();
    }
    if (between()) { seek.disabled = true; return }
    const total = valid(song.duration) ? song.duration : current().duration;
    const now = song.ended && valid(total) ? total : song.currentTime || 0;
    seek.disabled = loading || failure || !valid(song.duration);
    seek.max = valid(total) ? total : 1;
    seek.value = now;
    $('#heard rect').setAttribute('width',valid(total) ? String(480*now/total) : '0');
    const stamp = clock(now), end = valid(total) ? clock(total) : '–:––';
    if (elapsed.textContent !== stamp) elapsed.textContent = stamp;
    if (duration.textContent !== end) duration.textContent = end;
    seek.setAttribute('aria-valuetext',stamp+' / '+end);
  }
  function clearNotice() {
    clearTimeout(timer);
    $('#notice').hidden = true;
  }
  function report(blocked) {
    clearNotice();
    wantsPlay = false;
    failure = !blocked;
    document.body.classList.remove('playing');
    updateButtons();
    progress();
    const note = $('#notice');
    note.textContent = blocked ? '点播放继续。' : '这首歌没能载入，点播放重试。';
    note.hidden = false;
    timer = setTimeout(clearNotice,3800);
  }
  function pause() {
    wantsPlay = false;
    song.pause();
    document.body.classList.remove('playing');
    updateButtons();
  }
  async function play() {
    if (!current()?.src) {
      if (available.length) select(available[0],true);
      return;
    }
    if (failure || song.error) return select(index,true);
    if (song.ended) return select(index === tracks.length ? available[0] : index,true);
    clearNotice();
    wantsPlay = true;
    updateButtons();
    if (loading) return;
    const started = revision;
    try { await song.play() }
    catch (error) {
      if (started===revision && wantsPlay) report(error.name==='NotAllowedError');
    }
  }
  function toggle() {
    if (wantsPlay || !song.paused) pause();
    else play();
  }
  async function select(i, start = false, automatic = false) {
    if (!automatic) expected = 0;
    const request = ++revision;
    activeRequest?.abort();
    stream?.stop();
    stream = null;
    pause();
    song.removeAttribute('src');
    song.load();
    if (objectURL) { URL.revokeObjectURL(objectURL); objectURL = null }
    index = i;
    revealed = failure = false;
    clearNotice();
    const track = current();
    loading = !!track?.src;
    wantsPlay = loading && start;
    if (!between()) render();
    else updateButtons();
    progress();
    if (!loading) return;
    try {
      let src = track.src;
      // The preview's basic HTTP server ignores Range. A local Blob permits
      // seeking in both directions while retaining only the selected MP3.
      if (loopback) {
        const controller = activeRequest = new AbortController();
        const timeout = setTimeout(()=>controller.abort(),15000);
        try {
          const response = await fetch(src,{signal:controller.signal});
          if (!response.ok) throw Error('Missing audio');
          const data = await response.blob();
          if (revision !== request) return;
          src = objectURL = URL.createObjectURL(data);
        } finally { clearTimeout(timeout) }
      } else if (location.protocol === 'https:' || location.protocol === 'http:') {
        try {
          stream = openMp3Stream(song,track,!start,()=>{
            if (request !== revision) return;
            stream = null;
            revision++;
            const at = song.currentTime;
            song.src = track.src;
            if (at > 0) song.currentTime = at;
            if (wantsPlay) play();
          });
          if (stream) src = stream.url;
        } catch { stream = null }
      }
      loading = false;
      song.src = src;
      if (wantsPlay) play();
    } catch {
      if (revision !== request) return;
      loading = false;
      report(false);
    }
  }
  function skip(delta) {
    const n = available.length;
    if (!n) return;
    const pos = available.indexOf(index);
    const next = pos < 0 ? (delta < 0 ? n-1 : 0) : (pos + delta + n) % n;
    select(available[next],wantsPlay || !song.paused);
  }
  function jump(to) {
    if (!seek.disabled && Number.isFinite(to)) {
      song.currentTime = Math.max(0, Math.min(song.duration,to));
      progress();
    }
  }

  // Pauses and replays preserve what has been heard. Gaps and manual skips do not.
  function heardWholeTrack() {
    let through = 0;
    const heard = song.played;
    for (let i=0; i<heard.length; i++) {
      if (heard.start(i)>through+.1) return false;
      through = Math.max(through,heard.end(i));
    }
    return valid(song.duration) && through>=song.duration-.1;
  }
  song.onended = () => {
    if (!song.ended) return;
    pause();
    progress();
    const pos = available.indexOf(index);
    if (pos<0) return;
    expected = pos===expected && heardWholeTrack() ? expected+1 : 0;
    if (expected===available.length && bonus.src) {
      expected = 0;
      select(tracks.length,true,true);
    } else if (pos<available.length-1) select(available[pos+1],true,true);
    else expected = 0;
  };
  function catalog(data) {
    if (!Array.isArray(data?.files) || !/^\d+$/.test(data.release)) throw Error('Invalid catalog');
    const release = JSON.stringify([data.release,data.files]);
    if (lastRelease===release || wantsPlay || song.currentTime>0) return;
    lastRelease = release;
    // Pages assigns its own build timestamp. Match the artwork and envelope
    // to the recording by filename, then check its decoded duration below.
    const audio = embedded?.audio;
    const previous = current()?.src?.split('?')[0];
    for (const track of [...tracks,bonus]) {
      const file = data.files.filter(f=>typeof f==='string' && f.startsWith(track.id) &&
        /^0[1-5](?:[ ._、–—-][^/\\]*)?\.(mp3|m4a)$/i.test(f)).sort((a,b)=>a.length-b.length)[0];
      const suffix = location.protocol==='file:' ? '' : '?v='+data.release;
      track.src = file ? 'tracks/'+encodeURIComponent(file)+suffix : '';
      track.duration = audio?.[file]?.duration;
      track.levels = audio?.[file]?.levels;
      track.artist = audio?.[file]?.artist;
      track.seek = audio?.[file]?.seek;
    }
    if (!tracks[0].src || !tracks[3].src) bonus.src = '';
    available = tracks.flatMap((track,i)=>track.src ? [i] : []);
    if (index>=0) {
      if (current().src.split('?')[0] !== previous) select(index);
    } else if (!slip.inert && available.length) select(available[0]);
  }
  async function check() {
    if (checking || wantsPlay || song.currentTime>0) return;
    checking = refresh.disabled = true;
    message.textContent = '正在读取曲目…';
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),8000);
    try {
      if (location.protocol==='file:') catalog(embedded);
      else {
        const response = await fetch('catalog.json?v='+embedded.release,{cache:'no-cache',signal:controller.signal});
        if (!response.ok) throw Error('Missing catalog');
        catalog(await response.json());
      }
      message.textContent = available.length ? '这首歌暂未收录。' : '暂未收到音源。';
    } catch {
      message.textContent = '未能读取曲目，点刷新重试。';
    } finally {
      clearTimeout(timeout);
      checking = refresh.disabled = false;
    }
  }
  song.addEventListener('loadedmetadata',()=>{
    const track = current();
    if (track?.levels && valid(song.duration) && Math.abs(track.duration-song.duration)>.3) {
      track.duration = song.duration;
      track.levels = track.artist = null;
      if (!between()) render();
    }
  });
  for (const event of ['loadedmetadata','timeupdate','seeked','durationchange']) song.addEventListener(event,progress);
  song.onplaying = () => {
    if (song.paused) return;
    wantsPlay = true;
    document.body.classList.add('playing');
    updateButtons();
  };
  song.onpause = () => {
    if (!song.paused || loading || song.ended) return;
    wantsPlay = false;
    document.body.classList.remove('playing');
    updateButtons();
  };
  song.onwaiting = () => {
    document.body.classList.remove('playing');
    updateButtons();
  };
  song.onerror = () => {
    if (!song.error || !song.hasAttribute('src')) return;
    if (stream) stream.fail();
    else report(false);
  };
  seek.oninput = () => jump(Number(seek.value));
  seek.onkeydown = e => {
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault();
      jump(song.currentTime+(e.key==='ArrowRight' ? 5 : -5));
    }
  };
  playButton.onclick = toggle;
  $('[data-do="prev"]').onclick = () => skip(-1);
  $('[data-do="next"]').onclick = () => skip(1);
  refresh.onclick = check;
  if (navigator.mediaSession) {
    for (const [action, handler] of Object.entries({
      play, pause, previoustrack:()=>skip(-1), nexttrack:()=>skip(1),
      seekto:({seekTime})=>jump(seekTime),
      seekbackward:({seekOffset})=>jump(song.currentTime-(seekOffset||10)),
      seekforward:({seekOffset})=>jump(song.currentTime+(seekOffset||10)),
    })) {
      try { navigator.mediaSession.setActionHandler(action,handler) } catch {}
    }
  }
  // Keep first-tap playback synchronous even before the live catalog arrives.
  if (embedded) catalog(embedded);
  window.addEventListener('online',check);
  check();
  return {
    choose(i) {
      if (i!=null && i===index && current()?.src) toggle();
      else if (i!=null) select(i,true);
      else if (index<0 && available.length) select(available[0]);
      else if (!between()) render();
    },
    pause, toggle
  };
})();
