import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { solutionAreas } from '../src/data/solutions.ts';
import { products } from '../src/data/products.ts';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const page = key => read('pages/solutions/' + key + '.astro');
const beforeFaq = key => page(key).split('<SolutionFaq')[0];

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

test('each example link names the task and the directory includes council services', () => {
  const labels = new Set();
  for (const { key } of solutionAreas) {
    const label = page(key).match(/primary=\{\{\s*href: '#example', label: '([^']+)'/u)?.[1];
    assert.ok(label && label !== 'See a service example', key);
    assert.ok(!labels.has(label), label);
    labels.add(label);
  }
  assert.ok(page('index').includes('href="/solutions/local-government/"'));
});

test('the filing example records SMTP submission without promising delivery', () => {
  const business = page('business-and-tax');
  assert.ok(business.includes("status: 'Submitted'"));
  assert.ok(/SMTP.*delivery/i.test(business));
  assert.ok(!/Company notified|status: 'Delivered'|returns the delivery result/.test(business));
});

test('a repeatable unsigned extract differs from a saved sealed document', () => {
  assert.ok(!read('components/DocumentCard.astro').includes('Same bytes on every reprint'));
  const land = page('land-property-and-assets');
  for (const condition of ['unsigned', 'data', 'issue time', 'template package', 'renderer version', 'sealed']) {
    assert.ok(land.includes(condition), condition);
  }
  for (const key of ['land-property-and-assets', 'business-and-tax']) {
    assert.ok(!/matches the original|render-determinism/.test(page(key)), key);
  }
});

test('licensing links to the licence story and to its rules', () => {
  const licensing = beforeFaq('licensing');
  assert.ok(/href="\/products\/#service-example">Follow one licence through the components</i.test(licensing));
  assert.ok(/href="\/examples\/#catalogue">[^<]*reinstate a suspended licence/i.test(licensing));
});

test('household membership and the age check lead to their own tutorials beside the example', () => {
  assert.ok(beforeFaq('people-and-social-programmes').includes('/tutorials/derive-a-registry-from-publicschema/'));
  const evidence = products.find(product => product.key === 'evidence-gateway');
  assert.ok(evidence.tutorialHref.endsWith('/tutorials/first-evidence-assertion/'));
  assert.ok(beforeFaq('check-a-fact').includes('href={evidence.tutorialHref}'));
});

test('a correction leads to the integration and keeps the standalone exercise separate', () => {
  const review = page('review-changes');
  assert.ok(review.includes('/products/casework/#fit'));
  assert.ok(review.includes('casework.tutorialHref'));
  assert.ok(review.includes('/tutorials/review-breg-changes-in-casework/'));
});

test('the employer sees when to ask for a fresh check before reaching the FAQ', () => {
  const example = beforeFaq('verifiable-credentials');
  assert.ok(/suspend|suspension/i.test(example));
  assert.ok(/revok|revocation/i.test(example));
  assert.ok(example.includes('/solutions/check-a-fact/'));
});

test('the council and code list examples explain required connections and permissions', () => {
  const council = page('local-government');
  assert.ok(council.includes('property reference'));
  assert.ok(!council.includes('nobody copies'));
  const codes = page('reference-registers');
  assert.ok(!codes.includes('Only the people your office names'));
  assert.ok(codes.includes('Authorised staff or systems'));
});
