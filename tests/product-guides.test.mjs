import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { products } from '../src/data/products.ts';
import { productSamples } from '../src/data/licence-example.ts';
import { productGuides, renewalSteps } from '../src/data/product-guides.ts';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const en = productGuides('en');
const fr = productGuides('fr');

// The English register, evidence and review pages show the licence example. Its
// own test compares it with the captured files.
const licencePages = ['base-registry', 'evidence-gateway', 'casework'];

test('every product has one bilingual guide with the same API and next steps', () => {
  for (const { key } of products) {
    const guide = en[key];
    const translated = fr[key];
    assert.equal(guide.product.key, key);
    assert.notEqual(guide.lead, translated.lead);
    assert.notEqual(guide.setup, translated.setup);
    assert.match(translated.example.file.path, /^(products|crates)\//);
    assert.match(translated.example.file.name, /\.yaml$/);
    if (licencePages.includes(key)) {
      assert.equal(guide.example, undefined);
      assert.equal(productSamples[key].length, 2);
    } else {
      assert.deepEqual(guide.example.file, translated.example.file);
      assert.deepEqual(guide.example.choices.map(c => c.value), translated.example.choices.map(c => c.value));
      for (const [i, choice] of guide.example.choices.entries()) {
        assert.notEqual(choice.detail, translated.example.choices[i].detail);
      }
    }
    assert.equal(guide.api, translated.api);
    assert.match(guide.api, /^https:\/\/docs\.registrystack\.org\/reference\//);
    assert.deepEqual(guide.links.map(l => l.href), translated.links.map(l => l.href));
    assert.ok(guide.links.some(l => l.href.startsWith('https://docs.registrystack.org/')));
    for (const lang of ['', 'fr/']) {
      const page = read(`src/pages/${lang}products/${key}.astro`);
      assert.ok(page.includes(`productKey="${key}"`));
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
  assert.ok(en.casework.links.some(l => l.href.endsWith('/tutorials/review-breg-changes-in-casework/')));
  assert.deepEqual(outcomes('render'), ['identical', 'render.issued-at-missing']);
  assert.ok(en.render.links.some(l => l.href.endsWith('/operate/registry-render/#seal-documents')));
  assert.deepEqual(outcomes('messaging'), ['delivered', 'submitted']);
  assert.match(en.messaging.example.choices[1].detail, /unavailable/);
  assert.doesNotMatch(en.messaging.product.firstResult, /two provider reports/);
});

test('each step of the licence renewal links to the right component in either language', () => {
  const order = ['evidence-gateway', 'casework', 'base-registry', 'render', 'messaging'];
  for (const locale of ['en', 'fr']) {
    assert.deepEqual(renewalSteps(locale).map(step => step.key), order);
    assert.deepEqual(renewalSteps(locale).map(step => step.route), [
      'POST /v1/evidence',
      'POST /v1/review-requests',
      'POST /v1/proposals/{proposal_id}/apply',
      'POST /v1/seal/{documentType}',
      'POST /v1/messages',
    ]);
  }
  assert.match(renewalSteps('en')[2].body, /authoris/);
  assert.match(renewalSteps('en')[3].body, /seal/);
});

test('the bilingual index keeps the Studio preview separate and removes the unsupported drafting claim', () => {
  for (const lang of ['', 'fr/']) {
    assert.match(read(`src/pages/${lang}products/index.astro`), /<ProductIndex/);
    assert.doesNotMatch(read(`src/pages/${lang}products/studio.astro`), /Studio includes AI-assisted drafting|Studio comprend une aide à la rédaction/);
  }
  const index = read('src/components/products/ProductIndex.astro');
  assert.match(index, /\/products\/studio\//);
  assert.match(index, /Preview/);
  assert.match(index, /préversion/i);
  for (const id of ['service-example', 'connections', 'evaluation']) assert.ok(index.includes(`id="${id}"`));
});

test('the product directory connects external tools to their owning components', () => {
  const connections = read('src/components/products/ProductIndex.astro').split('id="connections"')[1];
  assert.match(connections, /service\.key === 'adapter'[\s\S]*href=\{govStackReads\}[\s\S]*href=\{mifosPayments\}>Mifos Payment Hub EE/);
  assert.match(connections, /service\.key === 'discovery'[\s\S]*href=\{dspCatalogue\}[\s\S]*Dataspace Protocol 2025-1/);
  const exchange = read('src/pages/data-spaces.astro');
  assert.match(exchange, /Registry Discovery.*href=\{dspCatalogue\}.*Dataspace Protocol 2025-1/);
  assert.match(exchange, /experimental.*connector.*agreements.*transfers/i);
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

test('the deployment link targets the selected product in both languages', () => {
  for (const guides of [en, fr]) {
    assert.equal(guides['base-registry'].operations, '/self-hosting/');
    assert.equal(guides['evidence-gateway'].operations, 'https://docs.registrystack.org/tutorials/integrate-evidence-candidate-with-docker-compose/');
    for (const [product, route] of [['casework', 'casework'], ['render', 'registry-render'], ['messaging', 'messaging']]) {
      assert.equal(guides[product].operations, 'https://docs.registrystack.org/operate/' + route + '/');
    }
  }
});

test('the Evidence walkthrough connects its clock rule to the example and names deployment prerequisites', () => {
  const product = read('src/layouts/Product.astro');
  assert.ok(product.includes('/examples/#midnight'));
  assert.match(product, /packaged project/i);
  assert.match(product, /signing proxy/i);
});

test('the review request opens a task and the application then reads the decision', () => {
  const { body } = renewalSteps('en').find(step => step.key === 'casework');
  assert.match(body, /opens a review/i);
  assert.match(body, /reads the decision/i);
  assert.doesNotMatch(body, /returns it to the requesting system/);
});
