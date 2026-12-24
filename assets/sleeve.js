'use strict';
(() => {
  const el = id => document.getElementById(id);
  const desk = el('desk'), album = el('album'), pool = el('pool');
  const left = el('left'), right = el('right'), record = el('record');
  const recordShade = document.createElement('span');
  recordShade.className = 'record-shade';
  record.append(recordShade);
  const slip = el('slip'), seam = el('seam'), edges = el('edges');
  const front = el('front'), back = el('back'), songs = el('songs'), liner = el('liner');
  const latch = el('latch'), thumb = latch.querySelector('.brass'), rail = latch.querySelector('.slot');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  // On Android WeChat keep the rail separate from the painted album. No
  // pointer capture, animated 3D stack or per-frame hinge updates in this path.
  const ua = navigator.userAgent || '';
  const flat = /MicroMessenger|WeChat/i.test(ua) && /Android|HarmonyOS|OpenHarmony/i.test(ua);
  let slider, scrubbing = false;
  if (flat) {
    document.documentElement.classList.add('wx-android');
    slider = document.createElement('input');
    slider.type = 'range';
    slider.min = 0;
    slider.max = 200;
    slider.value = 0;
    for (const key of ['role','aria-valuemin','aria-valuemax','aria-valuenow','tabindex']) latch.removeAttribute(key);
    for (const key of ['aria-label','aria-orientation','aria-valuetext','aria-controls']) {
      slider.setAttribute(key,latch.getAttribute(key));
      latch.removeAttribute(key);
    }
    latch.append(slider);
  }
  const svgTag = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
  function print(parent, paths, box = '0 0 1200 1200') {
    const svg = svgTag('svg');
    svg.setAttribute('viewBox', box);
    svg.setAttribute('class', 'print');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = paths;
    parent.prepend(svg);
    return svg;
  }
  const art = SleevePaths;
  const cream = '#fff1d1', brass = '#f3c27a';
  // The cover, liner, back slick and centre label have different optical cuts.
  function title(paper, x, y, width, height, colour, box) {
    const svg = print(paper, art.signature, box);
    const wordmark = svg.firstElementChild;
    wordmark.setAttribute('transform','translate('+x+' '+y+') scale('+width/1117.5+' '+height/100+')');
    wordmark.setAttribute('fill',colour);
    return svg;
  }
  function setLine(page, line, x, y, colour, scale = 1) {
    const path = svgTag('path');
    path.setAttribute('aria-label',line.text);
    path.setAttribute('d',line.d);
    path.setAttribute('transform','translate('+x+' '+y+') scale('+scale+')');
    path.setAttribute('fill',colour);
    page.append(path);
  }
  const coverType = title(front, 70, 62, 833, 92, cream);
  front.querySelector('.cover').after(coverType);
  const inside = title(songs, 86, 84, 1028, 115, cream);
  const outside = print(back, '');
  const label = title(record.querySelector('.label'), -142, 36, 284, 32, cream, '-186 -186 372 372');
  setLine(label, art.christmas, -150, 6, cream);
  setLine(label, art.year, 75, 6, cream, 1.15);
  label.insertAdjacentHTML('beforeend',
    '<g fill="none" stroke="#ffcf77"><circle r="174" stroke-width="2.3"/><circle r="168" stroke-width=".9"/>'+
    '<circle r="22" stroke-width="1.4"/><path d="M-147 -13H-50 M-147 14H-50 M50 -13H147 M50 14H147" stroke-width="1.1"/></g>');
  // Four cut bands, with a smooth lead-in and the spiral out to the lock groove.
  // Work in platter coordinates so the gaps stay concentric at every zoom.
  const grooves = [];
  function ring(radius, weight, colour, opacity) {
    grooves.push('<circle r="'+radius+'" stroke-width="'+weight+'" stroke="'+colour+'" opacity="'+opacity+'"/>');
  }
  for (const [start, end] of [[218,275],[285,354],[365,429],[438,490]]) {
    ring((start+end)/2, end-start, '#adb1a7', .045);
    for (let r = start; r < end; r += 4.9 + Math.sin(r * .51)) {
      ring(r.toFixed(1), 1.9, '#000', .28);
      ring((r+2.1).toFixed(1), 1.25, '#fff', (.09+.046*Math.sin(r*.33)).toFixed(3));
    }
    ring(end, 2.3, '#000', .52);
    ring(end+1.6, 1.15, '#fff', .15);
  }
  grooves.push('<path d="M0 -215 a211 211 0 0 1 0 422 a203 203 0 0 1 0 -406 a198 198 0 0 1 0 396" stroke="#fff" stroke-width="1.25" opacity=".15"/>');
  ring(196,2,'#000',.53);
  print(record.querySelector('.grooves'),'<g fill="none">'+grooves.join('')+'</g>','-500 -500 1000 1000');

  // The gatefold carries the large song titles. The back uses compact display type.
  inside.insertAdjacentHTML('beforeend',
    '<path d="M86 282H329 M871 282H1114 M86 986H1114" stroke="#e5bc79" stroke-width="2.1" opacity=".68"/>');
  outside.insertAdjacentHTML('beforeend',
    '<path d="M807 654V960 M70 1000H1130" stroke="#e5bc79" stroke-width="2.1" opacity=".7"/>');
  setLine(inside, art.date, 1114-art.date.w, 1098, cream);
  setLine(outside, art.date, 1130-art.date.w*.91, 1096, cream, .91);
  art.credits.forEach((line,i) => setLine(outside, line, 850, 694+i*59, cream));
  setLine(outside, art.thanks, 387, 1099, brass, 1.04);

  function songButton(paper, row, i) {
    const hit = document.createElement('button');
    hit.dataset.do = 'track';
    hit.dataset.track = i;
    hit.className = 'song-hit';
    hit.setAttribute('aria-label', '选择 ' + tracks[i].id + ' ' + tracks[i].title);
    hit.setAttribute('aria-pressed','false');
    hit.onpointerenter = e => { if (e.pointerType === 'mouse') row.classList.add('hot') };
    hit.onpointerleave = () => row.classList.remove('hot');
    paper.append(hit);
    return hit;
  }
  const rows = [];
  const backText = document.createElement('p');
  backText.className = 'sr';
  back.append(backText);
  function addSong(i) {
    const row = svgTag('g'), listing = svgTag('g');
    row.dataset.track = listing.dataset.track = i;
    const extra = i === bonusIndex;
    setLine(row, art.numbers[i], 92, 32, brass);
    setLine(row, art.songs[i], extra ? 191 : 194, extra ? 24 : 21, cream, extra ? 1 : 1.02);
    setLine(listing, art.backNumbers[i], 71, 0, brass, 1.14);
    setLine(listing, art.backTitles[i], extra ? 142 : 144, extra ? -3 : 0, cream, extra ? 1 : 1.04);
    if (extra) {
      const star = '<path fill="#f8c578" d="M0 -19 5.6 -6 19 -5 9 4 12 18 0 11 -12 18 -9 4 -19 -5 -5.6 -6Z"';
      row.insertAdjacentHTML('beforeend',star+' transform="translate(468 -3)"/>');
      listing.insertAdjacentHTML('beforeend',star+' transform="translate(326 -16) scale(.67)"/>');
    }
    inside.append(row);
    outside.append(listing);
    rows.push({row,listing,hit:songButton(songs,row,i)});
  }
  function setEdition() {
    const expanded = player.hasBonus;
    const count = bonusIndex + Number(expanded);
    while (rows.length < count) addSong(rows.length);
    while (rows.length > count) Object.values(rows.pop()).forEach(el=>el.remove());
    const pitch = expanded ? 123 : 150;
    rows.forEach(({row,listing,hit},i)=>{
      const center = (expanded ? 421 : 444) + i*pitch;
      row.setAttribute('transform','translate(0 '+center+')');
      listing.setAttribute('transform','translate(0 '+(expanded ? 675+i*70 : 695+i*86)+')');
      hit.style.top = (center - pitch/2)/12+'%';
      hit.style.height = pitch/12+'%';
    });
    backText.textContent = tracks.slice(0,count).map(t=>t.title).join(' · ');
  }
  setEdition();
  for (const paper of [front, back, songs, liner]) {
    paper.insertAdjacentHTML('beforeend','<span class="shade"></span>');
  }
  const shades = [...document.querySelectorAll('.shade')];
  const clamp = n => Math.max(0, Math.min(1,n));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = t => t*t*(3-2*t);
  const out = t => 1 - Math.pow(1-t,3);
  // Ease in and settle at the ends. Keep a steady speed through the edge-on view.
  function glide(t) {
    const ramp = .2;
    if (t < ramp) return t*t/(2*ramp*(1-ramp));
    if (t > 1-ramp) return 1-(1-t)*(1-t)/(2*ramp*(1-ramp));
    return (t-ramp/2)/(1-ramp);
  }
  const px = n => n.toFixed(3) + 'px';
  const css = (name, value) => desk.style.setProperty(name, value);
  let tall, closed, opened, withSlip, size, depth, peek, slipH;
  let viewportWidth, viewportHeight, inset, closedWithSlip, slipGap;
  // fold -1 = front, 0 = open, 1 = back. Both cover panels hinge on the long edges of the spine.
  const spineRatio = .022;
  const pose = {fold:-1, listen:0};
  let face = -1, destination = -1, listening = false, busy = false, gesture, frame;
  let dragFrame = 0, suppressClick = false, railCenter, reach, marked;
  const limit = value => Math.max(-1, Math.min(1, value));
  const nearest = value => Math.abs(value) < .5 ? 0 : Math.sign(value);
  function positionThumb(fold) {
    thumb.style.transform = 'translateY('+px(reach*fold)+')';
    const stop = nearest(fold);
    if (marked === stop) return;
    marked = stop;
    if (!flat) latch.setAttribute('aria-valuenow', String(stop+2));
    (slider || latch).setAttribute('aria-valuetext', ['封面','内页','封底'][stop+1]);
  }
  // The page already includes both photographs. Upgrade only the visible one
  // after decode, never clear the print while a detail request is in flight.
  const frontPhoto = front.querySelector('.cover'), backPhoto = back.querySelector('.plate img');
  function detail(img) {
    if (!img.dataset.detail || img.dataset.upgrading || navigator.connection?.saveData || !img.decode) return;
    img.dataset.upgrading = '1';
    const hi = new Image();
    hi.fetchPriority = 'low';
    hi.decoding = 'async';
    hi.src = img.dataset.detail;
    hi.decode().then(() => {
      img.src = hi.src;
      delete img.dataset.detail;
    }).catch(() => { delete img.dataset.upgrading });
  }
  function measure() {
    const viewport = desk.clientWidth, h = desk.clientHeight;
    if (viewport === viewportWidth && h === viewportHeight) return;
    viewportWidth = viewport;
    const slot = rail.getBoundingClientRect();
    railCenter = slot.top + slot.height/2;
    reach = (slot.height - thumb.offsetHeight)/2;
    if (flat) slider.style.width=px(latch.getBoundingClientRect().height);
    // Reserve finger room beside both the jacket and the exposed vinyl.
    const railLane = desk.getBoundingClientRect().right-latch.getBoundingClientRect().left;
    inset = Math.max(0,railLane+5-viewport*.038)/2;
    const w = viewport-2*inset;
    viewportHeight = h;
    tall = h > viewport;
    album.classList.toggle('vertical',tall);
    peek = mix(.18, .33, clamp((w / h - .5) / .9));
    closed = Math.min(w * .884 / (.975+peek), h * .765, 690);
    opened = tall ? Math.min(.889*w,.902*h/(2+spineRatio),552) : Math.min(.906*w/(2+spineRatio),.844*h,630);
    css('--handle', ((.957-peek)/.914*100)+'%');
    const wide = !tall && w >= 600;
    slip.classList.toggle('wide',wide);
    slip.classList.toggle('short',!wide && h < 665);
    slipH = wide ? Math.min(114,Math.max(80,h*.146)) :
      Math.min(144,Math.max(111,h*.161));
    withSlip = Math.min(opened, (h*.944 - slipH) / (tall ? 2+spineRatio : 1));
    closed = Math.round(closed);
    opened = Math.round(opened);
    withSlip = Math.round(withSlip);
    slipGap = Math.max(10, Math.min(19,h*.022));
    closedWithSlip = Math.round(Math.min(closed,(h*.93-slipH-slipGap)/1.065));
    const slipW = wide ? Math.min(850,w*.9,Math.max(524,Math.min(withSlip*1.85,closedWithSlip*(1+peek)))) :
      Math.min(512,w*.92,Math.max(Math.min(316,w*.88),withSlip*(tall ? .97 : 1.89),tall ? Math.min(closedWithSlip*.92,withSlip*1.22) : 0));
    // Set the texture size once per viewport. Folding and opening the controls
    // now change transforms only, including on the last frame of a turn.
    size = Math.max(closed,opened);
    depth = Math.max(6, Math.round(size*spineRatio/2)*2);
    css('--size',px(size));
    css('--depth',px(depth));
    css('--slip-width',px(slipW));
    css('--slip-height',px(slipH));
    if (!flat) desk.style.perspective = px(Math.max(1200,5.8*Math.max(closed,opened)));
    draw();
  }

  // Lay the visible artwork directly on the table. Reuse the same printed
  // faces, hit regions, player and record, and keep the record on the right.
  function drawFlat(fold,listen,width,scale,cx,cy,tilt) {
    const closed=!!fold;
    const position='translate('+px(cx)+','+px(cy)+') rotate('+tilt+'deg)';
    album.style.transform=position+' scale('+scale+')';
    const span=closed ? 1 : 2+depth/size;
    pool.style.transform=position+' scale('+(scale*(tall?1:span))+','+(scale*(tall?span:1))+')';
    const axis=tall ? 'translateY(' : 'translateX(';
    const gap=closed ? 0 : (size+depth)/2;
    left.style.transform=axis+px(-gap)+')';
    right.style.transform=axis+px(gap)+')';
    seam.hidden=closed;
    seam.style.transform=tall ? 'rotate(90deg)' : 'none';
    record.style.transform='translateX('+px(closed ? size*peek : 0)+')';
    recordShade.style.opacity=closed ? '.55' : '0';
    const anchor=closed ? width*.522+slipGap : width*(tall ? 1+depth/(2*size) : .5)-2;
    slip.style.visibility=listen ? 'visible' : 'hidden';
    slip.style.transform='translate('+px(-inset)+','+px(cy+anchor)+')';
  }

  function draw() {
    const {fold, listen} = pose;
    positionThumb(fold);
    const shut = Math.abs(fold), open = 1-shut;
    const side = fold > 0 ? -1 : 1;
    const vertical = tall;
    const tucked = smooth(shut);
    const foldHeight = Math.sin(Math.PI*shut);
    const width = mix(mix(closed,closedWithSlip,listen),mix(opened,withSlip,listen),1-tucked) * (1-.065*foldHeight*foldHeight);
    const atRest = (shut === 1 || !shut) && (listen === 1 || !listen);
    const scale = width / size;
    const tilt = (-4.3+2.25*listen)*side*tucked;
    const offset = (peek - .042)*.45*tucked*(vertical ? tucked : 1);
    let cx = -(flat || vertical ? 1 : side)*width*offset;
    let cy = -width*.009 - listen*(slipH*.49+tucked*slipGap*.5);
    if (atRest && !shut) {
      const x0 = (viewportWidth - (tall ? width : 2*width+scale*depth)) / 2;
      const y0 = (viewportHeight - (tall ? 2*width+scale*depth : width)) / 2;
      cx = Math.round(x0) - x0;
      cy = Math.round(y0+cy) - y0;
    }
    cx -= inset;
    if (flat) return drawFlat(fold,listen,width,scale,cx,cy,tilt);
    const poseAt = 'translate3d('+px(cx)+','+px(cy)+',0) rotateZ('+tilt+'deg)';
    const rotate = degrees => vertical ? 'rotateX('+(-degrees)+'deg)' : 'rotateY('+degrees+'deg)';
    album.style.transform = poseAt+' scale3d('+scale+','+scale+','+scale+')';

    // Rotate the spine by half the fold angle. Its two ends are the pivots of
    // the two boards, even in mid-air, so the binding can never drift off a leaf.
    const along = (d,z) => 'translate3d('+(vertical ? '0,'+px(d) : px(d)+',0')+','+px(z)+')';
    const halfAngle = fold*Math.PI/2;
    // Settle the spine slightly ahead of the free edge so the near corners stay on screen.
    const hinge = Math.sin(halfAngle), pivot = size*hinge*(.6+.4*Math.abs(hinge))/2;
    const halfSpan = depth*Math.cos(halfAngle)/2, halfRise = depth*hinge/2;
    left.style.transform = along(pivot-halfSpan-size/2, -halfRise)+' '+rotate(Math.max(0,-fold)*180);
    right.style.transform = along(pivot+halfSpan+size/2, halfRise)+' '+rotate(-Math.max(0,fold)*180);
    seam.style.transform = along(pivot,0)+(vertical ? ' rotateZ(90deg)' : '')+' rotateY('+(-90*fold)+'deg)';
    if (edges.hidden !== (open > 0)) edges.hidden = open > 0;
    edges.classList.toggle('reverse',side < 0);
    const shadow = .36*foldHeight;
    shades.forEach((s,i) => {
      const moving = i === (fold < 0 ? 2 : 3);
      s.style.opacity = shadow * (moving ? .7 : 1);
    });
    // A vertical board casts almost no additional footprint beyond the fixed board.
    const stretch = Math.max(0, Math.cos(shut*Math.PI));
    const center = px(scale*pivot + width*side*(1-stretch)/2);
    const ground = vertical ? ' translateY('+center+')' : ' translateX('+center+')';
    const shadowSpan = 1+stretch+2*halfSpan/size;
    pool.style.transform = 'translate('+px(cx)+','+px(cy)+') rotate('+tilt+'deg)'+ground+' scale('+
      scale*(vertical ? 1 : shadowSpan)+','+scale*(vertical ? shadowSpan : 1)+')';
    pool.style.opacity = 1-foldHeight*.28;

    // The LP lives in the right board's local coordinates throughout. The board
    // supplies its pivot, perspective and both axes of rotation. It only slides.
    const extension = peek*tucked;
    record.style.transform = 'translate3d('+px(size*extension)+',0,'+px(depth/2)+')';
    recordShade.style.opacity = tucked*.55;
    record.classList.toggle('verso',fold > .5);

    slip.style.visibility = listen > 0 ? 'visible' : 'hidden';
    const anchor = mix(tall ? withSlip+withSlip*depth/(2*size)-2 : withSlip*.5-2, closedWithSlip*.522+slipGap,tucked);
    slip.style.transform = 'translate3d('+px(-inset)+','+px(cy + anchor - (1-listen)*slipH)+',0)';
    slip.style.opacity = clamp(listen*1.5);
  }

  // Older webviews treat .inert as a custom JS property. Keep the attribute
  // used by event guards and the active paper's CSS in sync there too.
  const nativeInert = 'inert' in HTMLElement.prototype;
  function setInactive(node,inactive) {
    node.inert=inactive;
    if (!nativeInert) node.toggleAttribute('inert',inactive);
  }
  function settle(next, playingView, focus = false) {
    face = destination = next;
    listening = playingView;
    Object.assign(pose, {fold:face, listen:+listening});
    draw();
    setInactive(front,face!==-1);
    setInactive(back,face!==1);
    setInactive(songs,face!==0);
    setInactive(liner,face!==0);
    setInactive(slip,!listening);
    desk.dataset.face = ['front','inside','back'][face+1];
    if (flat && !scrubbing) slider.value=(face+1)*100;
    record.setAttribute('aria-label',face ? (player.running ? '暂停唱片' : '播放唱片') : listening ? '收起播放控制' : '打开唱片播放器');
    desk.classList.remove('turning');
    record.setAttribute('aria-expanded', String(playingView));
    record.setAttribute('aria-controls','slip');
    if (focus) {
      if (document.activeElement?.closest('[inert]') || document.activeElement === document.body)
        (slider || latch).focus({preventScroll:true});
    }
  }
  function animate(duration, sample, done) {
    // A slow first paint or a backgrounded tab must not skip the entire hinge motion.
    let last = performance.now(), elapsed = 0;
    const step = now => {
      elapsed += Math.min(1000/30, Math.max(0, now-last));
      last = now;
      const t = media.matches ? 1 : clamp(elapsed/duration);
      sample(t);
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
      else done();
    };
    step(last);
  }
  function tween(target, duration, curve, done) {
    const before = {...pose};
    animate(duration, t => {
      const p = curve(t);
      for (const key in target) pose[key] = t === 1 ? target[key] : mix(before[key],target[key],p);
    }, done);
  }
  function interrupt() {
    cancelAnimationFrame(frame);
    busy = false;
  }
  function show(next, listen = listening, options = {}) {
    if (busy) return;
    busy = true;
    destination = next;
    listening = listen;
    if (next) detail(next > 0 ? backPhoto : frontPhoto);
    disarm();
    const distance = Math.abs(pose.fold-next);
    if (next !== face || distance) desk.classList.add('turning');
    const finish = () => {
      settle(next,listen,options.keyboard);
      busy = false;
      options.finished?.();
    };
    if (flat || (!distance && pose.listen === +listen)) return finish();
    const duration = options.snap ? 100+220*distance : distance ? 215+305*distance : 270;
    tween({fold:next,listen:+listen},duration,options.snap ? out : distance ? glide : smooth,finish);
  }
  let cued = null, cueTimeout = 0;
  function disarm() {
    clearTimeout(cueTimeout);
    if (!cued) return;
    const i = +cued.dataset.track;
    cued.setAttribute('aria-pressed','false');
    cued.setAttribute('aria-label','选择 '+tracks[i].id+' '+tracks[i].title);
    songs.querySelector('g[data-track="'+i+'"]').classList.remove('queued');
    cued = null;
  }
  // Only the listener who just earned the extra pressing sees the reveal.
  // Returning listeners find five ordinary printed rows without a prompt.
  function revealSong() {
    if (document.hidden) {
      document.addEventListener('visibilitychange',revealSong,{once:true});
      return;
    }
    if (busy || gesture || player.running || !player.hasBonus) return;
    const appear = ()=>{
      if (!player.hasBonus) return;
      const status = document.createElement('span');
      status.className='sr';
      status.setAttribute('role','status');
      desk.append(status);
      requestAnimationFrame(()=>{ status.textContent='曲目表已加入第五首，圣诞结。' });
      if (flat || media.matches || !rows[bonusIndex].row.animate) return;
      const timing = {duration:465,easing:'cubic-bezier(.22,.74,.32,1)'};
      rows.slice(0,bonusIndex).forEach(({row},i)=>{
        const from = 444+i*150, to = 421+i*123;
        row.animate([{transform:'translateY('+from+'px)'},{transform:'translateY('+to+'px)'}],timing);
      });
      const entry=rows[bonusIndex].row;
      entry.animate([{opacity:0},{opacity:1}],{delay:340,duration:740,easing:'ease-out',fill:'backwards'});
      const letters=entry.children[1];
      letters.animate([{fill:brass},{fill:cream}],{delay:540,duration:1300,fill:'backwards'});
    };
    if (face || listening) show(0,false,{finished:appear});
    else appear();
  }
  document.addEventListener('editionchange',event=>{
    disarm();
    setEdition();
    if (event.detail.first) revealSong();
  });

  function trackPress(button,keyboard) {
    const i = +button.dataset.track;
    if (player.running && player.shownIndex === i) {
      disarm();
      if (!listening) show(0,true,{keyboard});
      return;
    }
    if (cued===button) {
      disarm();
      player.choose(i);
      if (!listening) show(0,true,{keyboard});
      return;
    }
    disarm();
    cued = button;
    button.setAttribute('aria-pressed','true');
    button.setAttribute('aria-label','播放 '+tracks[i].title);
    songs.querySelector('g[data-track="'+i+'"]').classList.add('queued');
    cueTimeout = setTimeout(disarm,4500);
  }
  document.addEventListener('trackchange',disarm);
  document.addEventListener('visibilitychange',disarm);
  function playFromCover(keyboard) {
    disarm();
    player.toggle();
    if (!listening) show(face,true,{keyboard});
  }
  function pressRecord(keyboard) {
    if (face) return playFromCover(keyboard);
    if (!listening) player.choose();
    show(0,!listening,{keyboard});
  }
  slip.querySelector('.collapse').onclick = event => {
    if (!gesture) show(face,false,{keyboard:event.detail===0});
  };

  // Only the rail moves the jacket. Dragging a thumb keeps the finger's
  // offset from its centre, including when catching an unfinished animation.
  const foldAt = (y,offset=0) => limit((y-railCenter-offset)/reach);
  if (flat) {
    // Native input owns this one gesture. At most two face swaps for a
    // full pass. A small dead band avoids toggling on a boundary.
    slider.addEventListener('input',()=>{
      if (!scrubbing) {
        disarm();
        scrubbing=true;
      }
      const value=Number(slider.value)/100-1;
      const next=nearest(value);
      if (next!==face && Math.abs(value-face)>.54) settle(next,listening);
      positionThumb(value);
    });
    function park() {
      if (!scrubbing) return;
      scrubbing=false;
      const next=nearest(Number(slider.value)/100-1);
      if (face!==next) settle(next,listening);
      slider.value=(next+1)*100;
      positionThumb(next);
      if (next===1) detail(backPhoto);
    }
    for (const type of ['change','touchend','touchcancel','pointercancel','blur']) slider.addEventListener(type,park);
    document.addEventListener('visibilitychange',park);
  }
  function navigate(next, keyboard = false) {
    if (gesture || next === destination) return;
    interrupt();
    show(next, listening, {keyboard});
  }
  latch.addEventListener('keydown', event=>{
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const keys = {
      Home:-1, End:1, ArrowUp:destination-1, ArrowDown:destination+1,
      PageUp:destination-1, PageDown:destination+1,
      ArrowLeft:destination-1, ArrowRight:destination+1
    };
    if (typeof keys[event.key]!=='number') return;
    event.preventDefault();
    navigate(limit(keys[event.key]),true);
  });
  // A wheel gesture over the rail advances one stop, ignoring trackpad inertia.
  let wheelTime = -Infinity, wheelSum = 0, wheelMoved = false;
  latch.addEventListener('wheel',event=>{
    if (event.ctrlKey || !event.deltaY || gesture) return;
    event.preventDefault();
    const delta = event.deltaY*(event.deltaMode ? 16 : 1);
    if (event.timeStamp-wheelTime>165 || wheelSum*delta<0) {
      wheelMoved=false;
      wheelSum=0;
    }
    wheelTime=event.timeStamp;
    if (wheelMoved) return;
    wheelSum+=delta;
    if (Math.abs(wheelSum)<18) return;
    wheelMoved=true;
    navigate(limit(destination+Math.sign(wheelSum)));
  },{passive:false});

  desk.addEventListener('pointerdown',event=>{
    if (flat && event.target.closest('#latch')) return;
    if (!event.isPrimary || event.button!==0 || gesture) return;
    suppressClick = false;
    const target = event.target;
    const button = target.closest('button');
    if (button?.dataset.do!=='track') disarm();
    const onRail = !!target.closest('#latch');
    if (!onRail && (!button || (busy && !slip.contains(button)))) return;
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY, onRail, button, moving:false};
    if (!onRail) return;
    interrupt();
    const gap = event.clientY-railCenter-reach*pose.fold;
    gesture.offset = Math.abs(gap)<=thumb.offsetHeight/2+4 ? gap : 0;
    latch.classList.add('held');
    try { latch.setPointerCapture(event.pointerId) } catch { /* Release on the window below. */ }
  });
  desk.addEventListener('pointermove', event=>{
    const g = gesture;
    if (!g || event.pointerId!==g.id) return;
    if (!g.moving) {
      const dx=event.clientX-g.x, dy=event.clientY-g.y;
      if (g.onRail ? Math.abs(dy)<3 : Math.hypot(dx,dy)<7) return;
      g.moving = suppressClick = true;
      disarm();
      if (!g.onRail) return;
      desk.classList.add('dragging','turning');
    }
    if (!g.onRail) return;
    const value = foldAt(event.clientY,g.offset);
    if (value>0) detail(backPhoto);
    if (media.matches) {
      positionThumb(value);
      return;
    }
    pose.fold = value;
    if (!dragFrame) dragFrame = requestAnimationFrame(()=>{dragFrame=0; draw()});
  });
  function release(event) {
    const g=gesture;
    if (!g || g.id!==event.pointerId) return;
    if (g.onRail && event.type==='lostpointercapture' && event.target!==latch) return;
    gesture=null;
    if (g.onRail) {
      suppressClick=true;
      latch.classList.remove('held');
      if (latch.hasPointerCapture?.(g.id)) latch.releasePointerCapture(g.id);
      cancelAnimationFrame(dragFrame);
      dragFrame=0;
      desk.classList.remove('dragging');
      const value = foldAt(event.clientY,g.offset);
      const cancelled = event.type!=='pointerup';
      if (g.moving && !cancelled && !media.matches) pose.fold=value;
      show(cancelled ? face : nearest(value), listening, {snap:g.moving && !cancelled});
      return;
    }
    // A rapid tap after sliding can lose its synthetic click. Handle the
    // release once for both the player controls and the printed song rows.
    if (event.pointerType==='mouse') return;
    suppressClick=true;
    const button=g.button;
    if (event.type!=='pointerup' || g.moving || Math.hypot(event.clientX-g.x,event.clientY-g.y)>=7 ||
        button!==event.target.closest('button') || button.disabled || button.closest('[inert]')) return;
    if (slip.contains(button)) button.click();
    else if (!busy && button===record) pressRecord(false);
    else if (!busy && !face && button.dataset.do==='track') trackPress(button,false);
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) window.addEventListener(name,release);
  function cancelGesture() {
    if (gesture) release({type:'pointercancel',pointerId:gesture.id});
  }
  window.addEventListener('blur',cancelGesture);
  document.addEventListener('visibilitychange',cancelGesture);
  desk.addEventListener('click',event=>{
    if (suppressClick && event.detail) {
      event.preventDefault();
      event.stopPropagation();
    }
  },true);
  desk.addEventListener('click',event=>{
    if (busy || event.target.closest('#latch,#slip,[inert]')) return;
    const target=event.target.closest('button'), keyboard=event.detail===0;
    if (target?.dataset.do==='track') trackPress(target,keyboard);
    else if (target===record) pressRecord(keyboard);
    else disarm();
  });
  document.addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches('input')) return;
    if (busy || gesture || event.repeat) return;
    if (event.key==='Escape') {
      if (cued) disarm();
      else if (listening) show(face,false,{keyboard:true});
    } else if (event.key===' ' && !event.target.matches('button')) {
      event.preventDefault();
      playFromCover(true);
    }
  });

  // Place the status slip under the jacket so its upper cut edge stays tucked away.
  desk.insertBefore(slip,pool);
  measure();
  settle(-1,false);
  desk.classList.add('ready');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (face === -1 && !busy) detail(frontPhoto);
  }));
  if (window.ResizeObserver) new ResizeObserver(measure).observe(desk);
  else window.addEventListener('resize',measure);
})();
