const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../web/js/cfm_view3d.js'), 'utf8');

function setup() {
  const events = new Map();
  const modalEvents = new Map();
  const timers = new Map();
  const notifications = [], alerts = [];
  let nextTimer = 1, requests = 0, copies = 0;
  const link = { innerHTML: '' };
  const cameraButton = { click() { requests++; } };
  const frame = { contentWindow: {}, contentDocument: {
    getElementById(id) { assert.equal(id, 'Camerabtn'); return cameraButton; }
  }};
  const context = vm.createContext({
    window: { location: { origin: 'http://localhost:8084' }, console: { log() {} },
      addEventListener(name, callback) { events.set(name, callback); } },
    location: { pathname: '/explorer.php' },
    document: { getElementById(id) {
      if (id === 'view3DIfram') return frame;
      if (id === 'shareLink-container') return link;
      throw Error('unexpected element ' + id);
    }},
    $(selector) { if (selector === '#view3DIfram') return { attr() {} };
      assert.equal(selector, '#modal3D'); return {
      on(name, callback) { modalEvents.set(name, callback); },
      modal(action) { if (action === 'hide') modalEvents.get('hide.bs.modal')?.(); }
    }; },
    setInterval(callback, delay) { const id = nextTimer++; timers.set(id, { callback, delay, repeat: true }); return id; },
    clearInterval(id) { timers.delete(id); },
    setTimeout(callback, delay) { const id = nextTimer++; timers.set(id, { callback, delay, repeat: false }); return id; },
    clearTimeout(id) { timers.delete(id); },
    alert(value) { alerts.push(value); }
  });
  vm.runInContext(source, context);
  Object.assign(context, {
    get_SHARE_PARAMS: () => '?model=test',
    get_external_TS: () => null,
    getCurrent3dState: () => '{"trace":true}',
    resetQuake3Dview: () => {},
    resetLegend3Dview: () => {}, resetRepr3Dview: () => {},
    resetBounds3Dview: () => {}, resetExpand3Dview: () => {},
    resetShore3Dview: () => {}, resetTrace3Dview: () => {},
    get_PARAMS: () => 'model=test',
    _notify: value => notifications.push(value),
    toClipBoard: () => { copies++; }
  });
  events.get('DOMContentLoaded')();
  return {
    context, timers, link, notifications, alerts, frame,
    get requests() { return requests; },
    get copies() { return copies; },
    respond(value = 'camera-test', origin = 'http://localhost:8084', source = frame.contentWindow) {
      events.get('message')({ origin, source, data: { call: 'from3DViewer camera', value } });
    },
    hide() { modalEvents.get('hide.bs.modal')?.(); },
    fireTimers() {
      for (const [id, timer] of [...timers]) {
        if (!timer.repeat) timers.delete(id);
        timer.callback();
      }
    }
  };
}

test('valid camera response completes once without polling', () => {
  const app = setup();
  app.context.share3Dview();
  assert.equal(app.requests, 1);
  assert.equal([...app.timers.values()].some(timer => timer.repeat), false);
  app.respond();
  assert.match(app.link.innerHTML, /model=test&state=\{"trace":true\}&camera=camera-test/);
  assert.equal(app.copies, 1);
  assert.equal(app.alerts.length, 1);
  assert.equal(app.timers.size, 0);
  app.respond('duplicate');
  assert.equal(app.copies, 1);
});

test('closing or hiding the modal cancels pending sharing', () => {
  for (const close of [app => app.context.close3Dview(), app => app.hide()]) {
    const app = setup();
    app.context.share3Dview();
    close(app);
    assert.equal(app.timers.size, 0);
    app.respond();
    assert.equal(app.copies, 0);
    assert.equal(app.alerts.length, 0);
  }
});

test('no camera reply times out, and a new request can succeed', () => {
  const app = setup();
  app.context.share3Dview();
  assert.equal(app.timers.size, 1);
  app.fireTimers();
  assert.equal(app.timers.size, 0);
  assert.equal(app.notifications.length, 1);
  app.respond();
  assert.equal(app.copies, 0);
  app.context.share3Dview();
  app.respond('new-camera');
  assert.equal(app.copies, 1);
  assert.match(app.link.innerHTML, /new-camera/);
});

test('concurrent clicks and unrelated window responses cannot copy extra links', () => {
  const app = setup();
  app.context.share3Dview();
  app.context.share3Dview();
  assert.equal(app.requests, 1);
  app.respond('wrong', 'https://evil.example');
  app.respond('wrong', 'http://localhost:8084', {});
  assert.equal(app.copies, 0);
  app.respond('correct');
  assert.equal(app.copies, 1);
  assert.match(app.link.innerHTML, /correct/);
});

test('too many selected faults still avoid a camera request', () => {
  const app = setup();
  app.context.get_SHARE_PARAMS = () => '';
  app.context.share3Dview();
  assert.equal(app.requests, 0);
  assert.equal(app.timers.size, 0);
  assert.match(app.link.innerHTML, /maximum of 50 faults/);
});

test('refresh cancels the old request and missing camera button is recoverable', () => {
  const app = setup();
  app.context.share3Dview();
  app.context.refresh3Dview();
  assert.equal(app.timers.size, 0);
  app.respond();
  assert.equal(app.copies, 0);
  app.frame.contentDocument = { getElementById: () => null };
  app.context.share3Dview();
  assert.equal(app.notifications.length, 1);
  assert.equal(app.timers.size, 0);
});
