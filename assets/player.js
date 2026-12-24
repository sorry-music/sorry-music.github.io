/* Shared plate paths use 1,200 units for each 120 mm side. */
'use strict';
const records=['Last Christmas','Jingle Bells','All I Want for Christmas Is You','We Wish You a Merry Christmas']
  .map((title,i)=>({title,id:'0'+(i+1)}));
const red='#b32c24', gold='#b47a24', ink='#0a3024', cream='#fff6e5';
const artist='aichtrl boy';
const two=n=>String(n).padStart(2,'0');
function clockText(t){ t=Math.floor(t||0);return Math.floor(t/60)+':'+two(t%60) }
const logo='<img alt="SORRY MUSIC" class="mark" src="assets/label.svg">';
const svg=(s,box='0 0 480 480',cls='drawing')=>'<svg xmlns="http://www.w3.org/2000/svg" class="'+cls+'" viewBox="'+box+'" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+s+'</svg>';
const plate=(name,d,box="0 0 1200 1200")=>'<svg class="flatInk" xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" role="img" aria-label="'+name+'">'+d+'</svg>';
function songs(){
  const list=records.map(r=>r.id+" "+r.title).join(", ");
  return '<section class="face songs">'+plate("The Songs. "+list,SleevePaths.left)+'</section>';
}
function credits(){
  return '<section class="face credits">'+plate("The Cast. Lead vocals, backing vocals, choir and moral support by aichtrl boy. Special thanks to you. SORRY MUSIC. Christmas 2026.",SleevePaths.outside)+'</section>';
}
function bauble(digital=false){
  if(!digital)return plate("A Star Is Bored · aichtrl boy · 黑胶挂球",SleevePaths.right);
  return '<div class="ornament" aria-hidden="true">'+svg(SleevePaths.scene,"0 0 1200 1200")+
    '<div class="vinyl">'+svg(SleevePaths.disc,"-370 -370 740 740")+
    '<div class="discLabel">'+svg(SleevePaths.label,"-186 -186 372 372")+'</div></div></div>';
}
function paper(n){
  if(n===1)return '<section class="face cover"><img src="assets/cover.jpg" alt="A Star Is Bored · aichtrl boy · 灯串中间的星星穿着红衣，双臂展开"></section>';
  if(n===2)return songs();
  if(n===3)return '<section class="face listen">'+bauble()+'</section>';
  return credits();
}
function spread(a,b){
 return '<div class="spread">'+paper(a)+paper(b)+'</div>';
}
const glyphs={
  play:'<path d="M7 4L20 12L7 20Z" fill="currentColor" stroke="none"/>',
  pause:'<path d="M8 5V19M16 5V19" stroke-width="4"/>',
  next:'<path d="M6 5L17 12L6 19Z" fill="currentColor" stroke="none"/><path d="M18 5V19"/>',
  prev:'<path d="M18 5L7 12L18 19Z" fill="currentColor" stroke="none"/><path d="M6 5V19"/>',
  back:'<path d="M15 4L7 12L15 20"/>',
  open:'<path d="M2 5Q8 3 12 7Q16 3 22 5V20Q17 18 12 21Q7 18 2 20ZM12 7V21"/>',
  record:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M5.8 12Q6 7 11 6"/>'
};
function icon(key){return svg('<g stroke="currentColor" stroke-width="1.8">'+glyphs[key]+'</g>','0 0 24 24','icon')}
function btn(key,aria,content){return '<button type="button" data-action="'+key+'" aria-label="'+aria+'">'+(content||icon(key))+'</button>'}
function mobile(page=1){
 const bar='<div class="mobileHead">'+btn('back','返回封面')+logo+'<span>2026</span></div>';
 const tabbar='<div class="tabbar">'+[[2,'曲目'],[3,'唱片'],[4,'封底']].map(([n,t])=>'<button type="button" data-action="'+n+'" aria-pressed="'+(page===n)+'">'+t+'</button>').join('')+'</div>';
 const front='<button data-action="3" type="button" class="opening"><span class="banner">CHRISTMAS &nbsp; 2026</span><span class="album">'+paper(1)+'</span><span class="tap">'+icon('open')+'轻触封面打开</span></button>';
 const player='<div class="playerArt">'+bauble(true)+'</div><div class="meta"><h2 class="currentSong" aria-live="polite">A Star Is Bored</h2><div>'+artist+'</div></div>'+
 '<div class="progress"><input aria-label="进度" type="range" min="0" max="1" value="0" step=".1" disabled><div><span class="elapsed">0:00</span><span class="duration">–:––</span></div></div>'+
 '<div class="control">'+btn('prev','上一首')+btn('play','播放')+btn('next','下一首')+'</div>'+
 '<div class="arrival"><p role="status">正在打开唱片…</p>'+btn('refresh','刷新曲目','刷新曲目')+'</div>';
 const list='<div class="screenList"><small>A STAR IS BORED</small><h2 class="script">'+plate("The Songs",SleevePaths.heading,"-3 -4 478 101")+'</h2>'+records.map((r,i)=>'<button type="button" data-action="track'+i+'" disabled><b>'+r.id+'</b><em>'+r.title+'</em><span>待收录</span></button>').join('')+'</div><div class="screenHills">'+svg(SleevePaths.ice,"0 0 1200 1200")+'</div>';
 const last='<div class="screenBack">'+credits()+'</div><div class="dedication"><em>All this to say…</em><strong>圣诞快乐。</strong></div>';
 const content=page===1?front:bar+({2:list,3:player,4:last})[page]+tabbar;
 return '<section class="mobile m'+page+'">'+content+'</section>';
}

