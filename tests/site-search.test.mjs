import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNavigation, capabilityRows } from '../src/data/developer.ts';
import { companionServices, products } from '../src/data/products.ts';
import { products as frenchProducts } from '../src/data/fr/products.ts';
import { solutionAreas } from '../src/data/solutions.ts';
import { solutionAreas as frenchSolutions } from '../src/data/fr/solutions.ts';
import { localizedPath, englishHreflang, frenchPagePaths } from '../src/i18n.ts';
import { buildSearchIndex, search } from '../src/data/site-search.ts';

const index = (locale, trials = false) => buildSearchIndex(locale, {
  navigation: buildNavigation(locale),
  capabilities: capabilityRows,
  products: locale === 'fr' ? frenchProducts : products,
  solutions: locale === 'fr' ? frenchSolutions : solutionAreas,
}, trials);

test('only enabled English results point to trials and bundled skills', () => {
  const entries = index('en', true);
  for (const [query, href] of [
    ['npx', '/get-started/#trials'], ['age check', '/get-started/#try-evidence'],
    ['writable register', '/get-started/#try-breg'], ['Claude Code', '/ai/#skills'],
    ['Codex', '/ai/#skills'], ['skills', '/ai/#skills'], ['registry-model skill', '/ai/#model'],
    ['registry model', '/get-started/#customize'],
  ]) assert.equal(search(entries, query)[0]?.href, href, query);
  assert.deepEqual(index('fr', true), index('fr'));
  assert.ok(index('en').every(entry => !/#(trials|try-breg|try-evidence|skills)$/.test(entry.href)));
});

test('the site index covers each localised page, product, tutorial and navigation destination once', () => {
  for (const locale of ['en', 'fr']) {
    const entries = index(locale);
    const links = new Set(entries.map(entry => entry.href));
    assert.equal(links.size, entries.length);
    for (const href of [
      ...frenchPagePaths,
      ...buildNavigation(locale).map(link => link.href),
      ...capabilityRows.map(row => row.href),
      ...products.map(product => product.tutorialHref),
    ]) assert.ok(links.has(localizedPath(href, locale)), href);
    for (const entry of entries) {
      assert.equal(entry.href, localizedPath(entry.href, locale));
      assert.equal(entry.label.endsWith('(en anglais)'), englishHreflang(entry.href, locale) === 'en', entry.label);
    }
  }
});

test('an empty query suggests a short set of developer tasks and an unknown query has no results', () => {
  const entries = index('en');
  const suggestions = search(entries, '   ');
  assert.equal(suggestions[0].href, '/get-started/');
  assert.ok(suggestions.length <= 6);
  assert.deepEqual(search(entries, 'unknown page 876'), []);
  assert.deepEqual(search(entries, '[.*]'), []);
});

test('product names rank above tutorials, and multiple words narrow the results in any order', () => {
  const entries = index('en');
  for (const product of products) {
    assert.equal(search(entries, product.name)[0].href, product.href);
    assert.equal(search(entries, 'tutorial ' + product.name)[0].href, product.tutorialHref);
  }
  for (const [term, href] of [
    ['SDK Python', '/clients/'], ['rstack', '/get-started/'], ['BReg', '/products/base-registry/'],
    ['evidence gateway', '/products/evidence-gateway/'], ['self hosting', '/self-hosting/'],
    ['coding assistant', '/ai/'], ['contribute', '/community/'], ['releases', '/community/'],
    ['registry model', '/get-started/#customize'], ['PublicSchema', 'https://docs.registrystack.org/tutorials/derive-a-registry-from-publicschema/'],
    ['DHIS2', '/#integrations'], ['Inji', '/#integrations'], ['OpenFn', '/#integrations'], ['OpenAPI standards', '/#standards'],
    ['Mifos', '/#integrations'], ['PaymentHub', '/#integrations'], ['Payment Hub', '/#integrations'],
    ['GovStack', '/#standards'], ['DSP', '/#standards'], ['data space protocol', '/#standards'],
    ['data space', '/data-spaces/'],
    ['installation', '/get-started/'], ['quick start', '/get-started/'],
    ['PDF', '/products/render/'], ['pricing', '/pricing/'], ['institutions', '/for-institutions/'],
  ]) assert.equal(search(entries, term)[0]?.href, href, term);
});

for (const [query, href] of [
  ['Claude', '/ai/#model'], ['Claude Code', '/ai/#model'], ['Codex', '/ai/#model'],
  ['skill', '/ai/#model'], ['skills', '/ai/#model'],
  ['licence', '/solutions/licensing/'], ['approval', '/products/casework/'],
  ['case management', '/products/casework/'], ['developer', '/get-started/'],
  ['self approval', '/#example'], ['clerk', '/ai/#brief'], ['example project', '/get-started/#model'],
  ['for', '/for-institutions/'],
  ['support', '/pricing/#support'],
  ['GovTech Studio', '/pricing/#scope'], ['Registry Studio', '/products/studio/'],
  ['managed hosting', '/pricing/#hosting'], ['production hosting', '/pricing/#hosting'],
  ['operator', '/pricing/#hosting'],
  ['delivery partners', '/for-institutions/#open-source'],
  ['supporting documents', companionServices.find(service => service.key === 'documents').href],
]) {
  test(`search for "${query}" leads to ${href}`, () => {
    assert.equal(search(index('en'), query)[0]?.href, href);
  });
}

test('French searches accept accents, decomposed text, punctuation and common English developer terms', () => {
  const entries = index('fr');
  for (const [term, href] of [
    [' HEBERGEMENT ', '/fr/self-hosting/'], ['auto-hébergement', '/fr/self-hosting/'],
    ['sécurité'.normalize('NFD'), '/fr/security/'], ['quickstart', '/fr/get-started/'],
    ['versions', '/fr/community/'], ['autohébergement', '/fr/self-hosting/'],
    ['l’IA', '/fr/ai/'], ['mise en oeuvre', '/fr/pricing/'], ['support', '/fr/pricing/'],
    ['OpenSPP', '/fr/#integrations'], ['eSignet', '/fr/#integrations'], ['normes SHACL', '/fr/#standards'],
    ['tutoriel PDF', products.find(product => product.key === 'render').tutorialHref],
  ]) assert.equal(search(entries, term)[0]?.href, href, term);
});
