const profilesBox=document.createElement('aside')
profilesBox.id='profiles'
profilesBox.hidden=true
document.body.appendChild(profilesBox)
let profileIndex=0,profileAction=0,confirmSlot=false
const profileKeysStored=['minimal','builtIn','theme','color','gradient','gradientHeight','wall','saver','media','links']
function openProfiles(){
 clearTimeout(idleTimer)
 profilesBox.hidden=false
 profileAction=0;confirmSlot=false
 drawProfiles()
}
function drawProfiles(){
 const saved=pref.profiles||[]
 profilesBox.innerHTML='<h2>Perfiles visuales</h2><p>Inicio, fondo y salvapantallas</p>'
 for(let i=0;i<5;i++){
  const row=document.createElement('div')
  row.className=i===profileIndex?'chosen':''
  const item=saved[i]
  const label=document.createElement('strong')
  label.textContent='Perfil '+(i+1)
  row.appendChild(label)
  const detail=document.createElement('span')
  detail.textContent=item?(item.wall?.ids.length||0)+' fondos · '+(item.minimal?.count||7)+' visibles':'Libre'
  row.appendChild(detail);profilesBox.appendChild(row)
 }
 const action=document.createElement('footer')
 const buttons=saved[profileIndex]?['Aplicar','Reemplazar','Eliminar']:['Guardar diseño actual']
 buttons.forEach((text,i)=>{
  const option=document.createElement('span')
  option.textContent=i===profileAction&&confirmSlot?'¿Confirmar?':text
  if(i===profileAction)option.className='chosen'
  action.appendChild(option)
 })
 profilesBox.appendChild(action)
 const help=document.createElement('p')
 help.textContent='↑ ↓ Perfil   ·   ← → Acción   ·   OK   ·   Atrás'
 profilesBox.appendChild(help)
}
function closeProfiles(){
 profilesBox.hidden=true
 armIdle()
}
function profileKeys(e){
 if(profilesBox.hidden)return false
 e.preventDefault()
 const k=e.type==='click'?13:e.keyCode
 const saved=pref.profiles||(pref.profiles=[])
 const item=saved[profileIndex]
 if([27,461,1001].includes(k)){
  if(confirmSlot){confirmSlot=false;drawProfiles()}else closeProfiles()
  return true
 }
 if(k===38||k===40){profileIndex=(profileIndex+(k===38?4:1))%5;profileAction=0;confirmSlot=false}
 if(item&&(k===37||k===39)){profileAction=(profileAction+(k===37?2:1))%3;confirmSlot=false}
 if(k===13&&!e.repeat){
  lastOK=Date.now()
  if(item&&profileAction===0){
   for(const key of profileKeysStored)delete pref[key]
   Object.assign(pref,JSON.parse(JSON.stringify(item)))
   save();personal();tab=0;closeProfiles();render();grid.firstChild.focus();runPlaylist('wall')
   return true
  }
  if(item&&!confirmSlot){confirmSlot=true;drawProfiles();return true}
  if(profileAction===2)saved[profileIndex]=null
  else{
   const snapshot={}
   for(const key of profileKeysStored)snapshot[key]=pref[key]
   saved[profileIndex]=JSON.parse(JSON.stringify(snapshot))
  }
  save();confirmSlot=false;profileAction=0
 }
 drawProfiles()
 return true
}
