// Reuse the decoder initialization when only the bitrate metadata differs.
function fragmentWriter(){
 let previous=''
 return (buffer,data,url)=>{
  const header=atob(loopIndex[url][2])
  const cut=header.indexOf('moof')-4,rate=header.indexOf('btrt')
  if(cut<=0||rate<0||rate+16>cut){previous='';buffer.appendBuffer(data);return}
  const signature=header.slice(0,rate+8)+header.slice(rate+16,cut)
  buffer.appendBuffer(previous===signature?data.subarray(cut):data)
  previous=signature
 }
}
function lightTransition(time,center,settings){
 const distance=Math.abs(time-center)
 const x=Math.max(0,1-distance*2/(settings.fade||1.5))
 const amount=settings.curve===0?x:settings.curve===1?x*x*(3-2*x):.5-.5*Math.cos(Math.PI*x)
 return amount*Math.max(0,Math.min(80,settings.dim??60))/100
}
// Each fragment starts on a keyframe. Only commit the queue when its frames
// reach the playhead, never when the next fragment is just being buffered.
function streamPlaylist(el,first,visible,sequence){
 const codec='video/mp4; codecs="hvc1.2.4.L120.90"'
 if(!window.MediaSource||!MediaSource.isTypeSupported(codec))return false
 const source=new MediaSource(),address=URL.createObjectURL(source)
 let buffer,xhr,timer,closed=false,end=0,url=first,cached,bytes,pending
 const write=fragmentWriter()
 let raf=0
 // Dissolve into the first picture of the next video; dim if there is none.
 function fadeAround(center,target){
  if(!sequence.settings||sequence.settings.dim===0)return
  const fade=sequence.settings.fade||1.5
  let still
  firstFrame(target).then(c=>{
   if(closed||el.currentTime>center-.3)return
   still=c;still.className='veil';still.style.opacity='0'
   el.parentNode.appendChild(still);el.stillLayer=still;shade.style.opacity='0'
  },()=>{})
  const shade=document.createElement('div')
  shade.className='videoFade'
  el.parentNode.appendChild(shade)
  el.shadeLayer=shade
  function frame(){
   if(closed)return
   const t=el.currentTime
   if(still){
    const x=t<center+.1?Math.max(0,Math.min(1,(t-center+fade)/fade)):Math.max(0,1-(t-center-.1)/.7)
    still.style.opacity=String(.5-.5*Math.cos(Math.PI*x))
   }else shade.style.opacity=String(lightTransition(t,center,sequence.settings))
   if(t<center+Math.max(fade/2,.9))raf=requestAnimationFrame(frame)
   else {shade.remove();still?.remove();el.shadeLayer=el.stillLayer=null}
  }
  frame()
 }
 let boundary=sequence.interval
 function close(){
  if(closed)return
  if(raf)cancelAnimationFrame(raf)
  el.shadeLayer?.remove();el.stillLayer?.remove()
  closed=true;clearInterval(timer);xhr?.abort()
  if(buffer)buffer.onerror=buffer.onupdateend=null
  source.onsourceopen=null
  URL.revokeObjectURL(address);bytes=null
  el.closeStream=null
 }
 function fail(){
  if(closed)return
  close();sequence.fallback(el)
 }
 function load(){
  const target=url
  const [offset,length,header]=loopIndex[target]
  const req=xhr=new XMLHttpRequest()
  req.open('GET',target);req.responseType='arraybuffer';req.timeout=6000
  req.onerror=req.ontimeout=fail
  req.onload=()=>{
   if(closed)return
   xhr=null
   if(!req.response||req.response.byteLength<offset+length)return fail()
   const prefix=atob(header)
   bytes=new Uint8Array(prefix.length+length)
   for(let i=0;i<prefix.length;i++)bytes[i]=prefix.charCodeAt(i)
   bytes.set(new Uint8Array(req.response,offset,length),prefix.length)
   cached=target;try{append()}catch{fail()}
  }
  req.send()
 }
 function pump(){
  if(closed||!buffer||source.readyState!=='open')return
  try{
   const t=el.currentTime
   if(pending&&t>=pending.time){
    sequence.commit(pending.index);pending=null
   }
   if(buffer.updating||xhr||pending)return
   if(buffer.buffered.length&&buffer.buffered.start(0)<t-22){
    buffer.remove(0,t-12);return
   }
   if(end-t>5)return
   if(end&&end+loopIndex[url][3]/2>=boundary){
    const next=sequence.peek()
    url=next.url;pending={time:end,index:next.index}
    fadeAround(end,next.url)
    boundary+=sequence.interval
   }
   if(cached!==url){load();return}
   append()
  }catch{fail()}
 }
 function append(){
  const [,,,period,lead]=loopIndex[url]
  buffer.timestampOffset=end-lead
  // Keep full GOPs. Truncating HEVC can remove reference frames on webOS.
  write(buffer,bytes,url)
  end+=period
 }
 el.closeStream=close
 el.loop=false;el.onerror=fail
 source.onsourceopen=()=>{
  if(closed||buffer)return
  try{
   buffer=source.addSourceBuffer(codec)
   buffer.onupdateend=pump;buffer.onerror=fail
   timer=setInterval(pump,150);pump()
  }catch{fail()}
 }
 el.src=address;el.play().then(visible,fail)
 return true
}
