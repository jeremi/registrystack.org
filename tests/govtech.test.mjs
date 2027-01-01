import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { govTechLinks } from '../src/data/govtech.ts';

test('Pages builds point to the public site and both languages keep their destination', () => {
  const workflow = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  assert.ok(workflow.includes('PUBLIC_GOVTECH_STUDIO_URL: https://govtech.studio/'));
  for (const locale of ['en', 'fr']) {
    const links = govTechLinks(locale, '');
    const root = 'https://govtech.studio/' + (locale === 'fr' ? 'fr/' : '');
    assert.deepEqual(links, govTechLinks(locale, 'https://govtech.studio'));
    assert.equal(links.root, root);
    for (const [key, path] of Object.entries({
      services: 'services/', project: 'contact/', builder: 'service-builder/',
      builderAccess: 'contact/?type=preview&context=Service+Builder',
      sectors: 'sectors/', customization: 'customization/', partners: 'partners/',
      operations: 'services/#running', design: 'services/#design',
      implementation: 'services/#implementation', pricing: 'services/#pricing',
      support: 'services/#support', hosting: 'services/#hosting',
    })) assert.equal(links[key], root + path);
  }
});

test('a local review build can link to both languages on a separate Studio server', () => {
  const links = govTechLinks('en', 'http://127.0.0.1:8080/');
  assert.equal(links.operations, 'http://127.0.0.1:8080/services/#running');
  assert.equal(links.builder, 'http://127.0.0.1:8080/service-builder/');
  const french = govTechLinks('fr', 'http://127.0.0.1:8080/');
  assert.equal(french.builderAccess, 'http://127.0.0.1:8080/fr/contact/?type=preview&context=Service+Builder');
});

test('bad origins, ambiguous paths and tracking parameters never become enquiry links', () => {
  for (const input of [
    'https://govtech.studio.invalid/', 'http://govtech.studio/', '//govtech.studio/',
    'https://govtech.studio/contact/', 'https://user@govtech.studio/',
    'https://govtech.studio/?campaign=sample', 'https://govtech.studio/#other',
    'http://127.0.0.1:8080/govtech', 'http://127.0.0.1:8080/govtech/', 'https://govtech.studio:4430/',
    'http://localhost:0/', 'http://127.0.0.1:65536/',
  ]) assert.throws(() => govTechLinks('en', input), /PUBLIC_GOVTECH_STUDIO_URL/);
});
