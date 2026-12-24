// Installs Studio against an empty MySQL database and walks through it in English.
// DB_HOST=127.0.0.1:3306 DB_NAME=test DB_USER=root DB_PASSWORD= node tests/studio.cjs
const {chromium}=require('playwright-core'),assert=require('assert/strict'),fs=require('fs'),path=require('path'),{spawn}=require('child_process')
const env=process.env,shots=process.argv[2],privateDir=path.resolve(__dirname,'../studio/.freehome-studio-test'),base='http://127.0.0.1:8771'
const spanish=/[áéíóúñ¿¡]|(^|\s)(de|la|el|los|las|una?|para|con|sin|se|del|al|y|en|que|tu|más|guardar|elegir)(\s|$)/i
assert(!fs.existsSync(privateDir),'Delete studio/.freehome-studio-test first')
;(async()=>{
 const php=spawn('php',['-S','127.0.0.1:8771','-t','studio/public'],{env:{...env,STUDIO_TEST:'1'},stdio:'ignore'});let b
 try{
  await new Promise(r=>setTimeout(r,700))
  b=await chromium.launch({channel:'chrome'})
  const p=await b.newPage({viewport:{width:1440,height:900},locale:'en-US'}),errors=[],bad=new Set();let n=0
  p.on('pageerror',e=>errors.push(e.message))
  await p.route(/^https:.*\/app\/media\//,r=>r.fulfill({path:path.resolve(__dirname,'../app/media/'+r.request().url().split('/app/media/')[1])}))
  const look=async name=>{
   await p.waitForTimeout(500)
   const texts=await p.evaluate(()=>{const out=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let t;while(t=w.nextNode())if(t.data.trim()&&!/SCRIPT|STYLE/.test(t.parentNode.tagName))out.push(t.data.trim());for(const e of document.querySelectorAll('*'))for(const a of ['aria-label','title','placeholder'])if(e.getAttribute(a))out.push(e.getAttribute(a));return out})
   for(const t of texts)if(spanish.test(t))bad.add(name+': '+t)
   if(shots)await p.screenshot({path:shots+'/'+n+++'-'+name+'.png'})
  }
  await p.goto(base);await look('install')
  const code=fs.readFileSync(privateDir+'/install-code.txt','utf8').trim()
  const form={email:'me@example.org',password:'correct horse battery',confirm:'correct horse battery',host:env.DB_HOST||'127.0.0.1:3306',database:env.DB_NAME||'test',user:env.DB_USER||'root',secret:env.DB_PASSWORD||''}
  for(const [k,v] of Object.entries(form))await p.fill('[name='+k+']',v)
  await p.fill('[name=code]','0000-0000-0000-0000');await p.click('#auth .gold');await p.waitForTimeout(400)
  assert.equal(await p.textContent('[role=alert]'),'The installation code does not match.')
  await p.fill('[name=database]','missing_db');await p.fill('[name=code]',code);await p.click('#auth .gold');await p.waitForTimeout(700)
  assert.match(await p.textContent('[role=alert]'),/Could not connect to the database/)
  await p.fill('[name=database]',form.database);await p.click('#auth .gold');await p.waitForSelector('#design .desk')
  assert(!fs.existsSync(privateDir+'/install-code.txt'))
  await p.waitForTimeout(1500);await look('design');await p.click('[data-s=saver]');await look('screensaver')
  await p.click('#commit');await p.waitForTimeout(600);await look('saved')
  await p.click('[data-page=library]');await look('library')
  assert.equal(await p.locator('#tiles article').count(),22)
  await p.click('#pick');await p.locator('#tiles article').first().click();await look('select');await p.click('[data-do=exit]')
  await p.click('#add');await look('upload');await p.click('[data-source=links]');await look('links');await p.keyboard.press('Escape')
  await p.click('#manage');await look('categories');await p.keyboard.press('Escape')
  await p.locator('[data-edit]').first().click();await look('edit');await p.keyboard.press('Escape')
  await p.click('[data-page=account]');await p.click('[data-pair=LG]');await p.waitForTimeout(500);await look('pair')
  const digits=(await p.textContent('[data-pair=LG]')).match(/[\d ]{14}/)[0].replace(/ /g,'')
  const key=(await (await fetch(base+'/feed.php',{method:'POST',body:new URLSearchParams({tv:'LG',code:digits})})).json()).key
  const feed=await (await fetch(base+'/feed.php',{headers:{'X-Studio-Key':key}})).json()
  assert.equal(feed.tv,'LG');assert.equal(feed.items.length,22);assert(feed.profiles.saver.ids.length);assert(feed.items.every(i=>i.url.startsWith('https://')))
  await p.click('#leave');await p.waitForSelector('[name=remember]');await look('login')
  await p.fill('[name=email]',form.email);await p.fill('[name=password]',form.password);await p.click('#auth .gold');await p.waitForSelector('#design .desk')
  console.log([...bad].join('\n'));assert.deepEqual(errors,[]);assert.equal(bad.size,0);console.log('Studio OK')
 }finally{await b?.close();php.kill();fs.rmSync(privateDir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
