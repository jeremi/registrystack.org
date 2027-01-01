import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { products } from '../src/data/products.ts';
import { exampleDocs, quickstart } from '../src/data/quickstart.ts';
import { productRules } from '../src/data/licence-example.ts';
import { productGuides, renewalSteps } from '../src/data/product-guides.ts';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const en = productGuides('en');
const fr = productGuides('fr');

test('recorded responses use the capture version and installation steps use the download version', () => {
  for (const component of ['LicenceTrace', 'BregExplorer', 'BregRecord', 'casework/ReviewApi', 'casework/ReviewFile', 'messaging/NoticeExplorer', 'messaging/NoticePreview', 'render/Letter', 'render/Explorer', 'evidence-gateway/LicenceAnswer', 'evidence-gateway/Explorer', 'documents/Grant']) {
    assert.match(read('src/components/products/' + component + '.astro'), /\{captureRelease\}/, component);
  }
  assert.match(read('src/components/products/BregExercise.astro'), /Local test.*\{quickstart\.release\}/);
  for (const component of ['BregExercise', 'GuideExercise']) {
    const exercise = read('src/components/products/' + component + '.astro');
    const setup = component === 'BregExercise' ? "'/get-started/#install'" : 'installation';
    const download = exercise.split('href={localizedPath(' + setup + ', locale)}')[1]?.split('</a>')[0];
    assert.ok(download?.includes('quickstart.release'), component);
    assert.match(exercise, /new installation/i);
  }
});

