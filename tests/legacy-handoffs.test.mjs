import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { localizedPath } from '../src/i18n.ts';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const index = read('src/data/llms.txt');

for (const locale of ['en', 'fr']) {
  const page = name => read(`src/pages/${locale === 'fr' ? 'fr/' : ''}${name}.astro`);

  test(`${locale} tutorial choices lead to the local example catalogue`, () => {
    const target = localizedPath('/examples/#catalogue', locale);
    assert.ok(page('faq').includes(target), `FAQ should offer ${target}`);
    assert.match(page('examples'), /<Examples \/>/);
    assert.match(read('src/components/explore/Catalogue.astro'), /id="catalogue"/);
    assert.ok(read('src/components/DocsHandoff.astro').includes("localizedPath('/examples/#catalogue', locale)"));
  });

  test(`${locale} FAQ links to the AI exercise and distinguishes Studio terms`, () => {
    const faq = page('faq');
    assert.ok(!/document-assisted drafting|aide à la rédaction à partir de documents/i.test(faq));
    const target = localizedPath('/ai/', locale);
    assert.ok(faq.includes(`'${target}'`) || faq.includes(`"${target}"`), `FAQ should offer ${target}`);
    assert.match(faq, locale === 'fr' ? /Service Builder, ont leurs propres conditions/ : /Service Builder have their own terms/);
  });

  test(`${locale} service descriptions use the current product name and keep its public URL`, () => {
    for (const name of ['faq', 'data-spaces', 'security', 'architecture/headless',
      'examples/check-a-fact', 'examples/review-changes', 'examples/verifiable-credentials']) {
      const copy = name === 'faq' ? page(name).replace(/Registry Evidence \([^)]*Evidence Gateway[^)]*\)/, '') : page(name);
      assert.ok(!copy.includes('Evidence Gateway'), name);
    }
    assert.match(page('faq'), /Registry Evidence \([^)]*Evidence Gateway[^)]*\)[^\n]*\n[^}]*\/terms\/#terms-license-title/);
    assert.ok(page('faq').includes(localizedPath('/products/evidence-gateway/', locale)));
  });
}

test('the machine-readable guide describes the licence example, the AI exercise and the self-service routes', () => {
  for (const route of ['get-started', 'examples', 'clients', 'self-hosting', 'community', 'for-institutions']) {
    assert.ok(index.includes(`](https://registrystack.org/${route}/)`), route);
  }
  assert.match(index, /\/get-started\/\): .*refuse a direct edit/i);
  assert.match(index, /\/ai\/\): .*clerk/i);
  assert.match(index, /\/first-breg\/\): .*district/i);
  assert.match(index, /\[Registry Evidence\]\(https:\/\/registrystack\.org\/products\/evidence-gateway\/\)/);
  assert.doesNotMatch(index, /document-assisted|Evidence Gateway/i);
});

test('the machine-readable guide keeps models and walkthroughs local and sends service questions to their owner', () => {
  for (const path of ['#models', 'check-a-fact/', 'review-changes/', 'verifiable-credentials/']) {
    assert.ok(index.includes(`](https://registrystack.org/examples/${path})`), path);
  }
  for (const path of ['sectors/', 'sectors/local-government/', 'services/#design', 'customization/', 'services/#pricing']) {
    assert.ok(index.includes(`](https://govtech.studio/${path})`), path);
  }
  assert.doesNotMatch(index, /registrystack\.org\/(?:solutions|pricing|pilot|customization|ai\/service-design)\//);
});

test('institutions can evaluate an example before choosing paid help', () => {
  for (const prefix of ['', 'fr/']) assert.match(read(`src/pages/${prefix}for-institutions.astro`), /<AdoptionGuide \/>/);
  const guide = read('src/components/AdoptionGuide.astro');
  for (const path of ['/get-started/', '/examples/#models', '/products/', '/self-hosting/']) {
    assert.ok(guide.includes(`href={local('${path}')}`), path);
  }
  assert.match(guide, /govTechLinks\(locale\)\.services/);
  assert.match(read('src/pages/about.astro'), /GovTech Studio by Aubex/);
});

test('the product directory explains the core licence and the operator sees the Beta upgrade risk', () => {
  const mast = read('src/components/products/ProductChooser.astro').split('<nav')[0];
  const licence = mast.split("href={l('/terms/#terms-license-title')}")[1]?.split('</a>')[0];
  assert.match(licence, /Apache 2\.0 core/);
  assert.match(licence, /Cœur sous Apache 2\.0/);
  const plan = read('src/components/explore/SelfHosting.astro').split('id="deployment"')[1];
  assert.match(plan, /APIs and deployment requirements can change before (version )?1\.0/i);
});

test('older field notes connect the historical name to Registry Evidence and retain the Relay warning', () => {
  for (const slug of ['before-you-connect-a-registry-define-the-question', 'choose-a-registry-interface', 'reconstruct-registry-access']) {
    const note = read(`src/content/blog/${slug}.md`).split('\n').find(line => line.startsWith('> **Note'));
    assert.match(note, /Registry Relay was retired/, slug);
    assert.match(note, /Evidence Gateway.*\[Registry Evidence\]\(\/products\/evidence-gateway\/\)/, slug);
  }
});

test('the signed age trial offers the separate offline exercise on the date boundary', () => {
  const trial = read('src/components/learn/LocalTrials.astro').split('id="try-evidence"')[1].split('</CodeBlock>')[0];
  assert.match(trial, /href="\/examples\/#midnight"/);
  assert.match(trial, /offline exercise/);
});

test('the recovery page and shared product diagrams use the released Evidence name', () => {
  for (const component of ['pages/404', 'components/MinimizationFunnel', 'components/ProductServiceJourney',
    'components/RegistryExample', 'components/EvidenceGatewayFlow', 'components/RegisterDay']) {
    assert.ok(!read('src/' + component + '.astro').includes('Evidence Gateway'), component);
  }
  const error = read('src/pages/404.astro');
  assert.match(error, /href="\/get-started\/"/);
  assert.match(error, /href="\/examples\/"/);
  assert.match(error, /noindex/);
});

test('private reporting goes directly to the reporting section in both languages', () => {
  const source = readFileSync(new URL('../src/components/Community.astro', import.meta.url), 'utf8');
  assert.ok(source.includes("'/security/#security-report-title'"));
  for (const prefix of ['', 'fr/']) {
    const security = readFileSync(new URL('../src/pages/' + prefix + 'security.astro', import.meta.url), 'utf8');
    assert.match(security, /id="security-report-title"/);
  }
});
