const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync('components/LegacyEventCard.tsx', 'utf8');
const output = ts.transpileModule(source, {
  compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;

function element(type, props) {
  return { type, props };
}

function loadCard() {
  const modules = {
    'react/jsx-runtime': { jsx: element, jsxs: element, Fragment: Symbol.for('react.fragment') },
    qrcode: { __esModule: true, default: { toDataURL: async () => 'data:image/png;base64,qr' } },
    '../lib/eventUtils': {
      getDisplayTitle: title => title,
      truncate: text => text,
      formatDate: () => 'Monday, May 4, 1 p.m.',
      parseHtmlDescription: text => text,
    },
    '../lib/locationLookup': { getFormattedLocation: value => value },
    './Icon': { __esModule: true, default: () => null },
  };
  const context = { exports: {}, require: name => modules[name] };
  vm.runInNewContext(output, context);
  return context.exports.LegacyEventCard;
}

function findElement(node, className) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const match = findElement(child, className);
      if (match) return match;
    }
    return null;
  }
  if (typeof node.props?.className === 'string' && node.props.className.split(/\s+/).includes(className)) return node;
  return findElement(node.props?.children, className);
}

function findProp(node, name, value) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const match = findProp(child, name, value);
      if (match) return match;
    }
    return null;
  }
  if (node.props?.[name] === value) return node;
  return findProp(node.props?.children, name, value);
}

function containsNode(parent, target) {
  if (parent === target) return true;
  if (!parent || typeof parent !== 'object') return false;
  if (Array.isArray(parent)) return parent.some(child => containsNode(child, target));
  return containsNode(parent.props?.children, target);
}

function textContent(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return node.map(textContent).join('');
  if (typeof node !== 'object') return String(node);
  return textContent(node.props?.children);
}

test('event excerpts are rendered in both portrait and landscape cards', async () => {
  const card = loadCard();
  const excerpt = 'Join us for a day of workshops, speakers, and hands-on activities.';
  const event = {
    title: 'Innovation Week',
    photo_url: 'https://images.test/featured.jpg',
    event_instances: [],
    first_date: '2026-05-04T13:00:00Z',
    urlname: 'innovation-week',
    description_text: excerpt,
    description: null,
    room_number: 'Room 114',
    location_name: null,
  };

  for (const orientation of ['portrait', 'landscape']) {
    const tree = await card({ event, orientation });
    const renderedExcerpt = findElement(tree, 'event-description');
    assert.ok(renderedExcerpt, `${orientation} card should include an event excerpt`);
    assert.equal(textContent(renderedExcerpt), excerpt);
    const qrCode = findElement(tree, 'event-qr-code');
    const imageContainer = findElement(tree, 'event-image-container');
    const details = findElement(tree, 'event-details');
    assert.ok(qrCode, `${orientation} card should include its QR code`);
    assert.equal(containsNode(imageContainer, qrCode), orientation === 'portrait');
    assert.equal(containsNode(details, qrCode), false);
    const title = findElement(tree, 'event-title');
    const date = findElement(tree, 'event-date');
    const description = findElement(tree, 'event-description');
    assert.ok(title);
    assert.ok(date);
    assert.ok(description);
    assert.equal(title.props.style.color, '#fff');
    assert.equal(title.props.style.fontFamily, "'ShermanSans', Arial, sans-serif");
    assert.equal(title.props.style.fontSize, orientation === 'portrait' ? 48 : 34);
    assert.equal(date.props.style.color, '#fff');
    assert.equal(date.props.style.fontSize, orientation === 'portrait' ? 24 : 20);
    assert.equal(description.props.style.fontSize, 28);
    if (orientation === 'landscape') {
      assert.equal(findElement(tree, 'event-kicker').props.style.textTransform, 'uppercase');
    } else {
      assert.equal(findElement(tree, 'event-qr-message').props.style.fontSize, 24);
    }
    assert.equal(findProp(tree, 'name', 'calendar').props.color, '#f76900');
    assert.equal(findProp(tree, 'name', 'location').props.color, '#f76900');

    const image = findElement(tree, orientation === 'portrait' ? 'event-image-inner--portrait' : 'event-image-inner');
    assert.ok(image, `${orientation} card should include its featured image`);
    if (orientation === 'portrait') {
      assert.equal(image.props.role, 'img');
      assert.equal(image.props['aria-label'], event.title);
      assert.equal(image.props.style.backgroundImage, 'url("https://images.test/featured.jpg")');
      assert.equal(image.props.children, false);
    } else {
      assert.equal(image.props.children.type, 'img');
      const cardNode = findElement(tree, 'event-card');
      assert.equal(cardNode.props.style.display, 'table');
      assert.equal(imageContainer.props.style.display, 'table-cell');
      assert.equal(details.props.style.display, 'table-cell');
      assert.equal(containsNode(cardNode, qrCode), false);
    }
  }
});

