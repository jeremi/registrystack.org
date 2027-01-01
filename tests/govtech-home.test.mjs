import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transform } from '@astrojs/compiler';

const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
test('both homepage routes share the same content and expose the technology links', () => {
  for (const route of ['pages/govtech.astro', 'pages/govtech/fr/index.astro']) {
    const source = read(route);
    assert.ok(source.includes('<GovTechDocsHandoff slot="technology" />'));
    assert.ok(source.includes('<Home />'));
  }
});

test('the two product introductions and the access request work without the demo', async () => {
  const page = read('components/govtech/Home.astro');
  assert.doesNotMatch(page, /PharmacyDemo|SpecificationExplorer|StallFilm|GovTechPermit/);
  assert.match(page, /id="opening"[\s\S]*id="products"[\s\S]*id="designer"[\s\S]*id="builder"[\s\S]*id="technology"[\s\S]*id="access"/);
  assert.ok(page.includes("href={link('/govtech/demo/')}"));
  for (const product of ['Service Designer', 'Service Builder']) {
    assert.ok(page.includes("href={link('/govtech/" + product.toLowerCase().replace(' ', '-') + "/')}"), product);
  }
  assert.deepEqual((await transform(page)).diagnostics, []);
});
test('the demo keeps the specification with the pharmacy journey and the permit stays with examples', () => {
  const demo = read('components/govtech/Demo.astro');
  assert.match(demo, /<PharmacyDemo\s*\/>[\s\S]*<SpecificationExplorer\s*\/>/);
  assert.match(read('components/govtech/Solutions.astro'), /<StallFilm\s*\/>[\s\S]*<GovTechPermit\s*\/>/);
});

test('readers can move from either product to the other or explore its own example', async () => {
  const routes = read('pages/govtech/[...path].astro');
  assert.match(routes, /productPages\.some/);
  assert.match(routes, /<Product page=\{page\}/);
  const page = read('components/govtech/Product.astro');
  assert.match(page, /govtechEnquiry\(page.label, 'preview'\)/);
  assert.match(page, /Service Designer/);
  assert.match(page, /Service Builder/);
  assert.match(page, /#outputs/);
  assert.match(page, /#builder/);
  assert.match(page, /fictional data/i);
  assert.deepEqual((await transform(page)).diagnostics, []);
});

test('each product shows three inspectable parts of one sample, from source to test', () => {
  const sample = read('components/govtech/ProductSample.astro');
  assert.match(sample, /type="radio"/);
  assert.match(sample, /aria-controls/);
  assert.match(sample, /CO-3/);
  assert.match(sample, /Companies Office/);
  assert.match(sample, /Pending/);
  assert.doesNotMatch(sample, /<script/);
});

test('bookmarks from the previous homepage retain the right destination', () => {
  const home = read('components/govtech/Home.astro');
  for (const [hash, path] of [['how', 'solutions/#how'], ['film', 'solutions/#film'],
    ['stories', 'solutions/'], ['outputs', 'demo/#outputs'], ['demo', 'demo/'],
    ['services', 'services/'], ['about', 'about/'], ['partners', 'partners/']]) {
    assert.ok(home.includes("['" + hash + "', '/govtech/" + path + "'"), hash);
  }
});

test('the homepage pairs each product with the work the institution keeps', () => {
  const page = read('components/govtech/Home.astro');
  const designer = page.split('id="designer"')[1].split('</section>')[0];
  const builder = page.split('id="builder"')[1].split('</section>')[0];
  assert.match(designer, /export[^.]*specification[^.]*any platform/i);
  assert.doesNotMatch(page, /PSD-AP|CPSV-AP|CCCEV/);
  assert.match(builder, /keep[^.]*configuration and tests/i);
  assert.match(builder, /no reply from the Companies Office/i);
  for (const sample of [designer, builder]) assert.match(sample, /fictional/i);
});

test('the Designer handover explains how to use the export before listing the standards', () => {
  const page = read('components/govtech/Product.astro');
  const [intro, detail] = page.split('id="handover-title"')[1].split('<details');
  assert.match(intro, /export[^.]*specification[^.]*PDF/i);
  assert.match(intro, /(?:build|implement)[^.]*any platform/i);
  assert.match(detail, /<summary>[^<]*PSD-AP/);
  assert.match(detail, /draft Public Service Design Application Profile/);
  assert.doesNotMatch(page, /certified|automatically import|PSD-AP compliant/i);
});
