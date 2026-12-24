const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const code=fs.readFileSync('helper/home-guard.js','utf8'),now=1e12
function run({procs={},starts=null,enabled=true,claimed=now-1e7}={}){
 const calls=[];let out,saved
 const all={1:{uid:0,cmd:'init'},50:{uid:9,cmd:'node\0service.js'},...procs}
 const x={process:{getuid:()=>9},Date:{now:()=>now},JSON,readDebug:()=>starts,call(u,a,cb){calls.push(a);cb({returnValue:true})},
  fs:{readdirSync:()=>[...Object.keys(all).filter(k=>all[k]),'locks'],statSync:p=>({uid:all[p.split('/')[2]].uid}),readFileSync:p=>all[p.split('/')[2]].cmd,writeFileSync(f,v){saved=JSON.parse(v)}}}
 vm.runInNewContext(code+';guard(state,done)',Object.assign(x,{state:{enabled,claimedAt:claimed},done:r=>out=r}))
 return {calls,out,saved}
}
const live={77:{uid:5,cmd:'com.local.nativehome\0'}}
assert.equal(run({procs:live}).calls.length,0)
assert.equal(run({procs:{77:{uid:5,cmd:'node\0/media/developer/apps/usr/palm/applications/com.local.nativehome/native.js\0{}'}}}).calls.length,0)
assert.equal(run({procs:{77:{uid:5,cmd:'com.local.nativehome.service\0'}}}).calls.length,1)
let r=run();assert.equal(r.calls[0].params.nativeHomeGuard,true);assert.equal(r.calls[0].params.nativeHomeAuto,undefined);assert.equal(r.saved.length,1)
assert.equal(run({claimed:now-60000}).calls[0].params.nativeHomeAuto,true)
assert.equal(run({claimed:now-5000}).calls.length,0)
assert.equal(run({enabled:false}).calls.length,0)
assert.equal(run({procs:{1:null}}).out.alive,null)
assert.equal(run({starts:[now-5000]}).out.waiting,true)
assert.equal(run({starts:[1,2,3,4,5,6].map(n=>now-n*60000)}).out.waiting,true)
assert.equal(run({starts:[1,2,3,4,5,6].map(n=>now-n*700000)}).calls.length,1)
console.log('11 escenarios de vigilancia OK')
