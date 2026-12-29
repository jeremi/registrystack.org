// Run with: npm test
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { products, companionServices } from '../src/data/products.ts';

test('the companion services state their availability and point at maintained docs', () => {
  assert.deepEqual(
    companionServices.map(({ key, name, status }) => ({ key, name, status })),
    [
      { key: 'booking', name: 'Registry Booking', status: 'candidate' },
      { key: 'manifest', name: 'Registry Manifest', status: 'released' },
    ],
  );
  assert.equal(new Set(companionServices.map((service) => service.key)).size, companionServices.length);
  for (const service of companionServices) {
    assert.match(service.href, /^https:\/\/docs\.registrystack\.org\//, `${service.name} links to its docs`);
    assert.ok(service.job.length > 0 && service.job.length < 120, `${service.name} has a short job sentence`);
    assert.ok(!products.some((product) => product.key === service.key), `${service.name} is not also a product`);
  }
});

for (const locale of ['', 'fr/']) {
  test(`${locale || 'en/'} headless example uses release-specific terminology`, () => {
    const source = readFileSync(new URL(`../src/pages/${locale}architecture/headless.astro`, import.meta.url), 'utf8');
    const example = source.match(/<section[^>]+aria-labelledby="python-example-title"[\s\S]*?<\/section>/)?.[0];
    assert.ok(example);
    if (example.includes('v0.46.0')) assert.doesNotMatch(example, /Registry Notifications/);
  });
}
