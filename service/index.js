const Service=require('webos-service'),http=require('http'),os=require('os'),crypto=require('crypto')
const service=new Service('com.freehome.tv.phone')
let session
const isPrivate=ip=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
// A dual-stack socket reports IPv4 clients as ::ffff:192.168.1.20
const plain=ip=>String(ip||'').replace(/^::ffff:/,'')
function close(s){
 if(!s)return
 clearTimeout(s.timer)
 if(s.server.listening)s.server.close()
 if(session===s)session=null
}
const texts={
 es:{lang:'es',title:'Fondo de FreeHome TV',kind:'Tipo de fondo',image:'Imagen',video:'Vídeo MP4',link:'Enlace directo',send:'Enviar a la tele',note:'Confirma la vista previa con el mando. Usa enlaces públicos y estables. El envío por tu red local no está cifrado.',sent:'Enviado. En la tele, pulsa Vista previa y luego Guardar.',invalid:'Enlace no válido o caducado'},
 en:{lang:'en',title:'FreeHome TV background',kind:'Background type',image:'Image',video:'MP4 video',link:'Direct link',send:'Send to the TV',note:'Confirm the preview with the remote. Use public, stable links. Sending over your local network is not encrypted.',sent:'Sent. On the TV, choose Preview and then Save.',invalid:'Invalid or expired link'}
}
const page=t=>`<!doctype html><html lang="${t.lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FreeHome TV</title>
<style>body{background:#0b2031;color:white;font:18px system-ui;margin:10vh auto;padding:24px;max-width:440px}h1{font-size:36px}input,button,select{display:block;width:100%;padding:16px;border:0;border-radius:12px;margin:12px 0 24px;font-size:18px;box-sizing:border-box}button{background:#ffcf80;color:#142536;font-weight:bold}p{color:#c6dbe7;line-height:1.55}</style>
<h1>${t.title}</h1><form method="post"><label>${t.kind}<select name="kind"><option value="image">${t.image}</option><option value="video">${t.video}</option></select></label><label>${t.link}<input type="url" name="url" required maxlength="8192" autocomplete="off" placeholder="https://…" pattern="https://.*"></label><button>${t.send}</button></form><p>${t.note}</p></html>`
function start(msg){
 close(session)
 const ip=Object.values(os.networkInterfaces()).flat().find(a=>!a.internal&&isPrivate(a.address))
 if(!ip)return msg.respond({returnValue:false,errorText:'Sin red local'})
 const text=texts[msg.payload.lang]||texts.en,html=page(text)
 const s=session={token:crypto.randomBytes(18).toString('hex')}
 const server=s.server=http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'")
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Connection','close')
 function reject(){res.writeHead(400);res.end(text.invalid)}
 if(s!==session||s.data||req.url!=='/'+s.token||!isPrivate(plain(req.socket.remoteAddress))||req.headers.host!==s.host)return reject()
 if(req.method==='GET')return res.end(html)
 if(req.method!=='POST'||!(Number(req.headers['content-length'])<=32000))return reject()
 let body=''
 req.on('data',d=>{body+=d})
 req.on('end',()=>{
 if(s!==session||s.data)return reject()
 const params=new URLSearchParams(body),kind=params.get('kind')
 let u
 try{u=new URL(params.get('url'))}catch{return reject()}
 if(!['image','video'].includes(kind)||u.protocol!=='https:'||u.username||u.password||u.href.length>8192)return reject()
 s.data={kind,url:u.href}
 res.end(html.split('<form')[0]+'<p>'+text.sent+'</p></html>')
 })
 })
 server.setTimeout(8000)
 server.once('error',()=>{close(s);msg.respond({returnValue:false,errorText:'Sin conexión'})})
 server.listen(0,ip.address,()=>{
 if(session!==s)return server.close()
 s.host=ip.address+':'+server.address().port
 s.timer=setTimeout(()=>close(s),180000)
 msg.respond({returnValue:true,address:'http://'+s.host+'/'+s.token,token:s.token})
 })
}
service.register('start',start)
service.register('check',msg=>{
 const s=session
 if(!s||msg.payload.token!==s.token)return msg.respond({returnValue:false})
 msg.respond({returnValue:true,data:s.data||null})
 if(s.data||msg.payload.cancel)close(s)
})
