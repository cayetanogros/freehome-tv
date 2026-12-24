// The TV rewinds a looping <video>, which freezes the picture for over a second.
// For MP4 files outside loopIndex, read the sample tables, wrap the original
// frames as short fragments and append them on one endless timeline.
const FRAGMENT_AHEAD=8,FRAGMENT_CACHE=36e6
function mp4Boxes(view,from,to){
 const out={}
 for(let p=from;p+8<=to;){
  let size=view.getUint32(p),head=8
  if(size===1){size=view.getUint32(p+8)*4294967296+view.getUint32(p+12);head=16}
  if(!size)size=to-p
  if(size<head||p+size>to)throw Error('MP4')
  const type=String.fromCharCode(view.getUint8(p+4),view.getUint8(p+5),view.getUint8(p+6),view.getUint8(p+7))
  ;(out[type]=out[type]||[]).push({at:p,body:p+head,end:p+size})
  p+=size
 }
 return out
}
function mp4Box(type,...parts){
 const size=parts.reduce((n,p)=>n+p.length,8),out=new Uint8Array(size)
 new DataView(out.buffer).setUint32(0,size)
 for(let i=0;i<4;i++)out[4+i]=type.charCodeAt(i)
 let p=8
 for(const part of parts){out.set(part,p);p+=part.length}
 return out
}
function mp4Words(...n){
 const out=new Uint8Array(n.length*4),v=new DataView(out.buffer)
 n.forEach((x,i)=>v.setUint32(i*4,x))
 return out
}
function mp4Track(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const inside=b=>mp4Boxes(view,b.body,b.end),u32=p=>view.getUint32(p)
 const moov=mp4Boxes(view,0,bytes.length).moov[0],root=inside(moov)
 const copy=b=>bytes.slice(b.at,b.end)
 for(const trak of root.trak){
  const t=inside(trak),mdia=inside(t.mdia[0]),hdlr=mdia.hdlr[0]
  if(u32(hdlr.body+8)!==0x76696465)continue
  const minf=inside(mdia.minf[0]),stbl=inside(minf.stbl[0]),stsd=stbl.stsd[0]
  const entry=mp4Boxes(view,stsd.body+8,stsd.end),kind=Object.keys(entry)[0]
  if(entry[kind].length>1||Object.keys(entry).length>1)throw Error('MP4')
  const conf=mp4Boxes(view,entry[kind][0].body+78,entry[kind][0].end)
  const hex=n=>n.toString(16).padStart(2,'0')
  let codec,description
  if(kind==='avc1')codec='avc1.'+[1,2,3].map(i=>hex(bytes[conf.avcC[0].body+i])).join('')
  else if(kind==='hvc1'){
   const p=conf.hvcC[0].body,a=bytes[p+1]
   let flags=0,limits=[]
   for(let i=0,n=u32(p+2);i<32;i++)if(n>>>i&1)flags+=2**(31-i)
   for(let i=0;i<6;i++)limits.push(bytes[p+6+i])
   while(limits.length&&!limits[limits.length-1])limits.pop()
   codec='hvc1.'+['','A','B','C'][a>>6]+(a&31)+'.'+flags.toString(16)+'.'+(a&32?'H':'L')+bytes[p+12]+limits.map(x=>'.'+x.toString(16)).join('')
  }else throw Error('MP4')
  const setup=(conf.avcC||conf.hvcC)[0]
  description=bytes.slice(setup.body,setup.end)
  const mdhd=copy(mdia.mdhd[0]),long=mdhd[8]===1
  const scale=new DataView(mdhd.buffer).getUint32(long?28:20)
  // Clear the durations: the timeline has no end.
  mdhd.fill(0,long?32:24,long?40:28)
  const mvhd=copy(root.mvhd[0]);mvhd[8]===1?mvhd.fill(0,32,40):mvhd.fill(0,24,28)
  const tkhd=copy(t.tkhd[0]);tkhd[8]===1?tkhd.fill(0,36,44):tkhd.fill(0,28,32)
  const id=new DataView(tkhd.buffer).getUint32(tkhd[8]===1?28:20)

  const samples=[],sz=stbl.stsz[0].body,fixed=u32(sz+4),count=u32(sz+8)
  for(let i=0;i<count;i++)samples.push({size:fixed||u32(sz+12+i*4),key:!stbl.stss,cts:0})
  if(stbl.stss)for(let i=0,p=stbl.stss[0].body,n=u32(p+4);i<n;i++)samples[u32(p+8+i*4)-1].key=true
  let total=0
  for(let i=0,k=0,p=stbl.stts[0].body,n=u32(p+4);i<n;i++)
   for(let j=u32(p+8+i*8),d=u32(p+12+i*8);j--&&k<count;k++){samples[k].dts=total;samples[k].dur=d;total+=d}
  if(stbl.ctts)for(let i=0,k=0,p=stbl.ctts[0].body,n=u32(p+4);i<n;i++)
   for(let j=u32(p+8+i*8),c=view.getInt32(p+12+i*8);j--&&k<count;k++)samples[k].cts=c
  const co=(stbl.stco||stbl.co64)[0].body,chunks=u32(co+4),sc=stbl.stsc[0].body
  for(let c=0,k=0,e=0;c<chunks;c++){
   while(e+1<u32(sc+4)&&u32(sc+8+(e+1)*12)<=c+1)e++
   let at=stbl.stco?u32(co+8+c*4):u32(co+8+c*8)*4294967296+u32(co+12+c*8)
   for(let j=u32(sc+12+e*12);j--&&k<count;k++){samples[k].at=at;at+=samples[k].size}
  }
  if(!count||!total||!samples[0].key||samples.some(s=>!(s.at>=0)||!(s.dur>=0)))throw Error('MP4')
  let lead=Infinity
  for(const s of samples)lead=Math.min(lead,s.dts+s.cts)
  const parts=[]
  let part
  for(const s of samples){
   if(!part||s.dts-part[0].dts>=scale)parts.push(part=[])
   part.push(s)
  }
  const none=n=>mp4Words(...Array(n).fill(0))
  const init=[mp4Box('ftyp',mp4Words(0x69736f35,512,0x69736f35,0x69736f36,0x6d703431)),
   mp4Box('moov',mvhd,mp4Box('trak',tkhd,mp4Box('mdia',mdhd,copy(hdlr),mp4Box('minf',copy(minf.vmhd[0]),copy(minf.dinf[0]),
    mp4Box('stbl',copy(stsd),mp4Box('stts',none(2)),mp4Box('stsc',none(2)),mp4Box('stsz',none(3)),mp4Box('stco',none(2)))))),
    mp4Box('mvex',mp4Box('trex',mp4Words(0,id,1,0,0,0))))]
  return {codec,description,scale,total,lead,id,parts,init,size:samples.reduce((n,s)=>n+s.size,0)}
 }
 throw Error('MP4')
}
function mp4Fragment(track,part,round,number,bytes,from){
 const base=round*track.total+part[0].dts,rows=[]
 for(const s of part)rows.push(s.dur,s.size,s.key?0x2000000:0x1010000,s.cts)
 const moof=offset=>mp4Box('moof',mp4Box('mfhd',mp4Words(0,number)),mp4Box('traf',
  mp4Box('tfhd',mp4Words(0x20000,track.id)),
  mp4Box('tfdt',mp4Words(0x1000000,Math.floor(base/4294967296),base%4294967296)),
  mp4Box('trun',mp4Words(0x1000f01,part.length,offset,...rows))))
 const head=moof(moof(0).length+8)
 return [head,mp4Box('mdat',...part.map(s=>bytes.subarray(s.at-from,s.at-from+s.size)))]
}
function mp4Reader(url){
 let whole,xhr
 function read(from,size){
  if(whole)return Promise.resolve(whole.subarray(from,from+size))
  return new Promise((ok,bad)=>{
   const req=xhr=new XMLHttpRequest()
   req.open('GET',url);req.responseType='arraybuffer';req.timeout=15000
   req.setRequestHeader('Range','bytes='+from+'-'+(from+size-1))
   // Without range support a remote file would be downloaded whole every time.
   req.onreadystatechange=()=>{if(req.readyState===2&&req.status===200&&/^https?:/.test(url)){bad(Error('Range'));req.abort()}}
   req.onerror=req.ontimeout=()=>bad(Error('Red'))
   req.onload=()=>{
    const data=req.response&&new Uint8Array(req.response)
    if(!data||!data.length||req.status>=400)return bad(Error('Red'))
    if(data.length<=size)return ok(data)
    whole=data;ok(data.subarray(from,from+size))
   }
   req.send()
  })
 }
 async function open(){
  for(let at=0;;){
   const head=await read(at,16),view=new DataView(head.buffer,head.byteOffset,head.length)
   let size=view.getUint32(0)
   if(size===1)size=view.getUint32(8)*4294967296+view.getUint32(12)
   if(size<8)throw Error('MP4')
   if(view.getUint32(4)===0x6d6f6f76){
    if(size>2e7)throw Error('MP4')
    const moov=await read(at,size)
    if(moov.length<size)throw Error('MP4')
    return mp4Track(moov)
   }
   at+=size
  }
 }
 return {read,open,abort(){xhr?.abort()},get whole(){return whole}}
}
// First picture of a video, decoded in software: the TV has a single hardware
// player, and it keeps showing the outgoing video meanwhile.
let prepared=null
async function firstFrame(url){
 if(typeof VideoDecoder==='undefined')throw Error('WebCodecs')
 const reader=mp4Reader(url),track=await reader.open(),part=track.parts[0],key=part[0]
 let from=Infinity,to=0
 for(const s of part){from=Math.min(from,s.at);to=Math.max(to,s.at+s.size)}
 const first=await reader.read(from,to-from)
 if(first.length<to-from)throw Error('Red')
 if(!loopIndex[url])prepared={url,reader,track,first}
 return new Promise((ok,bad)=>{
  const late=setTimeout(()=>done(bad,Error('Tiempo')),4000)
  let decoder
  function done(how,value){clearTimeout(late);how(value);if(decoder.state!=='closed')decoder.close()}
  decoder=new VideoDecoder({error:e=>done(bad,e),output(frame){
   const c=document.createElement('canvas')
   c.width=frame.displayWidth;c.height=frame.displayHeight
   c.getContext('2d').drawImage(frame,0,0,c.width,c.height)
   frame.close();done(ok,c)
  }})
  decoder.configure({codec:track.codec,description:track.description,hardwareAcceleration:'prefer-software',optimizeForLatency:true})
  decoder.decode(new EncodedVideoChunk({type:'key',timestamp:0,data:first.subarray(key.at-from,key.at-from+key.size)}))
  decoder.flush().catch(()=>{})
 })
}
function playFragments(el,url,visible,fail){
 if(!el.loop||!window.MediaSource)return false
 const source=new MediaSource(),address=URL.createObjectURL(source)
 const ready=prepared?.url===url?prepared:null,reader=ready?.reader||mp4Reader(url)
 prepared=null
 let buf,track,timer,closed=false,busy=false,round=0,index=0,number=0,tries=0
 const queue=[],keys=[],cache=new Map()
 function close(){
  if(closed)return
  closed=true;clearInterval(timer);reader.abort()
  if(buf)buf.onupdateend=buf.onerror=null
  source.onsourceopen=null
  URL.revokeObjectURL(address);queue.length=0;cache.clear()
  el.closeStream=null
 }
 function fallback(){
  if(closed)return
  close()
  el.onerror=loading===el?fail:el.onerror
  el.loop=true;el.src=url;el.play().catch(fail)
 }
 async function load(){
  busy=true
  const part=track.parts[index],turn=round
  let from=Infinity,to=0
  for(const s of part){from=Math.min(from,s.at);to=Math.max(to,s.at+s.size)}
  try{
   let bytes=index===0&&ready?.first||cache.get(index)
   if(!bytes){
    bytes=await reader.read(from,to-from)
    if(closed)return
    if(bytes.length<to-from)throw Error('Red')
    if(!reader.whole&&track.size<=FRAGMENT_CACHE)cache.set(index,bytes)
   }
   queue.push(...mp4Fragment(track,part,turn,++number,bytes,from))
   for(const s of part)if(s.key)keys.push((turn*track.total+s.dts+s.cts-track.lead)/track.scale)
   if(++index===track.parts.length){index=0;round++}
   tries=0;busy=false;pump()
  }catch{
   if(closed)return
   if(++tries>5)return fallback()
   setTimeout(()=>{busy=false;pump()},1000)
  }
 }
 function pump(){
  if(closed||!buf||buf.updating||source.readyState!=='open')return
  try{
   const t=el.currentTime,ranges=buf.buffered
   const end=ranges.length?ranges.end(ranges.length-1):0
   // Removing past a keyframe would also drop the frames being shown.
   let old=0
   while(keys.length>1&&keys[1]<t-1){keys.shift();old=keys[0]}
   if(old&&ranges.length&&ranges.start(0)<old-.05){buf.remove(0,old-.001);return}
   if(queue.length){
    try{buf.appendBuffer(queue[0]);queue.shift()}
    catch(e){if(e.name!=='QuotaExceededError'||end-t<1)throw e}
    return
   }
   if(!busy&&end-t<FRAGMENT_AHEAD)load()
  }catch{fallback()}
 }
 el.closeStream=close
 el.loop=false
 el.onerror=fallback
 source.onsourceopen=async()=>{
  if(track)return
  try{
   track=ready?.track||await reader.open()
   if(closed)return
   const type='video/mp4; codecs="'+track.codec+'"'
   if(!MediaSource.isTypeSupported(type))return fallback()
   buf=source.addSourceBuffer(type)
   buf.timestampOffset=-track.lead/track.scale
   queue.push(...track.init)
   buf.onupdateend=pump;buf.onerror=fallback
   timer=setInterval(pump,200);pump()
  }catch{fallback()}
 }
 el.src=address;el.play().then(visible,()=>{if(!closed)fallback()})
 return true
}
