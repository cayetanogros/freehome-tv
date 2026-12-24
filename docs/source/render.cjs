// Renders the promo video: node docs/source/render.cjs en out.mp4 [second second ...]
// With seconds, only saves those frames as pictures next to the output. Needs ffmpeg and Chrome.
const {chromium}=require('playwright-core'),{spawn,execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path')
const [lang,out,...only]=process.argv.slice(2),root=path.resolve(__dirname,'../..'),work=path.join(os.tmpdir(),'freehome-frames')
for(const [name,dir] of [['espacio-4','default'],['espacio-1','default'],['cine-3','cine'],['neon-3','default'],['paisaje-3','default'],['espacio-3','default'],['macro-2','default'],['samurai','cine']]){
 const to=path.join(work,name);if(fs.existsSync(to))continue
 fs.mkdirSync(to,{recursive:true});execFileSync('ffmpeg',['-v','error','-i',root+'/app/media/'+dir+'/'+name+'.mp4','-vf','fps=24,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080','-frames:v','241','-q:v','3',to+'/%04d.jpg'])
}
// Four still backgrounds for the "100% customizable" part. Use your own with STILLS=a.jpg:b.jpg:c.jpg:d.png
const stills=process.env.STILLS?.split(':')||['default/neon-3','default/paisaje-3','cine/cine-3','default/macro-2'].map(n=>root+'/app/media/'+n+'.mp4')
stills.forEach((file,i)=>{
 const to=path.join(work,'still-'+(i+1));fs.mkdirSync(to,{recursive:true})
 execFileSync('ffmpeg',['-v','error','-y','-i',file,'-vf','scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080','-frames:v','1','-update','1','-q:v','2',to+'/0001.jpg'])
})
// Four videos for the screensaver part. Use your own with SAVER=a.mp4:b.mp4:c.mp4:d.mp4
const saver=process.env.SAVER?.split(':')||['default/espacio-1','default/paisaje-3','cine/cine-3','cine/cine-5'].map(n=>root+'/app/media/'+n+'.mp4')
saver.forEach((file,i)=>{
 const to=path.join(work,'saver-'+(i+1));fs.mkdirSync(to,{recursive:true})
 execFileSync('ffmpeg',['-v','error','-y','-i',file,'-vf','fps=24,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080','-frames:v','241','-q:v','2',to+'/%04d.jpg'])
})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--disable-web-security']})
 const p=await b.newPage({viewport:{width:1920,height:1080},locale:lang==='es'?'es-ES':'en-US'});p.on('pageerror',e=>{console.error(e);process.exit(1)})
 await p.clock.setFixedTime(new Date('2026-12-24T21:30:00'))
 await p.goto('file://'+root+'/docs/source/video.html?lang='+lang+'&frames='+encodeURIComponent('file://'+work));await p.evaluate(()=>setup());await p.waitForTimeout(500)
 let ff
 if(!only.length){
  execFileSync('node',[__dirname+'/music.cjs',work+'/music-'+lang+'.wav'])
  ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-i',work+'/music-'+lang+'.wav','-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',out],{stdio:['pipe','inherit','inherit']})
 }
 for(let i=0;i<50*30;i++){
  const t=i/30;await p.evaluate(t=>frame(t),t)
  if(only.length){if(only.some(s=>Math.abs(s-t)<.017))await p.screenshot({path:out+'-'+t.toFixed(1)+'.jpg',type:'jpeg',quality:80})}
  else{const shot=await p.screenshot({type:'jpeg',quality:93});if(!ff.stdin.write(shot))await new Promise(r=>ff.stdin.once('drain',r))}
 }
 await b.close();if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r))}
})()
