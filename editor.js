
'use strict';
let db=null, active='words', focusSlot='hero', focusPhoto=0, previewMode=false,creating=false, finishedLink='',autosaveText='Draft on this device';
const studio=$('#studio');
function connect(){
 return new Promise(resolve=>{
  try{
   const q=indexedDB.open('ny',1);
   q.onupgradeneeded=()=>q.result.createObjectStore('s');
   q.onsuccess=()=>{db=q.result;resolve(db)};
   q.onerror=q.onblocked=()=>resolve(null);
  }catch{resolve(null)}
 });
}
function storage(key,data){
 return new Promise(resolve=>{
  if(!db)return resolve(null);
  try{
   const tx=db.transaction('s',data?'readwrite':'readonly'),store=tx.objectStore('s');
   const req=data?store.put(data,key):store.get(key);
   tx.oncomplete=()=>resolve(req.result);
   tx.onerror=tx.onabort=()=>resolve(null);
  }catch{resolve(null)}
 });
}
const draftName='skyline-v2'+(giftID?'-'+giftID:'');
function save(){
 if(!editing)return;
 clearTimeout(saveTimer);
 saveTimer=setTimeout(async()=>{
  const ok=await storage(draftName,model);
  autosaveText=ok?'Draft saved on this device':'Draft in memory only · publish before leaving';
  if($('#saved'))$('#saved').textContent=autosaveText;
 },180);
}
let frame;
function changed(){
 finishedLink='';save();
 cancelAnimationFrame(frame);frame=requestAnimationFrame(render);
}
const tabs={words:'Text',scene:'Collage',photos:'Gallery',style:'Design',sound:'Music',publish:'Publish'};
function toolbar(){
 $('#tools').hidden=false;document.body.classList.toggle('design',isDesign);
 $('#tools').innerHTML=previewMode?`<button data-action="return">← Return to editor</button>`:
 `<button data-action="customize">Edit story</button><button data-action="preview">Preview</button><button data-action="publish">Publish</button>`;
}
function editAt(key){
 if(key.startsWith('pic')){focusPhoto=+key.slice(3);openEditor('photos');return}
 if(key in labels){focusSlot=key;openEditor('scene');return}
 openEditor(key==='song'?'sound':'words');
 if(key==='letter'||key==='note')studio.querySelector(`[data-field="${key}"]`)?.scrollIntoView({block:'center'});
}
$('#tools').addEventListener('click',e=>{
 const a=e.target.closest('button')?.dataset.action;
 if(a==='preview'||a==='return'){previewMode=a==='preview';isDesign=!previewMode;toolbar();render()}
 if(a==='customize')openEditor(active);
 if(a==='publish')openEditor('publish');
});
function openEditor(tab){
 active=tab;
 studio.innerHTML=`<div class="bar"><div><b>Edit your story</b><small id="saved">${esc(autosaveText)}</small></div><button class="done" data-action="close">Done</button></div>
 <div class="tabs">${Object.entries(tabs).map(([k,v])=>`<button data-tab="${k}" aria-pressed="${k===active}">${v}</button>`).join('')}</div>
 <div class="contents"></div><div id="feedback" role="status" hidden></div>`;
 if(!studio.open)studio.showModal();
 refresh();studio.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function say(s){$('#feedback').textContent=s;$('#feedback').hidden=!s}
const options=(items,k)=>Object.entries(items).map(([v,label])=>`<option value="${esc(v)}"${v===k?' selected':''}>${esc(label)}</option>`).join('');
const input=(k,name,n=65,rows=0,placeholder='')=>`<label>${name}${rows?`<textarea data-field="${k}" maxlength="${n}" rows="${rows}">${esc(model[k])}</textarea>`:`<input type="text" data-field="${k}" maxlength="${n}" placeholder="${esc(placeholder)}" value="${esc(model[k])}">`}</label>`;
const select=(k,title,items,v=model[k],kind='field')=>`<label>${title}<select data-${kind}="${k}">${options(items,v)}</select></label>`;
const check=(k,title,val=model[k],kind='field')=>`<label class="check"><input type="checkbox" data-${kind}="${k}" ${val?'checked':''}>${title}</label>`;
const range=(k,title,a,b,step=1,v=model[k],kind='field')=>`<label class="range"><span>${title}<output>${v}</output></span><input type="range" min="${a}" max="${b}" step="${step}" data-${kind}="${k}" value="${v}"></label>`;
const action=(id,title,cls='')=>`<button type="button" class="action ${cls}" data-action="${id}">${title}</button>`;
const upload=(type,label,accept='image/*',many=false)=>`<label class="upload">${label}<input type="file" data-upload="${type}" accept="${accept}" ${many?'multiple':''}></label>`;
const lead=t=>`<p class="helper">${t}</p>`;
function words(){
 return `<h3>Invitation</h3>${input('names','Names on the card',37)}<div class="cols">${input('date','Date',28)}${input('place','Place or little note',28)}</div>
 <h3>Our story</h3>${input('heading','Title over the photo',22)}${input('note','Handwritten story',380,6)}
 <h3>Midnight letter</h3><div class="cols">${input('newyear','Greeting',54)}${input('year','Year',8)}</div>${input('message','Envelope label',38)}${input('to','Opening line')}${input('letter','Love letter',5000,9)}${input('from','Signature')}${input('closing','Closing wish',180)}`;
}
function current(){return active==='photos'?model.photos[focusPhoto]:model.slots[focusSlot]}
function chips(kind,selected){
 return `<div class="chips">${stickers.map(s=>`<button data-${kind}="${s}" aria-label="${s||'None'}" class="${selected===s?'chosen':''}">${s||'Off'}</button>`).join('')}</div>`;
}
function crop(){
 const p=current(),gal=active==='photos';
 if(!p?.src)return '';
 const canSticker=gal||focusSlot==='hero';
 return `<div class="cols">${select('fit','Fit',{cover:'Fill frame',contain:'Full photo'},p.fit,'prop')}${select('tone','Filter',tints,p.tone,'prop')}</div>
 ${range('zoom','Zoom',1,3,.05,p.zoom,'prop')}${range('x','Horizontal focus',0,100,1,p.x,'prop')}${range('y','Vertical focus',0,100,1,p.y,'prop')}
 ${gal?select('frame','Photo style',frames,p.frame,'prop'):''}
 ${canSticker?`<h4>Sticker</h4>${chips('sticker',p.sticker)}<label>Caption<input data-prop="caption" value="${esc(p.caption)}" maxlength="110"></label>`:''}`;
}
const thumbs=(items,attr,i)=>`<div class="thumbs">${items.map((p,n)=>`<button data-${attr}="${n}" class="${i===n?'chosen':''}" aria-label="Photo ${n+1}">${img(p)}</button>`).join('')}</div>`;
function photoPreview(){
 let ratio=active==='photos'?1:({sky:.7,hero:1.78,walk:2.82,top:1,middle:1,bottom:1,art:1.25,keys:8,cloth:2,train:2.08,lid:9,rail:9})[focusSlot];
 const p=current();
 return `<div class="croparea"><div id="crop" style="aspect-ratio:${ratio};width:min(100%,${ratio*173}px)">${p?.src?img(p)+badge(p):'Original subway scene'}</div></div>`;
}
function visual(){
 const gal=active==='photos',m=model;
 if(gal)focusPhoto=Math.min(Math.max(0,focusPhoto),Math.max(m.photos.length-1,0));
 return gal?`${upload('add','＋ Add photos from gallery','image/*',true)}${lead('Select a thumbnail to crop, decorate or move it. The player also uses these photos.')}
 ${m.photos.length?`${thumbs(m.photos,'select',focusPhoto)}${photoPreview()}<div class="row">${action('earlier','← Earlier')}${action('later','Later →')}${action('remove','Remove')}</div>
 ${upload('replace','Replace selected photo')}${crop()}${action('decorate','Mix frames & stickers')}${action('clean','Clear styles')}`:''}
 ${action('clear','Remove all gallery photos')}`:
 `${select('spot','Choose part of collage',labels,focusSlot,'switch')}${photoPreview()}${upload('slot','Choose image from phone')}
 <div class="row">${action('original','Original artwork')}${action('reuse','Pick from gallery')}</div>
 <div id="reuse" hidden>${m.photos.length?thumbs(m.photos,'reuse',-1):lead('First add a picture in Gallery.')}</div>
 ${focusSlot==='hero'?check('slideshow','Cycle through gallery on laptop'):''}
 ${crop()}`;
}
function styleEditor(){
 const m=model,fs=m.customFont?{...fonts,Custom:'My font'}:fonts;
 return `<h3>Backdrop</h3>${select('background','Background',backgrounds)}
 <div class="cols">${[['c1','Gradient start'],['c2','Gradient end'],['ink','Handwriting ink'],['paper','Paper color']].map(([k,t])=>`<label>${t}<input type="color" data-field="${k}" value="${color(m[k],'#ffffff')}"></label>`).join('')}</div>
 ${range('shade','Darken backdrop',0,75)}<h4>Sticker wallpaper</h4>${chips('wall',m.wall)}
 <h3>Lettering</h3><div class="cols">${select('headingFont','Titles',fs)}${select('noteFont','Notes',fs)}</div>
 ${range('noteSize','Handwriting size',12,30)}${upload('font','Add your own font','.ttf,.otf,.woff,.woff2')}
 ${lead('Use a font file you can share. Long notes shrink to fit and open full size when tapped.')}
 <h3>Layout</h3>${range('sceneSize','Desktop scale',75,140)}${range('topSpace','Space above the card',0,300)}
 <div class="cols">${Object.entries({invite:'Invitation',film:'Film strip',laptop:'Laptop',chapter:'Story',gallery:'Gallery',player:'Music player',letter:'Letter'}).map(([k,v])=>check(k,v,m.show[k],'show')).join('')}</div>
 <h3>Start again</h3>${action('reload','Load published version')}${action('reset','Restore original design')}`;
}
function soundEditor(){
 return `<h3>Our song</h3>${input('songTitle','Song title',80)}${input('artist','Artist or dedication',100)}${input('song','YouTube, Spotify or audio link',1500,0,'Paste a full link here')}
 ${lead('YouTube and Spotify open official players. Other website links open in a new tab. For the little player, use a direct audio URL or your own file.')}
 ${upload('audio',model.audio||model.audioParts?'Replace uploaded song':'Upload a song · up to 20 MB','audio/*,.mp3,.m4a,.wav,.ogg')}
 ${action('piano','Use original piano track')}${action('test','Try song')}
 <h3>Cover photos</h3>${check('rotate','Change photo while playing')}${thumbs(model.photos,'album',+model.cover)}
 ${check('player','Show player',model.show.player,'show')}`;
}
function publishEditor(){
 return `<h3>Share your story</h3>
 ${lead('Anyone with the link can view published photos, audio and text. Your editor password stays off the page. Drafts stay on this device.')}
 <label>Editor password<input type="password" id="pass" autocomplete="current-password" placeholder="Your Vercel EDIT_KEY"></label>
 ${action('live','Publish to main website','main')}${lead('Replaces the story at your main address. Earlier gift links stay as they are.')}
 ${action('gift','Create a new gift link')}${lead('Makes a separate public copy and keeps the main website as it is.')}
 <div id="shareResult" ${finishedLink?'':'hidden'}><label>Share this address<input id="resultUrl" readonly value="${esc(finishedLink)}"></label><div class="row">${action('copy','Copy')}${action('share','Share')}${action('visit','Open ↗')}</div></div>
 <h3>Backup</h3>${action('download','Save draft to file')}${upload('backup','Import a saved draft','.json,application/json')}`;
}
function refresh(keep=false){
 const area=$('.contents'),pos=area.scrollTop;
 area.innerHTML=({words,scene:visual,photos:visual,style:styleEditor,sound:soundEditor,publish:publishEditor})[active]();
 area.scrollTop=keep?pos:0;
 say('');
}


function reader(file){
 return new Promise((resolve,reject)=>{
  const r=new FileReader();
  r.onerror=()=>reject(Error('Unable to read this file.'));
  r.onload=()=>resolve(r.result);
  r.readAsDataURL(file);
 });
}
async function photoFile(f,side=1800){
 const url=URL.createObjectURL(f),pic=new Image();
 try{
  pic.src=url;await pic.decode();
  const ratio=Math.min(1,side/Math.max(pic.naturalWidth,pic.naturalHeight));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(pic.naturalWidth*ratio));c.height=Math.max(1,Math.round(pic.naturalHeight*ratio));
  const ctx=c.getContext('2d');ctx.drawImage(pic,0,0,c.width,c.height);
  let result=c.toDataURL('image/webp',.89);
  if(result.length>3700000||!result.startsWith('data:image/webp;'))result=c.toDataURL('image/jpeg',.82);
  if(result.length>3980000||!result.startsWith('data:image/'))throw Error('Image too large');
  return result;
 }catch{throw Error('Choose a photo this browser can display, such as JPEG, WebP or PNG.')}
 finally{URL.revokeObjectURL(url)}
}
function resetSlot(src){model.slots[focusSlot]=blank(src);if(focusSlot==='sky'){model.background='sky';model.shade=0}}
function resetSong(){
 Object.assign(model,{song:'',audio:'',audioParts:null,songTitle:defaults().songTitle,artist:defaults().artist});
 audio.pause();audio.removeAttribute('src');audio.load();
}
studio.addEventListener('change',async e=>{
 const el=e.target,type=el.dataset.upload;
 if(!type||!el.files?.length)return;
 const list=Array.from(el.files),f=list[0];
 say('Preparing your files…');
 try{
  if(type==='add'){
   const old=model.photos.length;
   for(const [n,file] of list.entries()){
    say(`Adding photo ${n+1} of ${list.length}…`);
    model.photos.push(blank(await photoFile(file,1600)));
   }
   focusPhoto=old;
  }
  if(type==='slot')resetSlot(await photoFile(f,focusSlot==='sky'?2200:1800));
  if(type==='replace')current().src=await photoFile(f,1600);
  if(type==='audio'){
   if(f.size>20000000)throw Error('This song exceeds 20 MB. Paste a link or use a shorter recording.');
   if(!f.type.startsWith('audio/')&&!/\.(mp3|m4a|wav|ogg)$/i.test(f.name))throw Error('Please choose an audio file.');
   model.audio=(await reader(f)).replace(/^data:[^;,]*/,`data:${f.type.startsWith('audio/')?f.type:'audio/mpeg'}`);
   model.song='';model.audioParts=null;model.songTitle=f.name.replace(/\.[^.]+$/,'');model.artist='For you';
  }
  if(type==='font'){
   if(f.size>3000000)throw Error('Choose a font smaller than 3 MB.');
   const ext=f.name.split('.').at(-1).toLowerCase();
   if(!['ttf','otf','woff','woff2'].includes(ext))throw Error('Choose a TTF, OTF, WOFF or WOFF2 font.');
   const data=(await reader(f)).replace(/^data:[^;,]*/,'data:font/'+ext);
   await new FontFace('Check',`url("${data}")`).load();
   model.customFont=data;model.headingFont=model.noteFont='Custom';
  }
  if(type==='backup'){
   const b=JSON.parse(await f.text());
   if(!b||b.v!==2||!b.slots||typeof b.names!=='string'||!Array.isArray(b.photos))throw Error('Use a draft exported by this website.');
   if(!confirm('Replace this device’s current draft with the saved file?')){say('');return}
   model=normalize(b);
  }
  changed();refresh();
 }catch(err){el.value='';changed();refresh();say(err.message)}
});
studio.addEventListener('input',e=>{
 const t=e.target,d=t.dataset;
 if(t.type==='file'||t.type==='password'||t.readOnly)return;
 const v=t.type==='checkbox'?t.checked:t.type==='range'?Number(t.value):t.value;
 if(t.type==='range')t.previousElementSibling.querySelector('output').textContent=v;
 if(d.switch){focusSlot=v;refresh();return}
 if(d.field){
  model[d.field]=v;
  if(d.field==='song'&&v){if(model.songTitle===defaults().songTitle){model.songTitle='Our song';model.artist='For you';$('[data-field="songTitle"]').value=model.songTitle;$('[data-field="artist"]').value=model.artist}model.audio='';model.audioParts=null;say(!linkSong(v)?'Paste a valid HTTPS or Spotify link.':'')}
  if(['c1','c2'].includes(d.field)){model.background='custom';$('[data-field="background"]').value='custom'}
 }
 if(d.show)model.show[d.show]=v;
 if(d.prop){
  const p=current();p[d.prop]=v;
  if($('#crop'))$('#crop').innerHTML=img(p)+badge(p);
 }
 changed();
});
function shareBackup(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(model)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='Midnight-draft.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),10000);
}
async function send(body){
 const response=await fetch('/api/gift',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data)throw Error(data?.error||(response.status===413?'File too large. Choose a smaller file.':'Publishing requires a working Vercel deployment.'));
 return data;
}
const uploadedFiles=new Map();
async function publish(home){
 if(creating)return;
 const key=$('#pass').value;
 if(!key){say('Enter your editor password.');$('#pass').focus();return}
 if(model.song&&!linkSong(model.song)){say('Check the link under Music.');return}
 creating=true;
 studio.querySelectorAll('button,input').forEach(b=>b.disabled=true);
 try{
  const g=structuredClone(model);
  const chunks=[];
  if(g.audio?.startsWith('data:')&&g.audio.length>3600000){
    const data=g.audio.split(',')[1];
    g.audioParts={type:g.audio.slice(5,g.audio.indexOf(';')),urls:[]};
    for(let start=0;start<data.length;start+=3200000){
     // Each piece ends on a base64 group boundary and fits in one function request.
     const i=g.audioParts.urls.push('data:application/octet-stream;base64,'+data.slice(start,start+3200000))-1;
     chunks.push([g.audioParts.urls,i]);
    }
    g.audio='';
  }
  const list=[...Object.values(g.slots),...g.photos].map(p=>[p,'src']).concat([[g,'audio'],[g,'customFont']],chunks).filter(([p,k])=>p[k]?.startsWith('data:'));
  let count=0;
  for(const [p,k] of list){
   say(`Uploading file ${++count} of ${list.length}…`);
   if(!uploadedFiles.has(p[k]))uploadedFiles.set(p[k],(await send({key,data:p[k]})).url);
   p[k]=uploadedFiles.get(p[k]);
  }
  say('Publishing…');
  const result=await send({key,gift:g,publishHome:home});
  if(!(result.home||result.id))throw Error('Could not verify publishing.');
  if(result.home)savedSite=g;
  finishedLink=new URL(result.home?'/':'/?g='+encodeURIComponent(result.id),location.href).href;
  $('#pass').value='';$('#shareResult').hidden=false;$('#resultUrl').value=finishedLink;
  $('#shareResult').scrollIntoView({block:'center'});
  say(result.home?'Published. Your main link is ready.':'Your gift link is ready.');
 }catch(err){say(err.message)}
 finally{creating=false;studio.querySelectorAll('button,input').forEach(b=>b.disabled=false)}
}
studio.addEventListener('cancel',e=>{if(creating)e.preventDefault()});
studio.addEventListener('click',async e=>{
 const b=e.target.closest('button');
 if(e.target===studio&&e.clientX<studio.getBoundingClientRect().left&&!creating)studio.close();
 if(!b||creating)return;
 const d=b.dataset,a=d.action;
 if(d.tab)return openEditor(d.tab);
 if(a==='close')return studio.close();
 if(d.select!=null){focusPhoto=Number(d.select);refresh();return}
 if(a==='reuse'){$('#reuse').hidden=!$('#reuse').hidden;return}
 if(a==='download')return shareBackup();
 if(a==='test'){
  if(model.song&&!linkSong(model.song))return say('Please enter a valid link.');
  if(!model.show.player){model.show.player=true;changed();render()}
  studio.close();$('.music').scrollIntoView({block:'center'});listen();return;
 }
 if(['live','gift'].includes(a))return publish(a==='live');
 if(a==='visit'){window.open(finishedLink,'_blank','noopener,noreferrer');return}
 if(a==='copy'||a==='share'){
  try{
   if(a==='share'&&navigator.share)await navigator.share({title:document.title,url:finishedLink});
   else{await navigator.clipboard.writeText(finishedLink);say('Link copied.')}
  }catch(err){if(err.name!=='AbortError'){$('#resultUrl').select();say('Copy the selected address.')}}
  return;
 }
 const m=model,photos=m.photos;
 if(d.reuse!=null)resetSlot(photos[+d.reuse].src);
 if(d.album!=null)m.cover=+d.album;
 if(d.wall!=null)m.wall=d.wall;
 if(d.sticker!=null)current().sticker=d.sticker;
 if(a==='piano')resetSong();
 if(a==='original')resetSlot(asset(art[focusSlot]));
 if(a==='earlier'||a==='later'){
  const dest=focusPhoto+(a==='earlier'?-1:1);
  if(dest<0||dest>=photos.length)return;
  [photos[dest],photos[focusPhoto]]=[photos[focusPhoto],photos[dest]];focusPhoto=dest;
 }
 if(a==='remove')photos.splice(focusPhoto,1);
 if(a==='clear'&&confirm('Remove all photos from the gallery in this draft?'))photos.length=0;
 if(['clean','decorate'].includes(a))photos.forEach((p,i)=>{
  p.frame=a==='clean'?'plain':['polaroid','plain','print','oval'][i%4];
  p.sticker=a==='clean'?'':['💋','🎀','❤️','🧸','💌','✨'][i%6];
 });
 if(a==='reset'||a==='reload'){
  if(!confirm('Replace the current draft on this device?'))return;
  model=a==='reset'?defaults():normalize(structuredClone(savedSite));
 }
 changed();refresh(!['remove','clear','reset','reload'].includes(a));
});
async function start(){
 const isGift=!!giftID;
 let g=window.GIFT;
 if(!isGift&&!editing){model=normalize(g);render()}
 try{
  const resp=await fetch('/api/gift?'+(isGift?'id='+encodeURIComponent(giftID):'home=1'),{cache:'no-store',signal:AbortSignal.timeout(9000)});
  if(!resp.ok)throw Error('Story unavailable');
  g=await resp.json()||g;
 }catch{
  if(isGift){
   $('#story').innerHTML='<div class="paper"><h2>This story could not be opened.</h2><p>Check the link or try again in a moment.</p><button onclick="location.reload()">Try again</button></div>';return;
  }
 }
 savedSite=normalize(g);
 model=normalize(structuredClone(g));
 if(editing){
  await connect();
  const draft=await storage(draftName);
  if(draft)model=normalize(draft);
  else if(!isGift&&!g){
   const old=await storage('g');
   if(old&&(old.photos?.length||old.msg||old.song))model=normalize(old);
  }
  toolbar();
 }
 ready=true;
 if(editing||isGift||g)render();
 if(editing)notice('Tap a photo to change it, or choose Edit story.',4200);
}
start();

