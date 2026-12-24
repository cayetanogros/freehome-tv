// Walks through every TV screen in English and looks for Spanish text.
const {chromium}=require('playwright-core'),assert=require('assert/strict'),path=require('path')
const shots=process.argv[2]
const spanish=/[áéíóúñ¿¡]|(^|\s)(de|la|el|los|las|una?|para|con|sin|se|del|al|y|en|que|tu|más|atrás|guardar|elegir|volver)(\s|$)/i
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files','--disable-web-security']}),bad=new Set(),errors=[]
 const p=await b.newPage({viewport:{width:1920,height:1080},locale:'en-US'})
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('https://*.open-meteo.com/**',r=>r.fulfill({json:r.request().url().includes('/search')?{results:[{name:'Bilbao',latitude:43.2,longitude:-2.9}]}:{current:{temperature_2m:18.4,weather_code:2,time:Math.floor(Date.now()/1000)}}}))
 await p.goto('file://'+path.resolve(__dirname,'../app/index.html'));await p.waitForTimeout(500)
 let n=0
 async function look(name){
  await p.waitForTimeout(120)
  const texts=await p.evaluate(()=>{const out=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let t;while(t=w.nextNode())if(t.data.trim()&&!/SCRIPT|STYLE/.test(t.parentNode.tagName))out.push(t.data.trim());for(const e of document.querySelectorAll('*'))for(const a of ['data-value','data-heading','aria-label','title','placeholder'])if(e.getAttribute(a))out.push(e.getAttribute(a));return out})
  for(const t of texts)if(spanish.test(t))bad.add(name+': '+t)
  if(shots)await p.screenshot({path:shots+'/'+String(n++).padStart(2,'0')+'-'+name.replace(/\W+/g,'-')+'.png'})
 }
 const run=async(name,fn)=>{await p.evaluate(fn);await look(name)}
 const key=k=>p.keyboard.press(k)
 await look('home')
 await run('inputs',()=>openSection(1,true))
 for(let i=0;i<6;i++){
  const count=await p.evaluate(i=>{openGroup(i,0);return grid.children.length-settingGroups.length},i)
  for(let k=0;k<count;k++){await p.evaluate(([i,k])=>openGroup(i,k),[i,k]);await look('settings '+i+' '+k)}
 }
 await run('manage',()=>openList(MANAGE));await run('sort',()=>openList(SORT));await key('Enter');await look('sorting');await key('Escape')
 await run('port',()=>{portEdit=0;openGroup(5,0)});await run('wall picker',()=>{exitPort();choosingWall=true;openGroup(2,1)})
 await run('home city',()=>{choosingWall=false;openGroup(1,3)});await key('Enter');await p.keyboard.type('bilbao');await key('Enter');await p.waitForTimeout(400);await look('city found')
 assert.equal(await p.evaluate(()=>pref.place.name),'Bilbao')
 for(const s of [undefined,'clock','ui']){await p.evaluate(s=>startCustom(s),s);await look('customize '+(s||'icons'));for(let i=0;i<9;i++)await key('ArrowDown');await key('ArrowRight');await look('customize more '+(s||'icons'));await p.evaluate(()=>endCustom(false))}
 await run('profiles',()=>openProfiles());await key('Enter');await look('profile saved');await key('ArrowRight');await key('Enter');await look('confirm');await key('Escape');await key('Escape')
 await run('gallery',()=>openGallery('saver'));await key('Enter');await look('gallery chosen');await run('playback',()=>{playbackPanel=true;drawGallery(0,0)});await key('Escape');await key('Escape');await look('leave')
 await run('schedule',()=>{closeLeave();leaveGallery();openSchedule()});await key('Enter');await look('schedule fields');await key('ArrowRight');await key('Enter');await look('schedule time');await key('Escape')
 await run('schedule commands',()=>{sceneRow=2;sceneCol=0;drawSchedule()});await run('schedule off',()=>closeSchedule(false))
 await run('link',()=>editBackground('video'));await run('phone',()=>{closeEditor();startPhone()});await run('renewal',()=>{stopPhone();renewal.show()});await run('pair',()=>{renewal.dismiss();pairStudio()});await key('Enter');await key('Enter');await key('Enter');await look('pair error')
 console.log([...bad].join('\n'));assert.deepEqual(errors,[]);assert.equal(bad.size,0);console.log('English screens OK')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
