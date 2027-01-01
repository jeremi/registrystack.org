import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guides = {
  'architecture/headless': ['python-example-title', 'channels-title', 'contract-title'],
  'digital-public-infrastructure': ['shared-capabilities', 'fit-title', 'programme-title'],
  'data-spaces': ['example', 'components', 'exchange'],
};

for (const locale of ['', 'fr/']) {
  const page = slug => readFileSync(new URL('../src/pages/' + locale + slug + '.astro', import.meta.url), 'utf8');
  for (const [slug, targets] of Object.entries(guides)) {
    test(locale + slug + ' has a direct route from the introduction to its worked example', () => {
      const source = page(slug);
      assert.ok(source.includes('<Developer '));
      const firstLink = source.match(/<a\b[^>]*href="([^"]+)"/)?.[1];
      assert.equal(firstLink, '#' + targets[0]);
      for (const id of targets) assert.equal(source.split('id="' + id + '"').length, 2, id);
      assert.ok(source.includes('quickstart.release'));
    });
  }

  test(locale + 'headless explains what to do when a notice response goes missing', () => {
    const source = page('architecture/headless');
    assert.ok(source.includes('Registry Notifications'));
    assert.ok(locale ? /reçu.*sans renvoyer/i.test(source) : /receipt.*without resubmitting/i.test(source));
    assert.ok(source.includes('/' + locale + 'products/casework/'));
  });

  test(locale + 'a programme can choose an existing source or a new facility register', () => {
    const source = page('digital-public-infrastructure');
    for (const route of ['products/base-registry', 'products/evidence-gateway']) {
      assert.ok(source.includes('href="/' + locale + route + '/"'), route);
    }
    assert.ok(source.includes('href="/' + locale + 'examples/#models-health-and-safety"'));
    assert.ok(source.includes('/configure/breg/#start-from-the-facility-template'));
  });

  test(locale + 'the data space separates finding a provider from requesting a status', () => {
    const source = page('data-spaces');
    for (const product of ['adapter', 'manifest', 'discovery']) {
      assert.ok(source.includes('href="/' + locale + 'products/' + product + '/"'), product);
    }
    for (const fact of ['professional-licence-status', 'licence-check', 'dspCatalogue', '/security/adapter/']) {
      assert.ok(source.includes(fact), fact);
    }
    assert.ok(locale ? /vue restreinte/i.test(source) : /restricted view/i.test(source));
    assert.ok(locale ? /aucun droit d’accès/i.test(source) : /grants no access/i.test(source));
  });
}