/* Mobile gatefold. The front, the two inside panels and the back share two hinges.
   The sleeve has a single entrance to the transport: the circle over the record. */
function createSleeve(screens){
  const get=s=>screens.querySelector(s);
  const cover=get('.m1'), opener=get('.opening');
  const art=opener.querySelector('.cover');
  opener.querySelector('.album').remove();
  opener.dataset.action='unfold';
  opener.setAttribute('aria-label','展开唱片封套');
  opener.querySelector('.tap').innerHTML=icon('open')+'轻触任意处展开';
  cover.dataset.fold='front';
  cover.insertAdjacentHTML('beforeend',
    '<div class="albumStage">'+
      '<nav class="sleeveNav" aria-label="翻看封套">'+btn('closeFold','合上封套',icon('back')+'<span>封面</span>')+
        logo+btn('credits','翻到封底','<span>封底</span>'+icon('back'))+'</nav>'+
      '<div class="gatefold">'+
        '<div class="foldPanel trackPanel">'+songs()+'</div>'+
        '<div class="foldPanel discPanel">'+
          '<section class="face listen">'+bauble(true)+
            '<button type="button" class="discTarget" data-action="player" aria-label="打开播放器"></button></section>'+
          credits()+'</div>'+
      '</div>'+
      '<div class="sleeveHint" aria-hidden="true">轻触黑胶打开播放器</div>'+
    '</div>');
  get('.trackPanel').append(art);
  for(const page of screens.querySelectorAll('.mobile:not(.m1)')){
    const body=document.createElement('div');
    body.className='mobileBody';
    body.append(...page.querySelectorAll(':scope > :not(.mobileHead,.tabbar)'));
    page.querySelector('.tabbar').before(body);
    page.querySelector('[data-action=back]').setAttribute('aria-label','返回展开的封套');
  }

  const panel=get('.gatefold'), disc=get('.discTarget'), back=get('[data-action=closeFold]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let busy=false, sceneEffects=[],flight=null;
  const phone=matchMedia('(max-width:980px), (pointer:coarse) and (max-height:650px)');
  function layout(){
    const standalone=!document.querySelector('#physical')||location.hash==='#mobile';
    document.body.classList.toggle('handset',standalone||phone.matches);
  }
  layout();
  phone.addEventListener('change',layout);
  window.addEventListener('hashchange',layout);
  screens.parentElement.addEventListener('click',event=>{
    if(event.target===screens.parentElement&&cover.classList.contains('show')&&cover.dataset.fold==='front')fold('inside',false);
  });

  function setFold(state,focus=false){
    const inside=state==='inside',front=state==='front';
    cover.dataset.fold=state;
    opener.inert=!front;
    get('.sleeveNav').inert=front;
    get('[data-action=credits]').inert=!inside;
    back.querySelector('span').textContent=inside?'封面':'内页';
    back.setAttribute('aria-label',inside?'合上封套':'展开内页');
    for(const face of panel.querySelectorAll('.face')){
      face.inert=face.matches('.cover')?!front:face.matches('.credits')?state!=='back':!inside;
    }
    if(focus)(front?opener:inside?disc:back).focus({preventScroll:true});
  }
  setFold('front');

  // A fast second tap on the part being uncovered must never enter the player.
  function fold(state,keyboard){
    if(busy)return;
    const before=cover.dataset.fold;
    if(before===state)return;
    const stage=panel.parentElement;
    const animated=!motion.matches&&!!panel.getAnimations&&!!panel.animate;
    if(animated)stage.classList.add('folding');
    void panel.offsetWidth;
    setFold(state,keyboard);
    if(!animated)return;
    const half=before==='back'||state==='back'?get('.discPanel'):get('.trackPanel');
    const turns=half.getAnimations().filter(a=>a.transitionProperty==='transform');
    if(!turns.length){stage.classList.remove('folding');return}
    busy=true;
    const shade=half.querySelector(state==='inside'?'.face:first-child':'.face:nth-child(2)');
    shade.animate([{filter:'brightness(1)'},{filter:'brightness(.81)',offset:.35},{filter:'brightness(1)'}],
                  {duration:790,easing:'ease-out'});
    Promise.allSettled(turns.map(a=>a.finished)).then(()=>{
      stage.classList.remove('folding');
      busy=false;
    });
  }

  // Match the two paper squares on screen. A single moving copy keeps the disc,
  // its string and the snow line registered during the move in both directions.
  function finishScene(){
    for(const a of sceneEffects)a.cancel();
    sceneEffects=[];
    if(flight)flight.remove();
    flight=null;
    screens.classList.remove('inFlight');
  }
  function animate(el,keys,time,easing='cubic-bezier(.22,.68,.24,1)',delay=0){
    const a=el.animate(keys,{duration:time,easing,delay,fill:'both'});
    sceneEffects.push(a);
    return a;
  }
  function zoom(opening){
    const stage=screens.getBoundingClientRect();
    const sleeve=get('.discPanel .listen'),player=get('.m3 .playerArt');
    const a=sleeve.getBoundingClientRect(),b=player.getBoundingClientRect();
    if(!a.width||!b.width)return;
    const size=Math.max(a.width,b.width);
    const pose=rect=>'translate3d('+(rect.left-stage.left)+'px,'+(rect.top-stage.top)+'px,0) scale('+(rect.width/size)+')';
    const label=get('.m3 .discLabel').getAnimations()[0];
    flight=document.createElement('div');
    flight.className='zoomPaper';
    flight.setAttribute('aria-hidden','true');
    flight.style.cssText='left:0;top:0;width:'+size+'px';
    flight.append(player.querySelector('.ornament').cloneNode(true));
    screens.append(flight);
    const spinning=flight.querySelector('.discLabel').getAnimations()[0];
    if(label&&spinning)spinning.currentTime=label.currentTime;
    screens.classList.add('inFlight');
    const source=opening?a:b,target=opening?b:a;
    const duration=opening?605:490;
    const ease='cubic-bezier(.38,.015,.12,1)';
    animate(flight,[{transform:pose(source)},{transform:pose(target)}],duration,ease);
    animate(cover,[{opacity:opening?1:0,visibility:'visible'},{opacity:opening?0:1,visibility:'visible'}],duration*.6,'ease',opening?0:105);
    for(const el of [get('.sleeveNav'),get('.sleeveHint')]){
      animate(el,[{opacity:opening?1:0},{opacity:opening?0:1}],140,'ease-out',opening?0:300);
    }
    const leave=stage.width>stage.height?'translateX(-12%)':'translateY(-14%)';
    animate(get('.trackPanel'),[{transform:opening?'none':leave},{transform:opening?leave:'none'}],duration*.72,ease);
    const meta=get('.m3 .mobileBody');
    const parts=[...meta.querySelectorAll('.meta,.progress,.control,.arrival'),get('.m3 .tabbar')];
    if(opening){
      parts.forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],260,undefined,320+24*i));
      animate(get('.m3 .mobileHead'),[{opacity:0},{opacity:1}],270,undefined,255);
    }else{
      animate(get('.m3'),[{opacity:1,visibility:'visible'},{opacity:0,visibility:'visible'}],235,'ease-out');
    }
  }
  function slide(from,to){
    const dir=to>from?1:-1;
    const prev=get('.m'+from),next=get('.m'+to);
    animate(prev,[{visibility:'visible',opacity:1},{visibility:'visible',opacity:0}],210,'ease-out');
    animate(prev.querySelector('.mobileBody'),[{transform:'none'},{transform:'translateX('+(-15*dir)+'%)'}],250);
    animate(next.querySelector('.mobileBody'),[{transform:'translateX('+(16*dir)+'%)',opacity:0},{transform:'none',opacity:1}],325,undefined,35);
  }
  function transition(from,to){
    finishScene();
    if(!from||from===to||motion.matches||!screens.animate)return;
    if(from===1||(to===1&&from===3))zoom(from===1);
    else if(to===1){
      animate(cover,[{opacity:0,transform:'scale(.95)'},{opacity:1,transform:'none'}],350);
      animate(get('.m'+from),[{opacity:1,visibility:'visible'},{opacity:0,visibility:'visible'}],220);
    }
    else slide(from,to);
    const current=sceneEffects;
    Promise.allSettled(current.map(a=>a.finished)).then(()=>{if(current===sceneEffects)finishScene()});
  }
  window.addEventListener('resize',finishScene);
  motion.addEventListener('change',finishScene);

  function act(key,keyboard){
    if(busy||flight)return;
    const state=cover.dataset.fold;
    if(key==='unfold'&&state==='front')fold('inside',keyboard);
    if(key==='credits'&&state==='inside')fold('back',keyboard);
    if(key==='closeFold'){
      if(state==='back')fold('inside',keyboard);
      else if(state==='inside'){
        song.pause();
        fold('front',keyboard);
      }
    }
    if(key==='player'&&state==='inside')showPage(3,keyboard);
  }
  return {act,transition,disc};
}

