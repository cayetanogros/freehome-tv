const infoBox=document.createElement('aside')
infoBox.id='saverInfo'
infoBox.hidden=true
infoBox.innerHTML='<div id="saverTime"></div><div id="saverDate"></div><div id="saverWeather"></div>'
document.body.appendChild(infoBox)
const saverClock=new Intl.DateTimeFormat(LOCALE,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const saverDay=new Intl.DateTimeFormat(LOCALE,{weekday:'long',day:'numeric',month:'short'})
let infoTimer,weatherData,weatherPending=false,retryAfter=0
function sky(n){
 if(n===0)return 'Despejado'
 if(n<3)return 'Pocas nubes'
 if(n===3)return 'Nublado'
 if(n<=48)return 'Niebla'
 if(n<=57)return 'Llovizna'
 if(n<=67)return 'Lluvia'
 if(n<=77)return 'Nieve'
 if(n<=82)return 'Chubascos'
 if(n<=86)return 'Nieve'
 return 'Tormenta'
}
function stopInfo(){
 clearInterval(infoTimer)
 infoBox.hidden=true
}
function showInfo(cfg){
 stopInfo()
 if(!cfg.clock&&!cfg.date&&!cfg.weather)return
 infoBox.hidden=false
 function update(){
  const now=new Date()
  const date=saverDay.format(now)
  $('#saverTime').textContent=cfg.clock?saverClock.format(now):''
  $('#saverDate').textContent=cfg.date?date.charAt(0).toUpperCase()+date.slice(1):''
  const line=$('#saverWeather')
  updateWeather(line,cfg.weather,()=>{if(!infoBox.hidden&&infoTimer===owner)update()})
 }
 let owner=infoTimer;update()
 infoTimer=setInterval(update,5000);owner=infoTimer
}

// Weather by Open-Meteo, straight from the TV. No key and no account.
const weatherPlace=()=>pref.place||BRAND.weather
async function getJSON(url){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000)
 try{
  const r=await fetch(url,{signal:ctrl.signal})
  if(!r.ok)throw Error('HTTP '+r.status)
  return await r.json()
 }finally{clearTimeout(timer)}
}
async function findPlace(text){
 const {results}=await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&language='+LANG+'&name='+encodeURIComponent(text))
 return results?.length?{name:results[0].name,lat:results[0].latitude,lon:results[0].longitude}:null
}
async function getWeather({lat,lon}){
 const {current:c}=await getJSON('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,weather_code&timeformat=unixtime')
 if(![c.temperature_2m,c.weather_code,c.time].every(Number.isFinite))throw Error('weather')
 return c
}
function updateWeather(line,enabled,refresh){
  line.textContent=''
  if(!enabled)return
  const place=weatherPlace()
  if(!place){line.textContent='Elige tu ciudad en Ajustes';return}
  if(weatherData&&Date.now()-weatherData.time*1000<3600000){
   line.textContent=place.name+' · '+Math.round(weatherData.temperature_2m)+' °C · '+sky(weatherData.weather_code)
  }
  if(!weatherPending&&Date.now()>=retryAfter){
   weatherPending=true
   retryAfter=Date.now()+300000
   getWeather(place).then(r=>{
    if(place!==weatherPlace())return
    weatherData=r
    retryAfter=Date.now()+900000
    refresh()
   }).catch(()=>{}).finally(()=>{weatherPending=false})
  }
}
