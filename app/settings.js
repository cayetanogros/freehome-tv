// The three main destinations share one navigation rail. Editors keep their own views.
const SETTINGS=3, MANAGE=2, SORT=4
const settingGroups=[
 ['Favoritos','M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3L7.5 14 3 9.6l6.2-.9Z'],
 ['Pantalla de inicio','M3 11 12 3l9 8v10h-6v-7H9v7H3Z'],
 ['Apariencia','M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M16 8h.1'],
 ['Fondos inteligentes','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l4 2'],
 ['Salvapantallas','M3 4h18v13H3Z M12 17v3 M8 20h8 M12 7v7 M8.5 10.5h7'],
 ['Sistema','M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0']
]
let groupIndex=0,optionIndex=0
function focusOption(){
 const n=settingGroups.length
 optionIndex=Math.max(0,Math.min(optionIndex,grid.children.length-n-1))
 grid.children[n+optionIndex].focus()
}
function openGroup(index,option=-1){
 if(index!==2)choosingWall=false
 if(index!==5)portEdit=-1
 groupIndex=index;optionIndex=Math.max(0,option)
 tab=SETTINGS;draft=null;render()
 if(option<0)grid.children[index].focus()
 else focusOption()
}
function openSection(index,enter){
 choosingWall=false
 portEdit=-1
 if(index===2){openGroup(0);if(!enter)nav.children[2].focus();return}
 tab=index;render()
 if(enter)grid.firstChild.focus()
}
function openList(id){
 position=-1;tab=id;render();grid.firstChild.focus()
}
function drawSettings(){
 const n=settingGroups.length
 grid.className='preferences'
 grid.setAttribute('data-heading',settingGroups[groupIndex][0])
 settingGroups.forEach(([label,path],i)=>{
  const b=button(grid,label,()=>openGroup(i,0))
  b.className='category'+(i===groupIndex?' current':'')
  b.style.gridRow=String(i+1)
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="'+path+'" stroke="white" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  b.style.setProperty('--symbol','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")')
 })
 function add(label,action,value=''){
  const i=grid.children.length-n
  const b=button(grid,label,()=>{optionIndex=i;action()})
  b.className='option';b.style.gridRow=String(i+2)
  b.setAttribute('data-value',value)
 }
 function update(){save();render();focusOption()}
 const c=typeof config==='function'?config():{}
 switch(groupIndex){
  case 0:
   add('Gestionar favoritos',()=>openList(MANAGE),String(favorites().length))
   add('Ordenar favoritos',()=>openList(SORT))
   break
  case 1:
   add('Iconos y distribución',()=>startCustom(),c.count+' visibles')
   add('Hora, fecha y tiempo',()=>startCustom('clock'))
   add('Interfaz',()=>startCustom('ui'))
   add('Ciudad del tiempo',editPlace,weatherPlace()?.name||'Sin elegir')
   break
  case 2:
   if(choosingWall)return drawWallPicker(add)
   add('Elegir fondos',()=>openGallery('wall'),pref.wall?.ids.length?pref.wall.ids.length+' elegidos':'')
   add('Fondo',()=>{choosingWall=true;openGroup(2,wallIndex())},wallChoices[wallIndex()][0])
   add('Color de los iconos',()=>{
    pref.color=!pref.color;if(pref.minimal)pref.minimal.color=pref.color?0:1;update()
   },['Original','Blanco','Monocromo'][c.color])
   add('Perfiles visuales',()=>openProfiles())
   add('Desde el móvil',()=>startPhone())
   add('Imagen por enlace',()=>editBackground('image'))
   add('Vídeo por enlace',()=>editBackground('video'))
   if(!pref.builtIn&&!pref.schedule?.enabled&&pref.media&&!pref.wall?.ids.length)
    add('Recargar fondo',()=>requestMedia(pref.media,pref.links[pref.media],false))
   break
  case 3:
   add('Programar ambientes',()=>openSchedule(),pref.schedule?.enabled?'Activado':'Desactivado')
   break
  case 4:
   add('Elegir contenido',()=>openGallery('saver'),pref.saver?.ids.length?pref.saver.ids.length+' elegidos':'')
   add('Ver ahora',()=>playSaver(true))
   break
  case 5:
   if(portEdit>=0)return portOptions(add)
   add('Ajustes TV',()=>launch(['Ajustes TV','com.palm.app.settings']))
   add('Sesión de LG',()=>renewal.show())
   add('Acerca de FreeHome TV',()=>{hint.textContent='FreeHome TV 1.0.0  ·  github.com/cayetanogros/freehome-tv'},'1.0.0')
   inputs.forEach((a,i)=>add(a[0],()=>{portEdit=i;openGroup(5,0)},(portSettings(i).hidden?'Oculta · ':'')+(portSettings(i).name||'Configurar')))
   add('Vincular Studio',()=>window.pairStudio(),localStorage.studioKey?'Vinculado':'')
   add('Idioma',nextLanguage,LANGUAGE_NAMES[localStorage.language]||'Automático')
 }
 hint.textContent=['Añade, quita y ordena aplicaciones y entradas HDMI','Personaliza el inicio y previsualiza los cambios antes de guardarlos',pref.schedule?.enabled?'Los fondos inteligentes tienen prioridad sobre la galería':'Elige tus fondos, ajusta el degradado o recupera un perfil','Elige un fondo diferente para cada franja horaria','Elige contenido, tiempo de espera, reloj y meteorología','Configuración del televisor y estado de la sesión'][groupIndex]
}
function settingsArrow(k,i){
 const n=settingGroups.length
 if(choosingWall&&(k===37||k===38&&i===n))return closeWallPicker()
 if(portEdit>=0&&(k===37||k===38&&i===n))return exitPort()
 if(i<n){
  if(k===39)focusOption()
  if(k===38&&i===0||k===37)nav.children[2].focus()
  else if(k===38||k===40){
   const next=i+(k===38?-1:1)
   if(next<n)openGroup(next)
  }
 }else if(k===37)grid.children[groupIndex].focus()
 else if(k===38||k===40){
  optionIndex=i-n+(k===38?-1:1);focusOption()
 }
}

