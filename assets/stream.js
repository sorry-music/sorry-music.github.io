'use strict';

// Some browsers wait for a minute of the MP3 before announcing loadedmetadata.
// Append the original frames as they arrive. Never require MSE for playback.
function openMp3Stream(audio, track, previewOnly, fallback) {
  const table = track.seek;
  if (!table?.offsets?.length || !window.MediaSource?.isTypeSupported?.('audio/mpeg') ||
      !window.ReadableStream || !window.AbortController) return null;
  const media = new MediaSource();
  const src = track.src;
  const url = URL.createObjectURL(media);
  const step = 64 * 1152 / 44100;
  const listeners = new AbortController();
  const opts = {signal:listeners.signal};
  let buffer, request, pending, position = 0, generation = 0, stopped = false;
  let timer, seekTimer, primed = !previewOnly;

  function stop() {
    if (stopped) return;
    stopped = true;
    generation++;
    clearTimeout(timer);
    clearTimeout(seekTimer);
    listeners.abort();
    request?.abort();
    URL.revokeObjectURL(url);
  }
  function fail() {
    if (stopped) return;
    stop();
    fallback();
  }
  function watchdog() {
    clearTimeout(timer);
    timer = setTimeout(fail, 7000);
  }
  function update(action) {
    return new Promise((resolve,reject) => {
      const end = () => { buffer.removeEventListener('updateend',end); resolve() };
      buffer.addEventListener('updateend',end);
      try { action() } catch (e) {
        buffer.removeEventListener('updateend',end);
        reject(e);
      }
    });
  }
  async function feed(start, last, id) {
    const controller = request = new AbortController();
    const headers = {};
    if (start || last != null) headers.Range = 'bytes='+start+'-'+(last ?? '');
    watchdog();
    const res = await fetch(src,{headers,signal:controller.signal});
    if (id !== generation) return;
    const length = Number(res.headers.get('Content-Length'));
    const range = res.headers.get('Content-Range');
    const expectedEnd = last ?? table.length-1;
    if (!res.ok || !res.body || (length && length !== expectedEnd+1-start) ||
        (headers.Range && (res.status !== 206 || range !== 'bytes '+start+'-'+expectedEnd+'/'+table.length))) {
      throw Error('Use native media delivery');
    }
    const reader = res.body.getReader();
    let used = 0, batch = new Uint8Array(65536);
    while (id === generation) {
      const {value,done} = await reader.read();
      if (id !== generation) return;
      watchdog();
      if (value) {
        if (value.length + used > batch.length) {
          const bigger = new Uint8Array(used+value.length);
          bigger.set(batch.subarray(0,used));
          batch = bigger;
        }
        batch.set(value,used);
        used += value.length;
      }
      if (used && (done || used >= (audio.readyState < 3 ? 16384 : 65536))) {
        await update(()=>buffer.appendBuffer(batch.subarray(0,used)));
        if (id !== generation) return;
        position += used;
        used = 0;
      }
      if (done) break;
    }
    if (id !== generation) return;
    if (position !== expectedEnd+1) throw Error('Incomplete audio');
    clearTimeout(timer);
    if (position===table.length) media.endOfStream();
  }

  // Read a short prefix when the listener just pulls out the record. Request
  // the rest only when they press play. A direct song tap uses one stream.
  async function run(point = null) {
    const id = ++generation;
    request?.abort();
    try {
      if (point!==null) {
        if (media.readyState==='open') buffer.abort();
        if (buffer.updating) await update(()=>{});
        if (id !== generation) return;
        if (buffer.buffered.length) await update(()=>buffer.remove(0,Infinity));
        if (id !== generation) return;
        buffer.timestampOffset = point * step;
        position = point===0 ? 0 : table.offsets[point];
      }
      if (!primed) {
        await feed(0,131071,id);
        if (id !== generation) return;
        if (!primed) { pending = true; return }
      }
      await feed(position,null,id);
    } catch {
      if (id === generation) fail();
    }
  }
  function start() {
    primed = true;
    if (pending) { pending = false; run() }
  }
  function seek() {
    if (!buffer || !media.sourceBuffers.length || stopped) return;
    const time = audio.currentTime;
    const spans = audio.buffered;
    for (let i=0;i<spans.length;i++) {
      if (time>=spans.start(i) && time<=spans.end(i)) return;
    }
    // Include preroll for the MP3 bit reservoir, even right at a seek point.
    primed = true;
    pending = false;
    const point = Math.max(0,Math.min(table.offsets.length-1,Math.floor(time/step)-1));
    run(point);
  }
  audio.addEventListener('play',start,opts);
  audio.addEventListener('seeking',()=>{
    // Scrubbing across the waveform should only start one range transfer.
    clearTimeout(seekTimer);
    seekTimer = setTimeout(seek,110);
  },opts);
  media.addEventListener('sourceopen',()=>{
    try {
      buffer = media.addSourceBuffer('audio/mpeg');
      buffer.addEventListener('error',fail,opts);
      media.duration = track.duration;
      run();
    } catch { fail() }
  },{...opts,once:true});
  watchdog();
  return {url,stop,fail};
}
