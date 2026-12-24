// Only the service talks to LG. No session credentials in the UI or storage.
const renewal=(()=>{
 const box=document.createElement('aside'),notice=document.createElement('div')
 box.id='renewal';box.hidden=true;notice.id='sessionNotice';notice.hidden=true
 document.body.append(box,notice)
 const keyName='freehome-renewal'
 let wanted=true
 try{wanted=JSON.parse(localStorage.getItem(keyName))?.auto!==false}catch{}
 let row=0,state=null,busy=false,error='',feedback=''
 const fmt=t=>t?new Date(t).toLocaleString(LOCALE,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'—'
 const remaining=()=>Math.max(0,Math.floor((state.last.checkedAt+state.last.remainingSeconds*1000-Date.now())/1000))
 function warning(){
  if(error)return error
  if(!state)return ''
  if(state.error)return ({'schedule-unavailable':'No se pudo programar la renovación.','disable-not-saved':'No se guardó la desactivación.','cancel-unconfirmed':'LG no confirmó la cancelación.'})[state.error]||'Revisa el servicio de renovación.'
  if(!state.enabled)return ''
  const last=state.last
  if(!last)return 'Falta comprobar el contador de LG.'
  if(['healthy','renewed'].includes(last.status)){
   if(!remaining())return 'El plazo estimado ha terminado. Revisa Developer Mode.'
   if(remaining()<86400)return 'Queda menos de un día. Revisa Developer Mode.'
   return ''
  }
  return ({expired:'Sesión caducada. Abre Developer Mode.',unavailable:'Sesión no disponible. Revisa Developer Mode.',retry:'Sin respuesta de LG. Se reintentará.',unverified:'LG no confirmó la ampliación.', 'session-changed':'La sesión ha cambiado. Se reintentará.'})[last.status]||'No se pudo verificar la sesión.'
 }
 function paint(){
  const issue=warning()
  notice.textContent=issue?'Sesión de LG · '+issue+'  ·  Ajustes → Sistema':''
  notice.hidden=!issue||!box.hidden||document.hidden||cinema||tab!==0||!gallery.hidden||!editor.hidden||!phone.hidden||editing||!profilesBox.hidden||!!scheduleDraft
  if(box.hidden)return
  const last=state?.last
  const known=state?.enabled&&Number.isFinite(last?.remainingSeconds)&&last.checkedAt
  const seconds=known?remaining():0
  const summary=known?'Tiempo estimado · '+Math.floor(seconds/3600)+' h '+Math.floor(seconds%3600/60)+' min':'Tiempo restante sin comprobar'
  box.innerHTML='<h2>Sesión de LG</h2><p></p><div></div><small></small>'
  box.querySelector('p').textContent=summary+'\nÚltima comprobación · '+fmt(last?.checkedAt)+'\nÚltima renovación confirmada · '+(state?.lastRenewedAt?fmt(state.lastRenewedAt):'Ninguna registrada')
  const labels=['Renovación automática · '+(state?.enabled?'Sí':state?'No':'—'),'Comprobar sesión','Abrir Developer Mode','Volver']
  labels.forEach((s,i)=>{
   const b=document.createElement('div')
   b.textContent=s;b.className=i===row?'selected':''
   box.querySelector('div').appendChild(b)
  })
  box.querySelector('small').textContent=busy?'Consultando…':issue||feedback||(state?.enabled?'Renovación silenciosa a partir de 7 días restantes. Próxima consulta prevista · '+fmt(last?.nextAt):'Activa la renovación para comprobar la sesión en segundo plano.')
 }
 function call(method){
  return new Promise((resolve,reject)=>{
   const conn=new PalmServiceBridge()
   const timer=setTimeout(reject,45000)
   conn.onservicecallback=raw=>{
    clearTimeout(timer)
    try{
     const r=JSON.parse(raw)
     if(!r.returnValue||typeof r.state?.enabled!=='boolean')return reject()
     resolve(r.state)
    }catch{reject()}
   }
   conn.call('luna://com.freehome.tv.renewal/'+method,'{}')
  })
 }
 async function sync(action='status'){
  if(busy)return
  busy=true;feedback='';error='';paint()
  try{
   state=await call('status')
   if(action==='toggle'){
    const enable=!state.enabled
    state=await call(enable?'enable':'disable')
    if(state.enabled===enable)wanted=enable
   }else if(!state.preferenceTouched&&wanted){
    state=await call('enable')
   }else if(state.enabled&&action==='check'){
    state=await call('check')
    if(state.last?.nextAt>Date.now())feedback='Próxima consulta prevista · '+fmt(state.last.nextAt)
   }else if(action==='check')feedback='Activa la renovación o abre Developer Mode para consultar el contador.'
   if(state.preferenceTouched&&!state.error)wanted=state.enabled
   localStorage.setItem(keyName,JSON.stringify({auto:wanted}))
  }catch{error='No se pudo consultar el servicio de LG.'}
  finally{busy=false;paint()}
 }
 function close(){
  if(box.hidden)return
  box.hidden=true;resetInterface();armIdle();paint()
 }
 function show(){
  row=0;box.hidden=false;clearTimeout(idleTimer);clearTimeout(hideTimer);paint();sync()
 }
 function key(e){
  if(box.hidden)return false
  e.preventDefault()
  const k=e.type==='click'?13:e.keyCode
  if(k===13)lastOK=Date.now()
  if(e.repeat)return true
  if([27,461,1001].includes(k)){close();return true}
  if(k===38||k===40)row=(row+(k===38?3:1))%4
  if(k===13){
   if(row===3){close();return true}
   if(row===2){close();launch(['Developer Mode','com.palmdts.devmode']);return true}
   if(!busy)sync(row===0?'toggle':'check')
  }
  paint();return true
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)close()
  else if(window.PalmServiceBridge)sync('check')
 })
 if(window.PalmServiceBridge){
  setTimeout(()=>sync('check'),1000)
  setInterval(()=>{if(!document.hidden)sync('check')},3600000)
 }
 setInterval(()=>{if(!box.hidden||warning()||!notice.hidden)paint()},5000)
 return {show,key,dismiss:close}
})()
