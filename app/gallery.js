const gallery=$('#gallery'),tools=$('#tools'),kindBox=$('#kinds'),groups=$('#groups'),cards=$('#cards'),poster=$('#poster'),caption=$('#gallery footer')
const library=new Map(),localFiles=new Set(),sections=new Map()
const inLanguage=v=>typeof v==='string'?v:v?.[LANG]
for(const c of bundled.collections){
 sections.set(c.id,inLanguage(c.name))
 for(const entry of [...(c.videos||[]),...(c.images||[])]){
  const file=entry.file
  localFiles.add(file)
  library.set(file,{id:file,type:/\.mp4$/.test(file)?'video':'image',link:BRAND.media+file,url:'media/'+file,thumb:'media/'+entry.thumbnail,group:c.id,name:inLanguage(entry.name),credit:entry.credit||''})
 }
}
function personal(){
 library.delete('own-image');library.delete('own-video');sections.delete('own')
 for(const type of ['image','video']){
  const url=pref.links?.[type]
  if(!url)continue
  sections.set('own','Personales')
  library.set('own-'+type,{id:'own-'+type,url,type,group:'own',thumb:type==='image'?url:'marca.png',name:type==='image'?'Mi imagen':'Mi vídeo'})
 }
}
personal()
const fits=['cover','contain','fill'],fitNames=['Rellenar','Ajustar','Estirar'],colors=['#000000','#101d30','#403d39','#ffffff'],colorNames=['Negro','Azul','Gris','Blanco']
const intervals=[-1,30,60,300,600,900,1800,3600],idleTimes=[0,15,30,60,90,120]
const duration=n=>n===-1?'Al terminar':!n?'Desactivado':n<60?n+' s':n/60+' min'
const defaults=mode=>({ids:[],imageSeconds:15,dim:60,fade:1.5,curve:2,clock:false,date:false,weather:false,interval:60,idle:mode==='saver'?60:0,shuffle:false,fit:0,color:0,height:mode==='saver'?100:(pref.gradientHeight??100),shade:mode==='saver'?10:(pref.gradient??100)})
let previewItem,mode,settings,section,rows=[],cinema=false,playing=null,clockTimer,idleTimer,focusBefore,blocked=0
const positions={wall:0,saver:0}
function styleStage(cfg){
 stage.className=cfg?'custom':''
 stage.style.backgroundColor=cfg?colors[cfg.color]:''
 stage.style.setProperty('--height',(cfg?.height??pref.gradientHeight??100)+'%')
 stage.style.setProperty('--fit',cfg?fits[cfg.fit]:'cover')
 stage.style.setProperty('--shade',cfg?cfg.shade/100:(pref.gradient??100)/100)
}
let runningScene=null,playEpoch=0,progressTimer
function stopTransitions(){
 playEpoch++;clearInterval(progressTimer)
 clearTimeout(clockTimer)
 if(current)current.onended=current.ontimeupdate=null
 cancelLoading()
}
function stopWall(){
 runningScene=null
 stopTransitions()
 clearTimeout(clockTimer);playing=null
 delete pref.wall
 styleStage(null)
}
function display(item,cfg,hooks={}){
 if(!item)return
 cancelLoading()
 if(current)current.onended=current.ontimeupdate=null
 styleStage(cfg)
 requestMedia(item.type,item.url,false,hooks)
}
function runPlaylist(which){
 stopTransitions()
 const epoch=playEpoch
 runningScene=which==='wall'?activeScene():null
 const cfg=runningScene?.wall||(which==='wall'&&pref.builtIn?null:pref[which]),items=cfg?.ids.map(id=>library.get(id)).filter(Boolean)||[]
 playing=which
 if(!items.length){
  playing=null;styleStage(null);cancelLoading();discard(current);current=null
  if(!pref.builtIn&&pref.media&&pref.links?.[pref.media])requestMedia(pref.media,pref.links[pref.media],false)
  return
 }
 const valid=()=>epoch===playEpoch&&playing===which&&!document.hidden
 const atEnd=cfg.interval===-1
 const stillMs=(cfg.imageSeconds||15)*1000
 const multiple=items.length>1
 let continuous=multiple&&items.every(i=>i.type==='video'&&loopIndex[i.url])
 let failures=0
 const tick=(advance=false)=>{
  if(!valid())return
  const now=Date.now(),key='rotation-'+which
  const signature=JSON.stringify([items.map(i=>i.id),cfg.shuffle,cfg.interval,stillMs])
  let state
  try{state=JSON.parse(localStorage.getItem(key))}catch{}
  const ms=atEnd?stillMs:cfg.interval*1000
  if(!state||state.signature!==signature||state.due>now+ms){
   state={signature,due:0,queue:[],index:-1}
  }
  function fillQueue(){
   if(!state.queue.length){
    const deck=items.map((_,i)=>i)
    if(cfg.shuffle){
     for(let i=deck.length-1;i>0;i--){
      const n=Math.floor(Math.random()*(i+1))
      ;[deck[i],deck[n]]=[deck[n],deck[i]]
     }
     if(deck.length>1&&deck[0]===state.index) [deck[0],deck[1]]=[deck[1],deck[0]]
    }
    state.queue=deck
   }
  }
  if(advance||state.index<0||(!atEnd&&now>=state.due)){
   fillQueue()
   state.index=state.queue.shift()
   state.due=now+ms
   localStorage.setItem(key,JSON.stringify(state))
  }
  positions[which]=state.index
  const item=items[state.index]
  let swapping=false, retried=false
  function change(){
   if(!valid()||swapping)return
   swapping=true;clearInterval(progressTimer)
   clearTimeout(clockTimer)
   tick(true)
  }
  function failed(){
   if(!valid())return
   if(multiple&&++failures<items.length)change()

  }
  const sequence={
   settings:cfg,
   interval:atEnd?loopIndex[item.url]?.[3]:cfg.interval,
   peek(){
    fillQueue()
    const index=state.queue[0]
    return {index,url:items[index].url}
   },
   commit(index){
    if(!valid())return
    state.index=index;state.queue.shift();state.due=Date.now()+ms
    positions[which]=index
    localStorage.setItem(key,JSON.stringify(state))
   },
   fallback(el){
    if(!valid()||(el!==loading&&el!==current))return
    continuous=false
    clearInterval(progressTimer)
    if(el===current)current=null
    if(el===loading)loading=null
    discard(el);tick(false)
   }
  }
  const start=()=>display(item,cfg,{
   sequence:continuous?sequence:null,
   mix:true,cut:cfg.dim===0,fade:cfg.fade,curve:cfg.curve,loop:!atEnd||!multiple,failed,
   ready(el){
    if(!valid())return
    failures=0
    clearInterval(progressTimer)
    if(item.type==='video'){
     let previous=el.currentTime,stuck=0
     progressTimer=setInterval(()=>{
      if(!valid()||loading||current!==el||preview||!editor.hidden)return
      if(el.ended&&atEnd&&multiple){change();return}
      if(el.currentTime!==previous){previous=el.currentTime;stuck=0;return}
      if(++stuck===2)el.play().catch(()=>{})
      if(stuck>=4){
       if(continuous){sequence.fallback(el);return}
       clearInterval(progressTimer);clearTimeout(clockTimer)
       if(!retried){retried=true;start()}
       else if(multiple)change()
       else el.load(),el.play().catch(()=>{})
      }
     },1000)
    }
    if(!multiple||continuous)return
    if(atEnd&&item.type==='video'){
     el.onended=change
     // Start early enough for the outgoing video to keep moving while it fades.
     el.ontimeupdate=()=>{
      const d=el.duration
      if(d<Infinity&&d-el.currentTime<=Math.min((cfg.fade??3)+.6,d/3))change()
     }
    }else{
     const delay=atEnd?stillMs:Math.max(0,state.due-Date.now())
     clockTimer=setTimeout(change,Math.max(0,delay))
    }
   }
  })
  start()
 }
 tick()
}
function restoreWall(){
 if(activeScene()||pref.wall?.ids.length||cinema||playing==='saver')runPlaylist('wall')
}
function armIdle(){
 if(document.getElementById("renewal")?.hidden===false)return
 clearTimeout(idleTimer)
 if(document.getElementById("studioPair"))return
 if(scheduleDraft||(typeof profilesBox!=="undefined"&&!profilesBox.hidden)||document.body.classList.contains("designing")||!pref.saver?.idle||!pref.saver.ids.length||document.hidden||cinema||!gallery.hidden||!editor.hidden||!phone.hidden||draft)return
 idleTimer=setTimeout(()=>playSaver(false),pref.saver.idle*1000)
}
function fullscreen(){
 stopTransitions()
 focusBefore=document.activeElement
 cinema=true;document.body.classList.add('cinema')
 clearTimeout(clockTimer);clearTimeout(idleTimer)
}
function playSaver(manual){
 if(!pref.saver?.ids.some(id=>library.has(id))){
  if(manual)openGallery('saver')
  return
 }
 fullscreen();runPlaylist('saver');showInfo(pref.saver)
}
function wake(){
 if(!cinema)return
 stopInfo()
 if(tuning){Object.assign(settings,tuning.before);tuning=null;bar.hidden=true}
 clearTimeout(clockTimer)
 document.body.classList.remove('cinema')
 restoreWall();cinema=false
 if(focusBefore?.isConnected)focusBefore.focus()
 armIdle()
}
let playbackPanel=false,previewDelay,previewTick,animatedCard
const allGroup='*'
// Igual que Studio: tipo (todo, vídeo, imagen) y después categorías de ese tipo.
const kinds=[['all','Ver todo'],['video','Vídeos'],['image','Imágenes'],['chosen','Elegidos']]
let galleryKind='all',groupKeys=[],savedSettings=''
function stopMini(){
 clearTimeout(previewDelay);clearInterval(previewTick)
 if(animatedCard)animatedCard.remove()
 animatedCard=null
}
function animateMini(b,item){
 stopMini()
 if(!localFiles.has(item.id)||item.type!=='video')return
 previewDelay=setTimeout(()=>{
  if(document.hidden||document.activeElement!==b||cinema)return
  const sheet=new Image()
  sheet.onload=()=>{
   if(document.hidden||document.activeElement!==b||cinema||!b.isConnected)return
   stopMini()
   const layer=document.createElement('i')
   layer.style.backgroundImage='url("'+sheet.src+'")'
   b.appendChild(layer);animatedCard=layer
   let f=0
   previewTick=setInterval(()=>{
    if(document.hidden||document.activeElement!==b||cinema){stopMini();return}
    f=(f+1)%24
    layer.style.backgroundPosition=(f%6)*20+'% '+Math.floor(f/6)*100/3+'%'
   },125)
  }
  sheet.src='previews/'+item.id.split('/').pop().replace(/\.mp4$/i,'.jpg')
 },850)
}
function saveGallery(){
 leaveBox.hidden=true
 if(mode==='scene'){
  if(!settings.ids.length){caption.textContent='Selecciona al menos un fondo.';return}
  selectedScene.wall=settings
  leaveGallery();return
 }
 if(mode==='wall'){pref.builtIn=!settings.ids.length;pref.gradient=settings.shade;pref.gradientHeight=settings.height}
 if(mode==='wall'&&!settings.ids.length){if(pref.wall?.ids.length)resetBackground();stopWall()}
 else pref[mode]=settings
 save()
 if(mode==='wall')runPlaylist('wall')
 leaveGallery()
}
// Back never drops a selection silently.
const leaveBox=document.createElement('aside')
let leaveFocus=null
leaveBox.id='leaveBox';leaveBox.hidden=true
leaveBox.setAttribute('role','dialog');leaveBox.setAttribute('aria-label','Cambios sin guardar')
leaveBox.innerHTML='<h2>¿Guardar los cambios?</h2><p></p>'
for(const [label,action] of [['Guardar',saveGallery],['Salir sin guardar',()=>leaveGallery()],['Seguir eligiendo',()=>closeLeave()]]){
 const b=button(leaveBox,label,action);b.className='choice'
}
gallery.appendChild(leaveBox)
function closeLeave(){leaveBox.hidden=true;if(leaveFocus?.isConnected)leaveFocus.focus()}
function askLeave(){
 if(JSON.stringify(settings)===savedSettings){leaveGallery();return}
 stopMini();leaveFocus=document.activeElement
 leaveBox.querySelector('p').textContent=settings.ids.length?settings.ids.length+(settings.ids.length===1?' elemento elegido':' elementos elegidos'):'No hay nada elegido'
 leaveBox.hidden=false;leaveBox.querySelector('button').focus()
}
function openGallery(which){
 playbackPanel=false
 clearTimeout(idleTimer)
 personal()
 mode=which
 settings=Object.assign(defaults(mode),mode==='scene'?selectedScene.wall:pref[mode])
 settings.ids=settings.ids.filter(id=>library.has(id))
 previewItem=settings.ids[0]
 section=allGroup;galleryKind='all'
 savedSettings=JSON.stringify(settings)
 gallery.hidden=false
 drawGallery(3,0)
}
function leaveGallery(){
 leaveBox.hidden=true
 stopMini();playbackPanel=false
 gallery.hidden=true
 poster.removeAttribute('src')
 if(mode==='scene'){mode=null;drawSchedule();return}
 render();if(tab===SETTINGS)focusOption();else grid.firstChild.focus()
 armIdle()
}
function drawGallery(r,col){
 stopMini()
 gallery.classList.toggle('playback',playbackPanel)
 const columns=4
 tools.className=''
 rows=[[]]
 tools.innerHTML=kindBox.innerHTML=groups.innerHTML=cards.innerHTML=''
 $('#gallery h1').textContent=playbackPanel?'Reproducción':mode==='scene'?selectedScene.name:mode==='wall'?'Galería':'Galería · Salvapantallas'
 const info=document.createElement('span')
 info.textContent=settings.ids.length+(settings.ids.length===1?' seleccionado · ':' seleccionados · ')+(settings.ids.length>1?(settings.interval===-1?'Cambio al terminar':'Rotación cada '+duration(settings.interval)):'Sin rotación')
 $('#gallery h1').appendChild(info)
 const ofKind=(i,k=galleryKind)=>k==='all'||(k==='chosen'?!!i&&settings.ids.includes(i.id):i?.type===k)
 const pool=Array.from(library.values()).filter(i=>ofKind(i))
 groupKeys=[allGroup,...Array.from(sections.keys()).filter(g=>pool.some(i=>i.group===g))]
 if(!groupKeys.includes(section))section=allGroup
 const items=pool.filter(i=>section===allGroup||i.group===section)
 if(galleryKind==='chosen')items.sort((a,b)=>settings.ids.indexOf(a.id)-settings.ids.indexOf(b.id))
 const highlighted=items.find(i=>i.id===previewItem)||items.find(i=>settings.ids.includes(i.id))||items[0]
 poster.src=highlighted?.thumb||'marca.png'
 function add(label,fn,cls=''){
  const b=button(tools,label,()=>{r=rows.findIndex(row=>row.includes(b));col=rows[r].indexOf(b);fn()});b.className=cls
  if(rows[rows.length-1].length===(playbackPanel?2:5))rows.push([])
  rows[rows.length-1].push(b)
 }
 function cycle(label,key,values,format){
  add(label+' · '+format(settings[key]),()=>{
   settings[key]=values[(values.indexOf(settings[key])+1)%values.length]
   drawGallery(r,col)
  })
 }
 function previewFull(){
  fullscreen()
  display(highlighted,settings,{mix:true,cut:settings.dim===0,fade:settings.fade,curve:settings.curve})
  if(mode==='saver')showInfo(settings)
 }
 if(playbackPanel){
 cycle('Cambiar', 'interval',intervals,duration)
 if(settings.interval===-1&&settings.ids.some(id=>library.get(id)?.type==='image'))cycle('Cada imagen','imageSeconds',[5,10,15,20,30,60,120,300,600],duration)
 cycle('Orden','shuffle',[false,true],v=>v?'Aleatorio':'Selección')
 cycle('Ajuste','fit',[0,1,2],v=>fitNames[v])
 cycle('Relleno','color',[0,1,2,3],v=>colorNames[v])
 add('Degradado · '+settings.shade+' % / '+settings.height+' %',()=>{
  tuning={before:{shade:settings.shade,height:settings.height}}
  fullscreen()
  display(highlighted,settings)
  showShade()
 })
 if(mode==='saver')cycle('Inactividad','idle',idleTimes,duration)
 if(mode==='saver'){
  const yes=v=>v?'Sí':'No'
  cycle('Hora','clock',[false,true],yes)
  cycle('Fecha','date',[false,true],yes)
  cycle('Tiempo','weather',[false,true],yes)
 }
 cycle('Fundido','fade',[.5,1,1.5,2,2.5,3,3.5,4,4.5,5],v=>String(v).replace('.',',')+' s')
 cycle('Oscurecer','dim',[0,20,40,50,60,65,70,80],v=>v?v+' %':'Corte directo')
 cycle('Curva','curve',[0,1,2],v=>['Lineal','Suave','Cinematográfica'][v])
 add('Probar fundido',()=>{
  const selected=settings.ids.map(id=>library.get(id)).filter(Boolean)
  const [a,b]=selected.length>=2?selected:[highlighted,items.find(i=>i!==highlighted)||[...library.values()].find(i=>i!==highlighted)]
  if(!a||!b)return
  fullscreen()
  const token=playEpoch
  if(loopIndex[a.url]&&loopIndex[b.url]){
   let next=b
   display(a,settings,{sequence:{
    settings,interval:loopIndex[a.url][3],peek:()=>({url:next.url}),commit(){next=next===b?a:b},
    fallback(el){if(loading===el)loading=null;if(current===el)current=null;discard(el);if(token===playEpoch)wake()}
   },ready(el){el.currentTime=Math.max(0,loopIndex[a.url][3]-4)}})
   if(mode==='saver')showInfo(settings)
   return
  }
  display(a,settings,{mix:true,fade:.5,ready(){
   if(token!==playEpoch)return
   clockTimer=setTimeout(()=>{
    if(token===playEpoch)display(b,settings,{mix:true,cut:settings.dim===0,fade:settings.fade,curve:settings.curve})
   },1700)
  }})
  if(mode==='saver')showInfo(settings)
 })
 add('Vista previa',previewFull)
 add('Volver a la galería',()=>{playbackPanel=false;drawGallery(0,0)},'apply')
 caption.textContent='OK para cambiar · Atrás para volver · Guarda los cambios en la galería'
 const row=rows[r]||rows[0]
 row[Math.min(col,row.length-1)].focus()
 return
 }
 add('Reproducción',()=>{playbackPanel=true;drawGallery(0,0)})
 add('Vista previa',previewFull)
 const complete=items.length>0&&items.every(item=>settings.ids.includes(item.id))
 add(complete?'Desmarcar grupo':section===allGroup&&galleryKind==='all'?'Seleccionar todo':'Seleccionar grupo',()=>{
  const ids=new Set(items.map(item=>item.id))
  settings.ids=complete?settings.ids.filter(id=>!ids.has(id)):Array.from(new Set([...settings.ids,...ids]))
  drawGallery(0,2)
 })
 add('Quitar selección',()=>{settings.ids=[];drawGallery(r,col)})
 add(mode==='scene'?'Aceptar':'Guardar',saveGallery,'apply')
 rows=rows.filter(row=>row.length)
 const types=[],categories=[]
 rows.push(types,categories)
 for(const [key,name] of kinds){
  const n=settings.ids.filter(id=>ofKind(library.get(id),key)).length
  const b=button(kindBox,name+(n?' · '+n:''),()=>{galleryKind=key;if(key==='all')section=allGroup;drawGallery(3,0)})
  if(galleryKind===key)b.className='chosen'
  types.push(b)
 }
 for(const key of groupKeys){
  const n=settings.ids.filter(id=>{const m=library.get(id);return m?.group===key&&ofKind(m)}).length
  const b=button(groups,(key===allGroup?'Todas las categorías':sections.get(key))+(n?' · '+n:''),()=>{section=key;drawGallery(3,0)})
  if(section===key)b.className='chosen'
  categories.push(b)
 }
 items.forEach((item,i)=>{
  if(i%columns===0)rows.push([])
  const chosen=settings.ids.includes(item.id)
  const b=button(cards,'',()=>{
   settings.ids=chosen?settings.ids.filter(x=>x!==item.id):settings.ids.concat(item.id)
   drawGallery(3+Math.floor(i/columns),i%columns)
  })
  b.className=chosen?'chosen':''
  b.setAttribute('aria-pressed',String(chosen));b.onblur=stopMini
  const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.src=item.thumb;img.alt=''
  const title=document.createElement('span');title.textContent=(item.type==='image'?'Imagen · ':'Vídeo · ')+item.name
  const mark=document.createElement('b');mark.textContent=chosen?String(settings.ids.indexOf(item.id)+1):''
  b.append(img,title,mark)
  b.onfocus=()=>{
   previewItem=item.id;poster.src=item.thumb
   const line=Math.floor(i/columns)
   const step=cards.children[columns]?.offsetTop-cards.children[0].offsetTop
   cards.scrollTop=step?Math.max(0,line-1)*step:0
   animateMini(b,item)
   caption.textContent=(item.credit?item.credit+'   /   ':'')+(i+1)+' de '+items.length+'   /   OK para '+(chosen?'quitar':'elegir')+' · Atrás para guardar o salir'
  }
  rows[rows.length-1].push(b)
 })
 caption.textContent=(items.length?'':'No hay contenido en esta sección   /   ')+'OK para elegir · Atrás para guardar o salir'+(mode==='saver'?' · Tiempo por Open-Meteo':'')
 const row=(r>2?rows[Math.min(r,rows.length-1)]:rows[r])||categories
 row[Math.min(col,row.length-1)].focus()
}
const bar=document.createElement('aside')
bar.id='shadeBar'
bar.hidden=true
bar.innerHTML='<strong id="opacityValue"></strong>← → Opacidad<div><i id="opacityLine"></i></div><strong id="heightValue"></strong>↑ ↓ Altura desde abajo<div><i id="heightLine"></i></div><small>OK para aceptar · Atrás para cancelar</small>'
document.body.appendChild(bar)
let tuning=null
function showShade(){
 bar.hidden=false
 $('#opacityValue').textContent=settings.shade+' %'
 $('#opacityLine').style.width=settings.shade+'%'
 $('#heightValue').textContent=settings.height+' %'
 $('#heightLine').style.width=settings.height+'%'
 stage.style.setProperty('--shade',settings.shade/100)
 stage.style.setProperty('--height',settings.height+'%')
}
function galleryKey(e){
 if(tuning){
  e.preventDefault()
  const k=e.keyCode
  if(k===38||k===40){
   settings.height=Math.min(100,Math.max(0,settings.height+(k===38?5:-5)))
   showShade()
  }else if(k===37||k===39){
   settings.shade=Math.min(100,Math.max(0,settings.shade+(k===37?-5:5)))
   showShade()
  }else if(!e.repeat&&[461,27,1001,13].includes(k)){
   if(k!==13)Object.assign(settings,tuning.before)
   tuning=null;bar.hidden=true;wake();drawGallery(3,0)
   caption.textContent='Pulsa Guardar para aplicar los cambios'
   lastOK=Date.now()
  }
  return true
 }
 if(cinema){wake();blocked=Date.now()+400;e.preventDefault();return true}
 if(Date.now()<blocked){e.preventDefault();return true}
 setTimeout(armIdle,0)
 if(gallery.hidden)return false
 e.preventDefault()
 const b=document.activeElement
 if(!leaveBox.hidden&&e.type!=='click'){
  const k=e.keyCode,choices=[...leaveBox.querySelectorAll('button')],at=choices.indexOf(b)
  if(e.repeat)return true
  if([461,27,1001].includes(k))closeLeave()
  else if(k===13){lastOK=Date.now();(choices[at]||choices[0]).click()}
  else if(k===38||k===40)choices[Math.max(0,Math.min(choices.length-1,at+(k===38?-1:1)))].focus()
  return true
 }
 if(e.type==='click'){if(Date.now()-lastOK>300&&gallery.contains(b))b.click();return true}
 const k=e.keyCode
 if([461,27,1001].includes(k)){
  if(e.repeat)return true
  if(playbackPanel){playbackPanel=false;drawGallery(0,0)}
  else askLeave()
  return true
 }
 if(k===13){lastOK=Date.now();if(!e.repeat&&gallery.contains(b))b.click();return true}
 const r=rows.findIndex(row=>row.includes(b))
 if(r<0)return true
 const c=rows[r].indexOf(b)
 const target=r+(k===38?-1:k===40?1:0),row=rows[target]
 if(!row)return true
 // Filas 1 (tipo) y 2 (categoría): ← → filtran al momento; al entrar se enfoca la opción activa.
 const filterRow=n=>!playbackPanel&&(n===1||n===2)
 if(target!==r&&filterRow(target)){(row.find(b=>b.classList.contains('chosen'))||row[0]).focus();return true}
 if(target!==r&&filterRow(r)){row[0].focus();return true}
 const col=k===37?c-1:k===39?c+1:Math.min(c,row.length-1)
 if(row[col]){
  if(filterRow(r)&&(k===37||k===39)){
   if(r===1){galleryKind=kinds[col][0];if(galleryKind==='all')section=allGroup}
   else section=groupKeys[col]
   drawGallery(r,col)
  }else row[col].focus()
 }
 return true
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stopMini();clearTimeout(idleTimer);stopTransitions()}
 else{if(cinema)wake();else if(activeScene()||pref.wall?.ids.length)runPlaylist('wall');armIdle()}
})
if(activeScene()||pref.wall?.ids.length)runPlaylist('wall')
else styleStage(null)
armIdle()