test('empty-feed typography is inline for the legacy signage browser', async () => {
  const output = ts.transpileModule(fs.readFileSync('components/EventsRotator.tsx', 'utf8'), {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const context = {
    exports: {},
    require: name => {
      if (name === 'react/jsx-runtime') return { jsx: element, jsxs: element, Fragment: Symbol.for('react.fragment') };
      if (name === 'qrcode') return { toDataURL: async () => 'data:image/png;base64,qr' };
      if (name === './LegacyEventCard') return { LegacyEventCard: async () => null };
      throw new Error(`Unexpected module: ${name}`);
    },
  };
  vm.runInNewContext(output, context);

  const tree = await context.exports.EventsRotator({ events: [] });
  const title = findElement(tree, 'no-events-title');
  const text = findElement(tree, 'no-events-text');

  assert.equal(title.props.style.fontSize, 48);
  assert.equal(title.props.style.color, '#fff');
  assert.equal(text.props.style.fontSize, 24);
  assert.equal(text.props.style.color, '#fff');
});

test('landscape details layer above the image pane', () => {
  const css = fs.readFileSync('styles/legacy-event-card.css', 'utf8');
  const imageRule = css.match(/\.landscape-rotator \.event-image-container\s*\{\s*position:\s*relative;\s*z-index:\s*(\d+)/);
  const detailsRule = css.match(/\.landscape-rotator \.event-details\s*\{\s*position:\s*relative;\s*z-index:\s*(\d+)/);

  assert.ok(imageRule);
  assert.ok(detailsRule);
  const imageZIndex = Number(imageRule[1]);
  const detailsZIndex = Number(detailsRule[1]);
  assert.ok(detailsZIndex > imageZIndex);
});

test('landscape QR moves from bottom-left on HD to bottom-right on UHD', () => {
  const css = fs.readFileSync('styles/legacy-event-card.css', 'utf8');
  const defaultQr = css.match(/\.landscape-rotator \.event-qr-code\s*\{([^}]+)\}/);
  const largeQr = css.match(/@media screen and \(orientation: landscape\) and \(min-width: 1200px\) \{[\s\S]*?\.landscape-rotator \.event-qr-code\s*\{([^}]+)\}/);
  const uhdQr = css.match(/@media screen and \(orientation: landscape\) and \(min-width: 2560px\)[\s\S]*?\.landscape-rotator \.event-qr-code\s*\{([^}]+)\}/);

  assert.ok(defaultQr);
  assert.ok(largeQr);
  assert.ok(uhdQr);
  assert.match(defaultQr[1], /left:\s*32px/);
  assert.match(defaultQr[1], /right:\s*auto/);
  assert.match(largeQr[1], /left:\s*40px/);
  assert.match(largeQr[1], /right:\s*auto/);
  assert.match(uhdQr[1], /left:\s*auto/);
  assert.match(uhdQr[1], /right:\s*48px/);
});
