import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNavigation } from '../src/data/developer.ts';
import { products } from '../src/data/products.ts';
import { solutionAreas } from '../src/data/solutions.ts';
import { solutionAreas as frenchSolutions } from '../src/data/fr/solutions.ts';
import { localizedPath, englishHreflang, frenchPagePaths } from '../src/i18n.ts';
import { platformParts } from '../src/data/platform.ts';
import { homeGuideSearch } from '../src/data/product-overview.ts';
import { buildSearchIndex, search } from '../src/data/site-search.ts';

const index = (locale, trials = false) => buildSearchIndex(locale, {
  navigation: buildNavigation(locale),
  capabilities: platformParts,
  products: homeGuideSearch,
  solutions: locale === 'fr' ? frenchSolutions : solutionAreas,
}, trials);

test('homepage search follows the English component map and links to the same guides', async () => {
  const { platformParts } = await import('../src/data/platform.ts');
  const { catalogue, homeGuideSearch } = await import('../src/data/product-overview.ts');
  const entries = buildSearchIndex('en', { navigation: [], capabilities: platformParts, products: homeGuideSearch, solutions: [] });
  for (const { name, href } of platformParts) {
    const first = search(entries, name)[0];
    assert.equal(first?.label, name, name);
    assert.equal(first?.href, href, name);
  }
  for (const part of catalogue) {
    assert.equal(search(entries, 'tutorial ' + part.name)[0]?.href, part.tutorial, part.name);
  }
  assert.equal(search(entries, 'PDF')[0].href, '/products/render/');
  assert.ok(entries.every(entry => !/Coordinator|Scheduling|Messaging|Render/.test(entry.label)));
});

test('French search opens every component guide in French', async () => {
  const { platformParts } = await import('../src/data/platform.ts');
  const { homeGuideSearch } = await import('../src/data/product-overview.ts');
  const entries = buildSearchIndex('fr', { navigation: [], capabilities: platformParts, products: homeGuideSearch, solutions: [] });
  for (const part of platformParts) {
    const [match] = search(entries, part.name);
    assert.equal(match.href, '/fr' + part.href, part.key);
    assert.equal(match.label, part.name);
  }
  assert.equal(search(entries, 'créneau')[0].href, '/fr/products/booking/');
  assert.equal(search(entries, 'pièces justificatives')[0].href, '/fr/products/documents/');
});

test('a search about approval finds Casework before the Flow tutorial in either language', async () => {
  const { directorySearch, homeGuideSearch } = await import('../src/data/product-overview.ts');
  for (const [locale, term, prefix] of [['en', 'approval', ''], ['fr', 'approbation', '/fr']]) {
    for (const [rows, expected] of [[homeGuideSearch, '/products/casework/'], [directorySearch, '/products/#component-casework']]) {
      const entries = buildSearchIndex(locale, { navigation: [], capabilities: rows, products: rows, solutions: [] });
      assert.equal(search(entries, term)[0]?.href, prefix + expected);
    }
  }
});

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
      ...platformParts.map(row => row.href),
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
    ['launcher only', '/get-started/#launcher'], ['SDK Python', '/clients/'], ['rstack', '/get-started/'], ['BReg', '/products/base-registry/'],
    ['evidence gateway', '/products/evidence-gateway/'], ['self hosting', '/self-hosting/'],
    ['coding assistant', '/ai/'], ['contribute', '/community/'], ['releases', '/community/'],
    ['registry model', '/get-started/#customize'], ['PublicSchema', 'https://docs.registrystack.org/tutorials/derive-a-registry-from-publicschema/'],
    ['DHIS2', '/#integrations'], ['Inji', '/#integrations'], ['OpenFn', '/#integrations'], ['OpenAPI standards', '/#standards'],
    ['Mifos', '/#integrations'], ['PaymentHub', '/#integrations'], ['Payment Hub', '/#integrations'],
    ['GovStack', '/#standards'], ['DSP', '/#standards'], ['data space protocol', '/#standards'],
    ['data space', '/data-spaces/'],
    ['installation', '/get-started/'], ['quick start', '/get-started/'],
    ['PDF', '/products/render/'], ['pricing', 'https://govtech.studio/services/#pricing'], ['institutions', '/for-institutions/'],
  ]) assert.equal(search(entries, term)[0]?.href, href, term);
});

for (const [query, href] of [
  ['Claude', '/ai/#model'], ['Claude Code', '/ai/#model'], ['Codex', '/ai/#model'],
  ['skill', '/ai/#model'], ['skills', '/ai/#model'],
  ['licence', '/examples/#models-licensing'], ['approval', '/products/casework/'],
  ['case management', '/products/casework/'], ['developer', '/get-started/'],
  ['self approval', '/#example'], ['clerk', '/ai/#brief'], ['example project', '/get-started/#model'],
  ['for', '/for-institutions/'],
  ['support', 'https://govtech.studio/services/#support'],
  ['GovTech Studio', 'https://govtech.studio/services/'], ['Service Builder', '/products/studio/'],
  ['managed hosting', 'https://govtech.studio/services/#running'], ['production hosting', 'https://govtech.studio/services/#running'],
  ['operator', 'https://govtech.studio/services/#running'],
  ['delivery partners', 'https://govtech.studio/partners/'],
  ['supporting documents', '/products/documents/'],
]) {
  test(`search for "${query}" leads to ${href}`, () => {
    assert.equal(search(index('en'), query)[0]?.href, href);
  });
}

test('ordinary task names lead to the relevant example or appointment guide', () => {
  for (const [locale, phrases, target] of [
    ['en', ['Amina', 'licence register', 'SUR-0042'], '/examples/#licence-title'],
    ['fr', ['Amina', 'SUR-0042'], '/fr/examples/#licence-title'],
    ['en', ['midnight', 'turn 18', 'verify age'], '/examples/#midnight'],
    ['fr', ['minuit', 'vérifier l’âge', "verifier l'age", '18 ans'], '/fr/examples/#midnight'],
    ['en', ['book an appointment'], '/products/booking/'],
    ['fr', ['rendez-vous', 'prendre rendez vous'], '/fr/products/booking/'],
    ['en', ['renewal notice'], '/examples/#review'],
    ['fr', ['avis de renouvellement'], '/fr/examples/#review'],
  ]) {
    for (const phrase of phrases) assert.equal(search(index(locale), phrase)[0]?.href, target, phrase);
  }
});

test('French searches accept accents, decomposed text, punctuation and common English developer terms', () => {
  const entries = index('fr');
  for (const [term, href] of [
    ['Service Builder', '/fr/products/studio/'], [' HEBERGEMENT ', '/fr/self-hosting/'], ['auto-hébergement', '/fr/self-hosting/'],
    ['sécurité'.normalize('NFD'), '/fr/security/'], ['quickstart', '/fr/get-started/'],
    ['lanceur seul', '/fr/get-started/#launcher'], ['agent en lecture seule', '/fr/ai/#licence-brief'], ['versions', '/fr/community/'], ['autohébergement', '/fr/self-hosting/'],
    ['l’IA', '/fr/ai/'], ['mise en oeuvre', 'https://govtech.studio/fr/services/#pricing'], ['support', 'https://govtech.studio/fr/services/#support'],
    ['OpenSPP', '/fr/#integrations'], ['eSignet', '/fr/#integrations'], ['normes SHACL', '/fr/#standards'],
    ['tutoriel PDF', products.find(product => product.key === 'render').tutorialHref],
  ]) assert.equal(search(entries, term)[0]?.href, href, term);
});
