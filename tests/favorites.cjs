const vm=require('vm'),assert=require('assert/strict')
const read=f=>require('fs').readFileSync('app/'+f,'utf8')+'\n'
const src=read('brand.js')+'const LANG="es",LOCALE="es-ES",tr=t=>t,weatherPlace=()=>null\n'+require('fs').readFileSync('app/settings.js','utf8')+'\n'+require('fs').readFileSync('app/index.html','utf8').split('<script>')[1].split('</script>')[0]
const localStorage={freehome:JSON.stringify({hidden:[1],theme:2,color:false})}
let requested=[]
function PalmServiceBridge(){this.call=(uri,data)=>requested.push(JSON.parse(data).id)}
function load(){
 const nodes={}
 function element(){return {contains(b){return b.parentNode===this},setAttribute(){},style:{setProperty(k,v){this[k]=v}},children:[],appendChild(b){this.children.push(b);b.parentNode=this},get firstChild(){return this.children[0]},set innerHTML(x){this.children=[]},focus(){document.activeElement=this},click(){this.onclick()}}}
 const document={querySelector:q=>nodes[q]??=element(),createElement:element,addEventListener(){}}
 vm.runInNewContext(src,{document,localStorage,setInterval(){},window:{PalmServiceBridge},PalmServiceBridge})
 return {grid:nodes['#grid'],tab:i=>{nodes.nav.children[Math.min(i,2)].click();if(i===2||i===4)nodes['#grid'].children[i===2?6:7].click()},down:()=>document.onkeydown({keyCode:40,preventDefault(){}}),document}
}
let a=load()
assert.equal(a.grid.children.length,9)
a.tab(2);a.down();a.down();assert.equal(a.document.activeElement.textContent,'＋ HDMI 1')
for(let i=10;i<14;i++)a.grid.children[i].click()
a=load();assert.equal(a.grid.children.length,13);assert.equal(a.grid.className,'moreRight')
assert(!a.grid.children.some(b=>b.textContent==='YouTube'))
assert.equal(a.grid.children[12].textContent,'HDMI 4')
a.tab(2);a.grid.children[13].click();a=load();assert.equal(a.grid.children.length,12)
a.tab(1);assert.equal(a.grid.children.length,4)
console.log('OK')
a=load()
const key=keyCode=>a.document.onkeydown({keyCode,preventDefault(){}})
key(38);key(39);assert.equal(a.grid.children.length,4)
key(40);assert.equal(a.document.activeElement.textContent,'HDMI 1')
key(38);key(39);assert.equal(a.grid.children.length,8);key(40);key(39);key(13);assert.equal(a.grid.children.length,26)
assert.equal(a.document.activeElement,a.grid.firstChild)
key(13);assert.equal(a.grid.firstChild.textContent,'＋ Netflix')
console.log('Navegación OK')

for(let i=0;i<4;i++){
 a=load()
 a.tab(i)
 if(i===2){key(461);key(461)}
 key(461)
 assert.equal(a.document.activeElement,a.grid.firstChild)
 assert.equal(a.grid.children.length,11)
 key(461);key(461)
 a.document.onkeydown({keyCode:461,repeat:true,preventDefault(){}})
 assert.equal(a.document.activeElement,a.grid.firstChild)
 key(38)
 assert.equal(a.document.activeElement.textContent,'Favoritos')
 assert.equal(a.document.activeElement.parentNode.children.length,3)
}
assert.deepEqual(requested,[])
console.log('Atrás en las cuatro secciones y toques repetidos OK')

key(39);key(39);for(let i=0;i<6;i++)key(40);key(39)
assert.equal(a.document.activeElement.textContent,'Ajustes TV')
assert.deepEqual(requested,[])
key(13)
assert.deepEqual(requested,['com.palm.app.settings'])
key(461);key(461)
assert.equal(a.grid.children.length,11)
console.log('Ajustes TV OK')

a.tab(2)
for(const b of a.grid.children){
 const path=b.style['--logo'].split('"')[1]
 assert(require('fs').existsSync('app/'+path))
}
console.log('26 iconos OK')

a=load();a.tab(2)
for(let i=0;i<5;i++)a.down()
assert(a.document.activeElement.textContent.includes('Mantenimiento'))
for(let i=14;i<26;i++)a.grid.children[i].click()
a=load()
assert.equal(a.grid.children.length,23)
assert(a.grid.children.some(b=>b.textContent==='HBO Max'))
assert.equal(a.grid.className,'moreRight')
a.tab(2);a.grid.children[15].click()
a=load()
assert(!a.grid.children.some(b=>b.textContent==='HBO Max'))
console.log('Nuevos favoritos OK')

const labels=()=>a.grid.children.map(b=>b.textContent)
const before=labels()
key(38);key(39);key(39);key(40);key(39);key(40)
assert.equal(a.document.activeElement.textContent,'Ordenar favoritos')
key(13);key(13);key(37);key(40);key(39)
assert.equal(labels()[6],before[0])
key(461);assert.deepEqual(labels(),before)
a.tab(4);key(13);key(40);key(39);key(13)
const expected=before.slice();expected.splice(6,0,expected.shift())
key(461);key(461);key(461);assert.deepEqual(labels(),expected)
a=load();assert.deepEqual(labels(),expected)
a.tab(4);const hdmi=labels().indexOf('HDMI 1')
a.grid.children[hdmi].focus();key(13)
for(let n=0;n<hdmi;n++)key(37)
key(13);a=load();assert.equal(labels()[0],'HDMI 1')
assert.equal(requested.length,1)
console.log('Ordenar, cancelar, persistencia y HDMI OK')
