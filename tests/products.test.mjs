// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { products, companionServices } from '../src/data/products.ts';
import { products as frenchProducts } from '../src/data/fr/products.ts';

test('the companion services state their availability and point at maintained docs', () => {
  assert.deepEqual(
    companionServices.map(({ key, name, status }) => ({ key, name, status })),
    [
      { key: 'scheduling', name: 'Registry Scheduling', status: 'released' },
      { key: 'manifest', name: 'Registry Manifest', status: 'released' },
      { key: 'documents', name: 'Registry Document Store', status: 'released' },
      { key: 'coordinator', name: 'Registry Coordinator', status: 'released' },
      { key: 'adapter', name: 'Registry Adapter', status: 'released' },
      { key: 'discovery', name: 'Registry Discovery', status: 'released' },
    ],
  );
  assert.equal(new Set(companionServices.map((service) => service.key)).size, companionServices.length);
  for (const service of companionServices) {
    assert.match(service.href, /^https:\/\/docs\.registrystack\.org\//, `${service.name} links to its docs`);
    assert.ok(service.job.length > 0 && service.job.length < 120, `${service.name} has a short job sentence`);
    assert.ok(!products.some((product) => product.key === service.key), `${service.name} is not also a product`);
  }
});

test('both product menus use the documented name and keep established product URLs', () => {
  for (const entries of [products, frenchProducts]) {
    assert.deepEqual(entries.map(({ name, href }) => [name, href]), [
      ['Base Registry Engine', '/products/base-registry/'],
      ['Registry Evidence', '/products/evidence-gateway/'],
      ['Registry Casework', '/products/casework/'],
      ['Registry Render', '/products/render/'],
      ['Registry Messaging', '/products/messaging/'],
    ]);
    for (const product of entries) assert.ok(product.description.length < 155);
  }
});

test('tutorials start with a seeded contact and a standalone staff decision', () => {
  const [breg, , casework] = products;
  assert.doesNotMatch(breg.firstResult, /add (?:one|a) contact/);
  assert.match(breg.firstResult, /district/);
  assert.match(frenchProducts[0].firstResult, /district/);
  assert.doesNotMatch(frenchProducts[0].firstResult, /ajouter/);
  assert.equal(casework.tutorialHref, 'https://docs.registrystack.org/tutorials/first-casework/');
});
