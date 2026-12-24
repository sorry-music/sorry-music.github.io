'use strict';

const tracks = ['Last Christmas', 'Jingle Bells', 'All I Want for Christmas Is You', 'We Wish You a Merry Christmas']
  .map((title, i) => ({title, id:'0' + (i+1)}));

const bonusIndex = tracks.length;
tracks.push({id:'05', title:'圣诞结'});

const player = (() => {
  const $ = selector => document.querySelector(selector);
  const song = $('#song'), slip = $('#slip'), seek = $('.progress input');
  const playButton = $('[data-do="play"]'), refresh = $('.refresh');
  const elapsed = $('.elapsed'), duration = $('.duration'), message = $('.message');
  const embedded = window.localPressing;
  const gift = $('#gift'), status = $('#edition-status');
  // The former 25-second edition must not open a new Christmas present.
  const editionKey = 'sorry-music.a-star-is-bored.2026.gift';
  const secondsKey = editionKey+'.seconds';
  const halfway = tracks.slice(0,bonusIndex).reduce((sum,{id})=>
    sum + (embedded?.audio?.[id+'.mp3']?.duration || 0),0)/2;
  let earned = false, wrapped = false, heard = 0, lastPosition = null, savedAt = 0;
  try {
    const state = localStorage.getItem(editionKey);
    earned = state==='05';
    wrapped = state==='wrapped';
    const saved = Number(localStorage.getItem(secondsKey));
    if (saved>0 && saved<=halfway) heard=savedAt=saved;
  } catch { /* Private WebViews may deny storage. */ }
  const delivery = albumDelivery(song);
  const valid = seconds => Number.isFinite(seconds) && seconds > 0;
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');
  let index = -1, available = [];
  let revision=0, wantsPlay=false, failure=false, timer, lastRelease, checking=false;
  let urls=[], sourceIndex=0, loadTime=0, loadedQuickly=false, stallTimer, seekTime=-Infinity;
  let resumeAt=0, firstPlay=0, lastStall=-Infinity, lastData=0, bufferedEnd=0;
  let recoveryTimer=0, buffering=false, reconnected=false;
  function clearStall() {
    clearTimeout(stallTimer);
    stallTimer=0;
  }
  function cancelRecovery() {
    clearStall();
    clearTimeout(recoveryTimer);
    buffering=false;
  }
  function resumeWhenReady(ms) {
    const token=revision;
    clearTimeout(recoveryTimer);
    recoveryTimer=setTimeout(()=>{
      if (wantsPlay && token===revision && buffering) play();
    },ms);
  }
  function warmNext() {
    if (song.paused || !wantsPlay || song.seeking || !valid(song.duration)) return;
    const spans=song.buffered;
    const end=spans.length ? spans.end(spans.length-1) : 0;
    if (end!==bufferedEnd) {
      bufferedEnd=end;
      lastData=performance.now();
    }
    if (!spans.length || spans.start(0)>.1 || spans.length!==1 || spans.end(0)<song.duration-.12) return;
    if (performance.now()-loadTime<18000) loadedQuickly=true;
    if (!loadedQuickly || song.duration-song.currentTime>24) return;
    const pos=available.indexOf(index);
    if (pos>=0 && pos+1<available.length) delivery.prepare(tracks[available[pos+1]]);
  }
  const current = () => tracks[index];
  const hasBonus = () => available.includes(bonusIndex);

  // An unlock belongs to this album and browser, independent of a Pages rebuild.
  // Only a total number of seconds is kept until the bonus appears.
  function refreshList(first = false) {
    const before = hasBonus();
    available = tracks.flatMap((track,i) => track.src && (i!==bonusIndex || earned) ? [i] : []);
    if (gift) gift.hidden=!(wrapped && !earned && tracks[bonusIndex].src);
    if (before!==hasBonus()) document.dispatchEvent(new CustomEvent('editionchange',{detail:{first}}));
  }
  function saveEdition(value) {
    try {
      localStorage.setItem(editionKey,value);
      localStorage.removeItem(secondsKey);
    } catch { /* Keep the edition in this tab if storage is disabled. */ }
  }
  function openGift() {
    if (earned || !wrapped || !tracks[bonusIndex].src) return false;
    earned=true;
    wrapped=false;
    saveEdition('05');
    refreshList(true);
    // Start during the gesture so a mobile browser can authorize playback.
    select(bonusIndex,true);
    return true;
  }
  window.addEventListener('storage',event=>{
    if (earned) return;
    if (event.key===secondsKey && !wrapped) {
      const total=Number(event.newValue);
      if (total>heard && total<=halfway) heard=savedAt=total;
      return;
    }
    if (event.key!==editionKey || !['05','wrapped'].includes(event.newValue)) return;
    earned=event.newValue==='05';
    wrapped=!earned;
    refreshList();
  });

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
    const shown = current();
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
      document.querySelectorAll('g[data-track="'+hit.dataset.track+'"]').forEach(row=>row.classList.toggle('selected',on));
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
    const desk = $('#desk');
    if (desk.dataset.face !== 'inside') $('#record').setAttribute('aria-label',playButton.title+'唱片');
    playButton.setAttribute('aria-label',playButton.title);
    playButton.setAttribute('aria-busy',String(running && (buffering || song.readyState < 3)));
    if (navigator.mediaSession) navigator.mediaSession.playbackState = running ? 'playing' : 'paused';
  }
  function progress() {
    if (!current()?.src) return;
    const total = valid(song.duration) ? song.duration : current().duration;
    const now = song.ended && valid(total) ? total : song.currentTime || resumeAt || 0;
    seek.disabled = failure || !valid(song.duration);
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
    cancelRecovery();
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
    cancelRecovery();
    wantsPlay = false;
    song.pause();
    document.body.classList.remove('playing');
    updateButtons();
  }
  async function play() {
    cancelRecovery();
    if (!current()?.src) {
      if (available.length) select(available[0],true);
      return;
    }
    if (failure || song.error) return select(index,true,false,song.currentTime || resumeAt);
    if (song.ended) return select(index,true);
    clearNotice();
    wantsPlay = true;
    updateButtons();
    song.preload = 'auto';
    const started = revision;
    watchStall();
    try { await song.play() }
    catch (error) {
      if (started!==revision || !wantsPlay || error.name==='AbortError') return;
      if (error.name==='NotAllowedError') report(true);
      else if (!song.error) recover();
    }
  }
  function toggle() {
    if (wantsPlay || !song.paused) pause();
    else play();
  }
  function loadURL(src, at=0, allowPreroll=false) {
    // Capture the previous source before a track change or network fallback.
    saveListening();
    lastPosition=null;
    cancelRecovery();
    revision++;
    loadTime=lastData=performance.now();
    bufferedEnd=0;
    loadedQuickly=false;
    firstPlay=0;
    lastStall=-Infinity;
    resumeAt=at;
    buffering=allowPreroll && wantsPlay;
    song.preload=wantsPlay ? 'auto' : 'metadata';
    song.src=src;
    if (at>0) song.currentTime=at;
    progress();
    updateButtons();
    // On a measured slow connection, let the smaller file read past the
    // resume point before unpausing. WebViews may ignore preload entirely.
    if (buffering) resumeWhenReady(7200);
    else if (wantsPlay) play();
  }
  // Count movement between seeks. A replay counts again, a jump never does.
  // The media clock stops on its own while paused or waiting for the network.
  function checkBonus() {
    if (earned || wrapped || !halfway || song.seeking || index<0 || index>=bonusIndex) return;
    const now=song.currentTime;
    if (lastPosition!==null) heard+=Math.max(0,now-lastPosition);
    lastPosition=song.paused ? null : now;
    if (heard>halfway && tracks[bonusIndex].src) {
      wrapped=true;
      saveEdition('wrapped');
      refreshList();
      if (status) status.textContent='圣诞礼盒到了，可以拆开了。';
    } else if (heard-savedAt>=15) storeSeconds();
  }
  function storeSeconds() {
    if (earned || wrapped || heard<=savedAt) return;
    savedAt=heard;
    try {
      if (heard>Number(localStorage.getItem(secondsKey))) localStorage.setItem(secondsKey,String(heard));
    } catch { /* Counting still works without storage. */ }
  }
  function saveListening() {
    checkBonus();
    storeSeconds();
  }
  function canReduce() {
    return urls[sourceIndex]===current()?.web?.[128] && urls[sourceIndex+1]===current()?.web?.[80];
  }
  // A pending play() can hang before metadata, or after the smallest copy
  // stops arriving. Retry that copy once without replaying the intro.
  function watchStall(delay=5200) {
    clearStall();
    if (!wantsPlay || buffering || !urls.length || location.protocol==='file:') return;
    const token=revision;
    stallTimer=setTimeout(()=>{
      stallTimer=0;
      if (token!==revision || !wantsPlay || song.paused || song.ended ||
          (!song.seeking && song.readyState>=3)) return;
      if (navigator.onLine===false) return;
      if (canReduce()) return recover();
      if (reconnected) {
        pause();
        report(false);
        return;
      }
      reconnected=true;
      const src=urls[sourceIndex];
      const retry=src+(src.includes('?') ? '&' : '?')+'retry=1';
      loadURL(delivery.take(retry),song.currentTime || resumeAt);
    },delay);
  }
  function recover() {
    clearStall();
    if (sourceIndex+1>=urls.length) { report(false); return }
    const at=song.currentTime || resumeAt;
    const src=urls[++sourceIndex];
    if (src===current()?.web?.[80]) delivery.reduce();
    loadURL(delivery.take(src),at,at>0 && firstPlay-loadTime>3600);
  }
  function select(i, start=false, automatic=false, at=0) {
    if (i===bonusIndex && !hasBonus()) return;
    document.dispatchEvent(new Event('trackchange'));
    if (!automatic) pause();
    clearNotice();
    index=i;
    urls=delivery.sources(current());
    sourceIndex=0;
    reconnected=false;
    resumeAt=0;
    seekTime=-Infinity;
    failure=false;
    wantsPlay=start && !!urls.length;
    render();
    if (!urls.length) {
      delivery.cancel();
      song.removeAttribute('src');
      song.load();
      return;
    }
    loadURL(delivery.take(urls[0]),at);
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
      checkBonus();
      lastPosition=null;
      song.currentTime = Math.max(0, Math.min(song.duration,to));
      progress();
    }
  }

  for (const event of ['playing','timeupdate','seeked']) song.addEventListener(event,checkBonus);
  song.addEventListener('pause',saveListening);
  window.addEventListener('pagehide',saveListening);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) saveListening() });
  song.onended = () => {
    if (!song.ended) return;
    progress();
    const pos = available.indexOf(index);
    if (pos<0) { pause(); return }
    if (pos<available.length-1) select(available[pos+1],true,true);
    else pause();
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
    for (const track of tracks) {
      const file = data.files.filter(f=>typeof f==='string' && f.startsWith(track.id) &&
        /^0[1-5](?:[ ._、–—-][^/\\]*)?\.(mp3|m4a)$/i.test(f)).sort((a,b)=>a.length-b.length)[0];
      const suffix = location.protocol==='file:' ? '' : '?v='+data.release;
      track.src = file ? 'tracks/'+encodeURIComponent(file)+suffix : '';
      track.duration = audio?.[file]?.duration;
      track.levels = audio?.[file]?.levels;
      track.artist = audio?.[file]?.artist;
      track.web = audio?.[file]?.web;
    }
    refreshList();
    if (index>=0) {
      if (current().src.split('?')[0] !== previous) select(available.includes(index) ? index : (available[0] ?? 0));
    } else if (!slip.hasAttribute('inert') && available.length) select(available[0]);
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
    if (buffering) resumeWhenReady(1100);
    const track = current();
    if (track?.levels && valid(song.duration) && Math.abs(track.duration-song.duration)>.3) {
      track.duration = song.duration;
      track.levels = track.artist = null;
      render();
    }
  });
  for (const event of ['loadedmetadata','timeupdate','seeked','durationchange']) song.addEventListener(event,progress);
  song.addEventListener('timeupdate',warmNext);
  song.addEventListener('progress',()=>{
    // Leave a slow transfer alone while bytes keep arriving. Once playback
    // has started a sustained underrun can still switch to the smaller copy.
    if (stallTimer && (!firstPlay || !canReduce())) watchStall();
  });
  song.onplaying = () => {
    if (song.paused) return;
    clearStall();
    if (!firstPlay) firstPlay=performance.now();
    resumeAt=0;
    wantsPlay = true;
    document.body.classList.add('playing');
    updateButtons();
  };
  song.onpause = () => {
    if (!song.paused || song.error || song.ended) return;
    clearStall();
    wantsPlay = false;
    document.body.classList.remove('playing');
    updateButtons();
  };
  song.onseeking = () => {
    lastPosition=null;
    watchStall();
    seekTime=lastData=performance.now();
  };
  song.onwaiting = () => {
    document.body.classList.remove('playing');
    updateButtons();
    const now=performance.now();
    if (!firstPlay || song.seeking || now-seekTime<1500) return watchStall();
    // A silent transfer may have drained seconds of buffered audio before
    // the first wait. Allow a short grace period for an in-flight chunk.
    if (!reconnected && now-lastData>3000) return watchStall(360);
    if (!canReduce()) return watchStall(1800);
    // An isolated underrun may recover immediately. Short but recurring
    // starvation, or a very slow first read, calls for the smaller copy.
    const stressed=now-lastStall<12000 || firstPlay-loadTime>3600;
    lastStall=now;
    watchStall(stressed ? 180 : 1400);
  };
  song.onerror = () => {
    if (!song.error || !song.hasAttribute('src')) return;
    // An offline request says nothing about which file is playable. Keep
    // the listener's intent until connectivity returns or they press pause.
    if (wantsPlay && navigator.onLine===false) {
      cancelRecovery();
      document.body.classList.remove('playing');
      updateButtons();
      return;
    }
    recover();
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
  window.addEventListener('online',()=>{
    if (wantsPlay && song.error) {
      if (canReduce()) recover();
      else loadURL(delivery.take(urls[sourceIndex]),song.currentTime || resumeAt);
    } else if (wantsPlay && song.readyState<3) watchStall(1200);
    else check();
  });
  check();
  return {
    choose(i) {
      if (i!=null && i===index && current()?.src) {
        if (!wantsPlay && (song.paused || song.ended)) play();
      }
      else if (i!=null) select(i,true);
      else if (index<0 && available.length) select(available[0]);
      else render();
    },
    get running() { return wantsPlay || (!song.paused && !song.ended && !song.error) },
    get shownIndex() { return index },
    get hasBonus() { return hasBonus() },
    openGift,
    toggle
  };
})();
