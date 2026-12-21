const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const script = fs.readFileSync('public/signage.js', 'utf8');
function player(count, portrait = true) {
  const slides = Array.from({ length: count }, (_, i) => ({ style: { display: i ? 'none' : 'block' } }));
  const timers = [];
  const requests = [];
  const window = {
    innerWidth: portrait ? 1080 : 1920, innerHeight: portrait ? 1920 : 1080,
    setInterval: (fn, ms) => timers.push({ fn, ms }),
    setTimeout: (fn, ms) => timers.push({ fn, ms }),
    location: { href: 'http://signage.test/', reload: () => { window.reloaded = true; } },
  };
  function XMLHttpRequest() {
    this.open = (...args) => requests.push(args);
    this.send = () => {};
  }
  vm.runInNewContext(script, { window, document: { querySelectorAll: () => slides }, XMLHttpRequest });
  return { slides, timers, requests, window };
}

test('portrait cycles through all cards and wraps around', () => {
  const p = player(3);
  const tick = p.timers.find(t => t.ms === 10000).fn;
  tick(); assert.deepEqual(p.slides.map(s => s.style.display), ['none', 'block', 'none']);
  tick(); tick(); assert.deepEqual(p.slides.map(s => s.style.display), ['block', 'none', 'none']);
});
test('landscape pauses rotation; resizing resumes it', () => {
  const p = player(2, false);
  const tick = p.timers[0].fn;
  tick(); assert.equal(p.slides[0].style.display, 'block');
  p.window.innerWidth = 1080; p.window.innerHeight = 1920;
  tick(); assert.equal(p.slides[1].style.display, 'block');
});
test('empty and single-event screens still refresh without rotation errors', () => {
  for (const count of [0, 1]) {
    const p = player(count);
    p.timers[0].fn();
    p.timers.find(t => t.ms === 300000).fn();
    assert.deepEqual(p.requests[0], ['GET', 'http://signage.test/', true]);
    p.timers.find(t => t.ms === 60000).fn();
    assert.equal(p.window.reloaded, true);
  }
});

// Exercise the server feed loader without accessing the real feed or credentials.
function loadEvents(fetch) {
  function compile(file, require) {
    const exports = {};
    const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    vm.runInNewContext(output, { exports, require, fetch, process: { env: { EVENTS_API_URL: 'https://feed.test' } }, AbortSignal, Date });
    return exports;
  }
  const normalize = compile('lib/normalizeEvents.ts');
  return compile('lib/events.ts', () => normalize).getEvents;
}
test('feed loader sorts future events, limits to six and caches for five minutes', async () => {
  let options;
  const events = Array.from({ length: 8 }, (_, i) => ({ event: {
    id: i, title: 'Event ' + i, first_date: new Date(Date.now() + (8 - i) * 86400000).toISOString(),
  } }));
  events.push({ event: { id: 99, title: 'Past', first_date: '2000-01-01' } });
  const get = loadEvents(async (_url, init) => { options = init; return { ok: true, json: async () => ({ events }) }; });
  const result = await get();
  assert.equal(result.length, 6);
  assert.deepEqual(Array.from(result, e => e.id), [7, 6, 5, 4, 3, 2]);
  assert.equal(options.next.revalidate, 300);
});
test('upstream and malformed-feed failures reject so ISR can retain the last good page', async () => {
  await assert.rejects(loadEvents(async () => ({ ok: false }))());
  await assert.rejects(loadEvents(async () => ({ ok: true, json: async () => ({ error: 'broken' }) }))());
  const result = await loadEvents(async () => ({ ok: true, json: async () => ({ events: [] }) }))();
  assert.equal(result.length, 0);
});
