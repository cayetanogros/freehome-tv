'use strict';
const $=s=>document.querySelector(s), body=document.body, {csrf,mode}=body.dataset;
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
async function api(op,args={}){
 const r=await fetch('/',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF':csrf},body:JSON.stringify({op,...args})});
 const data=await r.json();if(!r.ok)throw Error(data.error||'No se pudo guardar');return data
}
if(mode!=='library'){
 $('#auth').onsubmit=async e=>{
  e.preventDefault();const btn=$('#auth button');btn.disabled=true;
  try{await api(mode,{...Object.fromEntries(new FormData(e.target)),lang:LANG});location.replace('/')}
  catch(err){$('[role=alert]').textContent=err.message;btn.disabled=false}
 }
 $('#auth button').disabled=false;
}else studio();
function studio(){
const paths={
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 rows:'M4 5h16M4 12h16M4 19h16',heart:'M20 5.5c-2-2-5.3-2-8 1-2.7-3-6-3-8-1-2.6 2.6-2 6.4 1 9L12 21l7-6.5c3-2.6 3.6-6.4 1-9Z',
 glass:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 leave:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
 file:'M2 6h8l2 2h10v12H2Z',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',close:'M5 5l14 14M19 5 5 19',
 play:'M7 4v16l13-8Z',more:'M5 12h.2M12 12h.2M19 12h.2',edit:'M15 5l4 4M4 20l5-1L21 7l-4-4L5 15Z'
};
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='more'?3.5:1.6)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(Object.hasOwn(paths,k)?paths[k]:paths.file)+'"/></svg>';
for(let k of ['glass','grid','rows','leave','menu'])$('#'+k).innerHTML=icon(k==='menu'?'rows':k);
paths.upload='M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4';paths.check='M5 13l4 4L19 7';
paths.trash='M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5';
let linked=false,categories=[],profiles={},items=[],view='all',rows=false,timeout;
const dlg=$('#modal'),tiles=$('#tiles');
const image=i=>i.type?i.type==='image':/\.(jpe?g|png|webp)$/i.test(i.url.split(/[?#]/)[0]);
const poster=i=>i.thumb?i.thumb:i.poster?'assets/'+i.poster+'.jpg':image(i)?i.url:'';
const src=i=>i.url;
const order=['paisaje-1','cine-7','espacio-1','neon-1','macro-2','cine-3','paisaje-2','neon-2','espacio-4','cine-9','macro-1','paisaje-3','espacio-2','cine-5','neon-3','cine-4'];
const rank=i=>i.poster?(order.includes(i.poster)?order.indexOf(i.poster):100+i.id):-i.id;
const cats=()=>categories.map(c=>c.name);
function loadState(r){linked=r.linked;items=r.items;categories=r.categories;profiles=r.profiles}
const sort=(a,b)=>a.localeCompare(b,LANG,{numeric:true});
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const nameOf=v=>v==='all'?'Biblioteca':v==='fav'?'Favoritos':v==='images'?'Imágenes':v==='videos'?'Vídeos':v.slice(2);
const matches=(i,v)=>v==='images'?image(i):v==='videos'?!image(i):v==='all'||(v==='fav'?+i.star:i.category===v.slice(2));
function toast(msg){clearTimeout(timeout);$('#toast').textContent=msg;$('#toast').hidden=false;timeout=setTimeout(()=>$('#toast').hidden=true,3500)}
let mediaType='all',favOnly=false;
paths.picture='M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M14 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0';
paths.eye='M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0';
paths.eyeOff=paths.eye+' M3 3l18 18';
const badgeToggle=$('#badges');
function badges(show){
 tiles.classList.toggle('noBadges',!show);
 badgeToggle.setAttribute('aria-pressed',String(show));
 badgeToggle.title=show?'Ocultar iconos de tipo':'Mostrar iconos de tipo';
 badgeToggle.setAttribute('aria-label',badgeToggle.title);
 badgeToggle.innerHTML=icon(show?'eye':'eyeOff')+'<span>Iconos</span>';
}
badges(localStorage.getItem('studioBadges')!=='off');
badgeToggle.onclick=()=>{
 const show=tiles.classList.contains('noBadges');
 badges(show);localStorage.setItem('studioBadges',show?'on':'off')
};
function filterButton(group,v,label,count){
 const on=(group==='type'?mediaType:view)===v;
 return '<button data-'+group+'="'+esc(v)+'" aria-pressed="'+on+'" class="'+(on?'active':'')+'"><span>'+esc(label)+'</span><small>'+count+'</small></button>'
}
let picking=false,shown=[];const picked=new Set();
function draw(){
 clearInterval(timer);
 if(view.startsWith('c:')&&!cats().includes(nameOf(view)))view='all';
 $('#views').innerHTML=['all','videos','images'].map(v=>filterButton('type',v,v==='all'?'Todo':nameOf(v),items.filter(i=>matches(i,v)).length)).join('');
 const subset=items.filter(i=>matches(i,mediaType)&&(!favOnly||+i.star));
 $('#categories').innerHTML=filterButton('view','all','Todas',subset.length)+cats().map(c=>filterButton('view','c:'+c,c,subset.filter(i=>i.category===c).length)).join('');
 $('#onlyFav').innerHTML=icon('heart')+'Favoritos';
 $('#onlyFav').setAttribute('aria-pressed',String(favOnly));
 const q=norm($('#query').value.trim()),sortBy=$('#sort').value;
 let list=subset.filter(i=>matches(i,view)&&norm(i.name+' '+i.category+' '+i.credit).includes(q));
 list.sort((a,b)=>sortBy==='recent'?b.id-a.id:sortBy==='name'?sort(a.name,b.name):sortBy==='category'?sort(a.category,b.category)||sort(a.name,b.name):rank(a)-rank(b));
 $('#count').innerHTML=(q||favOnly||view!=='all'||mediaType!=='all'?'Resultados':'Todo el contenido')+' <small>'+list.length+'</small>';
 $('#grid').classList.toggle('selected',!rows);$('#rows').classList.toggle('selected',rows);
 tiles.classList.toggle('list',rows);tiles.classList.toggle('picking',picking);
 shown=list.map(i=>+i.id);for(const id of picked)if(!items.some(i=>+i.id===id))picked.delete(id);
 bulkBar();
 tiles.innerHTML=list.map(i=>{
 let cover=poster(i),star=+i.star;
 return '<article data-id="'+i.id+'" class="'+(picking&&picked.has(+i.id)?'picked':'')+'"><div class="cover"><button class="open" aria-label="Ver '+(image(i)?'imagen ':'vídeo ')+esc(i.name)+'">'+(cover?'<img loading="lazy" src="'+esc(cover)+'" alt="">':'<video muted playsinline preload="metadata" src="'+esc(src(i))+'#t=0.1"></video>')+'<span class="play" role="img" aria-label="'+(image(i)?'Imagen':'Vídeo')+'">'+icon(image(i)?'picture':'play')+'</span>'+'</button><button data-star aria-pressed="'+!!star+'" aria-label="'+(star?'Quitar de favoritos':'Añadir a favoritos')+'">'+icon('heart')+'</button></div><div class="meta"><button class="label">'+esc(i.name)+'<small>'+esc(i.category)+'</small></button><button data-edit title="Editar contenido" aria-label="Editar '+esc(i.name)+'">'+icon('more')+'</button><button data-erase title="Eliminar" aria-label="Eliminar '+esc(i.name)+'">'+icon('trash')+'</button></div></article>'
 }).join('')||'<div class="empty">'+(q?'No hay coincidencias. Prueba con otro nombre.':favOnly?'No hay favoritos con estos filtros.':'No hay contenido con estos filtros.')+'</div>';
}
function side(open){body.classList.toggle('expanded',open);$('#shade').hidden=!open}
$('#menu').onclick=()=>side(true);$('#shade').onclick=()=>side(false);
$('#side').onclick=e=>{
 const b=e.target.closest('button');if(!b||b.id==='manage')return;
 if(b.id==='onlyFav')favOnly=!favOnly;
 else if(b.dataset.type){
  mediaType=b.dataset.type;
  if(mediaType==='all'){view='all';favOnly=false;$('#query').value=''}
 }else if(b.dataset.view)view=b.dataset.view;
 draw()
};
const plural=(n,one,many)=>n+' '+(n===1?one:many);
function setPicking(on){picking=on;picked.clear();draw()}
function bulkBar(){
 $('#pick').setAttribute('aria-pressed',String(picking));
 const bar=$('#bulk');bar.hidden=!picking;if(!picking)return;
 const all=shown.length>0&&shown.every(id=>picked.has(id)),off=picked.size?'':' disabled';
 bar.innerHTML='<b>'+plural(picked.size,'seleccionado','seleccionados')+'</b><button class="soft" data-do="all">'+(all?'Quitar todos':'Elegir todos')+'</button><button class="gold" data-do="wall"'+off+'>Usar de fondo</button><button class="soft" data-do="saver"'+off+'>Salvapantallas</button><button class="soft" data-do="move"'+off+'>Categoría</button><button class="soft" data-do="star"'+off+'>Favorito</button><button class="soft remove" data-do="remove"'+off+'>Eliminar</button><button class="soft" data-do="exit">Salir</button>'
}
$('#pick').onclick=()=>setPicking(!picking);
$('#bulk').onclick=async e=>{
 const what=e.target.closest('button')?.dataset.do;if(!what)return;
 const ids=[...picked];
 if(what==='exit')return setPicking(false);
 if(what==='all'){const all=shown.every(id=>picked.has(id));shown.forEach(id=>all?picked.delete(id):picked.add(id));return draw()}
 if(what==='wall'||what==='saver'){slot=what;const cfg=draftFor(key());cfg.ids=[...new Set([...cfg.ids,...ids])];cfg.dirty=true;picking=false;picked.clear();go('design');toast('Añadido a la selección. Revisa y guarda.');return}
 if(what==='move'){
  modal('Mover '+plural(ids.length,'elemento','elementos'),'<form id="mover"><label>Categoría'+categoryInput('')+'</label><p role="alert"></p><div class="bottom"><span></span><button class="gold">Mover</button></div></form>');
  $('#mover').onsubmit=async ev=>{ev.preventDefault();try{await mutate('move',{ids,category:ev.target.category.value},'Categoría cambiada');setPicking(false)}catch(err){$('#mover [role=alert]').textContent=err.message}};return
 }
 if(what==='remove'){try{if(await erase(ids.map(getItem)))setPicking(false)}catch(err){toast(err.message)}return}
 try{await mutate('stars',{ids,star:true},'Guardado en Favoritos');setPicking(false)}catch(err){toast(err.message)}
};
$('#query').oninput=draw;$('#sort').onchange=draw;
$('#rows').onclick=()=>{rows=true;draw()};$('#grid').onclick=()=>{rows=false;draw()};
$('#leave').onclick=async()=>{if(queue.some(f=>['waiting','sending'].includes(f.state))&&!confirm('Hay archivos subiéndose. ¿Cerrar sesión?'))return;queue=[];drafts.clear();await api('out');location.replace('/')};
document.onkeydown=e=>{if(e.key==='Escape')side(false)};
function modal(title,content){

 dlg.innerHTML='<div class="top"><h2 id="modalTitle">'+esc(title)+'</h2><button aria-label="Cerrar">'+icon('close')+'</button></div>'+content;
 dlg.setAttribute('aria-labelledby','modalTitle');$('.top button').onclick=()=>dlg.close();
 if(!dlg.open)dlg.showModal()
}
dlg.onclose=()=>{dlg.replaceChildren();staged=[]};
dlg.onclick=e=>{if(e.target===dlg) {const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}};
function preview(i){
 modal(i.name,'<div class="screen">'+(image(i)?'<img alt="">':'<video playsinline loop autoplay muted controls></video>')+'</div><div class="bottom"><span>'+esc(i.category)+(i.credit?' · '+esc(i.credit):'')+(i.size?' · '+(i.size/1e6).toFixed(1)+' MB':'')+'</span><button class="soft">'+icon('edit')+' Editar</button></div>');
 let media=$('.screen').firstElementChild;media.onerror=()=>$('.screen').textContent='No se pudo reproducir este archivo. Comprueba el enlace y la compatibilidad del navegador.';media.src=src(i);if(media.tagName==='VIDEO'){media.muted=true;media.play().catch(()=>{})}
 $('.bottom button').onclick=()=>edit(i)
}
async function erase(list){
 const own=list.filter(i=>i.uploaded).length,one=list.length===1;
 const files=!own?(one?'El archivo original se conserva.':'Los archivos originales se conservan.'):own===list.length?(one?'El archivo se borrará del servidor.':'Los archivos se borrarán del servidor.'):'Los archivos subidos aquí se borrarán del servidor.';
 if(!confirm('¿Eliminar '+(one?'«'+list[0].name+'»':list.length+' elementos')+'? Se quitará también de las selecciones de las teles. '+files))return false;
 await mutate('remove',{ids:list.map(i=>+i.id)},one?'Contenido eliminado':list.length+' elementos eliminados');
 refreshEditor?.();return true
}
async function mutate(op,data,msg){
 const res=await api(op,data);loadState(res);
 if(op==='add'){mediaType='all';favOnly=false;view='all';$('#query').value='';$('#sort').value='recent'}
 draw();if(dlg.open)dlg.close();toast(msg)
}
function categoryInput(value){return '<input list="cats" autocomplete="off" name="category" required maxlength="50" value="'+esc(value)+'" placeholder="Elige o escribe una categoría"><datalist id="cats">'+cats().map(c=>'<option value="'+esc(c)+'"></option>').join('')+'</datalist>'}
const suggested=()=>pageName==='library'&&view.startsWith('c:')?nameOf(view):pageName==='design'&&filter.startsWith('c:')?nameOf(filter):localStorage.getItem('studioCategory')||'Mis archivos';
const tabs=on=>'<div class="sources" role="group" aria-label="Origen"><button type="button" data-source="files" aria-pressed="'+(on==='files')+'">'+icon('upload')+'Subir archivos</button><button type="button" data-source="links" aria-pressed="'+(on==='links')+'">'+icon('file')+'Pegar enlaces</button></div>';
function edit(i){
 const cat=i?.category||suggested();
 modal(i?'Editar contenido':'Añadir contenido',(i?'':tabs('links'))+'<form id="edit">'+(i?.uploaded?'<input type="hidden" name="urls" value="'+esc(i.url)+'">':i?'<label>Enlace directo<input required type="url" name="urls" value="'+esc(i.url)+'"></label>':'<label>Enlaces HTTPS directos<textarea required rows="4" name="urls" placeholder="https://example.com/video.mp4"></textarea></label><small>Hasta 50 enlaces, uno por línea. MP4, WebM, JPG, PNG o WebP.</small>')+
 '<label>Nombre<input maxlength="100" name="name" value="'+esc(i?.name)+'" '+(i?'required':'placeholder="Se obtiene del enlace"')+'></label><label>Autor<input name="credit" maxlength="100" value="'+esc(i?.credit)+'"></label><label>Categoría'+categoryInput(cat)+'</label><p role="alert"></p><div class="bottom">'+(i?'<button class="remove" type="button">Eliminar</button>':'<span></span>')+'<button class="gold">'+(i?'Guardar cambios':'Añadir a la biblioteca')+'</button></div></form>');
 const form=$('#edit');
 if(!i)$('[data-source=files]').onclick=()=>uploader();
 const picker=document.createElement('div');
 picker.id='kindPicker';
 form.elements.namedItem('name').parentElement.before(picker);
 const overrides=new Map();
 if(i&&i.kind&&i.kind!=='auto')overrides.set(i.url,i.kind);
 const links=()=>[...new Set(form.urls.value.split('\n').map(u=>u.trim()).filter(Boolean))];
 function detected(url){
  const path=url.split(/[?#]/)[0];
  return /\.(jpe?g|png|webp)$/i.test(path)?'image':/\.(mp4|webm)$/i.test(path)?'video':'';
 }
 function renderPicker(){
  const urls=links();
  picker.replaceChildren();
  for(const [index,url] of (urls.length?urls:['']).slice(0,50).entries()){
   const row=document.createElement('div');
   const title=urls.length>1?(index+1)+' · '+(url.split(/[?#]/)[0].split('/').pop()||'Enlace'):'Tipo de contenido';
   row.setAttribute('role','group');row.setAttribute('aria-label',title);
   row.innerHTML='<span>'+esc(title)+'</span>';
   const active=overrides.get(url)||detected(url)||(urls.length<=1?overrides.get(''):'')||(url===i?.url?i.type:'');
   for(const kind of ['video','image']){
    const btn=document.createElement('button');
    btn.type='button';btn.dataset.kind=kind;
    btn.innerHTML=kind==='video'?icon('play')+'Vídeo':icon('picture')+'Imagen';
    btn.setAttribute('aria-pressed',String(kind===active));
    btn.onclick=()=>{
     overrides.set(url,kind);
     row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
     if(!form.querySelector('.gold').disabled)form.querySelector('[role=alert]').textContent='';
    };
    row.append(btn)
   }
   picker.append(row)
  }
 }
 renderPicker();picker.hidden=!!i?.uploaded;
 if(i)$('.remove').onclick=()=>erase([i]).catch(e=>toast(e.message));
 form.urls.oninput=()=>{

  renderPicker();
  form.elements.namedItem('name').disabled=!i&&form.urls.value.trim().includes('\n');
  const youtube=form.urls.value.split('\n').some(u=>{try{return /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i.test(new URL(u.trim()).hostname.replace(/\.$/,''))}catch{return false}});
  form.querySelector('[role=alert]').textContent=youtube?'YouTube puede mostrar anuncios. Pega el enlace directo al archivo de vídeo de tu alojamiento.':'';
  form.querySelector('.gold').disabled=youtube
 };
 form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('.gold');btn.disabled=true;
  const urls=links();
  const kinds=urls.map(url=>overrides.get(url)||detected(url)||(urls.length===1?overrides.get(''):'')||(url===i?.url?i.type:''));
  if(!urls.length||urls.length>50||kinds.includes('')){
   form.querySelector('[role=alert]').textContent=kinds.includes('')?'Elige Vídeo o Imagen para el enlace '+(kinds.indexOf('')+1)+'.':'Añade entre 1 y 50 enlaces.';
   btn.disabled=false;picker.children[kinds.indexOf('')]?.querySelector('button').focus();return
  }
  try{await mutate(i?'edit':'add',{id:i?.id,kinds,...Object.fromEntries(new FormData(form))},i?'Cambios guardados':'Contenido añadido')}
  catch(err){form.querySelector('[role=alert]').textContent=err.message;btn.disabled=false}
 }
}
$('#add').onclick=()=>uploader();
// ---- Subida de archivos
const CHUNK=2097152,LIMIT={image:41943040,video:1073741824};
const mb=n=>n<1e6?Math.max(1,Math.round(n/1e3))+' KB':(n/1e6).toFixed(1).replace('.',',')+' MB';
const stateText={ready:'Listo',waiting:'En cola',sending:'Subiendo',done:'Subido',known:'Ya estaba en la biblioteca',cancelled:'Cancelado'};
let staged=[],queue=[],working=false,trayTimer,preparing=Promise.resolve();
const toBlob=(canvas,quality)=>new Promise(ok=>canvas.toBlob(ok,'image/jpeg',quality));
function drawOn(source,w,h,max){
 const scale=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
 c.getContext('2d').drawImage(source,0,0,c.width,c.height);return c
}
function loadMedia(el,event,url,ms){
 return new Promise((ok,no)=>{
  const t=setTimeout(()=>no(Error('timeout')),ms);
  el.addEventListener(event,()=>{clearTimeout(t);ok()},{once:true});
  el.addEventListener('error',()=>{clearTimeout(t);no(Error('decode'))},{once:true});
  el.src=url
 })
}
async function prepare(f){
 const file=f.file,ext=(file.name.split('.').pop()||'').toLowerCase(),url=URL.createObjectURL(file);
 try{
  if(!file.size)throw Error('El archivo está vacío.');
  if(['mp4','m4v','webm'].includes(ext)){
   f.type='video';
   if(file.size>LIMIT.video)throw Error('Supera 1 GB. Reduce el vídeo antes de subirlo.');
   const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
   try{
    await loadMedia(v,'loadeddata',url,9000);
    if(v.videoWidth){
     await new Promise(ok=>{const t=setTimeout(ok,4000);v.onseeked=()=>{clearTimeout(t);ok()};v.currentTime=Math.min(1,(v.duration||0)/3)});
     f.thumb=await toBlob(drawOn(v,v.videoWidth,v.videoHeight,640),.8)
    }
   }catch{f.warning='Este navegador no puede leerlo. Comprueba que la tele lo reproduce.'}
   finally{v.removeAttribute('src');v.load()}
  }else if(['mov','avi','mkv','wmv','mpg','mpeg'].includes(ext))throw Error('Convierte el vídeo a MP4 para que funcione en la tele.');
  else if(['gif','svg'].includes(ext)||!file.type.startsWith('image/')&&!['heic','heif'].includes(ext))throw Error('Formato no compatible. Usa MP4, WebM, JPG, PNG o WebP.');
  else{
   f.type='image';const img=new Image();
   try{await loadMedia(img,'load',url,20000)}catch{throw Error(/hei[cf]/.test(ext)?'Este navegador no abre HEIC. Usa Safari o expórtala como JPG.':'No se puede leer la imagen.')}
   const w=img.naturalWidth,h=img.naturalHeight;
   f.thumb=await toBlob(drawOn(img,w,h,640),.8);
   // Phone photos and formats the TVs cannot open become 4K JPG files.
   if(!['jpg','jpeg','png','webp'].includes(ext)||Math.max(w,h)>3840){
    const blob=await toBlob(drawOn(img,w,h,3840),.92);if(!blob)throw Error('No se pudo convertir la imagen.');
    f.blob=blob;f.sendName='imagen.jpg';f.note='Adaptada a 4K JPG'
   }
   if(f.blob.size>LIMIT.image)throw Error('La imagen supera 40 MB.')
  }
  if(f.thumb){if(f.thumb.size>400000)f.thumb=null;else f.preview=URL.createObjectURL(f.thumb)}
  f.state='ready'
 }catch(e){f.state='error';f.error=e.message}
 finally{URL.revokeObjectURL(url)}
}
function stage(files){
 for(const file of files){
  if(staged.some(f=>f.file.name===file.name&&f.file.size===file.size&&f.file.lastModified===file.lastModified))continue;
  const f={file,blob:file,sendName:file.name,name:file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim().slice(0,100)||'Sin nombre',state:'preparing',sent:0};
  staged.push(f);
  preparing=preparing.then(()=>staged.includes(f)?prepare(f):0).then(renderStaged)
 }
 renderStaged()
}
const face=f=>f.preview?'<img alt="" src="'+f.preview+'">':'<i>'+icon(f.type==='video'?'play':'picture')+'</i>';
function renderStaged(){
 const box=$('#staged');if(!box)return;
 for(const f of staged){
  let row=f.row;
  if(!row||row.parentNode!==box){row=f.row=document.createElement('div');row.className='file';box.append(row)}
  if(f.painted===f.state&&row.childNodes.length)continue;
  f.painted=f.state;
  const keep=row.querySelector('input')===document.activeElement;
  row.classList.toggle('bad',f.state==='error');
  row.innerHTML='<span class="face">'+face(f)+'</span><div><input aria-label="Nombre de '+esc(f.file.name)+'" maxlength="100" value="'+esc(f.name)+'"><small>'+(f.state==='preparing'?'Preparando…':f.state==='error'?esc(f.error):(f.type==='video'?'Vídeo':'Imagen')+' · '+mb(f.blob.size)+(f.note?' · '+f.note:'')+(f.warning?' · <em>'+f.warning+'</em>':''))+'</small></div><button type="button" aria-label="Quitar '+esc(f.file.name)+'">'+icon('close')+'</button>';
  row.querySelector('input').oninput=e=>f.name=e.target.value;
  if(keep)row.querySelector('input').focus();
  row.querySelector('button').onclick=()=>{staged=staged.filter(x=>x!==f);row.remove();if(f.preview)URL.revokeObjectURL(f.preview);renderStaged()}
 }
 const ok=staged.filter(f=>f.state==='ready'),busy=staged.some(f=>f.state==='preparing');
 const videos=ok.filter(f=>f.type==='video').length,photos=ok.length-videos;
 $('#send').disabled=!ok.length||busy;
 $('#send').textContent=busy?'Preparando…':ok.length?'Subir '+[videos&&plural(videos,'vídeo','vídeos'),photos&&plural(photos,'imagen','imágenes')].filter(Boolean).join(' y '):'Subir';
 $('#total').textContent=ok.length?mb(ok.reduce((n,f)=>n+f.blob.size,0))+' en total':'';
 $('#details').hidden=!staged.length;$('#drop').classList.toggle('small',!!staged.length)
}
function uploader(files=[]){
 if(!$('#upload')){
  const design=pageName==='design';
  modal('Añadir contenido',tabs('files')+'<form id="upload"><label id="drop"><input type="file" id="pickFiles" multiple accept="video/mp4,video/webm,.m4v,image/*">'+icon('upload')+'<b>Arrastra aquí vídeos e imágenes</b><span>o pulsa para elegir varios a la vez</span><small>MP4, WebM hasta 1 GB · JPG, PNG, WebP</small></label><div id="staged"></div><div id="details" hidden><div class="opts"><label>Categoría para todos'+categoryInput(suggested())+'</label><label>Autor (opcional)<input name="credit" maxlength="100"></label></div>'+(design?'<label class="tick"><input type="checkbox" name="use" checked>Añadir también a la selección de '+(slot==='saver'?'salvapantallas':'fondos')+'</label>':'')+'</div><p role="alert"></p><div class="bottom"><span id="total"></span><button class="gold" id="send" disabled>Subir</button></div></form>');
  $('[data-source=links]').onclick=()=>edit();
  for(const f of staged)f.row=null;
  $('#pickFiles').onchange=e=>{stage([...e.target.files]);e.target.value=''};
  $('#upload').onsubmit=e=>{
   e.preventDefault();const form=e.target,category=form.category.value.trim();
   if(!category)return;
   localStorage.setItem('studioCategory',category);
   const batch={category,credit:form.credit.value,into:form.use?.checked?key():''};
   queue.push(...staged.filter(f=>f.state==='ready').map(f=>Object.assign(f,{state:'waiting',batch,name:f.name.trim()||'Sin nombre'})));
   staged=staged.filter(f=>f.state==='error');
   dlg.close();staged=[];work()
  };
 }
 stage(files);renderStaged()
}
async function sendBytes(f,blob,headers){
 for(let attempt=0;;attempt++){
  if(f.state==='cancelled')throw Error('Cancelado');
  let r;
  try{
   f.abort=new AbortController();
   r=await fetch('/',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-CSRF':csrf,'X-Upload':f.upload,...headers},body:blob,signal:f.abort.signal});
   const data=await r.json();
   if(r.ok)return data;
   throw Object.assign(Error(data.error||'No se pudo subir'),{final:r.status<500})
  }catch(e){
   if(f.state==='cancelled'||e.final||attempt>=4)throw e.name==='TypeError'||e.name==='SyntaxError'?Error('Se perdió la conexión.'):e;
   await new Promise(ok=>setTimeout(ok,800*2**attempt))
  }
 }
}
async function send(f){
 if(!f.upload){f.upload=(await api('start',{name:f.sendName,size:f.blob.size})).upload;f.sent=0}
 while(f.sent<f.blob.size){
  f.sent=(await sendBytes(f,f.blob.slice(f.sent,f.sent+CHUNK),{'X-Offset':String(f.sent)})).offset;
  tray()
 }
 if(f.thumb)await sendBytes(f,f.thumb,{'X-Thumb':'1'}).catch(()=>{});
 if(f.state==='cancelled')throw Error('Cancelado');
 const r=await api('upload',{upload:f.upload,name:f.name,category:f.batch.category,credit:f.batch.credit});
 loadState(r);f.state=r.known?'known':'done';f.blob=f.file=f.thumb=null;
 if(f.batch.into){
  const cfg=draftFor(f.batch.into);
  if(!cfg.ids.includes(+r.id)){
   // The sample selection is only a placeholder until the user chooses something.
   if(cfg.sample){cfg.ids=[];cfg.sample=false}
   cfg.ids.push(+r.id);cfg.dirty=true
  }
 }
 if(pageName==='library')draw();
 if(pageName==='design')refreshEditor?.()
}
async function work(){
 tray();if(working)return;working=true;
 for(let f;f=queue.find(x=>x.state==='waiting');){
  f.state='sending';tray();
  try{await send(f)}
  catch(e){
   if(f.state!=='cancelled'){f.state='error';f.error=e.message;if(/caducad|desconocida/.test(e.message))f.upload=null}
  }
  tray()
 }
 working=false;
 const n=queue.filter(f=>f.state==='done').length;
 if(n)toast(plural(n,'archivo subido','archivos subidos'));tray()
}
function closeTray(){queue.forEach(f=>f.preview&&URL.revokeObjectURL(f.preview));queue=[];tray()}
function tray(){
 clearTimeout(trayTimer);
 if(queue.length&&!working&&queue.every(f=>['done','known','cancelled'].includes(f.state)))trayTimer=setTimeout(closeTray,queue.some(f=>f.state==='known')?7000:4000);
 const box=$('#tray');box.hidden=!queue.length;if(!queue.length)return;
 const left=queue.filter(f=>['waiting','sending'].includes(f.state)).length,bad=queue.filter(f=>f.state==='error').length;
 box.innerHTML='<div class="trayTop"><b>'+(left?'Subiendo · '+(left===1?'queda 1':'quedan '+left):bad?plural(bad,'archivo con error','archivos con error'):'Subida completada')+'</b>'+(left?'':'<button data-act="close" aria-label="Cerrar">'+icon('close')+'</button>')+'</div><div class="trayList">'+queue.map((f,i)=>{
  const percent=f.state==='sending'&&f.blob?Math.floor(f.sent/f.blob.size*100):0;
  return '<div class="job '+f.state+'"><span class="face">'+face(f)+'</span><div><span>'+esc(f.name)+'</span><small>'+(f.state==='error'?esc(f.error):f.state==='sending'?percent+' %':stateText[f.state])+'</small>'+(f.state==='sending'?'<progress max="100" value="'+percent+'"></progress>':'')+'</div>'+(['waiting','sending'].includes(f.state)?'<button data-act="cancel" data-n="'+i+'">Cancelar</button>':f.state==='error'?'<button data-act="retry" data-n="'+i+'">Reintentar</button>':'')+'</div>'
 }).join('')+'</div>'
}
$('#tray').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const f=queue[b.dataset.n];
 if(b.dataset.act==='close')return closeTray();
 if(b.dataset.act==='cancel'){f.state='cancelled';f.abort?.abort()}
 if(b.dataset.act==='retry'){f.state='waiting';work()}
 tray()
};
window.addEventListener('beforeunload',e=>{if(queue.some(f=>['waiting','sending'].includes(f.state))||[...drafts.values()].some(d=>d.dirty))e.preventDefault()});
let inside=false,depth=0;
const carries=e=>!inside&&[...(e.dataTransfer?.types||[])].includes('Files');
document.addEventListener('dragstart',()=>inside=true);document.addEventListener('dragend',()=>inside=false);
document.addEventListener('dragenter',e=>{if(carries(e)){depth++;body.classList.add('dropping')}});
document.addEventListener('dragleave',e=>{if(carries(e)&&--depth<=0){depth=0;body.classList.remove('dropping')}});
document.addEventListener('dragover',e=>{if(carries(e))e.preventDefault()});
document.addEventListener('drop',e=>{if(!carries(e))return;e.preventDefault();depth=0;body.classList.remove('dropping');uploader([...e.dataTransfer.files])});
tiles.onclick=e=>{const el=e.target.closest('article');if(!el)return;let i=items.find(a=>a.id==el.dataset.id);
 if(picking){picked.has(+i.id)?picked.delete(+i.id):picked.add(+i.id);el.classList.toggle('picked',picked.has(+i.id));bulkBar();return}
 if(e.target.closest('[data-star]'))mutate('star',{id:i.id},+i.star?'Eliminado de Favoritos':'Guardado en Favoritos').catch(err=>toast(err.message));
 else if(e.target.closest('[data-erase]'))erase([i]).catch(err=>toast(err.message));
 else if(e.target.closest('[data-edit]'))edit(i);else preview(i)
};
let timer;
tiles.addEventListener('pointerover',e=>{
 const b=e.target.closest('.open');if(!b||e.pointerType!=='mouse'||b.contains(e.relatedTarget)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const i=items.find(x=>x.id==b.closest('article').dataset.id);if(!i.poster||image(i))return;
 const layer=document.createElement('span');layer.className='frames';layer.style.backgroundImage='url(assets/'+i.poster+'-frames.jpg)';let frame=0;
 timer=setTimeout(()=>{b.prepend(layer);timer=setInterval(()=>{frame=(frame+1)%24;layer.style.backgroundPosition=frame%6*20+'% '+Math.floor(frame/6)*100/3+'%'},200)},350);
 b.onpointerleave=()=>{clearInterval(timer);layer.remove()}
});
$('#manage').onclick=manageCats;
function manageCats(){
 modal('Categorías','<div id="folders"></div><button class="gold" id="create">＋ Nueva categoría</button>');
 function row(c){
  const count=items.filter(i=>i.category===c.name).length;
  const form=document.createElement('form');
  form.className='folder';
  form.innerHTML='<input aria-label="Nombre de categoría" required maxlength="50" value="'+esc(c.name)+'" placeholder="Nueva categoría"><button class="soft">Guardar</button>'+(c.id?'<button type="button" class="remove">Eliminar</button>':'')+'<p role="alert"></p>';
  $('#folders').append(form);
  async function send(op,args){
   try{
    loadState(await api(op,{id:c.id,...args}));
    if(view==='c:'+c.name)view=op==='category'?'c:'+args.name.trim():'all';
    draw();manageCats()
   }catch(e){form.querySelector('p').textContent=e.message}
  }
  form.onsubmit=e=>{e.preventDefault();send('category',{name:form.querySelector('input').value})};
  if(!c.id){form.firstChild.focus();return}
  form.querySelector('.remove').onclick=()=>{
   const other=categories.filter(x=>x.id!==c.id);
   if(count&&!other.length){form.querySelector('p').textContent='Crea antes otra categoría para mover el contenido.';return}
   form.innerHTML='<div>Eliminar «'+esc(c.name)+'»'+(count?'<label>Mover '+count+' elementos a <select>'+other.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('')+'</select></label>':'')+'</div><button class="soft" type="button">Cancelar</button><button class="remove">Confirmar</button><p role="alert"></p>';
   form.querySelector('.soft').onclick=manageCats;
   form.onsubmit=e=>{e.preventDefault();send('drop',{destination:form.querySelector('select')?.value||0})}
  }
 }
 categories.forEach(row);
 $('#create').onclick=e=>{row({});e.currentTarget.disabled=true}
}
const screens=['LG','Samsung'],drafts=new Map();
let target='both',slot='wall',filter='all',poolType='all',pageName='design',poolQuery='',refreshEditor=null,timerNext,clockTick,position=0,epoch=0;
const key=()=>target+'/'+slot;
const getItem=id=>items.find(i=>+i.id===+id);
function draftFor(k){
 if(!drafts.has(k)){
  const [t,s]=k.split('/'),saver=s==='saver';
  const saved=t==='both'?profiles.LG?.[s]||profiles.Samsung?.[s]:profiles[t]?.[s];
  drafts.set(k,{sample:!saved,ids:items.slice().sort((a,b)=>rank(a)-rank(b)).slice(0,3).map(i=>+i.id),interval:60,imageSeconds:15,idle:saver?60:0,fit:0,color:0,height:85,shade:saver?10:90,dim:60,fade:1.5,curve:2,clock:true,date:true,weather:true,shuffle:false,...saved})
 }
 return drafts.get(k)
}
function go(name){
 refreshEditor=null;if(picking){picking=false;picked.clear()}
 pageName=name;clearTimeout(timerNext);clearInterval(clockTick);epoch++;
 for(const id of ['design','library','account'])$('#'+id).hidden=id!==name;
 $('#pages').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.page===name));
 $('#design').replaceChildren();draw();
 if(name==='design')editor();
 if(name==='account'){
  $('#devices').innerHTML=screens.map(t=>'<section><b>'+t+'</b><small>'+'Sin confirmación de sincronización'+'</small>'+'<button class="soft" data-pair="'+t+'">Vincular</button>'+'</section>').join('');
  $('#devices').querySelectorAll('button').forEach(b=>b.onclick=async()=>{try{const r=await api('key',{tv:b.dataset.pair});b.textContent=r.key.match(/..../g).join(' ')+' · 5 min'}catch(e){toast(e.message)}})
 }
 scrollTo(0,0)
}
function editor(){
 clearTimeout(timerNext);clearInterval(clockTick);epoch++;position=0;
 const saver=slot==='saver',both=target==='both';
 const lg=profiles.LG?.[slot],sam=profiles.Samsung?.[slot];
 const saved=both?lg||sam:profiles[target]?.[slot];
 const plain=c=>c?JSON.stringify({...c,revision:0}):'';
 const diff=both&&plain(lg)!==plain(sam);
 const cfg=draftFor(key());cfg.ids=cfg.ids.filter(getItem);
 function select(k,title,options){
  return '<label>'+title+'<select name="'+k+'">'+options.map(([v,t])=>'<option value="'+v+'" '+(cfg[k]===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
 }
 function toggle(k,title){return '<label>'+title+'<input type="checkbox" name="'+k+'" '+(cfg[k]?'checked':'')+'></label>'}
 function range(k,title,max=100){return '<label class="slide">'+title+'<output>'+cfg[k]+'%</output><input type="range" min="0" max="'+max+'" name="'+k+'" value="'+cfg[k]+'"></label>'}
 const wide=matchMedia('(min-width:1051px)').matches;
 $('#design').innerHTML=`
 <div class="scope"><div class="modes"><button class="${saver?'':'on'}" data-s="wall">Fondo de pantalla</button><button class="${saver?'on':''}" data-s="saver">Salvapantallas</button></div>
 <div class="seg" role="group" aria-label="Televisor">${['both','LG','Samsung'].map((t,j)=>'<button data-t="'+t+'" class="'+(target===t?'on':'')+'">'+['Ambas TV','LG','Samsung'][j]+'</button>').join('')}</div></div>
 <div class="desk"><section class="picker" aria-label="Contenido">
 <div class="pickTop"><div class="search">${icon('glass')}<input id="poolQuery" type="search" placeholder="Buscar" aria-label="Buscar contenido" value="${esc(poolQuery)}"></div><button class="gold" id="poolAdd">${icon('upload')}Subir archivos</button></div>
 <div class="pickRow"><div id="poolTypes" role="group" aria-label="Tipo de contenido"><button data-kind="all">Ver todo</button><button data-kind="videos">Vídeos</button><button data-kind="images">Imágenes</button></div><button id="allVisible"></button></div>
 <div id="chips" role="group" aria-label="Categorías"></div><div id="pool"></div></section>
 <div class="visual">
 <div id="monitor" class="${saver?'saver':''}"><div id="layers"></div><div id="gradient"></div>
 <div id="watch"></div>${saver?'':'<div id="dock">'+['netflix','youtube','primevideo','disney','apple','spotify'].map((a,i)=>'<span style="background:'+['#bc1825','#fa3326','#007fae','#19336d','#222','#168c49'][i]+'"><img alt="'+a+'" src="assets/'+a+'.svg"></span>').join('')+'</div>'}
 <div class="transport"><button type="button" id="prev" title="Anterior" aria-label="Anterior">${icon('left')}</button><button type="button" id="pause" aria-label="Pausar">Ⅱ</button><button type="button" id="next" title="Siguiente" aria-label="Siguiente">${icon('right')}</button><span id="now"></span><button type="button" id="full" aria-label="Pantalla completa">⛶</button></div></div>
 <div class="stripTitle"><h2>Selección <small id="number"></small></h2><span><button id="before" title="Mover antes" aria-label="Mover antes">${icon('left')}</button><button id="after" title="Mover después" aria-label="Mover después">${icon('right')}</button><button id="empty">Vaciar</button></span></div><div id="strip"></div>
 <form id="tune"><details class="main" ${wide?'open':''}><summary>Reproducción y aspecto</summary>
 ${select('interval','Cambiar',[[-1,'Al terminar el vídeo'],[30,'30 segundos'],...[1,5,10,15,30,60].map(n=>[60*n,n+' min'])])}
 <div id="stillTime">${select('imageSeconds','Cada imagen',[5,10,15,20,30,60,120,300,600].map(n=>[n,n<60?n+' s':n/60+' min']))}</div>
 ${toggle('shuffle','Orden aleatorio')}
 ${saver?select('idle','Inactividad',[0,15,30,60,90,120].map(n=>[n,n?n+' s':'Desactivado'])):''}
 ${saver?'<div class="flags">'+toggle('clock','Hora')+toggle('date','Fecha')+toggle('weather','Tiempo')+'</div>':''}
 ${range('shade','Oscuridad del degradado')}${range('height','Altura del degradado')}
 <details><summary>Más ajustes</summary>${select('fit','Ajuste',[[0,'Rellenar'],[1,'Ajustar'],[2,'Estirar']])}${select('fade','Transición',[0.5,1,1.5,2,3].map(n=>[n,n+' s']))}${select('color','Relleno',[[0,'Negro'],[1,'Azul'],[2,'Gris'],[3,'Blanco']])}${select('curve','Curva',[[0,'Lineal'],[1,'Suave'],[2,'Coseno']])}${range('dim','Oscurecer al cambiar',80)}</details></details>
 <div class="savebar"><small id="state" role="status"></small><button type="button" class="soft" id="discard">Descartar</button><button class="gold" id="commit">Aplicar · ${both?'Ambas TV':target}</button></div></form></div></div>`;
 const root=$('#design'),monitor=$('#monitor'),form=$('#tune');
 root.querySelectorAll('[data-t],.modes [data-s]').forEach(b=>b.onclick=()=>{target=b.dataset.t||target;slot=b.dataset.s||slot;editor()});
 let paused=false,seq=0,onScreen=0;
 function clock(){
  const d=new Date(),format=opts=>d.toLocaleString(LOCALE,opts);
  $('#watch').innerHTML=(!saver||cfg.clock?'<b>'+format({hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+'</b>':'')+(!saver||cfg.date?format({weekday:'long',day:'numeric',month:'long'}):'')+(!saver||cfg.weather?'<div title="Tiempo de ejemplo">☀  21°</div>':'')
 }
 function style(){
  monitor.style.setProperty('--fit',['cover','contain','fill'][cfg.fit]);
  monitor.style.backgroundColor=['#000','#101d30','#403d39','#fff'][cfg.color];
  $('#gradient').style.height=cfg.height+'%';$('#gradient').style.opacity=cfg.shade/100;clock()
 }
 function schedule(){
  clearTimeout(timerNext);
  const el=$('#layers').lastElementChild;if(!el)return;
  el.onended=null;
  const end=cfg.interval===-1&&cfg.ids.length>1&&el.tagName==='VIDEO';
  if(el.tagName==='VIDEO')el.loop=!end;
  if(paused||cfg.ids.length<2)return;
  if(end)el.onended=()=>step(1,true);
  else timerNext=setTimeout(()=>step(1,true),1000*(cfg.interval>0?cfg.interval:cfg.imageSeconds))
 }
 function step(delta,auto=false){
  const n=cfg.ids.length;if(n<2)return;
  position=(position+(auto&&cfg.shuffle?1+Math.floor(Math.random()*(n-1)):delta)+n)%n;play()
 }
 function play(){
  clearTimeout(timerNext);const token=++seq,container=$('#layers'),i=getItem(cfg.ids[position]);
  document.querySelectorAll('#strip>div').forEach((b,j)=>b.classList.toggle('current',j===position));
  $('#before').disabled=position<=0;$('#after').disabled=position>=cfg.ids.length-1;
  onScreen=i?+i.id:0;
  $('#now').textContent=i?i.name:'Elige contenido';
  if(!i){container.replaceChildren();return}
  const el=document.createElement(image(i)?'img':'video');
  el.muted=true;el.playsInline=true;el.loop=true;
  const ready=()=>{
   if(token!==seq||!monitor.isConnected)return;
   const old=container.lastElementChild;
   const ms=cfg.fade*1000;
   container.replaceChildren(...(old?[old]:[]),el);
   if(old){
    const anim=el.animate([{opacity:0},{opacity:1}],{duration:ms,easing:['linear','ease-out','ease-in-out'][cfg.curve]});
    anim.onfinish=()=>old.remove();
    container.animate([{filter:'brightness(1)'},{filter:'brightness('+(1-cfg.dim/100)+')'},{filter:'brightness(1)'}],ms)
   }
   if(!paused&&el.play)el.play().catch(()=>{});
   schedule()
  };
  el.onerror=()=>{if(token===seq&&monitor.isConnected){$('#now').textContent='No disponible · '+i.name;if(!paused&&cfg.ids.length>1)timerNext=setTimeout(()=>step(1),4500)}};
  if(image(i))el.onload=ready;else el.onloadeddata=ready;
  el.src=src(i)
 }
 $('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
 $('#pause').onclick=e=>{paused=!paused;const el=$('#layers').lastElementChild;paused?el?.pause?.():el?.play?.()?.catch(()=>{});e.currentTarget.innerHTML=paused?icon('play'):'Ⅱ';e.currentTarget.setAttribute('aria-label',paused?'Reanudar':'Pausar');schedule()};
 $('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():monitor.requestFullscreen();
 function thumb(i){return poster(i)?'<img loading="lazy" draggable="false" alt="" src="'+esc(poster(i))+'">':'<video muted playsinline preload="metadata" src="'+esc(src(i))+'"></video>'}
 // Marks change in place, so focus and scroll stay where the user is.
 function marks(){
  $('#pool').querySelectorAll('[data-pick]').forEach(b=>{const n=cfg.ids.indexOf(+b.dataset.pick);b.setAttribute('aria-pressed',String(n>=0));b.dataset.order=n>=0?n+1:'+'});
  const visible=pool();
  $('#allVisible').hidden=!visible.length;
  $('#allVisible').textContent=visible.every(i=>cfg.ids.includes(+i.id))?'Quitar estos '+visible.length:'Elegir estos '+visible.length
 }
 function pool(){
  const q=norm(poolQuery.trim());
  return items.filter(i=>matches(i,poolType)&&matches(i,filter)&&norm(i.name+' '+i.category).includes(q)).sort((a,b)=>rank(a)-rank(b))
 }
 function drawPool(){
  for(const b of root.querySelectorAll('[data-kind]')){
   b.setAttribute('aria-pressed',String(poolType===b.dataset.kind));
   b.onclick=()=>{poolType=b.dataset.kind;if(poolType==='all')filter='all';drawPool()}
  }
  const filters=['all','fav',...cats().filter(c=>items.some(i=>i.category===c)).map(c=>'c:'+c)];
  if(!filters.includes(filter))filter='all';
  $('#chips').innerHTML=filters.map(v=>'<button class="'+(filter===v?'on':'')+'">'+esc(v==='all'?'Todas las categorías':nameOf(v))+'</button>').join('');
  $('#chips').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{filter=filters[j];drawPool()});
  $('#pool').innerHTML=pool().map(i=>'<div class="item"><button data-pick="'+i.id+'">'+thumb(i)+'<span><b>'+(image(i)?'Imagen':'Vídeo')+'</b>'+esc(i.name)+'</span></button><button data-star="'+i.id+'">'+icon('heart')+'</button><button data-erase="'+i.id+'" title="Eliminar de la biblioteca" aria-label="Eliminar '+esc(i.name)+'">'+icon('trash')+'</button></div>').join('')||'<div class="empty">'+(poolQuery.trim()?'No hay coincidencias.':filter==='fav'?'Aún no hay favoritos aquí. Pulsa el corazón de un fondo para añadirlo.':'Aún no hay contenido aquí. Sube tus archivos o cambia el filtro.')+'</div>';
  $('#pool').querySelectorAll('[data-star]').forEach(heart);marks()
 }
 function heart(b){
  const i=getItem(b.dataset.star),on=!!+i.star,label=(on?'Quitar de favoritos ':'Añadir a favoritos ')+i.name;
  b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',label);b.title=on?'Quitar de favoritos':'Añadir a favoritos'
 }
 async function favorite(b){
  if(b.disabled)return;
  const id=+b.dataset.star,star=!+getItem(id).star;b.disabled=true;
  try{
   loadState(await api('stars',{ids:[id],star}));toast(star?'Guardado en Favoritos':'Eliminado de Favoritos');
   if(!b.isConnected)return;
   if(filter==='fav')drawPool();else heart(b)
  }catch(err){toast(err.message)}
  b.disabled=false
 }
 function list(){
  position=Math.max(0,Math.min(position,cfg.ids.length-1));
  const photos=cfg.ids.filter(id=>image(getItem(id))).length,videos=cfg.ids.length-photos;
  $('#number').textContent=[photos&&plural(photos,'imagen','imágenes'),videos&&plural(videos,'vídeo','vídeos')].filter(Boolean).join(' · ');
  $('#stillTime').hidden=cfg.interval!==-1||!photos||cfg.ids.length<2;
  $('#strip').innerHTML=cfg.ids.map((id,j)=>{const name=esc(getItem(id).name);return '<div draggable="true" class="'+(j===position?'current':'')+'"><button type="button" title="'+name+'" aria-label="Ver '+name+'">'+thumb(getItem(id))+'</button><button type="button" class="off" aria-label="Quitar '+name+'">'+icon('close')+'</button></div>'}).join('')||'<small>Elige fondos de la izquierda o sube tus archivos.</small>';
  $('#strip').querySelectorAll('div').forEach((el,j)=>{
   el.firstChild.onclick=()=>{position=j;play()};
   el.lastChild.onclick=()=>{cfg.ids.splice(j,1);if(j<position)position--;update()};
   el.ondragstart=e=>{e.dataTransfer.setData('text/plain',String(j));e.dataTransfer.effectAllowed='move';dragged=j};
   el.ondragover=e=>{if(dragged>=0){e.preventDefault();el.classList.add('over')}};
   el.ondragleave=()=>el.classList.remove('over');
   el.ondrop=e=>{if(dragged<0)return;e.preventDefault();e.stopPropagation();move(dragged,j)};
   el.ondragend=()=>dragged=-1
  });
  $('#before').hidden=$('#after').hidden=cfg.ids.length<2;$('#empty').hidden=!cfg.ids.length;
  $('#before').disabled=position<=0;$('#after').disabled=position>=cfg.ids.length-1;
  $('#commit').disabled=!cfg.ids.length;marks();status()
 }
 let dragged=-1;
 function move(from,to){
  if(from===to||to<0||to>=cfg.ids.length)return;
  const [id]=cfg.ids.splice(from,1);cfg.ids.splice(to,0,id);position=to;dragged=-1;update()
 }
 function update(){changed();list();play()}
 function status(){
  $('#discard').hidden=!cfg.dirty;
  $('#state').textContent=!cfg.ids.length?'Elige al menos un elemento':diff?'LG y Samsung tienen ajustes distintos. Al guardar se igualan.':cfg.dirty?'Cambios sin guardar':saved?'Todo guardado':'Selección de ejemplo'
 }
 function changed(){cfg.dirty=true;cfg.sample=false;status()}
 $('#before').onclick=()=>move(position,position-1);$('#after').onclick=()=>move(position,position+1);
 $('#poolQuery').oninput=e=>{poolQuery=e.target.value;drawPool()};
 $('#poolAdd').onclick=()=>uploader();
 $('#discard').onclick=()=>{drafts.delete(key());editor()};
 $('#allVisible').onclick=()=>{
  const ids=pool().map(i=>+i.id),all=ids.every(id=>cfg.ids.includes(id));
  cfg.ids=all?cfg.ids.filter(id=>!ids.includes(id)):[...new Set([...cfg.ids,...ids])];update()
 };
 $('#pool').onclick=e=>{
  const fav=e.target.closest('[data-star]');if(fav)return favorite(fav);
  const bin=e.target.closest('[data-erase]');if(bin)return erase([getItem(bin.dataset.erase)]).catch(err=>toast(err.message));
  const b=e.target.closest('[data-pick]');if(!b)return;
  const id=+b.dataset.pick;
  if(cfg.ids.includes(id))cfg.ids=cfg.ids.filter(x=>x!==id);
  else{cfg.ids.push(id);position=cfg.ids.length-1}
  update()
 };
 refreshEditor=()=>{cfg.ids=cfg.ids.filter(getItem);const at=cfg.ids.indexOf(onScreen);if(at>=0)position=at;drawPool();list();if(at<0)play()};
 $('#empty').onclick=()=>{cfg.ids=[];update()};
 form.oninput=e=>{const el=e.target;if(!el.name)return;cfg[el.name]=el.type==='checkbox'?el.checked:+el.value;if(el.type==='range')el.previousElementSibling.textContent=el.value+'%';changed();style();if(el.name==='interval'||el.name==='imageSeconds'){list();schedule()}};
 form.onsubmit=async e=>{
  e.preventDefault();const btn=$('#commit'),scope=target,mode=slot;
  btn.disabled=true;
  try{
   loadState(await api('apply',{scope,slot:mode,cfg}));
   for(const t of ['both',...screens])if(t===scope||((scope==='both'||t==='both')&&!drafts.get(t+'/'+mode)?.dirty))drafts.delete(t+'/'+mode);
   if(form.isConnected)editor();toast('Cambios guardados')
  }catch(err){toast(err.message);btn.disabled=false}
 };
 style();drawPool();list();play();clockTick=setInterval(clock,30000)
}
api('list').then(r=>{loadState(r);$('#pages').onclick=e=>{if(e.target.dataset.page)go(e.target.dataset.page)};go('design')}).catch(e=>toast(e.message))
}
