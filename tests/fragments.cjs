// Bucle continuo de MP4 normales: node tests/fragments.cjs [url...]
const {chromium}=require('playwright-core'),assert=require('assert')
const list=process.argv.slice(2);if(!list.length)list.push('media/cine/samurai.mp4','media/cine/samurai.mp4')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--disable-web-security','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']})
 for(const url of list){
  const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERR',e.message))
  await p.goto('file://'+require('path').resolve(__dirname,'../app/index.html'));await p.waitForTimeout(500)
  const r=await p.evaluate(async url=>{
   requestMedia('video',url,false)
   for(let i=0;i<100&&!(current&&current.currentTime>.3);i++)await new Promise(r=>setTimeout(r,100))
   const el=current;let last,media,n=0,gap=0,step=0
   await new Promise(done=>{const t0=performance.now()
    const cb=(now,m)=>{n++;if(last){gap=Math.max(gap,now-last);step=Math.max(step,m.mediaTime-media)};last=now;media=m.mediaTime;performance.now()-t0<21000?el.requestVideoFrameCallback(cb):done()}
    el.requestVideoFrameCallback(cb)})
   return {blob:el.currentSrc.startsWith('blob:'),t:el.currentTime,n,gap:Math.round(gap),step:+step.toFixed(3),drop:el.getVideoPlaybackQuality().droppedVideoFrames,buffered:[...Array(el.buffered.length)].map((_,i)=>[el.buffered.start(i).toFixed(2),el.buffered.end(i).toFixed(2)])}
  },url)
  console.log(decodeURIComponent(url.split('/').pop()),JSON.stringify(r))
  assert(r.blob&&r.t>20&&r.buffered.length===1&&r.step<.3)
  await p.close()
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
