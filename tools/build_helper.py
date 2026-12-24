"""Adapts the Home button helper of Clean Your TV 1.34.0 (MIT) so it opens this app."""
from pathlib import Path
import hashlib,io,tarfile,json,subprocess
root=Path(__file__).resolve().parent.parent/'helper'
original=(root/'helper.ipk').read_bytes()
assert hashlib.sha256(original).hexdigest()=='a7bf844c57dab35cfccd26aaca8b2f0fb00b0f0f3916dfe8c9b849de4891ec5e'
license_text=(root/'LICENSE').read_bytes()
prefix='usr/palm/applications/com.local.nativehome/'
def swap(text,old,new):
 assert text.count(old)==1,old
 return text.replace(old,new)
def check(text):
 subprocess.run(['node','--check'],input=text.encode(),check=True)
 return text.encode()
def guard_service(raw):
 # The boot tick also revives a dead controller. A leftover latch never stops it.
 text=raw.decode()
 text=swap(text,"""    if (blocked()) {
      complete(m, {
        blocked: true
      });
      return;
    }
""","")
 text=swap(text,"claim(state, boot(), blocked())","claim(state, boot(), false)")
 text=swap(text,"""      complete(m, {
        skipped: true
      });
""","""      guard(state, function (result) {
        complete(m, result);
      });
""")
 text=swap(text,"running: running(),","running: controllerAlive(),\n      guard: readDebug(guardFile),")
 return check(text+"\n"+(root/'home-guard.js').read_text())
