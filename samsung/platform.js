const phone=document.getElementById("phone")
function tvMessage(message){
 let el=document.querySelector('#tvNotice')
 if(!el){
  el=document.createElement('div')
  el.id='tvNotice'
  el.style.cssText='position:fixed;bottom:3vh;left:50%;transform:translateX(-50%);padding:1vw 2vw;border-radius:1vw;background:#101116ef;color:white;font-size:1.4vw;z-index:9999'
  document.body.append(el)
 }
 el.textContent=message
 el.hidden=false
 clearTimeout(el.timer)
 el.timer=setTimeout(()=>el.hidden=true,4500)
}
function launch(a){
 const fail=e=>tvMessage('No se pudo abrir '+a[0]+' · '+(e?.name||'No disponible'))
 try{
  if(inputs.includes(a)){
   tizen.systeminfo.getPropertyValue('VIDEOSOURCE',info=>{
    try{
     const source=info.connected.find(s=>s.type==='HDMI'&&s.number===inputs.indexOf(a)+1)
     if(!source)return tvMessage(a[0]+' sin señal')
     // Hiding the app on its own returns to Smart Hub. The TV viewer is what shows the input.
     tizen.tvwindow.setSource(source,()=>{
      try{tizen.application.launch('org.tizen.tv-viewer',()=>tizen.application.getCurrentApplication().hide(),fail)}catch(e){fail(e)}
     },fail)
    }catch(e){fail(e)}
   },fail)
   return
  }
  const open=id=>{try{tizen.application.launch(id,()=>{},fail)}catch(e){fail(e)}}
  const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
  tizen.application.getAppsInfo(list=>{
   const match=list.find(item=>normalize(item.name)===normalize(a[0]))
   open(match?.id||a[1])
  },()=>open(a[1]))
 }catch(e){fail(e)}
}
function exitSamsung(){try{tizen.application.getCurrentApplication().exit()}catch(e){tvMessage('Salida disponible en la TV')}}
