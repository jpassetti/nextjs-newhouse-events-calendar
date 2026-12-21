const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const script = fs.readFileSync('public/signage.js', 'utf8');
function player(count, portrait = true, landscapeCards = [], landscapeSlides = [], wide = false) {
  const slides = Array.from({ length: count }, (_, i) => ({ style: { display: i ? 'none' : 'block' } }));
  const timers = [];
  const requests = [];
  const styles = [];
  const imageRequests = [];
  const imageErrors = [];
  const eventListeners = {};
  const typographySelectors = [
    '.portrait-display .event-title',
    '.portrait-display .event-date',
    '.portrait-display .event-location',
    '.portrait-display .event-description',
    '.portrait-display .event-qr-message',
    '.landscape-rotator .event-kicker',
    '.landscape-rotator .event-title',
    '.landscape-rotator .event-date',
    '.landscape-rotator .event-location',
    '.landscape-rotator .event-description',
    '.no-events-title',
    '.no-events-text',
  ];
  const typographyElements = {};
  typographySelectors.forEach(selector => {
    typographyElements[selector] = [{ style: {} }];
  });
  const head = { appendChild: style => styles.push(style) };
  const window = {
    innerWidth: wide ? 3840 : portrait ? 1080 : 1920,
    innerHeight: wide ? 2160 : portrait ? 1920 : 1080,
    setInterval: (fn, ms) => timers.push({ fn, ms }),
    setTimeout: (fn, ms) => timers.push({ fn, ms }),
    addEventListener: (name, fn) => { eventListeners[name] = fn; },
    location: { href: 'http://signage.test/', reload: () => { window.reloaded = true; } },
    console: { error: message => imageErrors.push(message) },
  };
  function XMLHttpRequest() {
    this.open = (...args) => requests.push(args);
    this.send = () => {};
  }
  function Image() {
    const image = { naturalWidth: 0, naturalHeight: 0, onload: null, onerror: null, source: '' };
    Object.defineProperty(image, 'src', {
      get() { return this.source; },
      set(value) { this.source = value; },
    });
    imageRequests.push(image);
    return image;
  }
  vm.runInNewContext(script, {
    window,
    Image,
    document: {
      querySelectorAll: selector => {
        if (selector === '.portrait-slide') return slides;
        if (selector === '.landscape-slide') return landscapeSlides;
        if (typographyElements[selector]) return typographyElements[selector];
        return landscapeCards;
      },
      createElement: () => ({ styleSheet: { cssText: '' } }),
      getElementsByTagName: () => [head],
    },
    XMLHttpRequest,
  });
  return { slides, landscapeSlides, timers, requests, styles, imageRequests, imageErrors, window, eventListeners, typographyElements };
}

