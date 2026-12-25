from pathlib import Path
import os
import tempfile,subprocess,re,xml.etree.ElementTree as ET,zipfile
build=Path(__file__).resolve().parent.parent/'build'
tv=build/'samsung'
ET.parse(tv/'config.xml')
with zipfile.ZipFile(next(build.glob('*-samsung-unsigned.zip'))) as z: assert z.testzip() is None
html=(tv/'index.html').read_text()
assert all((tv/f).exists() for f in re.findall('<script src="([^"]+)"',html))
with tempfile.TemporaryDirectory() as tmp:
    path=Path(tmp)/'test.html'
    path.write_text('<!doctype html><base href="'+tv.as_uri()+'/"><script>window.errors=[]; onerror=m=>errors.push(m);window.fetch=()=>Promise.reject();window.tizen={application:{getAppsInfo:f=>f([{name:"Netflix",id:"mock"}]),launch:(id,ok)=>{window.launched=id;calls.push(id);ok&&ok()},getCurrentApplication:()=>({hide:()=>calls.push("hide")})},systeminfo:{getPropertyValue:(p,ok)=>ok({connected:[{type:"HDMI",number:2}]})},tvwindow:{setSource:(s,ok)=>{calls.push(s.type+s.number);ok()}}};window.calls=[]</script>'+html.split('<!doctype html>')[1].replace('</html>',"""<script>
    try{
      const key=k=>document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:k,bubbles:true}))
      key(13)
      if(window.launched!=='mock')errors.push('launch')
      calls.length=0;launch(inputs[1])
      if(calls.join()!=='HDMI2,org.tizen.tv-viewer,hide')errors.push('hdmi '+calls)
      calls.length=0;launch(inputs[0])
      if(calls.length)errors.push('hdmi without signal')
      key(38);key(39);key(40)
      if(tab!==1)errors.push('inputs')
      key(10009)
      if(tab!==0)errors.push('back')
      openGroup(2,0); key(13)
      resumeFavorites()
      if(gallery.hidden)errors.push('gallery')
      key(10009)
      if(!gallery.hidden)errors.push('close')
      resumeFavorites()
      if(tab!==0||document.activeElement!==grid.firstElementChild)errors.push('resume settings')
      key(38);key(39);key(40)
      resumeFavorites()
      if(tab!==0||document.activeElement!==grid.firstElementChild)errors.push('resume inputs')
    }catch(e){errors.push(String(e))}
    document.title=JSON.stringify(errors)
    </script></html>"""))
    result=subprocess.run([os.environ.get('CHROME_PATH','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),'--headless','--disable-background-networking','--user-data-dir='+tmp+'/chrome','--dump-dom',path.as_uri()],capture_output=True,text=True,timeout=30)
    match=re.search('<title>(.*?)</title>',result.stdout)
    print(match[1] if match else result.stderr[:300])
    assert match and match[1]=='[]'