function showAlbumTrack(title) {
  if (!navigator.mediaSession || !window.MediaMetadata) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title, artist, album:'A Star Is Bored',
    artwork:[{src:new URL('assets/cover.jpg',document.baseURI).href,sizes:'1500x1500',type:'image/jpeg'}]
  });
}

const find=sel=>document.querySelector(sel);
const all=sel=>[...document.querySelectorAll(sel)];
const screens=find('#screens');
screens.innerHTML=[1,2,3,4].map(mobile).join('');
const sleeve=createSleeve(screens);
const song=find('#song'), seek=find('.progress input');
const playKey=find('[data-action=play]');
function albumRun(audio, count) {
  let expected = 0;

  // 检查实际听过的区间。暂停和回听都可以，快进留下的空缺不算。
  function heardWholeTrack() {
    const heard = audio.played;
    let through = 0;
    for (let i=0; i<heard.length; i++) {
      if (heard.start(i)>through+0.1) return false;
      through = heard.end(i);
    }
    return through>=audio.duration-0.1;
  }

  return {
    reset() { expected = 0; },
    // position 是可播放正曲中的顺序，从 0 数起。未录的 03 不占位置。
    finish(position) {
      expected = position===expected && heardWholeTrack() ? expected+1 : 0;
      if (expected!==count) return false;
      expected = 0;
      return true;
    }
  };
}