test('portrait cycles through all cards and wraps around', () => {
  const p = player(3);
  const tick = p.timers.find(t => t.ms === 10000).fn;
  tick(); assert.deepEqual(p.slides.map(s => s.style.display), ['none', 'block', 'none']);
  tick(); tick(); assert.deepEqual(p.slides.map(s => s.style.display), ['block', 'none', 'none']);
});
test('landscape rotates one slide every ten seconds and wraps after thirty seconds', () => {
  const landscapeSlides = Array.from({ length: 3 }, (_, i) => ({
    style: { display: i ? 'none' : 'block' },
  }));
  const p = player(2, false, [], landscapeSlides);
  const tick = p.timers.find(t => t.ms === 10000).fn;
  tick(); assert.deepEqual(p.landscapeSlides.map(s => s.style.display), ['none', 'block', 'none']);
  tick(); assert.deepEqual(p.landscapeSlides.map(s => s.style.display), ['none', 'none', 'block']);
  tick(); assert.deepEqual(p.landscapeSlides.map(s => s.style.display), ['block', 'none', 'none']);
  p.window.innerWidth = 1080; p.window.innerHeight = 1920;
  tick(); assert.equal(p.slides[1].style.display, 'block');
});
test('empty and single-event screens still refresh without rotation errors', () => {
  for (const count of [0, 1]) {
    const p = player(count);
    p.timers[0].fn();
    p.timers.find(t => t.ms === 300000).fn();
    assert.deepEqual(p.requests[0], ['GET', 'http://signage.test/', true]);
    p.timers.find(t => t.ms === 15000).fn();
    assert.equal(p.window.reloaded, true);
  }
});
test('inline typography scales for HD, UHD and resize in the ES5 signage player', () => {
  const p = player(0, false, [], [], true);
  assert.equal(p.typographyElements['.landscape-rotator .event-title'][0].style.fontSize, undefined);
  p.eventListeners.load();
  assert.equal(p.typographyElements['.landscape-rotator .event-title'][0].style.fontSize, undefined);
  p.timers.find(timer => timer.ms === 2000).fn();
  assert.equal(p.typographyElements['.landscape-rotator .event-title'][0].style.fontSize, '96px');
  assert.equal(p.typographyElements['.landscape-rotator .event-date'][0].style.fontSize, '48px');
  assert.equal(p.typographyElements['.landscape-rotator .event-description'][0].style.fontSize, '40px');
  assert.equal(p.typographyElements['.landscape-rotator .event-kicker'][0].style.fontSize, '30px');
  assert.equal(p.typographyElements['.no-events-title'][0].style.fontSize, '96px');

  p.window.innerWidth = 2160;
  p.window.innerHeight = 2970;
  p.eventListeners.resize();
  assert.equal(p.typographyElements['.portrait-display .event-title'][0].style.fontSize, '96px');
  assert.equal(p.typographyElements['.portrait-display .event-date'][0].style.fontSize, '40px');
  assert.equal(p.typographyElements['.portrait-display .event-description'][0].style.fontSize, '40px');
  assert.equal(p.typographyElements['.portrait-display .event-qr-message'][0].style.fontSize, '32px');

  p.window.innerWidth = 1024;
  p.window.innerHeight = 768;
  p.eventListeners.resize();
  assert.equal(p.typographyElements['.landscape-rotator .event-title'][0].style.fontSize, '34px');
  assert.equal(p.typographyElements['.landscape-rotator .event-date'][0].style.fontSize, '20px');
  assert.equal(p.typographyElements['.no-events-title'][0].style.fontSize, '48px');
});
test('landscape images lead on the left and portrait images remain contained there', () => {
  const portraitImage = {
    complete: true, naturalWidth: 482, naturalHeight: 750,
    src: 'https://images.test/portrait.jpg',
  };
  const landscapeImage = {
    complete: true, naturalWidth: 750, naturalHeight: 500,
    src: 'https://images.test/landscape.jpg',
  };
  const makeCard = (image, focusX, focusY, signagePhotoUrl = null) => ({
    className: 'event-card',
    style: {},
    getAttribute: name => {
      if (name === 'data-photo-focus-x') return focusX;
      if (name === 'data-photo-focus-y') return focusY;
      if (name === 'data-signage-photo-url') return signagePhotoUrl;
      return null;
    },
    querySelector: () => image,
  });
  const landscapeCard = makeCard(landscapeImage, '75', '40');
  const portraitCard = makeCard(portraitImage, '25', '65');
  const pendingImage = { complete: false, naturalWidth: 0, naturalHeight: 0, src: 'https://images.test/late.jpg' };
  const pendingCard = makeCard(pendingImage, '120', '-5');
  const p = player(0, false, [landscapeCard, portraitCard, pendingCard]);
  const landscapeRules = p.styles[0].styleSheet.cssText;
  const portraitRules = p.styles[1].styleSheet.cssText;
  assert.match(landscapeRules, /landscape-card-wrapper:nth-child\(1\)/);
  assert.match(landscapeRules, /event-image-container\{left:0;right:auto;width:60%;background-image:url\("https:\/\/images\.test\/landscape\.jpg"\)/);
  assert.match(landscapeRules, /background-size:cover/);
  assert.match(landscapeRules, /background-position:75% 40%/);
  assert.match(landscapeRules, /event-details\{left:auto;right:0;width:40%;/);
  assert.match(portraitRules, /event-image-container\{left:0;right:auto;width:40%;background-image:url\("https:\/\/images\.test\/portrait\.jpg"\)/);
  assert.match(portraitRules, /background-size:contain/);
  assert.match(portraitRules, /background-position:25% 65%/);
  assert.match(portraitRules, /event-details\{left:auto;right:0;width:60%;/);
  assert.doesNotMatch(landscapeRules + portraitRules, /rgba\(/);
  assert.equal(landscapeCard.className, 'event-card');
  assert.equal(landscapeCard.style.backgroundImage, undefined);
  assert.equal(pendingCard.className, 'event-card');
  pendingImage.complete = true;
  pendingImage.naturalWidth = 400;
  pendingImage.naturalHeight = 600;
  pendingImage.onload();
  assert.match(p.styles[2].styleSheet.cssText, /landscape-card-wrapper:nth-child\(3\)/);
  assert.match(p.styles[2].styleSheet.cssText, /background-position:50% 50%/);
  assert.equal(portraitCard.className, 'event-card');
  assert.equal(portraitCard.style.backgroundImage, undefined);
});

test('higher-resolution landscape images load with focal positioning and fall back on failure', () => {
  const highResolutionUrl = 'https://images.test/high-resolution.jpg';
  const fallbackUrl = 'https://images.test/huge.jpg';
  const makeSourceCard = () => {
    const image = { complete: true, naturalWidth: 750, naturalHeight: 500, src: fallbackUrl };
    const card = {
      getAttribute: name => name === 'data-photo-focus-x' ? '80' :
        name === 'data-photo-focus-y' ? '35' :
          name === 'data-signage-photo-url' ? highResolutionUrl : null,
      querySelector: () => image,
    };
    return card;
  };

  const loaded = player(0, false, [makeSourceCard()]);
  const highResolutionImage = loaded.imageRequests[0];
  highResolutionImage.naturalWidth = 3840;
  highResolutionImage.naturalHeight = 2160;
  highResolutionImage.onload();
  assert.match(loaded.styles[0].styleSheet.cssText, /background-image:url\("https:\/\/images\.test\/high-resolution\.jpg"\)/);
  assert.match(loaded.styles[0].styleSheet.cssText, /background-position:80% 35%/);

  const failed = player(0, false, [makeSourceCard()]);
  failed.imageRequests[0].onerror();
  assert.equal(failed.imageErrors.length, 1);
  assert.match(failed.styles[0].styleSheet.cssText, /background-image:url\("https:\/\/images\.test\/huge\.jpg"\)/);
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
