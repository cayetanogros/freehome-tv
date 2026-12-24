#!/usr/bin/env python3
"""Creates every logo size from brand/logo.png and brand/icon.png (transparent PNG). Needs Google Chrome."""
from pathlib import Path
import base64,json,os,re,shutil,subprocess,sys,tempfile
root=Path(__file__).resolve().parent.parent
chrome=os.environ.get('CHROME_PATH') or next((c for c in ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',r'C:\Program Files\Google\Chrome\Application\chrome.exe',shutil.which('google-chrome'),shutil.which('chromium')] if c and Path(c).exists()),None)
if not chrome:sys.exit('Google Chrome was not found. Set CHROME_PATH.')
def data(name):return 'data:image/png;base64,'+base64.b64encode((root/'brand'/name).read_bytes()).decode()
script='''
const sizes=[['freehome.png','logo',0,170,1],['marca.png','icon',256,170,1],['freehome-80.png','icon',80,80,.92],['freehome-130.png','icon',130,130,.92]]
const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
Promise.all([load(LOGO),load(ICON)]).then(([logo,icon])=>{
 const out={}
 for(const [name,which,w,h,fill] of sizes){
  const img=which==='logo'?logo:icon,c=document.createElement('canvas'),t=c.getContext('2d')
  c.height=h;c.width=w||Math.round(h*img.width/img.height)
  const scale=Math.min(c.width/img.width,h/img.height)*fill
  t.imageSmoothingQuality='high'
  t.drawImage(img,(c.width-img.width*scale)/2,(h-img.height*scale)/2,img.width*scale,img.height*scale)
  out[name]=c.toDataURL()
 }
 document.body.textContent=JSON.stringify(out)
})
'''.replace('LOGO',json.dumps(data('logo.png')),1).replace('ICON',json.dumps(data('icon.png')),1)
with tempfile.TemporaryDirectory() as tmp:
    page=Path(tmp)/'logo.html'
    page.write_text('<!doctype html><meta charset=utf-8><body><script>'+script+'</script>','utf-8')
    dom=subprocess.run([chrome,'--headless','--virtual-time-budget=5000','--user-data-dir='+tmp+'/chrome','--dump-dom',page.as_uri()],check=True,capture_output=True,text=True,timeout=60).stdout
found=re.search(r'<body>(\{"freehome\.png".*?\})</body>',dom)
if not found:sys.exit('Could not read brand/logo.png or brand/icon.png')
for name,url in json.loads(found[1]).items():
    image=base64.b64decode(url.split(',')[1])
    (root/'app'/name).write_bytes(image)
    if name in('freehome.png','marca.png'):(root/'studio/public/assets'/name).write_bytes(image)
print('Logos updated')