const playerView=find('.m3'), rows=all('.screenList button');
const prevKey=find('[data-action=prev]'), nextKey=find('[data-action=next]');
const refreshKey=find('[data-action=refresh]'), statusLine=find('.arrival p');
const finale={id:'05',revealAt:4,title:'圣诞结'};
const trackAt=i=>i===records.length?finale:records[i];
let available=[],index=-1,revision=0,noticeTimer,currentPage=0,checking=false;
let run=null, revealed=false, checkedAt=0, lastTag='', readyForControls=false;
const metadataProbes=new Map();
const web=/^https?:$/.test(location.protocol);
const isValid=t=>Number.isFinite(t)&&t>0;
function markWaiting(message,loading=false){
  playerView.classList.add('waiting');
  statusLine.textContent=message;
  refreshKey.disabled=loading;
  refreshKey.textContent=web?(loading?'正在查找…':'刷新曲目'):'选择成品试播';
  refreshKey.setAttribute('aria-label',refreshKey.textContent);
  find('.currentSong').textContent='A Star Is Bored';
  find('.currentSong').className='currentSong';
  playKey.disabled=nextKey.disabled=prevKey.disabled=seek.disabled=true;
}
function showPage(n,keyboard=false){
  if(currentPage===n)return;
  const previous=currentPage;
  currentPage=n;
  const selected=find('.m'+n);
  all('.mobile').forEach(page=>{
    page.inert=page!==selected;
    page.classList.toggle('show',page===selected);
  });
  sleeve.transition(previous,n);
  if(n===3&&available.length&&index<0)setTrack(available[0],false);
  if(n===2)probeLengths();
  if(keyboard){
    const target=n===1?sleeve.disc:selected.querySelector('.control [data-action=play]:enabled,.arrival button:enabled,.tabbar [aria-pressed=true]');
    target?.focus({preventScroll:true});
  }
}
function syncTransport(){
  const on=!song.paused&&!song.ended&&!song.error;
  screens.classList.toggle('playing',on);
  all('.trackPanel [data-track]').forEach((row,i)=>row.classList.toggle('audible',on&&i===index));
  playerView.classList.toggle('playing',on);
  playKey.innerHTML=icon(on?'pause':'play');
  playKey.setAttribute('aria-label',on?'暂停':'播放');
}
function updateRow(i){
  const r=records[i];
  if(!r)return;
  rows[i].disabled=!r.src;
  rows[i].querySelector('span').textContent=!r.src?'待收录':isValid(r.length)?clockText(r.length):'播放';
}
function probeLengths(){
  if(navigator.connection?.saveData)return;
  available.forEach(i=>{
    const t=records[i];
    if(index===i||isValid(t.length)||metadataProbes.has(i))return;
    const a=new Audio(), src=t.src;
    metadataProbes.set(i,a);
    a.preload='metadata';
    a.onloadedmetadata=a.onerror=()=>{
      if(t.src===src&&isValid(a.duration)){t.length=a.duration;updateRow(i)}
      a.onloadedmetadata=a.onerror=null;
      metadataProbes.delete(i);
    };
    a.src=src;
  });
}
function syncProgress(){
  const track=trackAt(index);
  if(!track)return;
  const t=song.currentTime||0;
  if(track===finale&&!revealed){
    if(t<finale.revealAt)return;
    revealed=true;
    showTitle(track);
  }
  const length=isValid(song.duration)?song.duration:track.length;
  if(isValid(length)&&track.length!==length){track.length=length;updateRow(index)}
  seek.disabled=!isValid(length);
  seek.max=length||1;
  seek.value=t;
  seek.style.setProperty('--p',(length?Math.min(t/length,1):0)*100+'%');
  const total=length?clockText(length):'–:––';
  seek.setAttribute('aria-valuetext',clockText(t)+' / '+total);
  find('.elapsed').textContent=clockText(t);
  find('.duration').textContent=total;
}
function report(message='暂时无法播放，点播放重试。'){
  const note=find('#notice');
  note.textContent=message;
  note.hidden=false;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{note.hidden=true},3200);
  syncTransport();
}
async function play(){
  if(index<0)return;
  const token=revision;
  find('#notice').hidden=true;
  if(song.error){run.reset();song.load()}
  try{await song.play()}catch(e){
    if(token===revision&&e.name!=='AbortError')report(e.name==='NotAllowedError'?'轻触播放，接着听。':undefined);
  }
}
function showTitle(track){
  showAlbumTrack(track.title);
  const title=find('.currentSong');
  title.textContent=track.title;
  title.classList.toggle('long',track.title.length>20);
  title.classList.toggle('finale',track===finale);
}
function setTrack(i,start,auto=false){
  const track=trackAt(i);
  if(!track?.src)return;
  if(!auto)run.reset();
  ++revision;
  index=i;
  find('#notice').hidden=true;
  revealed=false;
  seek.disabled=true;
  if(track!==finale)showTitle(track);
  song.src=track.src;
  rows.forEach((b,k)=>{
    b.classList.toggle('now',k===i);
    b.setAttribute('aria-current',k===i?'true':'false');
  });
  syncProgress();
  syncTransport();
  if(start)play();
}
function stepBy(delta,auto=false){
  const pos=available.indexOf(index), n=available.length;
  if(!n||index<0)return;
  if(index===records.length){
    if(!auto)setTrack(available[delta<0?n-1:0],!song.paused);
    return;
  }
  if(auto){
    if(finale.src&&run.finish(pos)){setTrack(records.length,true,true);return}
    if(pos===n-1){syncTransport();return}
  }
  if(!auto&&n<2)return;
  setTrack(available[(pos+delta+n)%n],auto||!song.paused,auto);
}

