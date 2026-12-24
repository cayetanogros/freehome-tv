const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const code=fs.readFileSync('helper/fast-home.js','utf8')
function test({reply=true,screen='com.webos.app.hdmi3',change={},stop=false}={}){
 const timers=[],events=[]
 const x={stopping:stop,stopRequested:false,visitingLG:false,readStop:()=>false,generationCurrent:()=>true,homeControl:{enabled:()=>true},monotonic:()=>1,log(){},launchHome(r,cb){events.push('open'); cb(reply)},setTimeout(cb){timers.push(cb)},start(){events.push('ready')},finish(){events.push('exit')},automatic:true,startupSettled:false,launching:false,ready:true,screenWatch:{foreground:cb=>cb(screen)},child:{},foregroundSequence:1,isStockHome:()=>false,shouldResumeLaunch:{source:id=>id.includes('hdmi')}}
 vm.runInNewContext(code+';startWithFavorites()',x)
 assert.deepEqual(events.slice(0,1),[stop?'exit':'open'])
 Object.assign(x,change)
 while(timers.length)timers.shift()()
 return events.join(' ')
}
assert.equal(test(),'open ready open')
assert.equal(test({screen:'youtube.leanback.v4'}),'open ready')
assert.equal(test({change:{startupSettled:true}}),'open ready')
assert.equal(test({change:{stopRequested:true}}),'open ready')
assert.equal(test({stop:true}),'exit')
assert.equal(test({reply:false}),'open open ready')
assert.equal(test({reply:false,change:{stopping:true}}),'open exit')
function visit(control){
 const spawned=[],x={data:'d',root:'r',log(){},fs:{readFileSync(){if(!control)throw Error('ENOENT');return control}},cp:{spawn(...a){spawned.push(a);return {pid:1,on(){}}}}}
 vm.runInNewContext(code+';restartAfterLGVisit()',x)
 return spawned
}
const [again]=visit()
assert.equal(again[0],'r/detach');assert.equal(again[1][1],'--after-manual')
assert.deepEqual(JSON.parse(again[1][0]),{nativeHomeStart:true,nativeHomePanel:true})
assert.equal(again[2].stdio[0],'pipe')
assert.equal(visit('{"cmd":"stop"}').length,0)
assert.equal(visit('{"cmd":"startup-status"}').length,1)
console.log('10 escenarios OK')
