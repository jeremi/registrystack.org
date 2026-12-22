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
    for (const name of ['faq', 'pricing', 'solutions/index', 'solutions/licensing']) {
      assert.ok(page(name).includes(target), `${name} should offer ${target}`);
    }
    assert.ok(read('src/components/DocsHandoff.astro').includes("localizedPath('/examples/#catalogue', locale)"));
  });

  test(`${locale} service owners reach the AI overview and get the same Studio limits as developers`, () => {
    const faq = page('faq');
    assert.ok(!/document-assisted drafting|aide à la rédaction à partir de documents/i.test(faq));
    const target = localizedPath('/ai/#uses', locale);
    for (const name of ['faq', 'for-institutions']) {
      assert.ok(page(name).includes(target), `${name} should offer ${target}`);
    }
  });

  test(`${locale} service descriptions use the current product name and keep its public URL`, () => {
    for (const name of ['faq', 'data-spaces', 'security', 'architecture/headless', 'solutions/agriculture-food-and-environment',
      'solutions/check-a-fact', 'solutions/licensing', 'solutions/people-and-social-programmes',
      'solutions/verifiable-credentials']) {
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

test('service pages let readers try the software and identify who supplies paid help', () => {
  const solutions = read('src/pages/solutions/index.astro').split('id="products"')[1].split('</section>')[0];
  assert.match(solutions, /class="button button-primary" href="\/examples\/#catalogue"/);
  assert.doesNotMatch(solutions, /href="\/#example"/);
  assert.match(solutions, /href="\/products\/#service-example"/);
  for (const route of ['about', 'customization', 'ai/service-design']) {
    assert.match(read(`src/pages/${route}.astro`), /GovTech Studio by Aubex/, route);
  }
});

test('the product directory explains the core licence and the operator sees the Beta upgrade risk', () => {
  const mast = read('src/components/products/ProductIndex.astro').split('<nav')[0];
  assert.match(mast, /href="\/terms\/#terms-license-title"[^>]*>Apache 2\.0 core/);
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
