const minimalDefaults={brand:0,brandSize:100,brandSide:0,menu:0,place:0,margin:9.6,accent:0,red:255,green:180,blue:80,indicator:3,motion:1,hide:0,timeOn:1,dateOn:1,weatherOn:0,align:0,zoom:100,size:100,shape:0,radius:34,gap:100,transparency:40,blur:2,color:0,names:0,back:3,count:7}
if(BRAND.accent){
 const [red,green,blue]=BRAND.accent.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16))
 Object.assign(minimalDefaults,{accent:4,red,green,blue})
}
const range=(start,end,step)=>Array.from({length:1+(end-start)/step},(_,i)=>start+i*step)
const fields=[
 ['back','Tarjetas',['Cristal','Sólido','Sin fondo','Color de marca']],
 ['size','Tamaño de logos',range(60,150,10)],
 ['count','Visibles',range(4,12,1),''],
 ['shape','Forma',['Rectángulo','Cuadrado','Círculo']],
 ['radius','Redondeo',[0,10,20,30,34,40,50,60,70,80,90,100]],
 ['gap','Separación',range(40,200,10)],
 ['transparency','Transparencia',range(0,100,5)],
 ['blur','Desenfoque',['Ninguno','Bajo','Medio','Alto']],
 ['color','Logotipos',['Original','Blanco','Monocromo']],
 ['names','Nombres',['Selección','Siempre','Nunca']]
]
const clockFields=[
 ['timeOn','Hora',['Oculta','Visible']],
 ['dateOn','Fecha',['Oculta','Visible']],
 ['weatherOn','Tiempo',['Oculto','Visible']],
 ['align','Posición',['Derecha','Centro','Izquierda']],
 ['zoom','Tamaño',range(70,150,10)]
]

const interfaceFields=[
 ['brand','Logotipo',['Oculto','Visible']],
 ['brandSize','Tamaño del logo',range(60,150,10)],
 ['brandSide','Posición del logo',['Izquierda','Centro','Derecha']],
 ['menu','Menú',['Al navegar','Siempre','Automático']],
 ['place','Favoritos',['Abajo','Centro','Arriba']],
 ['margin','Margen inferior',[6,8,9.6,10,12,14,16,18,20]],
 ['accent','Acento',['Blanco','Champán','Turquesa','Azul','Personalizado']],
 ['indicator','Selección',['Contorno','Luz','Ampliación','Contorno + zoom','Luz + zoom','Todo']],
 ['motion','Animaciones',['Sin animación','Suaves','Dinámicas']],
 ['hide','Autoocultar',['Nunca','5 s','10 s','15 s','30 s','1 min','2 min']]
]
const rgbFields=['Rojo','Verde','Azul'].map((name,i)=>[['red','green','blue'][i],name,range(0,255,5),''])
let inClock=false,inUI=false,menuTimer,hideTimer
function optionsList(){
 if(inUI)return editing.accent===4?[...interfaceFields,...rgbFields]:interfaceFields
 return inClock?clockFields:fields
}
function resetInterface(){
 clearTimeout(menuTimer);clearTimeout(hideTimer)
 const body=document.body,c=config()
 body.classList.remove('quiet')
 body.classList.add('recent')
 if(editing||document.hidden||tab!==0||cinema)return
 menuTimer=setTimeout(()=>body.classList.remove('recent'),3000)
 if(c.hide)hideTimer=setTimeout(()=>{
  if(!editing&&!cinema&&!document.hidden&&tab===0&&gallery.hidden&&editor.hidden&&phone.hidden&&grid.contains(document.activeElement))body.classList.add('quiet')
 },[0,5,10,15,30,60,120][c.hide]*1000)
}
function interfaceActivity(e){
 const asleep=document.body.classList.contains('quiet')
 setTimeout(resetInterface,0)
 if(!asleep||cinema)return false
 e.preventDefault();lastOK=Date.now();blocked=lastOK+350
 resetInterface();armIdle()
 return true
}
document.addEventListener('visibilitychange',resetInterface)
function applyInterface(c,p){
 const b=document.body,style=b.style
 const color=['#ffffff','#ffdaa3','#42e4ce','#66abff','rgb('+[c.red,c.green,c.blue].join(',')+')'][c.accent]
 style.setProperty('--accent',color)
 style.setProperty('--brandScale',c.brandSize/100)
 style.setProperty('--margin',c.margin+'vh')
 style.setProperty('--speed',['0s','.2s','.32s'][c.motion])
 style.setProperty('--lift',['none','translateY(-.38vw) scale(1.075)','translateY(-.55vw) scale(1.10)'][c.motion]||'none')
 if(!c.motion)style.setProperty('--lift','scale(1.075)')
 b.dataset.motion=c.motion
 b.dataset.brand=c.brandSide
 b.classList.toggle('noBrand',!c.brand)
 b.classList.toggle('stackInfo',!!c.brand&&c.align===2-c.brandSide)
 p.dataset.menu=c.menu;p.dataset.indicator=c.indicator
 b.dataset.place=c.place
 resetInterface()
}

