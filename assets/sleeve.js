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
  const media = matchMedia('(prefers-reduced-motion: reduce)');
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

  function songButton(paper, row, i, top, height) {
    const hit = document.createElement('button');
    hit.dataset.do = 'track';
    hit.dataset.track = i;
    hit.className = 'song-hit';
    hit.setAttribute('aria-label', '选择 ' + tracks[i].id + ' ' + tracks[i].title);
    hit.style.top = top / 12 + '%';
    hit.style.height = height / 12 + '%';
    hit.onpointerenter = e => { if (e.pointerType === 'mouse') row.classList.add('hot') };
    hit.onpointerleave = () => row.classList.remove('hot');
    paper.append(hit);
  }
  tracks.forEach((_,i) => {
    const row = svgTag('g'), listing = svgTag('g');
    row.dataset.track = listing.dataset.track = i;
    const pitch = 150, center = 444+i*pitch;
    setLine(row, art.numbers[i], 92, center+32, brass);
    setLine(row, art.songs[i], 194, center+21, cream, 1.02);
    inside.append(row);
    songButton(songs,row,i,center-pitch/2,pitch);
    const backY = 695+i*86;
    setLine(listing, art.backNumbers[i], 71, backY, brass, 1.14);
    setLine(listing, art.backTitles[i], 144, backY, cream, 1.04);
    outside.append(listing);
    songButton(back,listing,i,backY-58,86);
  });
  for (const paper of [front, back, songs, liner]) {
    paper.insertAdjacentHTML('beforeend','<span class="shade"></span>');
  }
  const shades = [...document.querySelectorAll('.shade')];
  const clamp = n => Math.max(0, Math.min(1,n));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = t => t*t*(3-2*t);
  const ease = t => t < .5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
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
  let tall, closed, opened, withSlip, size, depth, peek, slipH, pulled, travel;
  let viewportWidth, viewportHeight;
  // fold -1 = front, 0 = open, 1 = back. Both cover panels hinge on the long edges of the spine.
  const spineRatio = .022;
  const pose = {fold:-1, turn:0, pull:0, listen:0, lift:0};
  let face = -1, listening = false, busy = false, gesture, frame, intro;
  let suppressClick = false, dragFrame = 0;
  // The page already includes both photographs. Upgrade only the visible one
  // after decode, never clear the print while a detail request is in flight.
  const frontPhoto = front.querySelector('.cover'), backPhoto = back.querySelector('.plate img');
  function detail(img) {
    if (!img.dataset.detail || img.dataset.upgrading || navigator.connection?.saveData) return;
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
    const w = desk.clientWidth, h = desk.clientHeight;
    if (w === viewportWidth && h === viewportHeight) return;
    viewportWidth = w;
    viewportHeight = h;
    tall = h > w;
    album.classList.toggle('vertical',tall);
    peek = mix(.18, .33, clamp((w / h - .5) / .9));
    closed = Math.min(w * .884 / (.975+peek), h * .765, 690);
    opened = tall ? Math.min(.889*w,.902*h/(2+spineRatio),552) : Math.min(.906*w/(2+spineRatio),.844*h,630);
    // Leave clearance for the LP without zooming the entire jacket far away on phones.
    travel = Math.min(1.005, Math.max(.42, .97*w/closed - .85));
    pulled = Math.min(closed, .87*w/(.96+travel));
    css('--handle', ((.957-peek)/.914*100)+'%');
    const wide = !tall && w >= 600;
    slip.classList.toggle('wide',wide);
    slip.classList.toggle('short',!wide && h < 665);
    slipH = wide ? Math.min(114,Math.max(80,h*.146)) :
      Math.min(144,Math.max(111,h*.161));
    withSlip = Math.min(opened, (h*.944 - slipH) / (tall ? 2+spineRatio : 1));
    const slipW = wide ? Math.min(850,w*.9,Math.max(524,withSlip*1.85)) :
      Math.min(512,w*.92,Math.max(Math.min(316,w*.88),withSlip*(tall ? .97 : 1.89)));
    closed = Math.round(closed);
    opened = Math.round(opened);
    withSlip = Math.round(withSlip);
    // Set the texture size once per viewport. Folding and opening the controls
    // now change transforms only, including on the last frame of a turn.
    size = Math.max(closed,opened);
    depth = Math.max(6, Math.round(size*spineRatio/2)*2);
    css('--size',px(size));
    css('--depth',px(depth));
    css('--slip-width',px(slipW));
    css('--slip-height',px(slipH));
    desk.style.perspective = px(Math.max(1200,5.8*Math.max(closed,opened)));
    draw();
  }

  function draw() {
    const {fold, turn, pull, lift, listen} = pose;
    const shut = Math.abs(fold), open = 1-shut;
    const side = fold > 0 ? -1 : 1;
    const vertical = tall;
    const angle = turn - lift*6;
    const cosine = Math.cos(angle * Math.PI/180);
    const rise = Math.abs(Math.sin(angle * Math.PI/180));
    const tucked = smooth(shut);
    const foldHeight = Math.sin(Math.PI*shut);
    const width = mix(mix(closed, mix(opened,withSlip,listen), 1-tucked),pulled,pull) * (1-.065*foldHeight*foldHeight);
    const atRest = (shut === 1 || !shut) && !turn && !lift && !pull && (listen === 1 || !listen);
    const scale = width / size;
    const tilt = mix(-4.3*side*cosine*tucked, -1.7*side, pull);
    // The pocket opens on the right. Turning about X keeps it on that side.
    const offset = mix((peek - .042)*.45*tucked*(vertical ? tucked : cosine), (travel-.043)*.5, pull);
    let cx = -(vertical ? 1 : side)*width*offset;
    let cy = -width*.009 - listen*slipH*.49;
    if (atRest && !shut) {
      const x0 = (viewportWidth - (tall ? width : 2*width+scale*depth)) / 2;
      const y0 = (viewportHeight - (tall ? 2*width+scale*depth : width)) / 2;
      cx = Math.round(x0) - x0;
      cy = Math.round(y0+cy) - y0;
    }
    const z = width*(rise*.06 + lift*.019);
    const poseAt = 'translate3d('+px(cx)+','+px(cy)+','+px(z)+') rotateZ('+tilt+'deg)';
    const rotate = degrees => vertical ? 'rotateX('+(-degrees)+'deg)' : 'rotateY('+degrees+'deg)';
    album.style.transform = poseAt+' '+rotate(angle)+' scale3d('+scale+','+scale+','+scale+')';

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
      s.style.opacity = i < 2 ? shadow + rise*.12 : shadow * (moving ? .7 : 1);
    });
    // A vertical board casts almost no additional footprint beyond the fixed board.
    const stretch = Math.max(0, Math.cos(shut*Math.PI));
    const center = px(scale*pivot + width*side*(1-stretch)/2);
    const ground = vertical ? ' translateY('+center+')' : ' translateX('+center+')';
    const shadowSpan = (1+stretch+2*halfSpan/size) * (.06+.94*Math.abs(cosine));
    pool.style.transform = 'translate('+px(cx+rise*width*.037)+','+px(cy+z*.5)+') rotate('+tilt+'deg)'+ground+' scale('+
      scale*(vertical ? 1 : shadowSpan)+','+scale*(vertical ? shadowSpan : 1)+')';
    pool.style.opacity = 1-rise*.62-lift*.15-foldHeight*.28;

    // The LP lives in the right board's local coordinates throughout. The board
    // supplies its pivot, perspective and both axes of rotation. It only slides.
    const extension = mix(peek*(1+lift*.14)*tucked,travel,pull);
    record.style.transform = 'translate3d('+px(size*extension)+',0,'+px(depth/2)+')';
    recordShade.style.opacity = tucked*(1-pull)*.55;
    record.classList.toggle('verso',fold > .5);

    slip.style.visibility = listen > 0 ? 'visible' : 'hidden';
    const paperOut = listen*smooth(clamp(1-shut*2));
    slip.style.transform = 'translateY('+px(cy + (tall ? width+scale*halfSpan : width*.5) - (1-paperOut)*slipH - 2)+')';
    slip.style.opacity = clamp(paperOut*2);
  }

  function settle(next, playingView, focus = false) {
    face = next;
    listening = playingView;
    Object.assign(pose, {fold:face, turn:0, pull:0, lift:0, listen:+listening});
    draw();
    front.inert = face !== -1;
    back.inert = face !== 1;
    songs.inert = liner.inert = face !== 0;
    slip.inert = !listening;
    desk.dataset.face = ['front','inside','back'][face+1];
    record.setAttribute('aria-label', face ? '抽出黑胶唱片' : listening ? '收起播放控制' : '打开唱片播放器');
    record.setAttribute('aria-expanded', String(playingView));
    record.setAttribute('aria-controls','slip');
    if (focus) {
      const target = face ? (face < 0 ? front : back).querySelector('.sheet') :
        listening ? slip.querySelector('.refresh:not([hidden]),.transport:not([hidden]) [data-do="play"]') : record;
      target?.focus({preventScroll:true});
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
  function stopIntro() {
    if (!intro) return;
    clearTimeout(intro);
    cancelAnimationFrame(frame);
    intro = null;
  }
  function show(next, listen = false, options = {}) {
    stopIntro();
    if (busy) return;
    busy = true;
    if (next) detail(next > 0 ? backPhoto : frontPhoto);
    if (next) player.pause();
    const finish = () => {
      settle(next,listen,options.keyboard);
      busy = false;
    };
    if (options.rotate) {
      const duration = Math.max(185, 730*Math.abs(options.rotate-pose.turn)/180);
      tween({turn:options.rotate,lift:0},duration,pose.turn ? out : glide,finish);
      return;
    }
    if (options.pull) {
      // Start the hinge while the disc is still travelling, without stopping between stages.
      const start = {...pose}, remaining = 1-start.pull;
      const peak = .32*remaining, begin = peak*.42;
      animate(785+245*remaining, t => {
        const pullOut = peak ? mix(start.pull,1,smooth(clamp(t/peak))) : 1;
        const returnAt = start.fold > 0 ? .69 : .93;
        pose.pull = pullOut * (1-smooth(clamp((t-peak)/(returnAt-peak))));
        pose.fold = start.fold*(1-glide(clamp((t-begin)/(1-begin))));
        pose.lift = start.lift*(1-smooth(clamp(t*3)));
        pose.listen = smooth(clamp((t-.53)/.47));
      },finish);
      return;
    }
    const distance = Math.abs(pose.fold-next);
    const duration = Math.max(300, 770*distance);
    const curve = distance === 1 ? glide : pose.fold !== face || pose.turn || pose.pull ? out : smooth;
    tween({fold:next,listen:+listen,pull:0,turn:0,lift:0},duration,curve,finish);
  }
  function flip(dir, keyboard) {
    if (face) show(-face,false,{rotate:dir*180,keyboard});
    else show(-dir,false,{keyboard});
  }
  function act(action, target, keyboard) {
    switch (action) {
      case 'turn': flip(face < 0 ? 1 : -1,keyboard); break;
      case 'open': show(0,false,{keyboard}); break;
      case 'back': show(1,false,{keyboard}); break;
      case 'front': show(-1,false,{keyboard}); break;
      case 'track':
        player.choose(+target.dataset.track);
        if (!listening) show(0,true,{keyboard});
        break;
      case 'record':
        if (!listening) player.choose();
        show(0,!listening,{keyboard,pull:face !== 0});
        break;
      case 'desk': dismiss(keyboard); break;
    }
  }
  function dismiss(keyboard) {
    if (listening) show(0,false,{keyboard});
    else if (!face) show(-1,false,{keyboard});
    else if (face === 1) flip(-1,keyboard);
  }
  slip.querySelector('.collapse').onclick = event => show(0,false,{keyboard:event.detail === 0});

  // Capture only on drag so a short tap is still a native, keyboard-accessible button click.
  desk.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('#slip')) return;
    suppressClick = false;
    if (busy) return;
    const pullDir = tall ? 1 : -face;
    const cover = event.target.closest('.outside');
    const rect = cover?.getBoundingClientRect();
    const fromCenter = rect ? (tall ? event.clientY-rect.top-rect.height/2 : event.clientX-rect.left-rect.width/2) : 0;
    gesture = {id:event.pointerId,x:event.clientX,y:event.clientY,start:event.timeStamp,
      kind:face === 0 ? 'fold' : event.target.closest('#record') ? 'pull' : 'turn',
      canLift:cover && !event.target.closest('.binding') && (tall || -face*fromCenter > closed*.2),
      pullDir,reach:Math.max(24, Math.min(closed*.55, (pullDir > 0 ? desk.clientWidth-event.clientX : event.clientX)*.9)),
      moving:false,progress:0};
  });
  desk.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const g = gesture, dx = event.clientX-g.x, dy = event.clientY-g.y;
    if (!g.moving) {
      if (Math.hypot(dx,dy) < 6) return;
      g.vertical = tall && Math.abs(dy) > Math.abs(dx);
      if (g.kind === 'turn' && g.canLift && g.vertical === tall && (tall ? dy : dx)*face > 0) {
        g.kind = 'open';
      }
      if ((!tall || g.kind === 'pull') && Math.abs(dx) < Math.abs(dy)*.65) {
        gesture = null;
        suppressClick = true;
        return;
      }
      g.moving = suppressClick = true;
      stopIntro();
      g.lift = pose.lift;
      desk.setPointerCapture(g.id);
      desk.classList.add('dragging');
      if (g.kind === 'pull' && dx*g.pullDir < 0) g.kind = 'turn';
    }
    const d = g.vertical ? dy : dx;
    if (g.kind === 'turn') {
      g.progress = Math.sign(d)*clamp(Math.abs(d)/(closed*.78));
      pose.turn = g.progress*180;
    } else if (g.kind === 'pull') {
      g.progress = pose.pull = clamp(dx*g.pullDir/g.reach);
    } else if (g.kind === 'open') {
      g.progress = clamp(face*d/(closed*.88));
      pose.fold = face*(1-g.progress);
    } else {
      g.progress = pose.fold = -Math.sign(d)*clamp(Math.abs(d)/(opened*.88));
      pose.listen = listening ? 1-Math.abs(pose.fold) : 0;
    }
    pose.lift = g.lift * (1-clamp(Math.abs(g.progress)*3));
    if (!dragFrame) dragFrame = requestAnimationFrame(() => { dragFrame = 0; draw() });
  });
  function release(event) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const g = gesture;
    gesture = null;
    if (!g.moving) return;
    cancelAnimationFrame(dragFrame);
    dragFrame = 0;
    desk.classList.remove('dragging');
    if (desk.hasPointerCapture(g.id)) desk.releasePointerCapture(g.id);
    const amount = Math.abs(g.progress);
    const commit = event.type === 'pointerup' && (amount >= .32 || (amount > .09 && event.timeStamp-g.start < 270));
    if (!commit) show(face,listening);
    else if (g.kind === 'turn') flip(Math.sign(g.progress),false);
    else if (g.kind === 'pull') act('record',record,false);
    else if (g.kind === 'open') show(0);
    else show(Math.sign(g.progress));
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) desk.addEventListener(event, release);
  desk.addEventListener('click', event => {
    if (busy || (suppressClick && event.detail) || event.target.closest('#slip,[inert]')) return;
    const target = event.target.closest('button');
    if (target) act(target.dataset.do,target,event.detail === 0);
    else if (!event.target.closest('#album')) dismiss(false);
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches('input')) return;
    if (!['Escape','ArrowRight','ArrowLeft','Enter',' '].includes(event.key)) return;
    if (['Enter',' '].includes(event.key) && event.target.matches('button')) return;
    event.preventDefault();
    if (busy || gesture || event.repeat) return;
    if (event.key === 'Escape') dismiss(true);
    else if (event.key === ' ' && !face) {
      player.toggle();
      if (!listening) show(0,true,{keyboard:true});
    }
    else if (event.key.startsWith('Arrow')) flip(event.key === 'ArrowRight' ? -1 : 1,true);
    else act(face ? 'open' : 'record',record,true);
  });

  // Place the status slip under the jacket so its upper cut edge stays tucked away.
  desk.insertBefore(slip,pool);
  measure();
  settle(-1,false);
  desk.classList.add('ready');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (face === -1 && !busy) detail(frontPhoto);
  }));
  new ResizeObserver(measure).observe(desk);
  if (!media.matches) {
    intro = setTimeout(() => {
      tween({lift:1},500,smooth,() => tween({lift:0},760,ease,() => { intro = null }));
    },580);
  }
})();
