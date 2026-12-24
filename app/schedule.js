// Local TV time. Each boundary belongs to the scene that starts there.
const scheduleBox=document.createElement('section')
scheduleBox.id='schedule'
scheduleBox.hidden=true
document.body.appendChild(scheduleBox)
const sceneColors=['#918acb','#efac78','#79c8c0','#dc8b75','#768fd3']
const twoDigits=n=>String(n).padStart(2,'0')
const sceneTime=m=>twoDigits(Math.floor(m/60))+':'+twoDigits(m%60)
function localMinute(d=new Date()){return d.getHours()*60+d.getMinutes()}
function sceneAt(list,minute){
 let active=list[list.length-1]
 for(const s of list){if(s.start>minute)break;active=s}
 return active
}
function activeScene(){
 const plan=pref.schedule
 if(!plan?.enabled||!plan.scenes.length)return null
 const s=sceneAt(plan.scenes,localMinute())
 return s.wall.ids.some(id=>library.has(id))?s:null
}
let editingBoundary,editingTime=false,timeBefore=0,scheduleDraft=null,selectedScene,sceneRow=0,sceneCol=0,sceneFocus=[],sceneConfirm=false,sceneNameInput=null
function exampleSchedule(){
 const scenes=[
  ['Madrugada',0,'espacio',4,5],['Amanecer',420,'paisaje',1,2],
  ['Día',540,'macro',1,2],['Atardecer',1080,'cine',3,7],['Noche',1320,'neon',1,3]
 ].map(([name,start,group,...nums])=>({name:tr(name),start,wall:{...defaults('wall'),ids:nums.map(n=>(group==='cine'?'cine':'default')+'/'+group+'-'+n+'.mp4'),interval:-1}}))
 return {enabled:false,scenes}
}
function openSchedule(){
 clearTimeout(idleTimer);personal()
 scheduleDraft=JSON.parse(JSON.stringify(pref.schedule||exampleSchedule()))
 selectedScene=sceneAt(scheduleDraft.scenes,localMinute())
 editingTime=false;sceneConfirm=false;sceneRow=sceneCol=0
 drawSchedule()
}
function closeSchedule(commit){
 if(commit){
  const before=pref.schedule
  pref.schedule=scheduleDraft
  try{save()}catch{pref.schedule=before;drawSchedule('No se pudo guardar. Comprueba el espacio disponible.');return}
 }
 scheduleDraft=null;scheduleBox.hidden=true
 if(commit){tab=0;runPlaylist('wall')}
 render()
 if(tab===SETTINGS)focusOption();else grid.firstChild.focus()
 armIdle()
}
function addScene(){
 const list=scheduleDraft.scenes
 const span=s=>(list[(list.indexOf(s)+1)%list.length].start-s.start+1440)%1440||1440
 let base=selectedScene
 if(span(base)<2)base=list.find(s=>span(s)>1)
 if(!base){drawSchedule('No hay minutos libres.');return}
 const start=(base.start+Math.floor(span(base)/2))%1440
 selectedScene={start,name:tr('Ambiente '+(list.length+1)),wall:JSON.parse(JSON.stringify(base.wall))}
 list.push(selectedScene);sceneRow=1;sceneCol=0
 drawSchedule('El nuevo ambiente hereda los fondos de la franja dividida.')
}
function adjustScene(dir){
 const list=scheduleDraft.scenes
 const next=list[(list.indexOf(selectedScene)+1)%list.length]
 const bound=editingTime?editingBoundary:sceneCol<=2?selectedScene:next
 const step=sceneCol%2?60:1
 let candidate=bound.start
 for(let i=0;i<1440/step;i++){
  candidate=(candidate+dir*step+1440)%1440
  if(!list.some(s=>s.start===candidate))break
 }
 bound.start=candidate
 drawSchedule()
}
function renameScene(){
 const input=document.createElement('input')
 input.type='text';input.maxLength=32;input.value=selectedScene.name
 input.setAttribute('aria-label','Nombre del ambiente')
 sceneNameInput=input;sceneFocus[1][0].replaceWith(input)
 input.focus();input.select()
 input.onblur=()=>{if(sceneNameInput===input)finishRename(true)}
}
function finishRename(commit){
 const input=sceneNameInput;sceneNameInput=null
 if(commit&&input.value.trim())selectedScene.name=input.value.trim()
 drawSchedule()
}
function drawSchedule(message){
 const list=scheduleDraft.scenes.sort((a,b)=>a.start-b.start)
 const i=list.indexOf(selectedScene),next=list[(i+1)%list.length],now=localMinute(),live=sceneAt(list,now)
 scheduleBox.hidden=false
 scheduleBox.innerHTML='<div class="sceneTitle"><h2>Fondos inteligentes</h2><span></span></div><div class="hours"></div><div class="dayline"></div><div class="scenes"></div><div class="details"></div><div class="commands"></div><footer></footer>'
 const q=s=>scheduleBox.querySelector(s)
 q('.sceneTitle span').textContent=sceneTime(now)+'   ·   '+(scheduleDraft.enabled?live.name:'Horario desactivado')
 const make=(parent,tag,text,cls='')=>{
  const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.appendChild(n);return n
 }
 for(const h of [0,6,12,18,24])make(q('.hours'),'span',twoDigits(h)+':00')
 const boundaries=[0,...list.map(s=>s.start).filter(Boolean)]
 boundaries.forEach((start,j)=>{
  const scene=sceneAt(list,start)
  const mark=make(q('.dayline'),'i','')
  mark.style.width=((boundaries[j+1]||1440)-start)/14.4+'%'
  mark.style.background=sceneColors[list.indexOf(scene)%5]
  mark.style.opacity=scene===selectedScene?'1':'.48'
 })
 make(q('.dayline'),'b','').style.left=now/14.4+'%'
 sceneFocus=[[],[],[]]
 const action=(parent,text,row,fn,cls)=>{
  const el=make(parent,'button',text,cls);el.onclick=fn;sceneFocus[row].push(el);return el
 }
 const first=Math.max(0,Math.min(i-2,list.length-5))
 list.slice(first,first+5).forEach((s,j)=>{
  const card=make(q('.scenes'),'button','',s===selectedScene?'selected':'')
  if(s===selectedScene)sceneFocus[0].push(card)
  const item=s.wall.ids.map(id=>library.get(id)).find(Boolean)
  const img=make(card,'img','');img.alt='';img.src=item?.thumb||'marca.png'
  make(card,'strong',s.name)
  make(card,'span',list.length===1?'Todo el día':sceneTime(s.start)+' – '+sceneTime(list[(first+j+1)%list.length].start))
  make(card,'i','').style.background=sceneColors[(first+j)%5]
 })
 const details=q('.details')
 const field=(title)=>{const box=make(details,'div','');make(box,'label',title);return box}
 action(field('Nombre'),selectedScene.name,1,renameScene)
 for(const [label,s] of [['Inicio',selectedScene],['Fin',editingTime&&sceneCol>2?editingBoundary:next]]){
  if(list.length===1&&s===next&&label==='Fin')continue
  const box=field(label)
  const parts=sceneTime(s.start).split(':')
  action(box,parts[0],1,()=>{editingTime=true;editingBoundary=s;timeBefore=s.start;drawSchedule()},'digit')
  make(box,'span',':')
  action(box,parts[1],1,()=>{editingTime=true;editingBoundary=s;timeBefore=s.start;drawSchedule()},'digit')
 }
 action(field('Contenido'), 'Galería · '+selectedScene.wall.ids.length,1,()=>{
  scheduleBox.hidden=true;openGallery('scene')
 })
 const commands=q('.commands')
 action(commands,scheduleDraft.enabled?'Horario activado':'Activar horario',2,()=>{scheduleDraft.enabled=!scheduleDraft.enabled;drawSchedule()},scheduleDraft.enabled?'enabled':'')
 action(commands,'+ Añadir',2,addScene)
 if(list.length>1)action(commands,sceneConfirm?'Confirmar borrado':'Eliminar',2,()=>{
  if(!sceneConfirm){sceneConfirm=true;drawSchedule('Pulsa OK otra vez para eliminar el ambiente.');return}
  list.splice(i,1);selectedScene=next;sceneConfirm=false;sceneRow=sceneCol=0;drawSchedule()
 })
 action(commands,'Cancelar',2,()=>closeSchedule(false))
 action(commands,'Guardar',2,()=>closeSchedule(true),'store')
 scheduleBox.classList.toggle('editingTime',editingTime)
 q('footer').textContent=message||(editingTime?'← → Ajustar    ·    OK para aceptar    ·    Atrás para deshacer':sceneRow===0?(i+1)+' de '+list.length+'    ·    ← → Elegir ambiente    ·    ↓ Editar    ·    Atrás para cancelar':sceneRow===1?'← → Elegir campo    ·    OK para editar    ·    El fin marca el inicio del siguiente ambiente':'Guarda para aplicar el horario. Al desactivarlo volverás a tu fondo habitual.')
 sceneCol=Math.min(sceneCol,sceneFocus[sceneRow].length-1)
 sceneFocus[sceneRow][sceneCol].focus()
}
function scheduleKey(e){
 if(scheduleBox.hidden)return false
 const k=e.type==='click'?13:e.keyCode,back=[461,27,1001].includes(k)
 if(sceneNameInput){
  if(k===13||back){e.preventDefault();lastOK=Date.now();finishRename(!back)}
  return true
 }
 e.preventDefault()
 if(editingTime){
  if(k===13||back){
   if(e.repeat)return true
   lastOK=Date.now();if(back)editingBoundary.start=timeBefore
   editingTime=false;drawSchedule()
  }else if([37,38,39,40].includes(k))adjustScene(k===37||k===40?-1:1)
  return true
 }
 if(back){if(sceneConfirm){sceneConfirm=false;drawSchedule()}else closeSchedule(false);return true}
 const list=scheduleDraft.scenes
 if(k===13){
  lastOK=Date.now();if(e.repeat)return true
  if(sceneRow===0){sceneRow=1;sceneCol=0;drawSchedule()}
  else sceneFocus[sceneRow][sceneCol].click()
  return true
 }
 sceneConfirm=false
 if(sceneRow===1&&sceneCol>0&&sceneCol<sceneFocus[1].length-1&&[33,34,427,428].includes(k)){
  adjustScene([33,427].includes(k)?1:-1);return true
 }
 if(k===38||k===40){sceneRow=Math.max(0,Math.min(2,sceneRow+(k===38?-1:1)));sceneCol=0}
 else if(k===37||k===39){
  const dir=k===37?-1:1
  if(sceneRow===0)selectedScene=list[(list.indexOf(selectedScene)+dir+list.length)%list.length]
  else sceneCol=Math.max(0,sceneCol+dir)
 }else return true
 drawSchedule();return true
}
setInterval(()=>{
 if(document.hidden||cinema||!gallery.hidden||!editor.hidden||!phone.hidden||scheduleDraft)return
 if(activeScene()!==runningScene)runPlaylist('wall')
},1000)
