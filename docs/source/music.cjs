// Writes the soundtrack of the promo video. Fully synthesized: node music.cjs out.wav
const fs=require('fs'),R=44100,D=54,N=R*D,L=new Float32Array(N),Q=new Float32Array(N)
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647*2-1
const hz=m=>440*2**((m-69)/12)
function put(t,len,fn,pan=0,wet=0){const a=Math.round(t*R),n=Math.round(len*R);for(let i=0;i<n&&a+i<N;i++){const v=fn(i/R,i/n);L[a+i]+=v*(1-pan)*.7;Q[a+i]+=v*(1+pan)*.7;if(wet)for(const [d,g] of [[.23,.34],[.41,.2],[.67,.11]]){const j=a+i+Math.round(d*R);if(j<N){L[j]+=v*g*wet*(1+pan);Q[j]+=v*g*wet*(1-pan)}}}}
const pad=(t,len,m,g)=>put(t,len,(s,x)=>{const e=Math.min(1,s/.9)*Math.min(1,(len-s)/1.1),f=hz(m);return g*e*(Math.sin(6.2832*f*s)+.5*Math.sin(6.2832*f*1.003*s)+.22*Math.sin(6.2832*f*2*s+.4*Math.sin(s)))},((m*7)%5-2)/6)
const pluck=(t,m,g,pan)=>put(t,1.1,s=>{const f=hz(m);return g*Math.exp(-s*4.6)*Math.min(1,s/.004)*(Math.sin(6.2832*f*s)+.35*Math.sin(6.2832*2*f*s)*Math.exp(-s*6)+.12*Math.sin(6.2832*3.01*f*s)*Math.exp(-s*12))},pan,1)
const kick=(t,g)=>put(t,.32,s=>g*Math.exp(-s*13)*Math.sin(6.2832*(46*s+ 5.2*(1-Math.exp(-s*34)))))
const hat=(t,g)=>{let p=0;put(t,.06,s=>{const n=rnd(),h=n-p;p=n;return g*h*Math.exp(-s*75)},.25)}
const whoosh=(t,len,g)=>{let y=0;put(t,len,(s,x)=>{y+=(.02+.22*Math.sin(3.14159*x))*(rnd()-y);return g*y*Math.sin(3.14159*x)**2})}
const click=(t,g=.16)=>put(t,.07,s=>g*Math.exp(-s*70)*Math.sin(6.2832*1500*s)+g*.5*Math.exp(-s*120)*Math.sin(6.2832*2600*s))
// Before: a restless low pulse
for(const m of [38,45,50])pad(0,13.2,m,.05)
for(let t=3.2;t<12.5;t+=.3){put(t,.2,s=>.12*Math.exp(-s*20)*Math.sin(6.2832*hz(38+(Math.round(t/.3)%8===5?1:0))*s)*1.4);if(t>4.4)hat(t+.15,.05)}
for(const t of [4.5,5.52,6.54,7.56])put(t,.3,s=>.16*Math.exp(-s*14)*(Math.sin(6.2832*220*s)+Math.sin(6.2832*233*s)),0,.5)
whoosh(8.35,.5,.5);put(10.2,.6,s=>.2*Math.exp(-s*7)*(Math.sin(6.2832*110*s)+Math.sin(6.2832*116.5*s)),0,1)
put(12.55,.6,s=>.22*Math.exp(-s*5)*Math.sin(6.2832*(900*Math.exp(-s*7)+40)*s));whoosh(14.6,.9,.4)
// After: 96 bpm, D major
const beat=60/96,bars=[[50,57,62,66],[47,54,59,62],[43,50,59,62],[45,52,57,61]]
for(let b=0;15+b*4*beat<51;b++){
 const t=15+b*4*beat,ch=bars[b%4]
 for(const m of ch)pad(t-.2,4*beat+1,m,.042)
 for(let i=0;i<8;i++){const m=ch[[1,2,3,2,1,3,2,3][i]]+12;pluck(t+i*beat/2,m,.085*(i%4===0?1.2:.85),i%2?.35:-.35);if(b>2&&i%2)hat(t+i*beat/2,.035)}
 if(b>0)for(const i of [0,2])kick(t+i*beat,.42)
 if(b>5)pluck(t+beat*2.5,ch[3]+24,.045,.1)
 put(t,4*beat,(s,x)=>.1*Math.min(1,s/.03)*Math.exp(-s*.9)*Math.sin(6.2832*hz(ch[0]-12)*s))
}
for(const m of [38,50,57,62,66,69])pad(50,4,m,.05)
for(const t of [20.6,21.1,21.6,22.1,23.9,24.4,24.9,25.3,25.8,26.2,28,28.5,30,32,34,36,37.8,38.1,38.7,39,40.2,40.8,41.4])click(t)
for(const t of [16.8,27,29,31,33,35,42.4,47.2])whoosh(t-.2,.55,.28)
let top=0;for(let i=0;i<N;i++){const s=i/R,g=Math.min(1,s/.4)*Math.min(1,(D-s)/2.2);L[i]=Math.tanh(L[i]*1.25)*g;Q[i]=Math.tanh(Q[i]*1.25)*g;top=Math.max(top,Math.abs(L[i]),Math.abs(Q[i]))}
const b=Buffer.alloc(44+N*4);b.write('RIFF');b.writeUInt32LE(36+N*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(R,24);b.writeUInt32LE(R*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(N*4,40)
for(let i=0;i<N;i++){b.writeInt16LE(L[i]/top*29000|0,44+i*4);b.writeInt16LE(Q[i]/top*29000|0,46+i*4)}
fs.writeFileSync(process.argv[2],b)
