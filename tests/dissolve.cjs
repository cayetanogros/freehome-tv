// Fundido entre vídeos: node tests/dissolve.cjs [carpeta de capturas]
const {chromium}=require('playwright-core'),assert=require('assert')
const shots=process.argv[2]
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--disable-web-security','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']})
 async function run(label,names,interval,{dim=60,noCodec=false}={}){
  const p=await b.newPage({viewport:{width:960,height:540}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
  if(noCodec)await p.addInitScript(()=>{delete window.VideoDecoder})
  // Desktop Chrome has no software HEVC decoder; the LG does.
  else await p.addInitScript(()=>{const c=VideoDecoder.prototype.configure;VideoDecoder.prototype.configure=function(o){return c.call(this,{...o,hardwareAcceleration:'no-preference'})}})
  await p.goto('file://'+require('path').resolve(__dirname,'../app/index.html'));await p.waitForTimeout(500)
  await p.evaluate(([names,interval,dim])=>{
   const ids=names.map(n=>[...library.values()].find(v=>v.id.includes(n)).id)
   pref.saver={...defaults('saver'),ids,interval,shuffle:false,fade:1.5,curve:2,dim};cinema=true;document.body.classList.add('cinema');runPlaylist('saver')
   window.track=[];let n=0;const id=setInterval(()=>{const v=document.querySelectorAll('#stage .veil'),s=document.querySelector('#stage .videoFade')
    track.push({t:Math.round(performance.now()),videos:document.querySelectorAll('#stage video').length,veils:v.length,kind:v[0]?.tagName,o:v[0]?+(+v[0].style.opacity).toFixed(2):0,dim:s?+(+s.style.opacity).toFixed(2):0,ct:current?.currentTime,src:current?.currentSrc?.slice(-12)})},50)
  },[names,interval,dim])
  if(shots&&label==='mixto'){await p.waitForFunction(()=>track.some(x=>x.o>.4),null,{timeout:30000});for(let i=0;i<4;i++){await p.screenshot({path:shots+'/dis'+i+'.png'});await p.waitForTimeout(450)}}
  await p.waitForTimeout(interval<0?14000:interval*1000+7000)
  const t=await p.evaluate(()=>track),veil=t.filter(x=>x.veils),peak=Math.max(0,...veil.map(x=>x.o)),jump=Math.max(0,...t.slice(1).map((x,i)=>Math.abs(x.o-t[i].o)))
  const last=t[t.length-1],r={peak,kind:veil[0]?.kind,jump:+jump.toFixed(2),ms:veil.length*50,dim:Math.max(...t.map(x=>x.dim)),maxVeils:Math.max(...t.map(x=>x.veils)),sources:new Set(t.map(x=>x.src)).size,errors}
  console.log(label,JSON.stringify(r));await p.close();assert.equal(errors.length,0);assert(r.maxVeils<=1);return r
 }
 let r=await run('mixto',['samurai','cine-3','espacio-1'],6)
 assert(r.peak===1&&r.kind==='CANVAS'&&r.jump<.3&&r.sources>1)
 r=await run('al terminar',['samurai','cine-3'],-1);assert(r.peak===1&&r.kind==='CANVAS'&&r.sources>1)
 r=await run('lista continua',['cine-4','cine-5'],10);assert(r.kind==='CANVAS'&&r.peak>.9)
 r=await run('sin decodificador',['samurai','cine-3'],6,{noCodec:true});assert(r.kind==='DIV'&&r.peak===1)
 r=await run('corte directo',['samurai','cine-3'],6,{dim:0});assert(!r.kind)
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
