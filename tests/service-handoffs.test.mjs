import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { solutionAreas } from '../src/data/solutions.ts';
import { products } from '../src/data/products.ts';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const page = (key, prefix = '') => read('pages/' + prefix + 'examples/' + key + '.astro');
const beforeFaq = (key, prefix) => page(key, prefix).split('<SolutionFaq')[0];

test('technical examples use the same release as the local guide', () => {
  for (const route of ['data-spaces', 'architecture/headless']) {
    const source = read('pages/' + route + '.astro');
    assert.ok(source.includes('/tree/${quickstart.release}/products'), route);
    assert.doesNotMatch(source, /\bv\d+\.\d+\.\d+\b/);
  }
  const headless = read('pages/architecture/headless.astro');
  assert.match(headless, /href="\/clients\/"/);
  assert.match(headless, /href="\/ai\/citizen-access\/"[^>]*>[^<]*Preview/i);
});

test('Evidence can sign answers without implying every response carries a signature', () => {
  const security = read('pages/security.astro');
  assert.match(security, /Registry Evidence can (?:digitally )?sign/i);
  assert.doesNotMatch(security, /Sign each answer/);
  assert.doesNotMatch(page('check-a-fact'), /Each answer is digitally signed/);
});

test('each walkthrough names its task and links to the example and integration sections', () => {
  const layout = read('layouts/Solution.astro');
  for (const id of ['example', 'fit']) assert.ok(layout.includes(`href="#${id}"`));
  assert.ok(layout.includes("localizedPath('/examples/', locale)"));
  const catalogue = read('components/explore/Catalogue.astro');
  for (const prefix of ['', 'fr/']) {
    const labels = new Set();
    for (const { key } of solutionAreas.filter(area => area.kind === 'cross-cutting')) {
      const source = page(key, prefix);
      const label = source.match(/exampleLabel="([^"]+)"/)?.[1];
      assert.ok(label && label !== 'See a service example', key);
      assert.ok(!labels.has(label), label);
      labels.add(label);
      assert.ok(catalogue.includes(`href="/examples/${key}/"`), key);
      assert.match(source, /<SolutionExample|id="example"/);
      assert.match(source, /<SolutionFit/);
      assert.doesNotMatch(source, /\/solutions\/|\/pricing\/|describeServiceHref/);
    }
    assert.equal(labels.size, 3);
  }
});

test('the notification example records provider acceptance without promising delivery', () => {
  const notice = read('components/products/messaging/NoticeExplorer.astro');
  assert.match(notice, /provider accepted the message\. Delivery is still unconfirmed\. SMTP/);
  assert.doesNotMatch(notice, /Company notified|SMTP.*guarantees delivery/);
});

test('a repeatable unsigned extract differs from a saved sealed document', () => {
  assert.ok(!read('components/DocumentCard.astro').includes('Same bytes on every reprint'));
  const generation = read('components/products/render/Integration.astro');
  for (const condition of ['unsigned', 'data', 'issue time', 'template package', 'renderer version', 'Two sealed copies can differ']) {
    assert.ok(generation.includes(condition), condition);
  }
  assert.doesNotMatch(generation, /matches the original|render-determinism/);
});

test('the licence story offers a local run and other models on the same page', () => {
  const source = read('components/explore/Examples.astro');
  assert.match(source, /<Story \/>/);
  assert.match(source, /id="run"[\s\S]*text=\{getExamples\}/);
  assert.match(source, /<ExampleModels \/>/);
  assert.doesNotMatch(source, /\/solutions\//);
});

test('household membership and the age check lead to their own tutorials beside the example', () => {
  assert.ok(read('components/learn/ModelStart.astro').includes("docs + 'tutorials/derive-a-registry-from-publicschema/'"));
  const evidence = products.find(product => product.key === 'evidence-gateway');
  assert.ok(evidence.tutorialHref.endsWith('/tutorials/first-evidence-assertion/'));
  for (const prefix of ['', 'fr/']) {
    assert.ok(beforeFaq('check-a-fact', prefix).includes('href={evidence.tutorialHref}'));
  }
});

test('a correction leads to the integration and keeps the standalone exercise separate', () => {
  for (const prefix of ['', 'fr/']) {
    const review = page('review-changes', prefix);
    assert.ok(review.includes('/products/casework/#fit'));
    assert.ok(review.includes('casework.tutorialHref'));
    assert.ok(review.includes('/tutorials/review-breg-changes-in-casework/'));
  }
});

test('the employer sees when to ask for a fresh check before reaching the FAQ', () => {
  for (const prefix of ['', 'fr/']) {
    const example = beforeFaq('verifiable-credentials', prefix);
    assert.match(example, /suspend|suspension/i);
    assert.match(example, /revok|revocation|révoquer/i);
    assert.ok(example.includes('/examples/check-a-fact/'));
  }
});
