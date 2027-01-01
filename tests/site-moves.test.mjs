import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { siteMove, movedPaths } from '../src/data/site-moves.ts';
import { alternatePaths, englishHreflang } from '../src/i18n.ts';

for (const lang of ['', '/fr']) {
  const base = 'https://govtech.studio/';
  const studio = 'https://govtech.studio' + lang;
  const go = path => siteMove(lang + path, base);
  test('commercial bookmarks go directly to the right service in ' + (lang || 'English'), () => {
    const prices = go('/pricing/');
    assert.equal(prices.href, studio + '/services/#pricing');
    for (const section of ['support', 'hosting']) assert.equal(prices.anchors[section], studio + '/services/#' + section);
    assert.equal(prices.anchors['support-title'], studio + '/services/#support');
    assert.equal(prices.anchors.inquiry, studio + '/contact/');
    assert.equal(prices.anchors['brief-title'], studio + '/contact/?type=proposal');
    assert.equal(go('/solutions/review-changes/').anchors['what-your-office-calls-it'],
      lang + '/examples/review-changes/#what-your-office-calls-it');
    assert.equal(go('/pilot/').href, studio + '/services/#implementation');
    assert.equal(go('/ai/service-design/').href, studio + '/services/#design');
    assert.equal(go('/customization/').href, studio + '/customization/');
    assert.equal(go('/solutions/').href, studio + '/sectors/');
    assert.equal(go('/use-cases/').href, studio + '/sectors/');
    assert.equal(go('/solutions/').anchors.registers, lang + '/examples/#models');
    assert.equal(englishHreflang(studio + '/sectors/', lang ? 'fr' : 'en'), undefined);
    assert.throws(() => go('/solutions/not-a-sector/'));
  });
  test('sector, model and technical bookmarks have distinct destinations ' + lang, () => {
    for (const slug of ['licensing', 'business-and-tax', 'agriculture-food-and-environment', 'health-and-safety',
      'people-and-social-programmes', 'land-property-and-assets', 'reference-registers', 'local-government']) {
      const moved = go('/solutions/' + slug + '/');
      assert.equal(moved.href, studio + '/sectors/' + slug + '/');
      assert.equal(moved.anchors['solution-starters-title'], moved.anchors.starters);
      assert.equal(moved.anchors.starters, lang + '/examples/#models' + (slug === 'local-government' ? '' : '-' + slug));
      for (const id of ['example', 'fit']) assert.equal(moved.anchors[id], moved.href + '#' + id);
    }
    for (const slug of ['check-a-fact', 'review-changes', 'verifiable-credentials']) {
      const moved = go('/solutions/' + slug + '/');
      assert.equal(moved.href, lang + '/examples/' + slug + '/');
      assert.ok(alternatePaths(moved.href));
      for (const id of ['example', 'fit', 'faq']) assert.equal(moved.anchors[id], moved.href + '#' + id);
    }
  });
}

test('every former page has a compatibility document outside the language switcher', () => {
  assert.equal(new Set(movedPaths).size, 34);
  for (const path of movedPaths) {
    assert.equal(alternatePaths(path), null);
    const file = 'src/pages' + path.slice(0, -1) + (path.endsWith('/solutions/') ? '/index' : '') + '.astro';
    assert.match(readFileSync(file, 'utf8'), /<SiteMove/);
    const url = siteMove(path, 'http://localhost:9000/govtech/').href;
    assert.ok(url.startsWith('/') || url.startsWith('http://localhost:9000/govtech/' + (path.startsWith('/fr/') ? 'fr/' : '')));
  }
});
