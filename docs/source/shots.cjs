// Screenshots for the documentation: node docs/source/shots.cjs
const {chromium}=require('playwright-core'),path=require('path'),root=path.resolve(__dirname,'../..')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--disable-web-security','--autoplay-policy=no-user-gesture-required']})
 for(const lang of ['en','es']){
  const p=await b.newPage({viewport:{width:1920,height:1080},locale:lang==='en'?'en-US':'es-ES'})
  const save=async(name)=>{await p.waitForTimeout(700);await p.screenshot({path:root+'/docs/img/'+name+'-'+lang+'.jpg',type:'jpeg',quality:86})}
  for(const tv of ['lg','ss']){await p.goto('file://'+root+'/docs/source/before.html?tv='+tv+'&lang='+lang);await save(tv==='lg'?'before-lg':'before-samsung')}
  await p.clock.install({time:new Date('2026-12-24T21:30:00')})
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({json:{current:{temperature_2m:18.4,weather_code:0,time:Math.floor(new Date('2026-12-24T21:25:00')/1000)}}}))
  await p.goto('file://'+root+'/app/index.html')
  const wall=async(id,extra='')=>{await p.evaluate(([id,extra])=>{pref.wall={...defaults('wall'),ids:[id],shade:70,height:60};pref.builtIn=false;pref.minimal={...minimalDefaults,weatherOn:1,...JSON.parse(extra||'{}')};pref.place={name:LANG==='es'?'París':'Paris',lat:48.8,lon:2.3};save();tab=0;render();grid.firstChild.focus();runPlaylist('wall')},[id,extra]);await p.clock.runFor(4000);await p.waitForTimeout(2500)}
  await wall('default/paisaje-1.mp4');await save('home')
  await wall('cine/cine-3.mp4');await save('home-cinema')
  await wall('default/espacio-1.mp4',JSON.stringify({back:0,shape:1,count:8,accent:1}));await save('home-glass')
  await wall('cine/cine-7.mp4');await p.evaluate(()=>startCustom());await save('customize');await p.evaluate(()=>endCustom(false))
  await p.evaluate(()=>openGallery('wall'));await save('gallery');await p.evaluate(()=>{leaveGallery();openSchedule()});await save('schedule');await p.evaluate(()=>{closeSchedule(false);openGroup(4,0)});await save('settings')
  await p.close()
 }
 await b.close()
})()
