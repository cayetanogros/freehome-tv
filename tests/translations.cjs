// Every text written in the code needs an English version.
const acorn=require('acorn'),walk=require('acorn-walk'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
function translator(file){
 const x={localStorage:{language:'es'},navigator:{language:'es-ES'},document:{documentElement:{}},window:{}}
 vm.createContext(x)
 // Load the engine without its page observer, then switch the language.
 vm.runInContext(fs.readFileSync(file,'utf8')+fs.readFileSync('app/i18n.js','utf8').split("if(LANG!=='es'){")[0].replace(/const LANG=.*/,"const LANG='en'"),x)
 return s=>vm.runInContext('tr('+JSON.stringify(s)+')',x)
}
function texts(file){
 const found=new Set(),source=fs.readFileSync(file,'utf8')
 const add=s=>{
  for(const m of s.matchAll(/(?:aria-label|title|placeholder)="([^"]+)"/g))found.add(m[1])
  for(const part of s.replace(/<[^>]*>/g,'\n').replace(/^[^<]*">|<[^>]*$/g,'\n').split('\n'))found.add(part.trim().replace(/^>|^([·/]\s+)|\s+[·/]$/g,'').trim())
 }
 const script=code=>walk.simple(acorn.parse(code,{ecmaVersion:'latest'}),{Literal(n){if(typeof n.value==='string')add(n.value)},TemplateElement(n){add(n.value.cooked)}})
 if(file.endsWith('.js'))script(source)
 else if(file.endsWith('.html'))script(source.split('<script>').pop().split('</script>')[0])
 else{
  for(const m of source.matchAll(/fail\('([^']*)'/g))found.add(m[1])
  for(const m of source.matchAll(/\?'([^']*)':'([^']*)'\?>/g)){found.add(m[1]);found.add(m[2])}
  if(file.endsWith('index.php'))add(source.split('<!doctype')[1].replace(/<\?[^]*?\?>/g,'\n'))
 }
 return found
}
const spanish=/[áéíóúñ¿¡]|(^|\s)(de|la|el|los|las|una?|para|con|sin|se|del|al|y|en|que|tu|más)(\s|$)/i
const ignore=/^(&|[a-z-]+=)|^[MmLlHhVvZz\d\s.,-]+$|^(Español|quitar|elegir)$/
// Halves of sentences that are joined with a name or a number. Checked whole below.
const halves=new Set(['se abre en la tele','No se pudo abrir','Rotación cada','de','OK para','Última renovación confirmada','Tiempo de','en','Nombre de','en galería','sin señal','¿Eliminar','? Se quitará también de las selecciones de las teles.','Elige Vídeo o Imagen para el enlace','vídeos','imágenes','y','en total','Añadir también a la selección de','archivo con error','archivos con error','" title="Eliminar de la biblioteca" aria-label="Eliminar'])
const whole={
 'app/lang-en.js':[['Vista previa · Netflix se abre en la tele','Preview · Netflix opens on the TV'],['3 seleccionados · Rotación cada 5 min','3 selected · Changes every 5 min'],['1 de 20   /   OK para quitar · Atrás para guardar o salir','1 of 20   /   OK to remove · Back to save or leave'],['✓ Cámara','✓ Camera'],['Nombre de HDMI 1','Name of HDMI 1'],['HDMI 2 sin señal','HDMI 2 has no signal'],['Tiempo de París','Weather in París'],['4 en galería','4 in the gallery'],['Perfil 2','Profile 2'],
  ['Tiempo restante sin comprobar\nÚltima comprobación · —\nÚltima renovación confirmada · Ninguna registrada','Remaining time not checked\nLast check · —\nLast confirmed renewal · None yet'],['No se pudo abrir Plex · Comprueba que esté instalada','Could not open Plex · Check that it is installed'],['2,5 s','2.5 s']],
 'studio/public/lang-en.js':[['¿Eliminar «Mar»? Se quitará también de las selecciones de las teles. El archivo original se conserva.','Delete "Mar"? It will also be removed from the selections of your TVs. The original file is kept.'],['¿Eliminar 3 elementos? Se quitará también de las selecciones de las teles. El archivo se borrará del servidor.','Delete 3 items? It will also be removed from the selections of your TVs. The file will be deleted from the server.'],['Subir 2 vídeos y 1 imagen','Upload 2 videos and 1 image'],['Subir 1 vídeo','Upload 1 video'],['Elegir estos 12','Select these 12'],['Subiendo · quedan 3','Uploading · 3 left'],['Aplicar · Ambas TV','Apply · Both TVs'],['Ver vídeo Mar','View video Mar'],['Quitar de favoritos Mar','Remove Mar from favorites'],['3,2 MB en total','3.2 MB in total'],['2 imágenes · 3 vídeos','2 images · 3 videos']]
}
const missing=[]
for(const [dict,files] of [['app/lang-en.js',['app/index.html',...['background','customize','gallery','info','phone','profiles','renew','schedule','settings','studio'].map(n=>'app/'+n+'.js'),'samsung/platform.js']],['studio/public/lang-en.js',['app','core','feed','index','manage','upload'].map(n=>'studio/public/'+n+(n==='app'?'.js':'.php'))]]){
 const tr=translator(dict)
 for(const [from,to] of whole[dict])assert.equal(tr(from),to)
 for(const file of files)for(const s of texts(file))if(spanish.test(s)&&!ignore.test(s)&&!halves.has(s)){
  const out=tr(s)
  if(out===s||spanish.test(out))missing.push(file+': '+s+(out===s?'':' -> '+out))
 }
}
if(missing.length)console.log(missing.join('\n'))
assert.equal(missing.length,0)
console.log('Translations OK')
