'use strict';

// The same native media element handles byte ranges, decoding, buffering and
// background playback. Both AAC copies have their playback index at the front.
function albumDelivery(audio) {
  const network = navigator.connection;
  const wechat = /MicroMessenger|WeChat/i.test(navigator.userAgent);
  const supportsAAC = !!audio.canPlayType('audio/mp4; codecs="mp4a.40.2"');
  function limited() {
    if (network?.saveData || /^(slow-2g|2g|3g)$/.test(network?.effectiveType) ||
        (network?.downlink>0 && network.downlink<.5) || network?.rtt>=550) return true;
    // Start conservatively in WeChat when the device gives no usable estimate.
    if (wechat && !network?.effectiveType && !network?.downlink) return true;
    // Check the route to the album too. A fast local connection can still
    // have a slow transfer or a long wait for the first byte from this host.
    if (!performance.getEntriesByType) return false;
    const page=performance.getEntriesByType('navigation')[0];
    const photo=performance.getEntriesByType('resource').find(e=>e.name.includes('/assets/cover-photo.webp'));
    return [page,photo].some(e=>e?.transferSize>0 && e.encodedBodySize>32000 &&
      e.responseStart>0 && (e.responseEnd-e.responseStart>e.encodedBodySize/30 ||
      (wechat && e.requestStart>0 && e.responseStart-e.requestStart>1800)));
  }
  let economy = false, warm = null, objectURL = null;
  function sources(track) {
    if (!track?.src) return [];
    if (!supportsAAC || !track.web || location.protocol==='file:') return [track.src];
    const options = economy || limited() ? [80,128] : [128,80];
    return [...options.map(rate=>track.web[rate]).filter(Boolean),track.src];
  }
  function cancel() {
    warm?.controller.abort();
    warm = null;
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = null;
  }
  // Warm at most one following song, only when this one has downloaded in
  // full on a fast connection. Reuse the result without a second request.
  async function prepare(track) {
    if (warm || !supportsAAC || !track?.web || limited() || economy ||
        location.protocol==='file:' || !window.AbortController) return;
    const src = sources(track)[0];
    const item = warm = {src,controller:new AbortController()};
    try {
      const r = await fetch(src,{priority:'low',signal:item.controller.signal});
      if (!r.ok || r.status!==200) return;
      const data = await r.blob();
      if (warm===item && data.size && data.type.startsWith('audio/')) item.blob=data;
    } catch { /* Ordinary native playback remains available. */ }
  }
  function take(src) {
    const saved = warm?.src===src && warm.blob;
    cancel();
    if (!saved) return src;
    objectURL = URL.createObjectURL(saved);
    return objectURL;
  }
  return {sources, take, prepare, cancel, reduce:()=>{economy=true}};
}
