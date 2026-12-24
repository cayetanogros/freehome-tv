const stage=$('#stage'),editor=$('#editor'),urlField=$('#link'),notice=$('#notice')
const choices=Array.from(editor.querySelectorAll('button'))
let kind='',current=null,loading=null,preview=null,previewURL=''
// Keep the outgoing layer opaque until the new frame covers it.
let outgoing=null,mixTimer
function finishMix(){
 cancelAnimationFrame(mixTimer)
 if(!outgoing)return
 const old=outgoing;outgoing=null
 if(current){current.style.transition='none';current.style.opacity='1';void current.offsetWidth}
 discard(old)
}
function discard(el){
 if(!el)return
 clearTimeout(el.deadline);el.closeStream?.()

 el.onloadeddata=el.onseeked=el.onloadedmetadata=el.onended=el.ontimeupdate=el.onerror=el.onload=el.onplaying=null
 if(el.tagName==='VIDEO'){el.pause();el.removeAttribute('src');el.load()}
 el.remove()
}
// Video to video: only one can play, so dissolve into the first picture of the
// next one, start it underneath and uncover it once it moves.
let veil=null
function dropVeil(){
 if(!veil)return
 const v=veil;veil=null
 v.dead=true;cancelAnimationFrame(v.raf);clearTimeout(v.timer);v.el?.remove()
}
function rampVeil(v,from,to,seconds,curve,done){
 let start
 function step(now){
  if(v.dead)return
  start??=now
  const t=Math.min(1,(now-start)/(seconds*1000||1))
  const x=curve===0?t:curve===1?t*t*(3-2*t):.5-.5*Math.cos(Math.PI*t)
  v.el.style.opacity=String(from+(to-from)*x)
  if(t<1)v.raf=requestAnimationFrame(step)
  else done()
 }
 v.raf=requestAnimationFrame(step)
}
function veilTo(url,hooks,next){
 dropVeil()
 const v=veil={}
 function show(still){
  if(v.dead||v.el)return
  clearTimeout(v.timer)
  // Without a picture (unknown format, no decoder) pass through black.
  v.el=still||document.createElement('div')
  v.el.className='veil';v.el.style.opacity='0'
  stage.appendChild(v.el)
  rampVeil(v,0,1,hooks.fade??3,hooks.curve,()=>{v.hold=true;next();v.hold=false})
 }
 v.timer=setTimeout(show,5000)
 firstFrame(url).then(show,()=>show())
}
function liftVeil(el){
 const v=veil
 if(!v?.el)return
 function wait(){
  if(v.dead)return
  if(current===el&&(el.currentTime<.1||el.readyState<2)){v.raf=requestAnimationFrame(wait);return}
  rampVeil(v,1,0,.7,2,()=>{if(veil===v)dropVeil()})
 }
 wait()
}
function cancelLoading(){finishMix();if(!veil?.hold)dropVeil();discard(loading);loading=null}
function resetBackground(){
 cancelLoading();discard(current);current=null
 delete pref.media
}
let mediaWarning='',previousHint=''
function showMediaError(url){
 if(!mediaWarning||hint.textContent!==mediaWarning)previousHint=hint.textContent
 mediaWarning=tr(url.startsWith('media/')?'No se pudo reproducir el archivo local · '+url.split('/').pop():'No se pudo reproducir el fondo en línea · Revisa el enlace en Ajustes → Apariencia')
 hint.textContent=mediaWarning
}
function clearMediaError(){
 if(mediaWarning&&hint.textContent===mediaWarning)hint.textContent=previousHint
 mediaWarning=''
}
function requestMedia(type,url,trial,hooks={}){
 cancelLoading()

 if(!trial&&current?.tagName==='VIDEO'&&type==='video'){
  if(hooks.mix&&!hooks.cut&&!hooks.veiled){veilTo(url,hooks,()=>requestMedia(type,url,trial,{...hooks,veiled:true}));return}
  discard(current);current=null
 }
 const el=document.createElement(type==='video'?'video':'img')
 loading=el
 el.referrerPolicy='no-referrer'
 const mix=hooks.mix&&current
 el.hidden=!!trial
 if(mix)current.style.zIndex='1'
 stage.appendChild(el)
 function fail(){
  if(loading!==el)return
  cancelLoading()
  if(trial)notice.textContent='No se pudo abrir. Comprueba el enlace directo y el formato.'
  else {showMediaError(url);hooks.failed?.()}
 }
 function ready(){
  if(loading!==el)return
  clearTimeout(el.deadline)
  loading=null
  el.onload=el.onplaying=el.onloadeddata=el.onseeked=null
  el.hidden=false
  if(trial){
   preview=el;previewURL=url
   if(current){current.hidden=true;if(current.pause)current.pause()}
   notice.textContent='Vista previa · Pulsa OK para guardar'
   choices[1].focus()
  }else{
   if(mix&&current){
    outgoing=current;current=el
    // Fade the graphics layer above the fully opaque video surface.
    el.style.opacity='1'
    outgoing.style.zIndex='1'
    const duration=1000*(hooks.fade??3),curve=hooks.curve??2
    const old=outgoing
    old.style.transition='none';old.style.opacity='1'
    let start
    function dissolve(now){
     if(old!==outgoing||current!==el)return
     if(start===undefined){
      if(el.tagName==='VIDEO'&&(el.currentTime<.12||el.readyState<2)){
       mixTimer=requestAnimationFrame(dissolve);return
      }
      start=now
     }
     const t=Math.min(1,(now-start)/duration)
     const alpha=curve===0?t:curve===1?t*t*(3-2*t):.5-.5*Math.cos(Math.PI*t)
     old.style.opacity=String(1-alpha)
     if(t<1)mixTimer=requestAnimationFrame(dissolve)
     else finishMix()
    }
    mixTimer=requestAnimationFrame(dissolve)
   }else{discard(current);current=el;el.style.opacity=''}
   liftVeil(el)
   clearMediaError()
   hooks.ready?.(el)
  }
  if(hooks.sequence)return
  el.onerror=()=>{
   if(el===preview){undoPreview();notice.textContent='La reproducción se ha interrumpido'}
   else if(el===current){discard(el);current=outgoing;if(current){current.style.transition="none";current.style.opacity="1"}outgoing=null;cancelAnimationFrame(mixTimer);showMediaError(url);hooks.failed?.()}
  }
 }
 el.onerror=fail
 el.deadline=setTimeout(fail,url.startsWith("media/")?5000:20000)
 if(type==='video'){
  el.muted=true;el.defaultMuted=true;el.loop=hooks.loop!==false;el.playsInline=true
  const visible=()=>{if(!el.seeking&&!el.paused&&el.readyState>=2)ready()}
  el.onplaying=el.onseeked=el.onloadeddata=visible
  if(hooks.sequence){
   if(streamPlaylist(el,url,visible,hooks.sequence))return
   hooks.sequence.fallback(el);return
  }
  if(playContinuous(el,url,visible,fail))return
  el.src=url
  el.play().then(visible,fail)
 }else{el.onload=ready;el.src=url}
}
function undoPreview(){
 cancelLoading();discard(preview);preview=null
 if(current){current.hidden=false;if(current.play)current.play().catch(()=>{})}
}
function editBackground(type,incoming){
 kind=type
 editor.hidden=false
 $('#panel').hidden=true
 $('#title').textContent=type==='video'?'Vídeo de fondo':'Imagen de fondo'
 notice.textContent='Enlace directo HTTPS · '+(type==='video'?'MP4 sin sonido, en bucle':'JPG, PNG o WebP')
 urlField.value=incoming||(pref.links||{})[kind]||'https://'
 if(urlField.value==='https://')urlField.focus()
 else choices[0].focus()
}
function closeEditor(){
 undoPreview()
 editor.hidden=true;$('#panel').hidden=false
 render();if(tab===SETTINGS)focusOption();else grid.firstChild.focus()
}
choices[0].onclick=()=>{
 let u
 try{u=new URL(urlField.value.trim())}catch{}
 if(!u||u.protocol!=='https:'||u.username||u.password){
  notice.textContent='Introduce un enlace completo que empiece por https://';return
 }
 undoPreview()
 notice.textContent='Cargando vista previa…'
 requestMedia(kind,u.href,true)
}
choices[1].onclick=()=>{
 if(!preview||previewURL!==urlField.value.trim()&&previewURL!==new URL(urlField.value.trim()).href){
  notice.textContent='Comprueba el fondo con Vista previa antes de guardar';return
 }
 discard(current);current=preview;preview=null
 pref.links=Object.assign({},pref.links,{[kind]:previewURL})
 stopWall();pref.builtIn=false;pref.media=kind;save();closeEditor()
}
choices[2].onclick=closeEditor
urlField.oninput=()=>{undoPreview();notice.textContent='Pulsa Vista previa para comprobar el enlace'}
function editorKey(e){
 const k=e.keyCode,b=document.activeElement,i=choices.indexOf(b)
 if(k===461||k===27||k===1001){e.preventDefault();closeEditor();return}
 if(b===urlField){
  if(k===13||k===40){e.preventDefault();lastOK=Date.now();choices[0].focus()}
  return
 }
 if(k===13){e.preventDefault();lastOK=Date.now();if(!e.repeat&&i>=0)b.click();return}
 if(k>=37&&k<=40){
  e.preventDefault()
  if(k===38)urlField.focus()
  else (choices[i+(k===37?-1:k===39?1:0)]||choices[0]).focus()
 }
}
document.addEventListener('visibilitychange',()=>{
 const el=preview||current
 if(!el||!el.play)return
 if(document.hidden)el.pause()
 else el.play().catch(()=>{})
})
if(!pref.builtIn&&!pref.wall?.ids.length&&pref.media&&pref.links?.[pref.media])requestMedia(pref.media,pref.links[pref.media],false)
