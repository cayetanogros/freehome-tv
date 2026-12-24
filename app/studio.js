// Only metadata and the read-only pairing key persist. Remote media goes to the player.
(()=>{
 const address=()=>localStorage.studioUrl||BRAND.studio
 const endpoint=()=>address()+'/feed.php'
 const tv=typeof window.tizen==='undefined'?'LG':'Samsung'
 const originals=new Map(library)
 const links=new Map([...originals.values()].filter(v=>localFiles.has(v.id)).map(v=>[v.link,v]))
 let busy=false,last=''
 function update(data){
  if(data.tv!==tv||!Array.isArray(data.items)||!data.profiles)return
  const hash=JSON.stringify(data)
  if(last===hash)return
  const ids=new Map(),entries=new Map(),groups=new Map()
  for(const item of data.items){
   if(!item.url.startsWith('https://'))continue
   const image=item.type?item.type==='image':/\.(jpe?g|png|webp)$/i.test(new URL(item.url).pathname)
   const known=links.get(item.url),original=known?.type===(image?'image':'video')?known:null
   const id=original?original.id:'studio-'+item.id
   const group='studio:'+item.category
   groups.set(group,item.category);ids.set(item.id,id)
   const media=original||{credit:item.credit,url:item.url,type:image?'image':'video',thumb:typeof item.thumb==='string'&&item.thumb.startsWith('https://')?item.thumb:image?item.url:'marca.png'}
   entries.set(id,{...media,id,group,name:item.name})
  }
  library.clear();sections.clear()
  entries.forEach((v,k)=>library.set(k,v))
  groups.forEach((v,k)=>sections.set(k,v));personal()
  let restart=false,saverChanged=false
  for(const slot of ['wall','saver']){
   const cfg=data.profiles[slot]
   if(!cfg)continue
   const mapped=cfg.ids.map(n=>ids.get(n)).filter(Boolean)
   const signature=JSON.stringify([cfg.revision,mapped.map(id=>{const m=library.get(id);return m.type===(/\.(jpe?g|png|webp)$/i.test(new URL(m.url,location.href).pathname)?'image':'video')?m.url:[m.url,m.type]})])
   const key='studioVersion_'+slot
   if(pref[key]===signature)continue
   pref[key]=signature
   pref[slot]={...defaults(slot),...cfg,ids:mapped}
   if(slot==='saver')saverChanged=true
   if(slot==='wall'){
    pref.builtIn=!mapped.length
    if(pref.schedule)pref.schedule.enabled=false
    pref.gradient=cfg.shade;pref.gradientHeight=cfg.height
    restart=true
   }
  }
  save();last=hash
  if(cinema&&playing==='saver'){
   if(!saverChanged)return
   if(!pref.saver.idle||!pref.saver.ids.length){wake();return}
   runPlaylist('saver')
   showInfo(pref.saver)
   return
  }
  if(restart)runPlaylist('wall')
  if(saverChanged||!idleTimer)armIdle()
 }
 function canSync(){
  return !document.hidden&&(!cinema||playing==='saver')&&gallery.hidden&&editor.hidden&&!scheduleDraft&&!draft
 }
 async function refresh(){
  if(!localStorage.studioKey||!address()||busy||!canSync())return
  busy=true
  try{
   const r=await fetch(endpoint(),{headers:{'X-Studio-Key':localStorage.studioKey},cache:'no-store'})
   if(!r.ok)return
   const data=await r.json()
   if(canSync()){
    update(data);localStorage.studioCatalog=JSON.stringify(data)
   }
  }catch{}finally{busy=false}
 }
 window.pairStudio=()=>{
  if(document.getElementById('studioPair'))return
  clearTimeout(idleTimer)
  const box=document.createElement('div')
  box.id='studioPair'
  box.style.cssText='position:fixed;inset:0;background:#101012fa;z-index:99999;display:grid;place-content:center;color:white;font-size:32px;text-align:center'
  box.innerHTML='<p>FreeHome TV Studio · '+tv+'</p><p>Dirección de tu panel</p><input aria-label="Dirección de tu panel" type="url" maxlength="200" autocomplete="off" spellcheck="false" placeholder="https://" style="background:white;color:black;font-size:34px;text-align:center;padding:16px;width:22em"><p>Introduce las 12 cifras de Studio → Ajustes</p><input aria-label="Código de vinculación" type="tel" inputmode="numeric" maxlength="12" style="background:white;color:black;font-size:44px;text-align:center;padding:20px"><button type="button" style="display:block;position:static;width:100%;height:auto;margin:32px 0 0;padding:20px;font-size:34px;border:none;border-radius:16px">Vincular</button><p role="status">↑ ↓ Cambiar de campo · OK · Atrás para cancelar</p>'
  const [site,input]=box.querySelectorAll('input'),confirm=box.querySelector('button'),stops=[site,input,confirm],before=document.activeElement,msg=box.lastChild
  site.value=address()||''
  function paint(){
   const on=document.activeElement===confirm
   confirm.style.background=on?'#e5c494':'#39393e'
   confirm.style.color=on?'#101012':'white'
   confirm.style.outline=on?'4px solid white':'none'
  }
  function close(){window.removeEventListener('keydown',handle,true);box.remove();before?.focus();armIdle()}
  async function submit(){
   if(input.readOnly||!box.isConnected)return
   let host
   try{host=new URL(/^[a-z]+:\/\//i.test(site.value.trim())?site.value.trim():'https://'+site.value.trim())}catch{}
   if(host?.protocol!=='https:'){msg.textContent='Escribe la dirección de tu panel. Debe usar https://';site.focus();return}
   if(!/^\d{12}$/.test(input.value)){msg.textContent='Introduce las 12 cifras';input.focus();return}
   const base=host.origin
   input.readOnly=site.readOnly=true;confirm.textContent='Vinculando…';msg.textContent='Espera un momento'
   const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),15000)
   try{
    const r=await fetch(base+'/feed.php',{method:'POST',body:new URLSearchParams({tv,code:input.value}),signal:ctrl.signal})
    if(r.status===403){msg.textContent='Código incorrecto o caducado. Genera otro en Studio.';return}
    const data=await r.json()
    if(!r.ok||!data.key)throw Error()
    localStorage.studioUrl=base;localStorage.studioKey=data.key
    close();hint.textContent='Studio vinculado'
    if(typeof tvMessage==='function')tvMessage('Studio vinculado')
    refresh()
   }catch{msg.textContent='No se pudo vincular. Comprueba la conexión y vuelve a intentarlo.'}
   finally{clearTimeout(timeout);input.readOnly=site.readOnly=false;confirm.textContent='Vincular'}
  }
  function handle(e){
   e.stopImmediatePropagation()
   const k=e.keyCode
   if(input.readOnly){e.preventDefault();return}
   if([461,10009,27].includes(k)){e.preventDefault();close();return}
   const at=stops.indexOf(document.activeElement)
   if(k===13&&at===2){e.preventDefault();if(!e.repeat)submit();return}
   if([38,40,65376,13].includes(k)){
    e.preventDefault()
    if(!e.repeat)stops[Math.max(0,Math.min(2,at+(k===38?-1:1)))].focus()
   }
  }
  site.onblur=input.onblur=()=>setTimeout(()=>{if(box.isConnected&&document.activeElement===document.body)confirm.focus()},0)
  site.onfocus=input.onfocus=confirm.onfocus=paint
  confirm.onclick=submit
  document.body.appendChild(box);window.addEventListener('keydown',handle,true);(site.value?input:site).focus();paint()
 }
 try{if(localStorage.studioKey&&localStorage.studioCatalog)update(JSON.parse(localStorage.studioCatalog))}catch{}
 refresh();setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh)
})()
