'use strict';
(() => {
  const $=selector=>document.querySelector(selector);
  const desk=$('#desk'), audio=$('#song'), slip=$('#slip'), key=$('.lyrics-key');
  const data=$('#lyric-data'), quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const slot=document.createElement('div');
  slot.id='paper-slot';
  slot.dataset.rest='no';
  slot.innerHTML='<section id="leaflet" aria-hidden="true" inert><button class="ornament" type="button"><i class="gold" aria-hidden="true"></i><span class="return" hidden>回到当前句</span></button><div class="words"></div></section>';
  desk.append(slot);
  const sheet=$('#leaflet'), words=sheet.querySelector('.words');
  const pull=sheet.querySelector('.ornament'), back=sheet.querySelector('.return');
  let sheets, lines=[], rows=[], index=-1, cue=-2, opened=false, full=false;
  let manual=false, frame=0, pointer;
  const clamp=(a,x,b)=>Math.max(a,Math.min(x,b));
  const px=n=>Math.round(n)+'px';
  function setMode(expanded) {
    full=expanded;
    slot.className=full?'sheet':'strip';
    pull.setAttribute('aria-expanded',String(full));
    words.tabIndex=full?0:-1;
    words.replaceChildren(...(full?rows.filter(Boolean):[]));
    setBrowsing(false);
  }
  function setSong(n) {
    if (!sheets) sheets=JSON.parse(data.textContent);
    index=n;
    cue=-2;
    lines=sheets[n];
    sheet.setAttribute('aria-label',tracks[n].title+' 歌词');
    rows=lines.map(([,text])=>{
      if (!text) return null;
      const p=document.createElement('p');
      const halves=text.split(', ');
      p.textContent=halves.length===2 && halves.every(s=>s.length>=10&&s.length<=29)
        ? halves.join(',\n') : text;
      return p;
    });
    setMode(full);
    words.scrollTop=0;
  }
  function follow(smooth) {
    if (!full || manual) return;
    const p=rows[cue] || rows.slice(cue+1).find(Boolean) || words.lastElementChild;
    if (!p) return;
    const prev=p.previousElementSibling;
    const h=words.clientHeight;
    let top=p.offsetTop-(h-p.offsetHeight)*.43;
    if (prev && h>p.offsetHeight*4) {
      top=prev.offsetTop-h*.08;
      if (p.offsetTop-top<h*.18 && prev.previousElementSibling)
        top=prev.previousElementSibling.offsetTop-h*.08;
    }
    top=Math.max(0,top);
    if (smooth && !quiet.matches && words.scrollTo) words.scrollTo({top,behavior:'smooth'});
    else words.scrollTop=top;
  }
  // The audio clock is authoritative even after a seek or a switch of file.
  // Only the active line changes. Never run a second animation clock for text.
  function update(force=false) {
    if (!opened || index!==player.shownIndex || slot.dataset.rest==='no') return;
    const now=audio.currentTime;
    let n=-1;
    while (n+1<lines.length && lines[n+1][0]<=now) n++;
    if (cue===n && !force) return;
    rows[cue]?.classList.remove('current');
    cue=n;
    if (full) {
      rows[cue]?.classList.add('current');
      follow(!force);
      return;
    }
    const p=rows[cue] || document.createElement('p');
    if (!rows[cue]) p.textContent=cue<=0?'前奏':cue===rows.length-1?'尾奏':'间奏';
    words.replaceChildren(p);
    p.style.fontSize='';
    let size=parseFloat(getComputedStyle(p).fontSize);
    while (p.offsetHeight>words.clientHeight && size>13) {
      size-=.5;
      p.style.fontSize=size+'px';
    }
    if (!force && !quiet.matches) p.animate?.([{opacity:.3},{opacity:1}],{duration:175});
  }
  // Measure the settled jacket, never the moving boards during a drag.
  function place() {
    frame=0;
    const n=player.shownIndex;
    key.hidden=n<0 || !tracks[n]?.src || (n===bonusIndex && !player.hasBonus);
    const rest=!key.hidden && !slip.hasAttribute('inert') && !desk.classList.contains('turning');
    slot.dataset.rest=rest?'yes':'no';
    if (!rest || !opened) return;
    if (index!==n) setSong(n);
    const zone=desk.getBoundingClientRect(), controls=slip.getBoundingClientRect();
    const face=desk.dataset.face;
    const board=$(face==='inside'?'#liner':face==='back'?'#back':'#front').getBoundingClientRect();
    const width=Math.min(board.width*.962,480);
    const bottom=controls.top-zone.top, height=Math.min(board.height*.97,bottom-10);
    const peek=clamp(78,board.height*.306,124), head=clamp(21,peek*.30,36);
    const center=face==='inside'?board.left+board.width/2:controls.left+controls.width/2;
    sheet.style.setProperty('--slide',px(full?0:height-peek));
    sheet.style.setProperty('--head',px(head));
    sheet.style.setProperty('--verse',px(peek-head-7));
    sheet.style.setProperty('--lyrics-size',clamp(15,width/(full?16.45:14.9),full?24:26)+'px');
    slot.style.width=px(width+18);
    slot.style.height=px(height+12);
    slot.style.left=px(center-zone.left-width/2-9);
    slot.style.top=px(bottom-height-12);
    update(true);
  }
  function refresh() {
    if (!frame) frame=requestAnimationFrame(place);
  }
  function setBrowsing(reading) {
    if (reading && (!full || manual)) return;
    manual=reading;
    sheet.classList.toggle('browsing',reading);
    back.hidden=!reading;
    pull.setAttribute('aria-label',reading?'回到当前句':full?'收起整页歌词':'展开整页歌词');
  }
  function togglePaper() {
    if (manual) { setBrowsing(false); follow(true); return }
    setMode(!full);
    place();
  }
  for (const ev of ['wheel','touchmove']) words.addEventListener(ev,()=>setBrowsing(true),{passive:true});
  words.addEventListener('keydown',e=>{
    if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key)) setBrowsing(true);
  });
  sheet.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0 || (full&&!pull.contains(e.target))) return;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
    try { sheet.setPointerCapture(e.pointerId) } catch {}
  });
  sheet.addEventListener('pointerup',e=>{
    if (pointer?.id!==e.pointerId) return;
    const dy=e.clientY-pointer.y, dx=e.clientX-pointer.x;
    pointer=null;
    if (Math.hypot(dx,dy)<9 || (Math.abs(dx)<Math.abs(dy) && (full?dy>18:dy< -18))) togglePaper();
  });
  for (const ev of ['pointercancel','lostpointercapture']) sheet.addEventListener(ev,()=>{pointer=null});
  pull.addEventListener('click',e=>{if(e.detail===0)togglePaper()});
  function toggle() {
    opened=!opened;
    if (!opened) setBrowsing(false);
    key.setAttribute('aria-expanded',String(opened));
    sheet.toggleAttribute('inert',!opened);
    sheet.setAttribute('aria-hidden',String(!opened));
    pull.tabIndex=opened?0:-1;
    words.tabIndex=opened && full?0:-1;
    place();
  }
  key.addEventListener('click',toggle);
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && opened && !slip.hasAttribute('inert')) {
      e.stopImmediatePropagation();
      toggle();
      key.focus({preventScroll:true});
    }
  },true);
  audio.addEventListener('timeupdate',()=>update());
  audio.addEventListener('seeked',()=>{setBrowsing(false);update(true)});
  audio.addEventListener('pause',()=>update());
  audio.addEventListener('loadedmetadata',refresh);
  document.addEventListener('trackchange',refresh);
  const observer=new MutationObserver(refresh);
  observer.observe(desk,{attributes:true,attributeFilter:['data-face','class']});
  observer.observe(slip,{attributes:true,attributeFilter:['class','inert']});
  if (window.ResizeObserver) new ResizeObserver(refresh).observe(desk);
  else window.addEventListener('resize',refresh);
  pull.tabIndex=-1;
  place();
})();
