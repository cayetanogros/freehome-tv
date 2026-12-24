const phone=$('#phone')
let activeSession=null
function callPhone(method,payload){
 return new Promise((resolve,reject)=>{
  const conn=new PalmServiceBridge()
  const timeout=setTimeout(reject,7000)
  conn.onservicecallback=raw=>{
   clearTimeout(timeout)
   const result=JSON.parse(raw)
   result.returnValue?resolve(result):reject()
  }
  conn.call('luna://com.freehome.tv.phone/'+method,JSON.stringify(payload))
 })
}
function stopPhone(){
 const s=activeSession
 activeSession=null
 if(s&&s.token)callPhone('check',{token:s.token,cancel:true}).catch(()=>{})
 phone.hidden=true;$('#panel').hidden=false
 if(tab===SETTINGS)focusOption();else grid.firstChild.focus()
}
async function startPhone(){
 const s=activeSession={}
 phone.hidden=false;$('#panel').hidden=true
 $('#qr').innerHTML=''
 $('#message').textContent='Preparando el código…'
 $('#cancelPhone').focus()
 try{
  const result=await callPhone('start',{lang:LANG})
  if(s!==activeSession)return
  s.token=result.token
  const code=qrcode(0,'M')
  code.addData(result.address);code.make()
  $('#qr').innerHTML=code.createSvgTag(8,32)
  $('#message').textContent='Conecta el móvil a la misma Wi-Fi, escanea el código y pega el enlace. Caduca en 3 minutos.'
  while(s===activeSession){
   await new Promise(r=>setTimeout(r,1400))
   if(s!==activeSession)return
   const response=await callPhone('check',{token:s.token})
   if(s!==activeSession)return
   if(response.data){
    s.token=null
    stopPhone()
    editBackground(response.data.kind,response.data.url)
    return
   }
  }
 }catch{
  if(s===activeSession){
   $('#qr').innerHTML=''
   $('#message').textContent='Código caducado o servicio no disponible. Vuelve a intentarlo desde Aspecto.'
  }
 }
}
$('#cancelPhone').onclick=stopPhone
document.addEventListener('visibilitychange',()=>{if(document.hidden&&activeSession)stopPhone()})