test('the product pages keep the matching guide data and handoffs', () => {
  for (const { key } of products) {
    const guide = en[key];
    const translated = fr[key];
    assert.equal(guide.product.key, key);
    assert.notEqual(guide.lead, translated.lead);
    // The English pages show the licence example. Its own test compares it with
    // the captured files.
    assert.equal(guide.example, undefined);
    // The shared introduction and the licence walkthrough use one short rule per product.
    assert.equal(guide.plain.points.length, 4, key);
    for (const { title, body } of [...guide.plain.points, guide.plain.rule]) assert.ok(title && body, key);
    assert.ok(guide.plain.rule.link.href && guide.plain.rule.link.label, key);
    const { rules, request, responses } = productRules[key];
    assert.equal(rules.length, 1, key);
    assert.ok(rules[0].code.split('\n').length <= 6, key);
    assert.equal(request ?? responses, undefined, key);
    assert.equal(translated.plain, undefined);
    assert.ok(translated.example.exercise && translated.example.setup);
    assert.match(translated.example.file.path, /^(products|crates)\//);
    assert.match(translated.example.file.name, /\.yaml$/);
    assert.equal(guide.api, translated.api);
    assert.match(guide.api, /^https:\/\/docs\.registrystack\.org\/reference\//);
    // The English register page dropped the two contact directory exercises.
    const exercises = key === 'base-registry' ? ['/ai/#directory', 'https://docs.registrystack.org/tutorials/change-a-registry-with-an-action/'] : [];
    assert.deepEqual([...exercises, ...guide.links.map(l => l.href)], translated.links.map(l => l.href));
    assert.ok(guide.links.some(l => l.href.startsWith('https://docs.registrystack.org/')));
    for (const lang of ['', 'fr/']) {
      const page = read(`src/pages/${lang}products/${key}.astro`);
      if (key === 'base-registry') {
        assert.match(page, /<BregExplorer \/>[\s\S]*<BregFit \/>/);
        assert.match(read('src/components/products/BregFit.astro'), /productGuides\('en'\)\['base-registry'\]/);
      } else assert.ok(page.includes(`productKey="${key}"`));
    }
  }
});

test('the examples distinguish an empty list, a missing fact, a denied task and provider reports', () => {
  const outcomes = (key) => fr[key].example.choices.map(c => c.value);
  assert.deepEqual(outcomes('base-registry'), ['Example contact', '[]']);
  assert.match(fr['base-registry'].example.file.excerpt, /rowBoundaries:\n  - field: jurisdiction\n    claim: jurisdiction\n    operator: equals/);
  assert.deepEqual(outcomes('evidence-gateway'), ['yes', 'no', 'unavailable']);
  assert.match(fr['evidence-gateway'].example.file.excerpt, /observationTimezone: Asia\/Bangkok/);
  assert.deepEqual(outcomes('casework'), ['403', '204', 'confirmed']);
  assert.match(fr.casework.example.file.excerpt, /decidingProfiles: \[staff\]\n    excludeInitiator: false\n    requiredApprovals: 1/);
  assert.match(productRules.casework.rules[0].code, /excludeInitiator: true/);
  assert.ok(en.casework.links.some(l => l.href.endsWith('/tutorials/review-breg-changes-in-casework/')));
  assert.deepEqual(outcomes('render'), ['identical', 'document-generation.issued-at-missing']);
  assert.ok(en.render.links.some(l => l.href.endsWith('/operate/registry-document-generation/#seal-documents')));
  assert.deepEqual(outcomes('messaging'), ['delivered', 'submitted']);
  assert.match(fr.messaging.example.choices[1].detail, /unavailable/);
  assert.ok(en.messaging.links.some(link => link.href.endsWith('/configure/casework-task-hooks/#send-an-email-with-registry-notifications')));
  assert.match(en.casework.integration, /separately authorised/);
  assert.doesNotMatch(en.messaging.product.firstResult, /two provider reports/);
});

test('each step of the French renewal links to the right component', () => {
  assert.deepEqual(renewalSteps.map(step => step.key), ['evidence-gateway', 'casework', 'base-registry', 'render', 'messaging']);
  assert.deepEqual(renewalSteps.map(step => step.route), [
    'POST /v1/evidence',
    'POST /v1/review-requests',
    'POST /v1/proposals/{proposal_id}/apply',
    'POST /v1/seal/{documentType}',
    'POST /v1/messages',
  ]);
  assert.match(renewalSteps[1].body, /consigne sa décision et la transmet/);
  assert.match(renewalSteps[2].body, /appelant habilité/);
  assert.match(renewalSteps[3].body, /cachet/);
});

test('the bilingual index keeps the Service Builder preview separate and removes the unsupported drafting claim', () => {
  for (const lang of ['', 'fr/']) {
    assert.match(read(`src/pages/${lang}products/index.astro`), /<ProductIndex/);
    assert.doesNotMatch(read(`src/pages/${lang}products/studio.astro`), /Service Builder includes AI-assisted drafting|Service Builder comprend une aide à la rédaction/);
  }
  const index = read('src/components/products/ProductIndex.astro');
  assert.match(index, /<Applications page="products"/);
  const applications = read('src/components/home/Applications.astro');
  assert.match(applications, /\/products\/studio\//);
  assert.match(applications, /optional commercial workspace/);
  assert.match(index, /0\.63/);
  for (const [component, id] of [['LicenceTrace', 'service-example'], ['ComponentDirectory', 'connections'], ['FlowPreview', 'evaluation']]) {
    assert.ok(index.includes('<' + component));
    assert.ok(read('src/components/products/' + component + '.astro').includes('id="' + id + '"'));
  }
});

test('the product directory connects external tools to their owning components', () => {
  const connections = read('src/components/products/ComponentDirectory.astro').split('id="connections"')[1];
  assert.match(connections, /part\.key === 'adapter'[\s\S]*href=\{govStackReads\}[\s\S]*href=\{mifosPayments\}[^>]*>Mifos Payment Hub EE/);
  assert.match(connections, /part\.key === 'discovery'[\s\S]*href=\{dspCatalogue\}[\s\S]*Dataspace Protocol 2025-1/);
  const exchange = read('src/pages/data-spaces.astro');
  assert.match(exchange, /Registry Discovery.*href=\{dspCatalogue\}.*Dataspace Protocol 2025-1/);
  assert.match(exchange, /experimental.*connector.*agreements.*transfers/i);
});

test('the shared layout keeps the French exercise separate from the legacy introduction', () => {
  const layout = read('src/layouts/Product.astro');
  assert.match(layout, /\{plain && <ProductIntro/);
  assert.match(layout, /\{example && <ProductExample/);
  assert.doesNotMatch(layout, /<Exchange/);
  assert.equal(read('src/components/products/ProductIntro.astro').match(/<Exchange/g).length, 1);
});

test('examples work without a script and keep product deep links, tagged files and self-hosting', () => {
  const layout = read('src/layouts/Product.astro');
  const preview = read('src/components/products/ProductExample.astro');
  for (const id of ['product-example', 'fit', 'developers']) assert.ok(layout.includes(`id="${id}"`));
  assert.match(layout, /product\.tutorialHref/);
  assert.match(layout, /quickstart\.release/);
  assert.match(layout, /href=\{guide\.operations\}/);
  assert.match(preview, /<fieldset/);
  assert.match(preview, /type="radio"/);
  assert.match(preview, /:checked/);
  assert.doesNotMatch(preview, /<script/);
});

test('operations for the downloaded projects stay on the release with their current names', () => {
  const base = 'https://docs.registrystack.org/v/' + quickstart.release.slice(1) + '/operate/';
  assert.equal(exampleDocs(en.messaging.operations), base + 'notifications/');
  assert.equal(exampleDocs(en.render.operations), base + 'registry-document-generation/');
  assert.equal(exampleDocs(en.render.operations + '#seal-documents'), base + 'registry-document-generation/#seal-documents');
});

test('the deployment link targets the selected product in both languages', () => {
  for (const guides of [en, fr]) {
    assert.equal(guides['base-registry'].operations, '/self-hosting/');
    assert.equal(guides['evidence-gateway'].operations, 'https://docs.registrystack.org/tutorials/integrate-evidence-candidate-with-docker-compose/');
    for (const [product, route] of [['casework', 'casework'], ['render', 'registry-document-generation'], ['messaging', 'notifications']]) {
      assert.equal(guides[product].operations, 'https://docs.registrystack.org/operate/' + route + '/');
    }
  }
});

test('the Evidence walkthrough connects its clock rule to the example and names deployment prerequisites', () => {
  const product = read('src/components/products/evidence-gateway/Fit.astro');
  assert.ok(product.includes('/examples/#midnight'));
  assert.match(product, /package with Docker Compose/i);
  assert.match(product, /signing proxy/i);
});