def modify(name,raw):
 if name=='control':
  return raw.replace(b'Clean Your TV',b'FreeHome TV Home button (modified Clean Your TV)').replace(b'0.11.13',b'0.11.18')
 if name==prefix+'appinfo.json' or name.endswith('/packageinfo.json'):
  manifest=json.loads(raw);manifest['version']='0.11.18'
  if name.endswith('/appinfo.json'):manifest['title']=brand['name']+' Home button'
  return json.dumps(manifest,ensure_ascii=False).encode()
 if name=='usr/palm/services/com.local.nativehome.service/service.js':return guard_service(raw)
 if not name.startswith(prefix) or '/' in name[len(prefix):] or not name.endswith('.js'):return raw
 text=raw.decode().replace("'com.gathin.tvhome'","'"+brand['id']+"'")
 text=text.replace("['READ_APP_STATUS', 'READ_RUNNING_APPS', 'READ_POWER_STATE', 'CONTROL_POWER', 'READ_INSTALLED_APPS', 'READ_INPUT_DEVICE_LIST']","['READ_RUNNING_APPS', 'READ_POWER_STATE', 'CONTROL_POWER']")
 if name==prefix+'pair-local.js':
  start=text.index('          send({',text.index('          registered = true;'))
  end=text.index('\n      });\n    }\n    connect();',start)
  text=text[:start]+"""          send({id:'foreground',type:'request',uri:'ssap://com.webos.applicationManager/getForegroundAppInfo',payload:{}});
        } else if (m.id==='foreground'){
          if(m.type!=='response'||p.returnValue===false||typeof p.appId!=='string')return done('foreground-unavailable');
          points=[];
          done();
        }"""+text[end:]
  assert 'listLaunchPoints' not in text
 if name==prefix+'helper-entry.js':
  text=swap(text,"if (params.nativeHomePanel === true) start.nativeHomePanel = true;","if (params.nativeHomePanel === true) start.nativeHomePanel = true;\n    if (params.nativeHomeGuard === true) start.nativeHomeGuard = true;")
 if name==prefix+'native.js':
  # Route cold launch and wake to the same Favorites contract as short Home.
  assert text.count("var params = reason === 'home' ?")==1
  text=text.replace("var params = reason === 'home' ?", "var params = ['home','startup','wake'].indexOf(reason)>=0 ?")
  # Preserve the upstream dispatch guards, remove the serial screen query.
  start=text.index("      if (reason !== 'startup' || !automatic) {")
  end=text.index("      checkForeground();\n    });",start)+len("      checkForeground();")
  text=text[:start]+"      dispatch();"+text[end:]
  start=text.index("  launchHome('startup', function (ok) {")
  end=text.index("}, automatic ? 0 : 1000);",start)
  text=text[:start]+"  startWithFavorites();\n"+text[end:]
  text=text.replace("var foregroundSequence = 0,", "var startupSettled = false;\nvar foregroundSequence = 0,")
  text=text.replace("  foregroundSequence++;\n  if (diagnosticUntil", "  if (id==='"+brand['id']+"') startupSettled=true;\n  foregroundSequence++;\n  if (diagnosticUntil",1)
  text=text.replace("      if (line === 'BACK_DOWN') {","      if (line === 'HOME' || line === 'BACK_DOWN') startupSettled=true;\n      if (line === 'BACK_DOWN') {")
  text=text.replace("if (now - lgHomeSince < 1500) return;", "if (now - lgHomeSince < 200) return;")
  text=text.replace("    resumePendingUntil = now + 10000;", "      startupSettled=true;\n    resumePendingUntil = now + 10000;")
  text=text.replace("    lgHomeSince = isStockHome(lastForeground) ? now : null;", "    lgHomeSince = isStockHome(lastForeground) ? now : null;\n      if (ready && !launching) checkResumeForeground();")
  text+="\n"+(root/'fast-home.js').read_text()
  assert text.count('startupSettled=true')==3
  assert 'now - lgHomeSince < 200' in text
  text=text.replace("if (!shouldResumeLaunch(foreground)) {","if (!foreground) {")
  text=text.replace('  refreshWatchCatalog();','  // No app inventory needed for the Home button.')
  # Three quick Home presses open the LG menu, then the controller starts again.
  # A Stop from anywhere else still leaves it off.
  exit_line="    process.exit(decision.exitCode);\n"
  assert text.count(exit_line)==1
  text=text.replace(exit_line,"    if (decision.reportedReason === 27) restartAfterLGVisit();\n"+exit_line)
  # Only an explicit Stop keeps the controller off. Crash and three-press
  # latches used to survive and also cancelled the next automatic start.
  text=swap(text,"if (automatic && (fs.existsSync(data + '/blocked') || fs.existsSync(data + '/watchdog')) ||",
   "function explicitStop() {\n  try {\n    return JSON.parse(fs.readFileSync(data + '/control.json', 'utf8')).cmd === 'stop';\n  } catch (e) {\n    return false;\n  }\n}\nif ((automatic || launchParams.nativeHomeGuard === true) && explicitStop() ||")
  text=swap(text,"if (!automatic) {\n  if (!generationCurrent()) process.exit(0);\n  var clearedLatches","{\n  if (!generationCurrent()) process.exit(0);\n  var clearedLatches")
  # Create the watch again if the system lost it.
  text=swap(text,"    if (legacyNode && state.intervalSeconds !== 30) scheduleBootWatch(30);",
   "    var tick = m.payload.callback;\n    if (legacyNode && state.intervalSeconds !== 30 || !tick || Math.abs(Date.now() - tick.time) > 120000) scheduleBootWatch(legacyNode ? 30 : 10);")
  timer="}, automatic ? 0 : 1000);"
  assert text.count(timer)==1
  text=text.replace(timer,"}, automatic || launchParams.nativeHomePanel === true ? 0 : 1000);")
  assert 'nativehome.service/enable' in text and 'activitymanager/create' in text
  assert "launch('"+brand['id']+"'" in text
 if text!=raw.decode():subprocess.run(['node','--check'],input=text.encode(),check=True)
 return text.encode()
def archive(value,isdata):
 out=io.BytesIO()
 with tarfile.open(fileobj=io.BytesIO(value)) as src,tarfile.open(fileobj=out,mode='w:gz',format=tarfile.GNU_FORMAT) as dst:
  for m in src:

   if m.isfile():
    updated=modify(m.name,src.extractfile(m).read());m.size=len(updated)
    dst.addfile(m,io.BytesIO(updated))
   else:dst.addfile(m)
  if isdata:
   t=tarfile.TarInfo(prefix+'CYTV-LICENSE.txt');t.size=len(license_text);dst.addfile(t,io.BytesIO(license_text))
 return out.getvalue()
brand=None
def build(settings,target):
 global brand
 brand=settings
 f=io.BytesIO(original);out=io.BytesIO();out.write(f.read(8))
 while True:
  h=f.read(60)
  if not h:break
  n=int(h[48:58]);b=f.read(n);f.read(n%2)
  if h.startswith((b'data.tar.gz',b'control.tar.gz')):b=archive(b,h.startswith(b'data'))
  out.write(h[:48]+str(len(b)).ljust(10).encode()+h[58:]+b+b'\n'*(len(b)%2))
 (target/'home-button-helper_0.11.18_arm.ipk').write_bytes(out.getvalue())
