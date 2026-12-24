// Runs inside the startup service on every activity tick. The controller can die
// without its handover working, so each tick checks it and starts it again.
var controllerApp = '/media/developer/apps/usr/palm/applications/com.local.nativehome';
var guardFile = '/tmp/nativehome-guard.json';
// true or false only when other users' processes are visible; otherwise null.
function controllerAlive() {
  var visible = false, me = process.getuid(), ids;
  try { ids = fs.readdirSync('/proc'); } catch (e) { return null; }
  for (var i = 0; i < ids.length; i++) {
    if (!/^[1-9][0-9]*$/.test(ids[i])) continue;
    try {
      if (fs.statSync('/proc/' + ids[i]).uid !== me) visible = true;
      var args = fs.readFileSync('/proc/' + ids[i] + '/cmdline', 'utf8').split('\0');
      if (args[0] === 'com.local.nativehome' || args.indexOf(controllerApp + '/native.js') >= 0) return true;
    } catch (e) {}
  }
  return visible ? false : null;
}
// A duplicate launch is harmless: the controller lock admits only one.
// At most 6 starts in 10 minutes, so a broken controller cannot loop.
function guard(state, done) {
  if (!state || state.enabled !== true) return done({skipped: true});
  var alive = controllerAlive(), now = Date.now();
  if (alive !== false) return done({skipped: true, alive: alive});
  var sinceBoot = now - state.claimedAt;
  if (sinceBoot >= 0 && sinceBoot < 25000) return done({skipped: true, starting: true});
  var starts = readDebug(guardFile);
  starts = (Array.isArray(starts) ? starts : []).filter(function (t) { return t <= now && now - t < 600000; });
  if (starts.length >= 6 || starts.length && now - starts[starts.length - 1] < 25000) return done({waiting: true});
  starts.push(now);
  fs.writeFileSync(guardFile, JSON.stringify(starts));
  // Just after power-on, open the app too. Later, only take the Home button back.
  call('luna://com.webos.applicationManager/launch', {
    id: 'com.local.nativehome',
    params: sinceBoot >= 0 && sinceBoot < 120000 ?
      {nativeHomeAuto: true, nativeHomeBoot: true} :
      {nativeHomeStart: true, nativeHomePanel: true, nativeHomeGuard: true}
  }, function (r) { done({restarted: true, launch: r}); });
}
