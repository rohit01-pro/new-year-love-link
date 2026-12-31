function linkSong(input){
 let s=input.trim();
 if(/^spotify:(track|album|playlist|show|episode):[A-Za-z0-9]{22}$/.test(s))s='https://open.spotify.com/'+s.split(':').slice(1).join('/');
 if(/^[a-z][\w+.-]*:/i.test(s)&&!/^https:\/\//i.test(s))return null;
 if(!/^https?:\/\//i.test(s))s='https://'+s;
 let u;try{u=new URL(s)}catch{return null}
 if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.'))return null;
 const host=u.hostname.replace(/^www\./,'');
 if(['youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com','youtu.be'].includes(host)){
   const id=host==='youtu.be'?u.pathname.slice(1).split('/')[0]:u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1];
   const list=u.searchParams.get('list');
   if(/^[\w-]{11}$/.test(id||''))return {kind:'youtube',url:'https://www.youtube.com/watch?v='+id,embed:'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&autoplay=1'};
   if(/^[\w-]{8,90}$/.test(list||''))return {kind:'youtube',url:'https://www.youtube.com/playlist?list='+list,embed:'https://www.youtube-nocookie.com/embed/videoseries?list='+list+'&playsinline=1'};
   return null;
 }
 if(host==='open.spotify.com'){
   const id=u.pathname.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]{22})\/?$/i);
   if(!id)return null;
   const path=id[1]+'/'+id[2];
   return {kind:'spotify',url:'https://open.spotify.com/'+path,embed:'https://open.spotify.com/embed/'+path+'?theme=0'};
 }
 if(/\.(mp3|m4a|oga|ogg|wav|aac|opus|webm|flac)$/i.test(u.pathname))return {kind:'remote',url:u.href};
 return {kind:'link',url:u.href};
}

