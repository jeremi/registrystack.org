// Run with: npm test
// The French model index links to English Marketplace pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as en from '../src/data/register-week.ts';
import * as fr from '../src/data/fr/register-week.ts';
import { exampleModels } from '../src/data/example-models.ts';
import { siteMove } from '../src/data/site-moves.ts';
import { registerFamilies } from '../src/data/fr/solutions.ts';
import { englishHreflang, localizedPath } from '../src/i18n.ts';
import catalogue from '../src/data/starters.json' with { type: 'json' };

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('French model, collection and archive links announce the change to English', () => {
  const { families, archived } = exampleModels(catalogue.starters, 'fr');
  for (const { href } of [...families, ...families.flatMap(family => family.models), ...archived]) {
    assert.equal(localizedPath(href, 'fr'), href);
    assert.equal(englishHreflang(href, 'fr'), 'en');
  }
  const links = read('src/components/explore/ExploreLink.astro');
  assert.match(links, /\(en anglais\)/);
  assert.match(links, /hreflang=\{hreflang\}/);
});

test('RegisterWeek and RegisterDay follow the locale', () => {
  const week = read('src/components/RegisterWeek.astro');
  assert.match(week, /data-pause-label/);
  assert.match(week, /data-play-label/);
  assert.match(week, /localizedPath\(step\.productHref/);
  assert.match(read('src/components/RegisterDay.astro'), /locale === 'fr' \? frenchSteps/);
});

test('the French register-week data names the same products as the English', () => {
  for (const key of ['base-registry', 'casework', 'evidence-gateway', 'render', 'messaging']) {
    assert.deepEqual(fr.weekProduct(key), en.weekProduct(key));
  }
  assert.throws(() => fr.weekProduct('missing'), /Unknown product/);
});

test('every former French starter bookmark lands on a named family in the French index', () => {
  const { families } = exampleModels(catalogue.starters, 'fr');
  assert.equal(families.length, 7);
  for (const area of registerFamilies) {
    const { href, anchors } = siteMove('/fr' + area.slug);
    const family = families.find(item => item.name === area.name);
    assert.ok(family, area.name);
    assert.equal(anchors.starters, '/fr/examples/#' + family.id);
    assert.equal(href, 'https://govtech.studio/fr/sectors/' + area.key + '/');
    assert.doesNotMatch(family.name, /—/);
  }
});
