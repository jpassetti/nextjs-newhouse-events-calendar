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
    assert.ok(findElement(tree, 'event-qr-code'), `${orientation} card should include its QR code`);
    const title = findElement(tree, 'event-title');
    const date = findElement(tree, 'event-date');
    assert.ok(title);
    assert.ok(date);

    const image = findElement(tree, orientation === 'portrait' ? 'event-image-inner--portrait' : 'event-image-inner');
    assert.ok(image, `${orientation} card should include its featured image`);
    if (orientation === 'portrait') {
      assert.equal(image.props.role, 'img');
      assert.equal(image.props['aria-label'], event.title);
      assert.equal(image.props.style.backgroundImage, 'url("https://images.test/featured.jpg")');
      assert.equal(image.props.children, false);
    } else {
      assert.equal(image.props.children.type, 'img');
      assert.equal(title.props.style.color, '#fff');
      assert.equal(date.props.style.color, '#fff');
      assert.equal(findProp(tree, 'name', 'calendar').props.color, '#f76900');
      assert.equal(findProp(tree, 'name', 'location').props.color, '#f76900');
    }
  }
});