function homeInfo(){
 const c=config(),box=$('#homeInfo'),weather=$('#homeWeather')
 box.dataset.align=c.align
 box.style.setProperty('--zoom',c.zoom/100)
 $('#time').hidden=!c.timeOn
 $('#date').hidden=!c.dateOn
 weather.hidden=!c.weatherOn
 updateWeather(weather,c.weatherOn&&!document.hidden,homeInfo)
}
setInterval(homeInfo,60000)
document.addEventListener('visibilitychange',homeInfo)
let editing=null,line=0,full=false,slot=0
const drawer=document.createElement('aside')
drawer.id='customize';drawer.hidden=true
document.body.appendChild(drawer)
function config(){return editing||(pref.minimal?{...minimalDefaults,...pref.minimal}:null)||{...minimalDefaults,color:pref.color?0:1}}
function applyMinimal(){
 homeInfo()
 const c=config(),p=$('#panel')
 applyInterface(c,p)
 const gap=1.22*c.gap/100
 const w=(88.8-(c.count-1)*gap)/c.count
 const width=c.shape?Math.min(w,12):w
 const height=c.shape?width:Math.min(11,width*.64)
 const scale=Math.min(width/11.63,height/7.45)*c.size/100
 const alpha=1-c.transparency/100
 const set=(name,value)=>p.style.setProperty('--'+name,value)
 set('cardW',width+'vw');set('cardH',height+'vw');set('spacing',gap+'vw')
 set('corner',c.shape===2?'50%':height*c.radius/200+'vw')
 set('unit',scale+'vw')
 set('glass',c.back===2?'transparent':c.back===1?'rgba(26,31,40,'+alpha+')':'linear-gradient(140deg,rgba(255,255,255,'+alpha*.22+'),rgba(255,255,255,'+alpha*.05+')),rgba(22,19,26,'+alpha+')')
 set('blur',c.back===0&&alpha?'blur('+[0,8,22,36][c.blur]+'px)':'none')
 set('edge',c.back>1?'transparent':'rgba(255,255,255,'+alpha*.42+')')
 p.dataset.labels=c.names;p.dataset.logos=c.color;p.dataset.back=c.back
}
function startCustom(section){
 inClock=section==='clock';inUI=section==='ui';editing={...config()};line=0;slot=0;full=false
 clearTimeout(idleTimer);draft=null;tab=0
 document.body.classList.add('designing')
 drawCustom()
}
function drawCustom(){
 drawer.hidden=full
 document.body.classList.toggle('bigPreview',full)
 drawer.innerHTML='<h2>Personalizar inicio</h2><p>↑ ↓ Elegir &nbsp; · &nbsp; ← → Ajustar</p>'
 const add=(name,value,index)=>{
  const row=document.createElement('div')
  row.className=(index===line?'chosen ':'')+(!inClock&&!inUI&&index===14?'store':'')
  row.textContent=name
  const val=document.createElement('span');val.textContent=value
  row.appendChild(val);drawer.appendChild(row)
 }
 if(inClock)drawer.querySelector("h2").textContent="Hora, fecha y tiempo"
 const options=optionsList()
 if(inUI)drawer.querySelector('h2').textContent='Interfaz'
 options.forEach(([key,name,values,suffix=' %'],i)=>{
  let value=typeof values[0]==='string'?values[editing[key]]:editing[key]+suffix
  if(key==='radius'&&editing.shape===2)value='Circular'
  if(key==='blur'&&editing.back!==0||key==='transparency'&&editing.back>1)value='—'
  if(key==='margin'&&editing.place)value='Solo abajo'
  add(name,value,i)
 })
 if(inClock||inUI)add('Volver','OK',options.length)
 else{
  add('Hora, fecha y tiempo','›',10)
  add('Interfaz','›',11)
  ;['Pantalla completa','Restaurar Minimal','Guardar cambios','Cancelar'].forEach((label,i)=>add(label,i+12===line?'OK':'',i+12))
 }
 render()
 focusSlot()
}
function focusSlot(){
 slot=Math.max(0,Math.min(grid.children.length-1,slot))
 showFavorites(slot);grid.children[slot].focus()
}
function endCustom(commit){
 if(commit){pref.minimal={...editing};pref.color=editing.color===0;save()}
 editing=null;drawer.hidden=true;full=false
 document.body.classList.remove('designing','bigPreview')
 if(commit){render();grid.firstChild.focus()}else openGroup(1,optionIndex)
 armIdle()
}
function customKey(e){
 if(typeof profileKeys==='function'&&profileKeys(e))return true
 if(!editing)return interfaceActivity(e)
 e.preventDefault()
 const k=e.type==='click'?13:e.keyCode
 if(k===13){lastOK=Date.now();if(e.repeat)return true}
 const back=[461,27,1001].includes(k)
 if(full){
  if(k===13||back){full=false;drawCustom()}
  else if(k===37||k===39){slot+=k===37?-1:1;focusSlot()}
  return true
 }
 if((inClock||inUI)&&(back||k===13&&line===optionsList().length)){line=inUI?11:10;inClock=inUI=false;drawCustom();return true}
 if(back){endCustom(false);return true}
 const options=optionsList(),total=inClock||inUI?options.length+1:16
 if(k===38||k===40){line=(line+total+(k===38?-1:1))%total}
 else if(line<options.length&&[37,39,13].includes(k)){
  const [key,,values]=options[line]
  const numeric=typeof values[0]==='number'
  const idx=numeric?values.indexOf(editing[key]):editing[key]
  let next=idx+(k===37?-1:1)
  if(numeric&&k!==13)next=Math.max(0,Math.min(values.length-1,next))
  else next=(next+values.length)%values.length
  if(key==='margin')editing.place=0
  if(key==='brandSize'||key==='brandSide')editing.brand=1
  if(key==='radius'&&editing.shape===2)editing.shape=1
  if(key==='blur'||key==='transparency'&&editing.back>1)editing.back=0
  editing[key]=numeric?values[next]:next
 }else if(k===13){
  if(line===10){inClock=true;line=0}
  if(line===11){inUI=true;line=0}
  if(line===12)full=true
  if(line===13)editing={...minimalDefaults}
  if(line>=14){endCustom(line===14);return true}
 }else return true
 drawCustom()
 return true
}

render();grid.firstChild.focus()
