const vm=require('vm'),fs=require('fs'),assert=require('assert/strict')
const source=fs.readFileSync('app/stream.js','utf8')
const loop=fs.readFileSync('app/loop-index.js','utf8')
const index=eval(loop+';loopIndex'),urls=Object.keys(index)
for(const period of [241/24,30,60]){
 let pump,ms,current,i=0,t=0,commits=0,appends=0,limit=0
 const buf={buffered:{length:1,start(){return limit}},remove(a,b){limit=b},appendBuffer(data){
 assert(data.length>10000)
 const [,,,length,lead]=index[current]
 assert(Math.abs(this.timestampOffset+lead-t)<.00001)
 t+=length;appends++
 }}
 const ctx={clearInterval(){},setInterval(fn){pump=fn},URL:{createObjectURL(){return 'blob:test'},revokeObjectURL(){}},atob,MediaSource:class{static isTypeSupported(){return true}constructor(){ms=this;this.readyState='open'}addSourceBuffer(){return buf}},XMLHttpRequest:class{open(m,u){this.url=current=u}send(){this.response=fs.readFileSync('app/'+this.url).buffer;this.onload()}}}
 ctx.window=ctx;vm.runInNewContext(loop+';'+source,ctx)
 const el={currentTime:0,play:()=>Promise.resolve()}
 ctx.streamPlaylist(el,urls[0],()=>{},{interval:period,peek(){return {index:++i,url:urls[i%urls.length]}},commit(n){assert.equal(++commits,n);assert(Math.abs(el.currentTime-n*period)<5.2)},fallback(){throw Error('fallback')}})
 ms.onsourceopen()
 for(;el.currentTime<period*26+5.25;el.currentTime+=.15){pump();assert(t>el.currentTime)}
 assert.equal(commits,26);el.closeStream();console.log({period,appends,commits})
}
const light=vm.runInNewContext(source+';lightTransition')
assert.equal(light(9,10,{fade:1.5}),0)
assert.equal(light(10,10,{}),.6)
assert.equal(light(10,10,{dim:0}),0)
assert.equal(light(10.3,10,{}),light(9.7,10,{}))
const writer=vm.runInNewContext(loop+';'+source+';fragmentWriter()', {atob})
const boxes=[]
for(const url of [urls[0],urls[0],urls[1],urls[12],urls[13]]){
 const bytes=Buffer.from(eval(loop+';loopIndex')[url][2],'base64')
 writer({appendBuffer:d=>boxes.push(d.toString('ascii',4,8))},bytes,url)
}
assert.deepEqual(boxes,['ftyp','moof','moof','ftyp','moof'])