// The build publishes a small index. No polling for missing media or API key.
function fileFor(files,id){
  return files.filter(f=>typeof f==='string'&&f.startsWith(id)&&/^0[1-5](?:[ ._、–—-][^/\\]*)?\.(?:mp3|m4a)$/i.test(f))
    .sort((a,b)=>a.length-b.length||a.localeCompare(b))[0];
}
function applyCatalog(data,localFiles){
  if(!Array.isArray(data?.files)||!/^\d+$/.test(data.release))throw Error('Invalid release');
  const tag=JSON.stringify(data);
  if(tag===lastTag&&available.length)return;
  if(index>=0&&(!song.paused||song.currentTime>0)&&!song.error)return;
  lastTag=tag;
  const srcFor=id=>{
    const name=fileFor(data.files,id);
    if(!web&&name&&localFiles)return URL.createObjectURL(localFiles.find(f=>f.name===name));
    return name?'tracks/'+encodeURIComponent(name)+'?v='+data.release:'';
  };
  records.forEach((r,i)=>{
    const src=srcFor(r.id);
    if(r.src!==src){r.length=0;r.src=src}
    updateRow(i);
  });
  available=records.map((t,i)=>t.src?i:-1).filter(i=>i>=0);
  run=albumRun(song,available.length);
  finale.src=records[0].src&&records[3].src?srcFor(finale.id):'';
  if(index>=0){
    index=-1;
    ++revision;
    song.removeAttribute('src');
    song.load();
  }
  if(!available.length){
    markWaiting(web?'唱片还在录制中，圣诞快乐。':'选取编号音源，仅在本机播放。');
    return;
  }
  const refocus=document.activeElement===refreshKey;
  playerView.classList.remove('waiting');
  playKey.disabled=false;
  nextKey.disabled=prevKey.disabled=available.length<2;
  setMediaKeys();
  if(currentPage===3||currentPage===2||currentPage===4)setTrack(available[0],false);
  if(currentPage===2)probeLengths();
  if(refocus)playKey.focus({preventScroll:true});
}
async function checkRelease(manual=false){
  if(!web&&manual){
    const picker=document.createElement('input');
    picker.type='file';picker.accept='.mp3,.m4a';picker.multiple=true;
    picker.onchange=()=>{
      const files=Array.from(picker.files);
      const names=files.map(f=>f.name);
      if(!records.some(r=>fileFor(names,r.id))){
        markWaiting('请用 01.mp3 至 04.mp3 这样的文件名。');return;
      }
      applyCatalog({release:String(Date.now()),files:names},files);
    };
    picker.click();
    return;
  }
  if(checking||(!manual&&Date.now()-checkedAt<60000))return;
  checking=true;
  checkedAt=Date.now();
  if(!available.length)markWaiting('正在打开唱片…',true);
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
    if(!web){applyCatalog({release:'0',files:[]});return}
    const stamp=manual?Date.now():Math.floor(Date.now()/60000);
    const res=await fetch('catalog.json?t='+stamp,{cache:'no-store',signal:controller.signal});
    if(!res.ok)throw Error('Offline');
    const data=await res.json();
    applyCatalog(data);
    if(manual&&!available.length)statusLine.textContent='唱片还在录制中，过会儿再来听。';
  }catch{
    if(!available.length)markWaiting('还没连上唱片，点一下再试。');
  }finally{
    checking=false;
    clearTimeout(timer);
  }
}
screens.onclick=e=>{
  const button=e.target.closest('button[data-action]');
  if(!button||button.disabled||!button.closest('.mobile.show')||button.closest('[inert]'))return;
  const key=button.dataset.action;
  if(currentPage===1)return sleeve.act(key,e.detail===0);
  if(key==='back')showPage(1,e.detail===0);
  else if(['2','3','4'].includes(key))showPage(+key,e.detail===0);
  else if(key.startsWith('track')){showPage(3,e.detail===0);setTrack(Number(key.slice(5)),true)}
  else if(key==='play'){if(song.paused)play();else song.pause()}
  else if(key==='prev')stepBy(-1);
  else if(key==='next')stepBy(1);
  else if(key==='refresh')checkRelease(true);
};
seek.oninput=()=>{if(seek.disabled)return;song.currentTime=Number(seek.value);syncProgress()};
for(const event of ['loadedmetadata','timeupdate','seeked','durationchange'])song.addEventListener(event,syncProgress);
for(const event of ['play','playing','pause','ended','error'])song.addEventListener(event,syncTransport);
song.onended=()=>stepBy(1,true);
song.onerror=()=>{if(index>=0)report()};
function setMediaKeys(){
  if(!('mediaSession' in navigator)||readyForControls)return;
  readyForControls=true;
  for(const [action,handler] of Object.entries({
    play:()=>play(),pause:()=>song.pause(),
    previoustrack:()=>stepBy(-1),nexttrack:()=>stepBy(1),
    seekto:({seekTime})=>{if(!seek.disabled&&Number.isFinite(seekTime))song.currentTime=seekTime}
  })){
    try{navigator.mediaSession.setActionHandler(action,handler)}catch{}
  }
}
document.addEventListener('visibilitychange',()=>{
  if(web&&document.visibilityState==='visible'&&song.paused)checkRelease();
});
window.addEventListener('online',()=>{if(web&&!available.length)checkRelease(true)});
showPage(1);
checkRelease();