let portEdit=-1,portField=null
// Replaces the selected row with a text box. OK saves, Back cancels.
function editField(label,value,max,done){
 const field=document.createElement('input')
 field.type='text';field.maxLength=max;field.value=value
 field.setAttribute('aria-label',label)
 const row=grid.children[settingGroups.length+optionIndex]
 field.style.gridRow=row.style.gridRow
 portField=field;row.replaceWith(field)
 field.focus();field.select()
 field.finish=commit=>{
  if(portField!==field)return
  portField=null;done(commit,field.value.trim())
 }
 field.onblur=()=>field.finish(true)
}
function editPlace(){
 const current=weatherPlace()?.name||''
 editField('Ciudad del tiempo',current,60,async(commit,text)=>{
  const row=optionIndex
  openGroup(1,row)
  if(!commit||text===current)return
  if(!text){delete pref.place;save();openGroup(1,row);return}
  hint.textContent='Buscando ciudad…'
  let place=null,failed=false
  try{place=await findPlace(text)}catch{failed=true}
  if(place){
   pref.place=place;save();weatherData=null;retryAfter=0
   if(tab===SETTINGS&&groupIndex===1)openGroup(1,row)
  }
  hint.textContent=place?'Tiempo de '+place.name:failed?'No se pudo consultar el tiempo. Comprueba la conexión.':'No se encontró esa ciudad'
 })
}
const LANGUAGE_NAMES={es:'Español',en:'English'}
function nextLanguage(){
 const next={undefined:'es',es:'en'}[localStorage.language]
 if(next)localStorage.language=next;else localStorage.removeItem('language')
 location.reload()
}
const portIcons=['HDMI','PlayStation','Xbox','Apple TV','Ordenador','Consola','Decodificador']
const portPaths=['','M9 21V3l6 2q6 2 4 8l-3 1V9q0-2-2-2v13z M7 14L2 16q-2 2 5 3 M16 17l5-1q4 1-4 4','M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0 M5 6q8 1 14 12 M19 6Q11 7 5 18','M13 6q1-4 4-4 M20 9q-5 4 0 8-3 6-6 4l-2-.5L9 21Q4 20 4 12q0-6 6-5l2 1q5-3 8 1Z','M3 4h18v13H3Z M12 17v3 M7 21h10','M7 6h10q4 0 5 11 0 4-6-2H8q-6 6-6 2Q3 6 7 6Z M6 10h4M8 8v4 M15 11h.2M18 9h.2','M3 7h18v10H3Z M6 12h1m3 0h1m4 0h3']
function portSettings(i){return pref.ports?.[i]||{}}
function portLabel(i){return portSettings(i).name||inputs[i][0]}
function portImage(i){
 const path=portPaths[portSettings(i).icon]
 if(!path)return ''
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="'+path+'" stroke="white" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'
}
function exitPort(){
 const i=portEdit
 portField=null;portEdit=-1;openGroup(5,3+i)
}
function portOptions(add){
 const i=portEdit,p=portSettings(i)
 grid.setAttribute('data-heading',inputs[i][0])
 function change(data,index){
  if(!pref.ports)pref.ports={}
  pref.ports[i]={...p,...data};save();openGroup(5,index)
 }
 add('Nombre',()=>{
  editField('Nombre de '+inputs[i][0],portLabel(i),22,(commit,text)=>{
   if(commit)change({name:text},0)
   else openGroup(5,0)
  })
 },portLabel(i))
 add('Icono',()=>change({icon:((p.icon||0)+1)%portIcons.length},1),portIcons[p.icon||0])
 add('Mostrar en Entradas',()=>change({hidden:!p.hidden},2),p.hidden?'No':'Sí')
 add('Volver a Sistema',exitPort)
 hint.textContent='OK para editar o cambiar · Ocultar una entrada conserva su acceso en Favoritos'
}

let choosingWall=false
const wallChoices=[['Noche',1],['Bosque',2],['Ocaso',0],['Personalizado',null]]
function hasWall(){return !!(pref.wall?.ids.length||pref.media&&pref.links?.[pref.media])}
function wallIndex(){
 if(!pref.builtIn&&hasWall())return 3
 return wallChoices.findIndex(choice=>choice[1]===(pref.theme??0))
}
function closeWallPicker(){choosingWall=false;openGroup(2,1)}
function drawWallPicker(add){
 grid.setAttribute('data-heading','Fondo')
 const selected=wallIndex()
 wallChoices.forEach(([label,theme],i)=>{
  add(label,()=>{
   if(i===selected){closeWallPicker();return}
   if(theme===null&&!hasWall()){
    closeWallPicker();openGallery('wall');return
   }
   pref.builtIn=theme!==null
   if(pref.builtIn)pref.theme=theme
   save();runPlaylist('wall');closeWallPicker()
  },i===selected?'✓':i===3?(pref.wall?.ids.length?pref.wall.ids.length+' en galería':hasWall()?'Enlace':'Elegir en galería'):'')
 })
 hint.textContent=pref.schedule?.enabled?'Los fondos inteligentes tienen prioridad sobre esta elección':'OK para aplicar · Atrás para cancelar · Tu selección de la galería se conserva'
}
