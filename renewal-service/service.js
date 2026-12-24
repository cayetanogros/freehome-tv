'use strict';
var fs = require('fs'),
  Service = require('webos-service'),
  diagnostics = require('./diagnostics');
var service = new Service('com.freehome.tv.renewal');
var dir = __dirname + '/state',
  activityName = 'com.freehome.tv.renewal.hourly';
var manager, worker, requestLG;
function activityCall(uri, payload, diagnosticOperation) {
  return new Promise(function (resolve) {
    var ended = false,
      request,
      timer = setTimeout(function () {
        finish({ returnValue: false }, 'TIMEOUT');
      }, 10000);
    function finish(r, code) {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      if (request && request.cancel) {
        try {
          request.cancel();
        } catch (_) {
          // Request cleanup must not replace the outcome of the call.
        }
      }
      if (diagnosticOperation && (!r || r.returnValue !== true)) {
        r = {
          returnValue: false,
          diagnostic: {
            component: 'renewal',
            operation: diagnosticOperation,
            code: code || 'REJECTED',
            errorCode: r && r.errorCode
          }
        };
      }
      resolve(r);
    }
    try {
      request = service.call(uri, payload, function (m) {
        finish(m && m.payload);
      });
    } catch (_) {
      finish({ returnValue: false }, 'CALL_EXCEPTION');
    }
  });
}
function readConfig() {
  var text;
  try {
    text = fs.readFileSync(dir + '/settings.json', 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return { enabled: false };
    throw diagnostics.storage('settings', 'read', e);
  }
  try {
    var value = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw { code: 'INVALID_STATE' };
    return value;
  } catch (e) {
    throw diagnostics.storage('settings', 'parse', e);
  }
}
function saveConfig(s) {
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { mode: 448 });
  } catch (e) {
    throw diagnostics.storage('settings', 'mkdir', e);
  }
  try {
    fs.writeFileSync(dir + '/settings.tmp', JSON.stringify(s), { mode: 384 });
  } catch (e) {
    throw diagnostics.storage('settings', 'write', e);
  }
  try {
    fs.renameSync(dir + '/settings.tmp', dir + '/settings.json');
  } catch (e) {
    throw diagnostics.storage('settings', 'rename', e);
  }
}
var io = require('./local-io').createLocalIO({
  stateFile: dir + '/renewal.json',
  request: async function (op, token) {
    if (!manager.allowed()) throw new Error('disabled');
    if (!requestLG) requestLG = require('./transport').createRequest();
    return requestLG(op, token);
  }
});
var readToken = io.readToken;
io.readToken = async function () {
  if (!manager.allowed()) return '';
  return readToken();
};
worker = require('./renewal').createRenewal(io, { enabled: true });
manager = require('./manager')({
  load: readConfig,
  save: saveConfig,
  now: Date.now,
  run: function () {
    return worker.run();
  },
  schedule: function () {
    return activityCall(
      'luna://com.palm.activitymanager/create',
      {
        activity: {
          name: activityName,
          description: 'Opt-in Developer Mode renewal',
          type: { foreground: true, persist: true },
          schedule: { interval: '1h' },
          callback: {
            method: 'luna://com.freehome.tv.renewal/tick',
            params: {}
          }
        },
        start: true,
        replace: true,
        subscribe: false
      },
      'schedule'
    );
  },
  cancel: function () {
    return activityCall('luna://com.palm.activitymanager/cancel', {
      activityName: activityName
    });
  }
});
function respond(m, state) {
  m.respond({
    returnValue: true,
    version: require('./package.json').version,
    state: state
  });
}
service.register('status', function (m) {
  respond(m, manager.status());
});
service.register('enable', function (m) {
  manager.enable().then(function (s) {
    respond(m, s);
  });
});
service.register('disable', function (m) {
  manager.disable().then(function (s) {
    respond(m, s);
  });
});
service.register('check', function (m) {
  manager.check().then(function (s) {
    respond(m, s);
  });
});
service.register('tick', function (m) {
  manager.check().then(function (s) {
    if (m.activity)
      service.activityManager.complete(
        m.activity,
        { restart: manager.allowed() },
        function () {
          respond(m, s);
        }
      );
    else respond(m, s);
  });
});