'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
const clamp=(x,min,max,fallback)=>Number.isFinite(+x)?Math.max(min,Math.min(max,+x)):fallback;
const color=(x,d)=>/^#[a-f0-9]{6}$/i.test(x)?x:d;
const first=(x,options,fallback)=>options.includes(x)?x:fallback;
const params=new URLSearchParams(location.search);
const editing=params.has('edit'), giftID=params.get('g');
let isDesign=editing, model, savedSite, artIndex=0, viewIndex=0, currentFont,saveTimer, toastTimer, ready=false;
const art={sky:'manhattan', train:'',art:'supper',top:'film-a',middle:'film-b',bottom:'film-c',hero:'subway',walk:'walk',cloth:'cloth',keys:'hardware',lid:'lid',rail:'rail'};
const labels={sky:'Skyline',train:'Subway background',art:'Card illustration',top:'Top film frame',middle:'Middle film frame',bottom:'Bottom film frame',hero:'Laptop photo',walk:'Story background',cloth:'Gallery backdrop',keys:'Keyboard',lid:'Upper screen trim',rail:'Lower screen trim'};
const fonts={Damion:'Damion',Cedar:'Cedarville Cursive',Belle:'La Belle Aurore',Caveat:'Caveat',Playfair:'Playfair Display',Sans:'DM Sans',Georgia:'Georgia',monospace:'Typewriter'};
const backgrounds={sky:'Manhattan',rose:'Rosewater',dusk:'Afterglow',lavender:'Lavender',mint:'Sea glass',custom:'My gradient'};
const tints={none:'Original',mono:'Black & white',warm:'Warm film',sepia:'Sepia',soft:'Soft focus'};
const frames={plain:'Square',polaroid:'Polaroid',oval:'Circle',heart:'Heart',print:'Print'};
const stickers=['','💋','💌','❤️','🧸','🫶','🎀','🫂','🕊️','🌷','✨','🍒','🥹','😘','🌙','💞','🩷','🌹','💫'];
const asset=name=>name?'assets/'+name+'.webp':'';
const blank=(src='',caption='')=>({src,x:50,y:50,zoom:1,fit:'cover',tone:'none',frame:'plain',sticker:'',caption});
function defaults(){
  return {v:2, names:'You + Me',date:'January 1, 2027',place:'New York City',heading:'Story',
    note:'I keep going back to the little things. The long way home, the last bite you always save me, the way we look at each other when we both want to laugh.\n\nWhen the clock strikes twelve, I’ll be wishing for one more year of all of it, with you.',
    newyear:'Happy New Year',year:'2027',to:'My love,',from:'Yours, Rohit',
    letter:'There’s a moment at the end of every good day when I reach for my phone because I can’t wait to tell you about it.\n\nThis year, I hope we get more days when I can just turn to you instead.\n\nHere’s to more missed trains, shared earphones, and the kind of laughter that makes us forget where we were going. I love you.',
    message:'A letter for midnight',closing:'One more year with you.',songTitle:'The last train home',artist:'A piano piece for two',song:'',audio:'',rotate:true,cover:0,
    background:'sky',ink:'#851719',paper:'#f0e1c7',c1:'#f2c8cc',c2:'#955475',wall:'',headingFont:'Damion',noteFont:'Belle',customFont:'',shade:0,
    slots:Object.fromEntries(Object.entries(art).map(([k,v])=>[k,blank(asset(v))])),
    photos:['rooftop','cityhall','kiss'].map(a=>blank(asset(a))),
    show:{invite:true,laptop:true,chapter:true,gallery:true,player:true,letter:true,film:true},
    slideshow:false,sceneSize:93,topSpace:189,noteSize:23};
}
function normalize(g){
 const d=defaults();if(!g||typeof g!=='object')return d;
 if(g.v!==2){
  d.to=g.her?g.her+',':d.to;d.from=g.from?'Yours, '+g.from:d.from;
  if(g.her&&g.from)d.names=g.from+' + '+g.her;
  if(g.msg)d.letter=g.msg;
  if(g.song||g.audio){d.song=g.song||'';d.audio=g.audio||'';d.songTitle='Our song';d.artist='For you'}
  if(Array.isArray(g.photos)&&g.photos.length){
   d.photos=g.photos.map(p=>({...blank(p.src||'',p.c||''),sticker:['💋','🥰','🌸','🎀','🧸','💞','✨',''][p.k]??p.k??'',frame:['polaroid','print','oval','heart','polaroid'][p.s]||'plain'}));
   ['hero','top','middle','bottom','walk'].forEach((key,i)=>d.slots[key]=blank(d.photos[i%d.photos.length].src));
  }
  if(g.fontData){d.customFont=g.fontData;d.headingFont=d.noteFont='Custom'}
  return d;
 }
 const out={...d,...g,show:{...d.show,...g.show},slots:{...d.slots}};
 Object.keys(art).forEach(k=>out.slots[k]={...d.slots[k],...g.slots?.[k]});
 out.photos=Array.isArray(g.photos)?g.photos.map(p=>({...blank(),...p})):d.photos;
 return out;
}
function notice(message,ms=3500){
 clearTimeout(toastTimer);$('#toast').hidden=false;$('#toast').textContent=message;
 toastTimer=setTimeout(()=>$('#toast').hidden=true,ms);
}
function media(src){
 return typeof src==='string'&&/^(?:assets\/[\w.-]+$|https:\/\/[^\s<>"'()]+$|data:(?:image|audio|font|application)\/[\w.+-]+;base64,[a-z0-9+/=]+$)/i.test(src)?src:'';
}
function img(p,alt='',cls=''){
 let filter=({mono:'grayscale(1) contrast(1.07)',sepia:'sepia(.67)',warm:'sepia(.29) saturate(.83) contrast(1.04)',soft:'saturate(.75) contrast(.9) brightness(1.09)'})[p.tone];
 let style=`object-position:${clamp(p.x,0,100,50)}% ${clamp(p.y,0,100,50)}%;`;
 const scale=clamp(p.zoom,1,3,1);
 if(scale>1)style+=`transform:scale(${scale});transform-origin:${clamp(p.x,0,100,50)}% ${clamp(p.y,0,100,50)}%;`;
 if(p.fit==='contain')style+='object-fit:contain;';
 if(filter)style+=`filter:${filter};`;
 return `<img draggable="false" class="${cls}" alt="${esc(alt)}" src="${esc(media(p.src))}" style="${style}">`;
}
const badge=p=>p.sticker?`<span class="stamp">${esc(p.sticker)}</span>`:'';
function applyTheme(){
 const m=model,r=document.documentElement.style;
 r.setProperty('--ink',color(m.ink,'#851719'));r.setProperty('--paper',color(m.paper,'#f0e1c7'));
 r.setProperty('--canvas',`min(100vw,clamp(560px,${clamp(m.sceneSize,75,140,93)}svh,1250px))`);
 r.setProperty('--topSpace',clamp(m.topSpace,0,300,189));
 r.setProperty('--noteSize',clamp(m.noteSize,12,30,20));
 if(m.customFont&&media(m.customFont)&&m.customFont!==currentFont){
   currentFont=m.customFont;
   const source=currentFont;
   const face=new FontFace('Custom',`url("${currentFont}")`);
   face.load().then(f=>{if(source===currentFont){for(const old of document.fonts)if(old.family==='Custom')document.fonts.delete(old);document.fonts.add(f);fitType()}}).catch(()=>notice('This font could not be loaded. Try WOFF2 or TTF.'));
 }
 for(let [key,name,fallback] of [['--head',m.headingFont,'Damion'],['--pen',m.noteFont,'Belle']])r.setProperty(key,first(name,[...Object.keys(fonts),'Custom'],fallback)+', '+fallback+', cursive');
 const sky=$('#sky'), gradients={rose:['#fce2dd','#db99a1'],dusk:['#d07869','#35172f'],lavender:['#eee0fa','#9280ac'],mint:['#f6f0dd','#68887b'],custom:[color(m.c1,'#ffc8d1'),color(m.c2,'#672742')]};
 const g=gradients[m.background];
 sky.classList.toggle('city',!g&&m.slots.sky.src===asset('manhattan'));sky.classList.toggle('flat',!!g);sky.style.background=g?`linear-gradient(155deg,${g[0]},${g[1]})`:'#241f1b';
 sky.style.opacity=1-clamp(m.shade,0,75,0)/100;
 sky.innerHTML=g?'':img(m.slots.sky);
 $('#wall').innerHTML=m.wall?`<span>${esc(m.wall)}</span>`.repeat(56):'';
}
function scene(){
 const m=model,s=m.slots,h=m.show;
 const train=s.train.src?img(s.train,'','fulltrain'):`<img class="west" src="${asset('train-west')}" alt=""><img class="carriage" src="${asset('train-east')}" alt=""><img class="filler" src="${asset('train-west')}" alt=""><img class="east" src="${asset('train-east')}" alt=""><img class="top" src="${asset('train-top')}" alt="">`;
 const invite=`<section class="invite" aria-label="Your invitation">
 <div class="train">${train}</div><div class="envelope noise"></div>
 <button class="click" data-open="train" aria-label="Open the invitation"></button>
 <button class="card noise" data-open="invite" aria-label="${esc(m.names+' · '+m.date+' · '+m.place)}">
 <svg viewBox="0 0 245 180" aria-hidden="true"><defs><path id="curve" d="M29,78 Q120,-1 219,77"/></defs>
 <text font-size="${Math.min(43,430/Math.max(1,[...m.names].length))}"><textPath href="#curve" startOffset="50%" text-anchor="middle">${esc(m.names)}</textPath></text></svg>
 ${img(s.art,'','table'+(s.art.src===asset('supper')?'':' replace'))}<small>${esc(m.date)}<br>${esc(m.place)}</small></button>
 ${h.film?`<div class="strip">${['top','middle','bottom'].map(k=>`<button class="film" data-open="${k}" aria-label="${labels[k]}">${img(s[k])}</button>`).join('')}<span class="tape noise"></span></div>`:''}</section>`;
 const laptop=`<section class="laptop" aria-label="Our photo"><div class="monitor">${img(s.lid,'','lid')}
 <button class="screen" data-open="hero" aria-label="View the laptop photo">${img(s.hero,s.hero.caption||'Our photo')}${badge(s.hero)}</button>${img(s.rail,'','rail')}</div>
 ${img(s.keys,'','key')}</section>`;
 const chapter=`<section class="chapter" aria-label="${esc(m.heading)}"><button class="walk" data-open="walk" aria-label="View story background">${img(s.walk,'','street')}${s.walk.src===asset('walk')?img(s.walk,'','pair'):''}</button>
 <button class="storytext noise" data-open="note"><span>${esc(m.note)}</span></button>
 <button class="page-title" data-open="note">${esc(m.heading)}</button></section>`;
 const gallery=`<section class="gallery" aria-label="Our photos"><div class="satin">${img(s.cloth)}</div>${m.photos.map((p,i)=>`<button class="shot ${first(p.frame,Object.keys(frames),'plain')}" data-open="pic${i}" aria-label="View photo ${i+1}"><span class="pict">${img(p,p.caption||'Memory '+(i+1))}</span>${badge(p)}${p.caption?`<span class="caption">${esc(p.caption)}</span>`:''}</button>`).join('')}</section>`;
 return (h.invite?invite:'')+(h.laptop?laptop:'')+(h.chapter?chapter:'')+(h.gallery&&m.photos.length?gallery:'');
}
function fitType(){
 const story=$('.storytext'),title=$('.page-title');
 if(story){
   story.style.fontSize='';let size=parseFloat(getComputedStyle(story).fontSize);
   while(story.scrollHeight>story.clientHeight+1&&size>2){size-=.35;story.style.fontSize=size+'px'}
 }
 if(title){
   title.style.fontSize='';let size=parseFloat(getComputedStyle(title).fontSize);
   while((title.scrollHeight>$('.chapter').clientHeight*.44||title.scrollWidth>title.clientWidth)&&size>3){size-=.5;title.style.fontSize=size+'px'}
 }
 const curved=$('.card text');
 if(curved){
   let size=+curved.getAttribute('font-size');
   curved.style.fontSize=size+'px';
   while(curved.getComputedTextLength()>207&&size>5){size-=.5;curved.style.fontSize=size+'px'}
 }
}
new ResizeObserver(()=>fitType()).observe($('.canvas'));


const audio=new Audio();
audio.loop=true;audio.preload='none';
const symbol={play:'<path d="M7 4l12 8-12 8z"/>',pause:'<path d="M6 4h4v16H6zm8 0h4v16h-4z"/>',back:'<path d="M5 5h2v14H5zm14 0v14L7 12z"/>',next:'<path d="M17 5h2v14h-2zM5 5v14l12-7z"/>',close:'<path stroke="currentColor" stroke-width="1.7" d="M5 5l14 14M19 5L5 19"/>',music:'<path d="M9 5v12a4 3 0 1 1-2-2.6V4l13-2v13a4 3 0 1 1-2-2.6V6z"/>'};
const ico=k=>`<svg aria-hidden="true" viewBox="0 0 24 24">${symbol[k]}</svg>`;
let loadedParts=null,assembledURL='',loadingSong=false;
function songInfo(){
 if(model.audioParts?.urls?.length)return {kind:'audio',url:loadedParts===model.audioParts.urls[0]?assembledURL:'',parts:model.audioParts};
 const parsed=model.audio?null:model.song?linkSong(model.song):null;
 return parsed||{kind:'audio',url:media(model.audio)||'assets/song.mp3'};
}
function soundtrack(){
 const m=model;
 return `<section class="music noise" aria-label="Our soundtrack"><div class="player"><div class="lcd">
 <div class="lcd-row"><span>Now Playing</span><span class="battery"></span></div>
 <button class="cover" data-control="next" aria-label="Change cover photo"></button>
 <div class="track">${esc(m.songTitle)}</div><div class="byline">${esc(m.artist)}</div>
 <input aria-label="Song position" id="seek" type="range" min="0" max="100" step=".1" value="0">
 </div><div class="dial">
 <button data-control="menu" class="menu">MENU</button><button class="back" data-control="back" aria-label="Previous photo">${ico('back')}</button>
 <button class="center" data-control="play" aria-label="Play song"></button>
 <button class="next" data-control="next" aria-label="Next photo">${ico('next')}</button>
 <button class="pp" data-control="play" aria-label="Play or pause">${ico('play')}${ico('pause')}</button></div></div>
 <div class="musictext"><i>${ico('music')}</i><button data-open="song">${esc(m.songTitle)}</button><span>${esc(m.artist)}</span>
 <button class="listen" data-control="play">Play our song</button></div>
 <div id="stream" hidden></div></section>`;
}
function ending(){
 const m=model;
 return `<section class="ending"><p>${esc(m.newyear)}</p><h1>${esc(m.year)}</h1>
 ${m.show.letter?`<button class="mail noise" data-open="letter"><span>${esc(m.message)}</span><i>♥</i></button>`:''}
 <p class="until">${esc(m.closing)}</p><button class="replay" data-open="replay">Back to the beginning ↑</button></section>`;
}
function setArt(index){
 const list=model.photos.length?model.photos:[model.slots.hero];
 artIndex=(index+list.length)%list.length;
 if($('.cover'))$('.cover').innerHTML=img(list[artIndex],'Album cover');
}
function playerStatus(){
 const playing=!audio.paused||($('#stream')&&!$('#stream').hidden);
 if($('.listen'))$('.listen').textContent=playing?(audio.paused?'Close player':'Pause our song'):'Play our song';
 if($('.center'))$('.center').setAttribute('aria-label',playing?'Pause song':'Play song');
 $('.player')?.classList.toggle('playing',!!playing);
}
async function listen(){
 const info=songInfo(),panel=$('#stream');
 if(info.kind==='audio'||info.kind==='remote'){
  if(!audio.paused)return audio.pause();
  if(!info.url&&info.parts){
   if(loadingSong)return;
   loadingSong=true;
   try{
    const segments=[];
    for(const [idx,url] of info.parts.urls.entries()){
     if(!/^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/files\/[a-z0-9-]+$/i.test(url))throw Error('Invalid audio file');
     if($('.listen'))$('.listen').textContent='Loading '+(idx+1)+' / '+info.parts.urls.length;
     const r=await fetch(url);
     if(!r.ok)throw Error('Audio unavailable');
     segments.push(await r.arrayBuffer());
    }
    if(model.audioParts!==info.parts)return;
    URL.revokeObjectURL(assembledURL);
    info.url=assembledURL=URL.createObjectURL(new Blob(segments,{type:info.parts.type}));
    loadedParts=info.parts.urls[0];
   }catch{notice('Unable to load this song. Please try again.');return}
   finally{loadingSong=false;playerStatus()}
  }
  if(audio.getAttribute('src')!==info.url)audio.src=info.url;
  audio.play().catch(err=>notice(err.name==='NotAllowedError'?'Song loaded. Tap play once more.':'This audio could not play. Try a different file or direct audio link.'));
 }else if(info.embed){
  if(panel.hidden){
   panel.innerHTML=`<iframe title="${esc(info.kind)} player" src="${esc(info.embed)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><a href="${esc(info.url)}" target="_blank" rel="noopener noreferrer">Open on ${info.kind==='spotify'?'Spotify':'YouTube'} ↗</a>`;
   panel.hidden=false;panel.scrollIntoView({block:'nearest',behavior:'smooth'});
  }else{panel.replaceChildren();panel.hidden=true}
 }else window.open(info.url,'_blank','noopener,noreferrer');
 playerStatus();
}
audio.addEventListener('play',playerStatus);
audio.addEventListener('pause',playerStatus);
audio.addEventListener('timeupdate',()=>{if($('#seek')&&audio.duration)$('#seek').value=100*audio.currentTime/audio.duration});
$('#story').addEventListener('input',e=>{if(e.target.id==='seek'&&audio.duration)audio.currentTime=audio.duration*e.target.value/100});
let heroIndex=-1;
setInterval(()=>{
 if(!model||document.hidden||isDesign||$('#viewer').open||!model.photos.length)return;
 if(model.rotate&&(!audio.paused||$('#stream')?.hidden===false))setArt(artIndex+1);
 if(model.slideshow&&$('.screen')){
  heroIndex=heroIndex===model.photos.length-1?-1:heroIndex+1;
  let p=heroIndex<0?model.slots.hero:model.photos[heroIndex];
  $('.screen').innerHTML=img(p,p.caption||'Our photo')+badge(p);
 }
},4800);
function render(){
 const m=model;
 document.title=[m.names,m.newyear,m.year].filter(Boolean).join(' · ');
 applyTheme();heroIndex=-1;
 $('#story').innerHTML=scene()+(m.show.player?soundtrack():'')+ending();
 if(m.show.player){
  const info=songInfo();if(!['audio','remote'].includes(info.kind))$('#seek').hidden=true;
  setArt(Math.max(0,Math.min(+m.cover||0,m.photos.length-1)));playerStatus();
 }
 if(!m.show.player||audio.getAttribute('src')!==songInfo().url)audio.pause();
 $('#foot').innerHTML=editing||giftID?'':'<a href="?edit">Edit story</a>';
 requestAnimationFrame(fitType);document.fonts.ready.then(fitType);
}
function showViewer(html,kind=''){
 const v=$('#viewer');
 v.className=kind;v.innerHTML=`<button class="cross" aria-label="Close" data-close>${ico('close')}</button>`+html;
 if(!v.open)v.showModal();v.scrollTop=0;
}
function expand(index){
 const list=[...model.photos,model.slots.hero,model.slots.top,model.slots.middle,model.slots.bottom,model.slots.walk];
 viewIndex=(index+list.length)%list.length;
 const p=list[viewIndex];
 showViewer(`<div class="full"><div class="portrait">${img({...p,x:50,y:50,zoom:1,fit:'contain'},p.caption||'Memory')}${badge(p)}</div>
 <div class="readerNav"><button aria-label="Previous" data-step="-1">←</button><span>${esc(p.caption||`${viewIndex+1} / ${list.length}`)}</span><button aria-label="Next" data-step="1">→</button></div></div>`,'lightbox');
}
function poem(type){
 const m=model;
 let detail='';
 if(type==='invite'||type==='train')detail=`<h2>${esc(m.names)}</h2>${img(m.slots.art,'Card illustration','etch')}<h3>${esc(m.newyear)} ${esc(m.year)}</h3><small>${esc(m.date)}<br>${esc(m.place)}</small>`;
 if(type==='note')detail=`<h2>${esc(m.heading)}</h2><p>${esc(m.note)}</p>`;
 if(type==='letter')detail=`<h2>${esc(m.to)}</h2><p>${esc(m.letter)}</p><h3>${esc(m.from)} ♥</h3>`;
 showViewer(`<article class="paper noise">${detail}</article>`,'reading');
}
function popupMenu(){
 const m=model,info=songInfo();
 showViewer(`<article class="paper"><h2>${esc(m.songTitle)}</h2><p>${esc(m.artist)}</p>
 <button data-listen>${audio.paused?'Play song':'Pause song'}</button>${info.kind!=='audio'?` <a href="${esc(info.url)}" target="_blank" rel="noopener noreferrer">Open original ↗</a>`:''}
 <h4>Choose a cover</h4><div class="album">${(m.photos.length?m.photos:[m.slots.hero]).map((p,i)=>`<button data-art="${i}" aria-label="Cover ${i+1}">${img(p)}</button>`).join('')}</div></article>`,'reading');
}
$('#story').addEventListener('click',e=>{
 const c=e.target.closest('[data-control]')?.dataset.control;
 if(c){
  if(c==='play')listen();else if(c==='menu')popupMenu();else setArt(artIndex+(c==='next'?1:-1));
  return;
 }
 const key=e.target.closest('[data-open]')?.dataset.open;
 if(!key)return;
 if(key==='replay'){window.scrollTo({top:0,behavior:'smooth'});return}
 if(isDesign){editAt(key);return}
 if(['letter','invite','train','note'].includes(key))poem(key);
 else if(key==='song')listen();
 else if(key.startsWith('pic'))expand(+key.slice(3));
 else if(key==='hero'&&heroIndex>=0)expand(heroIndex);
 else expand(model.photos.length+['hero','top','middle','bottom','walk'].indexOf(key));
});
const view=$('#viewer');
view.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(e.target===view||b?.hasAttribute('data-close'))return view.close();
 if(b?.dataset.step)return expand(viewIndex+Number(b.dataset.step));
 if(b?.dataset.art){setArt(+b.dataset.art);view.close()}
 if(b?.hasAttribute('data-listen')){view.close();listen()}
});
view.addEventListener('keydown',e=>{
 if(!view.classList.contains('lightbox'))return;
 if(e.key==='ArrowLeft')expand(viewIndex-1);if(e.key==='ArrowRight')expand(viewIndex+1);
});
let touchX;
view.addEventListener('touchstart',e=>touchX=e.touches[0].clientX,{passive:true});
view.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-touchX;
 if(view.classList.contains('lightbox')&&Math.abs(dx)>55)expand(viewIndex-Math.sign(dx));
},{passive:true});

