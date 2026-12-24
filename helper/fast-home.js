// Initial launch must not wait for the local foreground subscription.
// The normal dispatcher still checks generation, user stop and Home ownership.
function startWithFavorites() {
  var begun = monotonic();
  var retried = false;
  function active() {
    return !stopping && !stopRequested && !readStop() && generationCurrent() &&
      !visitingLG && homeControl.enabled();
  }
  function attempt() {
    if (!active()) return finish(0);
    log({event:'favorites-request', elapsed: Math.round(monotonic()-begun)});
    launchHome('startup', function(ok) {
      if (!active()) return finish(0);
      if (!ok && !retried && monotonic()-begun < 6000) {
        retried = true;
        setTimeout(attempt, 800);
        return;
      }
      // Even if webOS is not ready to open a CARD, leave Home available.
      if (!ok) log({event:'favorites-unconfirmed'});
      start();
      if (!automatic) return;
      // One bounded check if the HDMI surface won the cold-start race.
      // No override after the user has seen Favorites or touched the remote.
      setTimeout(function() {
        if (retried || startupSettled || !active() || launching || !ready ||
            !screenWatch || !child || child.exited) return;
        var previous=foregroundSequence;
        screenWatch.foreground(function(id) {
          if (previous!==foregroundSequence || startupSettled || !active() || launching ||
              !ready || !id || !(isStockHome(id) || shouldResumeLaunch.source(id))) return;
          retried=true;
          log({event:'favorites-retry'});
          launchHome('startup',function(){});
        });
      }, 4500);
    });
  }
  attempt();
}
// After the three-press gesture the relay has released the remote and LG Home is
// open. Hand over to a fresh controller: detach waits for this process to exit,
// and nativeHomePanel makes it take the Home button without opening Favorites.
function restartAfterLGVisit() {
  try {
    if (JSON.parse(fs.readFileSync(data + '/control.json', 'utf8')).cmd === 'stop') return;
  } catch (ignore) {}
  try {
    var next = cp.spawn(root + '/detach', [JSON.stringify({
      nativeHomeStart: true,
      nativeHomePanel: true
    }), '--after-manual'], {detached: true, stdio: ['pipe', 'ignore', 'ignore']});
    next.on('error', function () {});
    log({event: 'restart-after-lg-visit', pid: next.pid});
  } catch (e) {
    log({event: 'restart-after-lg-visit-failed', error: String(e)});
  }
}
