import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { govTechLinks } from '../src/data/govtech.ts';

test('contact links retain only their source path and keep bounded enquiry click analytics', async () => {
  const base = await readFile(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  const script = [...base.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)]
    .map(match => match[1]).find(script => script.includes('const journeyTargets'));
  assert.ok(script);
  const location = new URL('https://registrystack.org/about/?email=private@example.invalid#private');
  class Anchor {
    constructor(href, text, journey) {
      this.rawHref = href;
      this.href = new URL(href, location).href;
      this.textContent = text;
      this.dataset = journey ? { journey } : {};
    }
    getAttribute(name) { return name === 'href' ? this.rawHref : null; }
    setAttribute(name, value) { if (name === 'href') { this.rawHref = value; this.href = new URL(value, location).href; } }
    closest() { return this; }
  }
  const anchors = [
    new Anchor('/contact/?type=proposal', 'Request a proposal', 'implementation-support-inquiry'),
    new Anchor('/contact/?type=privacy&context=Delete+my+data', 'Privacy request'),
    new Anchor('#starter-request-form', 'Request access', 'starter-request'),
    new Anchor('/faq/', 'FAQ'),
    new Anchor(govTechLinks('en').project, 'GovTech Studio'),
  ];
  const events = [];
  const listeners = new Map();
  const run = () => runInNewContext(script, {
    URL, Element: Anchor,
    window: { location, umami: { track: (name, data) => events.push({ name, data }) } },
    document: {
      querySelectorAll: selector => selector === 'a[href]' ? anchors : [],
      addEventListener: (name, handler) => listeners.set(name, handler),
    },
  });
  run();
  for (const anchor of anchors.slice(0, 2)) {
    const target = new URL(anchor.href);
    assert.equal(target.searchParams.get('source'), '/about/');
    assert.equal(target.searchParams.has('email'), false);
    assert.equal(target.hash, '');
  }
  for (const anchor of anchors) listeners.get('click')({ target: anchor });
  assert.equal(anchors.at(-1).href, 'https://govtech.studio/contact/');
  assert.equal(events.length, 3);
  assert.deepEqual(JSON.parse(JSON.stringify(events.map(({ name, data }) => ({
    name, target: data.target_site, path: data.target_path,
    source: data.source_path, journey: data.journey,
  })))), [
    { name: 'marketing_link_click', target: 'contact', path: '/contact/', source: '/about/', journey: 'implementation-support-inquiry' },
    { name: 'marketing_link_click', target: 'contact', path: '/contact/', source: '/about/', journey: 'contact' },
    { name: 'marketing_link_click', target: 'contact', path: '/about/', source: '/about/', journey: 'starter-request' },
  ]);
  assert.equal(JSON.stringify(events).includes('private'), false);
  assert.equal(JSON.stringify(events).includes('Delete'), false);

  location.href = 'https://registrystack.org/contact/?type=question&context=Registry+Studio&source=%2Fproducts%2Fstudio%2F';
  const skip = new Anchor('#main-content', 'Skip to main content');
  anchors.splice(0, anchors.length, skip);
  events.length = 0;
  run();
  assert.equal(skip.getAttribute('href'), '#main-content');
  assert.equal(new URL(skip.href).search, location.search);
  listeners.get('click')({ target: skip });
  assert.equal(events.length, 0, 'same-document contact navigation is not an enquiry');
});

test('French contact links carry the French source path and count as enquiries', async () => {
  const base = await readFile(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  const script = [...base.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)]
    .map(match => match[1]).find(script => script.includes('const journeyTargets'));
  assert.ok(script);
  const location = new URL('https://registrystack.org/fr/about/?email=private@example.invalid#private');
  class Anchor {
    constructor(href, text) {
      this.rawHref = href;
      this.href = new URL(href, location).href;
      this.textContent = text;
      this.dataset = {};
    }
    getAttribute(name) { return name === 'href' ? this.rawHref : null; }
    setAttribute(name, value) { if (name === 'href') { this.rawHref = value; this.href = new URL(value, location).href; } }
    closest() { return this; }
  }
  const anchors = [
    new Anchor('/fr/contact/?type=proposal', 'Demander une proposition'),
    new Anchor('/fr/faq/', 'Questions fréquentes'),
    new Anchor(govTechLinks('fr').project, 'GovTech Studio'),
  ];
  const events = [];
  const listeners = new Map();
  runInNewContext(script, {
    URL, Element: Anchor,
    window: { location, umami: { track: (name, data) => events.push({ name, data }) } },
    document: {
      querySelectorAll: selector => selector === 'a[href]' ? anchors : [],
      addEventListener: (name, handler) => listeners.set(name, handler),
    },
  });
  assert.equal(anchors.at(-1).href, 'https://govtech.studio/fr/contact/');
  const contact = new URL(anchors[0].href);
  assert.equal(contact.pathname, '/fr/contact/');
  assert.equal(contact.searchParams.get('source'), '/fr/about/');
  assert.equal(contact.searchParams.get('type'), 'proposal');
  assert.equal(new URL(anchors[1].href).searchParams.has('source'), false);
  for (const anchor of anchors) listeners.get('click')({ target: anchor });
  assert.deepEqual(JSON.parse(JSON.stringify(events.map(({ data }) => ({
    target: data.target_site, path: data.target_path, source: data.source_path,
  })))), [{ target: 'contact', path: '/fr/contact/', source: '/fr/about/' }]);
});
