// Feed the original HEVC samples on a continuous timeline. The index
// contains only the fMP4 header and the verified byte range in each MP4.
function playContinuous(el,url,visible,fail){
 const codec='video/mp4; codecs="hvc1.2.4.L120.90"'
 if(!loopIndex[url])return playFragments(el,url,visible,fail)
 if(!el.loop||!window.MediaSource||!MediaSource.isTypeSupported(codec))return false
 const [start,size,header,period,lead]=loopIndex[url]
 const source=new MediaSource(),address=URL.createObjectURL(source)
 const write=fragmentWriter()
 const xhr=new XMLHttpRequest()
 let buf,segment,round=0,timer,closed=false
 function close(){
  if(closed)return
  closed=true;clearInterval(timer);xhr.abort()
  if(buf)buf.onupdateend=buf.onerror=null
  source.onsourceopen=null
  URL.revokeObjectURL(address);segment=null
  el.closeStream=null
 }
 function fallback(){
  if(closed)return
  close()
  el.onerror=loading===el?fail:el.onerror
  el.loop=true;el.src=url;el.play().catch(fail)
 }
 function pump(){
  if(closed||!buf||!segment||buf.updating||source.readyState!=='open')return
  try{
   const t=el.currentTime
   if(buf.buffered.length&&buf.buffered.start(0)<t-period*2){
    buf.remove(0,(Math.floor(t/period)-1)*period-.001);return
   }
   if(round*period-t>4)return
   buf.timestampOffset=round*period-lead
   write(buf,segment,url)
   round++
  }catch{fallback()}
 }
 el.closeStream=close
 el.loop=false
 el.onerror=fallback
 xhr.open('GET',url);xhr.responseType='arraybuffer'
 xhr.onerror=fallback
 xhr.onload=()=>{
  if(closed)return
  if(!xhr.response||xhr.response.byteLength<start+size)return fallback()
  const prefix=atob(header)
  segment=new Uint8Array(prefix.length+size)
  for(let i=0;i<prefix.length;i++)segment[i]=prefix.charCodeAt(i)
  segment.set(new Uint8Array(xhr.response,start,size),prefix.length)
  pump()
 }
 source.onsourceopen=()=>{
  if(closed||buf)return
  try{
   buf=source.addSourceBuffer(codec)
   buf.onupdateend=pump;buf.onerror=fallback
   timer=setInterval(pump,400);pump()
  }catch{fallback()}
 }
 el.src=address;xhr.send();el.play().then(visible,fallback)
 return true
}
