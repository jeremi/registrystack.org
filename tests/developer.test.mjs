import test from 'node:test';
import assert from 'node:assert/strict';
import { districtResponses, midnightCases, capabilityRows, buildNavigation } from '../src/data/developer.ts';
import { localizedPath } from '../src/i18n.ts';
import { products, companionServices } from '../src/data/products.ts';

test('the two callers read the same contact, including a leading zero, or get no record', () => {
  assert.deepEqual(districtResponses.map(({ caller, status, body }) => [caller, status, body]), [
    ['editor', '200 OK', 'extension: "042"'],
    ['foreign-editor', '404 Not Found', 'resource.not-found'],
  ]);
});

test('the fictional office uses Manila midnight, and a missing source gives no answer', () => {
  assert.deepEqual(midnightCases.map(({ time, answer }) => [time, answer]), [
    ['23:59:59', false], ['00:00:00', true], ['00:00:00', null],
  ]);
});

test('each core product has one entry, and an integrator can use the task filters', () => {
  const routes = capabilityRows.map(({ href }) => href);
  assert.equal(new Set(routes).size, routes.length);
  for (const { name, href } of [...products, ...companionServices]) {
    assert.equal(capabilityRows.find(row => row.href === href)?.name, name);
  }
  assert.equal(routes.length, products.length + companionServices.length);
  assert.deepEqual(capabilityRows.map(row => row.key).sort(), [...products, ...companionServices].map(entry => entry.key).sort());
  for (const group of ['records', 'services', 'connect']) {
    assert.ok(capabilityRows.filter(row => row.group === group).length >= 2, group);
  }
  for (const { en, fr, href } of capabilityRows) {
    assert.ok(en && fr && en !== fr, href);
    if (href.startsWith('/')) assert.equal(localizedPath(href, 'fr'), '/fr' + href);
  }
});

test('the primary navigation starts with products and reaches examples, docs and source', () => {
  for (const locale of ['en', 'fr']) {
    const paths = buildNavigation(locale).map(({ href }) => href);
    assert.deepEqual(paths.slice(0, 5), ['/products/', 'https://docs.registrystack.org/', '/clients/', '/ai/', '/examples/'].map(href => localizedPath(href, locale)));
    assert.ok(paths.includes(localizedPath('/community/', locale)));
    assert.ok(paths.includes('https://docs.registrystack.org/'));
    assert.ok(paths.includes('https://github.com/registrystack/registry-stack'));
    assert.ok(!paths.includes(localizedPath('/pricing/', locale)));
  }
});
