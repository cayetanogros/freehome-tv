"""Turns the LG web app into the Samsung Tizen one. Called by tools/build.py."""
from pathlib import Path
import re,shutil
base=Path(__file__).resolve().parent
def build(src,out):
    shutil.copytree(src,out,ignore=shutil.ignore_patterns('appinfo.json','renew.js','home-return.js','phone.js','qr.js'))
    for name in ['config.xml','platform.js','resume.js']:shutil.copy(base/name,out/name)
    page=out/'index.html'
    html=page.read_text()
    html=html[:html.index('let apps=')]+"""let apps=[['Netflix','11101200001','761626'],['YouTube','111299001912','bd2926'],['Prime Video','3201512006785','12639c'],['Disney+','3201901017640','154692'],['Apple TV','3201807016597','252830'],['Spotify','3201606009684','136543'],['Plex','3201512006963','86561c']]
let inputs=[1,2,3].map(n=>['HDMI '+n,'hdmi'+n,'275977'])
const extra=[]
"""+html[html.index('const catalog='):]
    html=html[:html.index('function launch(')]+html[html.index('function button('):]
    html=re.sub('<script src="(qr|phone|renew|home-return).js"></script>','',html)
    html=html.replace('<script src="settings.js">','<script src="platform.js"></script><script src="settings.js">').replace('openGroup(5,3)','openGroup(5,2)').replace('Mantén Atrás para salir','Salir desde Sistema')
    html=html.replace('  // webOS gestiona la pulsación larga de Atrás y abre Inicio.','')
    page.write_text(html.replace('</html>','<script src="resume.js"></script></html>'))
    p=out/'settings.js'
    s=p.read_text()
    s=s[:s.index("   add('Ajustes TV'")]+"""   add('Acerca de FreeHome TV',()=>tvMessage('FreeHome TV 1.0.0 · Samsung Tizen'),'1.0.0')
   add('Salir de FreeHome TV',exitSamsung)
"""+s[s.index('   inputs.forEach'):].lstrip('\n')
    p.write_text(s.replace('openGroup(5,3+i)','openGroup(5,2+i)').replace("   add('Desde el móvil',()=>startPhone())",""))
    for p in [page,*out.glob('*.js')]:
        p.write_text(re.sub(r'\b461\b','10009',p.read_text()) if p.name in ['index.html','gallery.js','customize.js','schedule.js','profiles.js','background.js'] else p.read_text())
