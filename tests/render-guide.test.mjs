import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { exampleText } from '../src/lib/examples.ts';
import { productRules } from '../src/data/licence-example.ts';
import { letterCalls, letterFields } from '../src/data/render-guide.ts';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const capture = name => JSON.parse(exampleText('examples/licence-letter/responses/' + name + '.json'));

test('the English guide keeps the render address and distinguishes the unsigned example from sealing', () => {
  const page = read('src/pages/products/render.astro');
  assert.match(page, /title="Registry Document Generation \| Registry Stack"/);
  assert.match(page, /<GuideHero\s+productKey="render"/);
  assert.match(page, /<GuideExercise productKey="render"/);
  const letter = read('src/components/products/render/Letter.astro');
  assert.match(letter, /licence-letter\/responses\/letter-page-1\.png/);
  assert.match(letter, /Unsigned PDF/);
  assert.doesNotMatch(letter, /seal-ring|PAdES|\/v1\/seal/);
});

test('the recorded excerpt links to the release reference for template inputs', () => {
  const excerpt = read('src/components/products/render/Explorer.astro').split('<div data-switch')[0];
  assert.match(excerpt, /Recorded requests .*\{captureRelease\}/);
  const link = excerpt.match(/<a [^>]*href="([^"]+)"[^>]*>\s*\{t\('See what a template receives([^']*)'/);
  assert.equal(link?.[1], 'https://docs.registrystack.org/reference/document-generation-payload/');
  assert.doesNotMatch(link[2], /preview/);
});

test('the release names the new project and keeps both HTTP routes and the integration entry point', () => {
  const sections = read('src/components/products/render/Integration.astro');
  const [preview, fit] = sections.split('<section id="fit"');
  assert.match(preview, /id="release-preview"/);
  assert.match(preview, /quickstart\.release/);
  assert.match(preview, /new installations only/i);
  for (const name of ['registry-document-generation', 'document-generation.yaml', 'DocumentGenerationProject', 'documentGeneration']) {
    assert.ok(preview.includes(name), name);
  }
  assert.match(preview, /\.operation\}/);
  assert.match(preview, /POST \/v1\/seal\/\{documentType\}/);
  assert.match(fit, /id="fit-title"/);
  for (const resource of ['tutorial', 'reference']) assert.ok(fit.includes('.' + resource + '}'), resource);
});

test('the operations link follows the downloadable Document Generation release', () => {
  const sections = read('src/components/products/render/Integration.astro');
  const fit = sections.split('<section id="fit"')[1];
  assert.match(sections, /deployment = exampleDocs\(guide\.operations\)/);
  assert.match(fit, /href=\{deployment\} hreflang=\{english\}>\{t\('Operate Document Generation'/);
  assert.doesNotMatch(fit, /Operate Registry Render/);
});

test('the highlighted fields follow the Typst table and the reinstated licence revision', () => {
  const { request } = capture('make-the-letter');
  const [revision] = JSON.parse(exampleText('examples/licence-register/responses/read-history.json')).response.body.items;
  const { reference, holder, status } = revision.domainData;
  assert.deepEqual(request.body, {
    issuedAt: revision.createdAt,
    data: { reference, holder, status, date: revision.createdAt.slice(0, 10) },
  });
  const template = exampleText(productRules.render.rules[0].source);
  const rows = [...template.matchAll(/L\.(\w+), d\.\1,/g)].map(match => match[1]);
  assert.deepEqual(rows, ['reference', 'holder', 'status', 'date']);
  assert.deepEqual(letterFields.map(({ id, value }) => [id, value]), rows.map(id => [id, request.body.data[id]]));
});

test('only the holder changes between the PDF and the recorded validation error', () => {
  const complete = capture('make-the-letter');
  const missing = capture('missing-holder');
  const { holder, ...rest } = complete.request.body.data;
  assert.ok(holder);
  assert.deepEqual(missing.request.body, { ...complete.request.body, data: rest });
  const schema = JSON.parse(exampleText('examples/licence-letter/schemas/reinstatement.schema.json'));
  assert.ok(schema.required.includes('holder'));
  assert.equal(complete.response.contentType, 'application/pdf');
  assert.deepEqual(letterCalls.map(call => call.id), ['complete', 'missing']);
  for (const [i, saved] of [complete, missing].entries()) {
    const { request, responses: [result] } = letterCalls[i].sample;
    assert.equal(request.method, 'POST');
    assert.equal(request.path, '/v1/render/reinstatement');
    assert.deepEqual(request.body, saved.request.body);
    assert.equal(result.source, request.source);
    assert.equal(result.status, saved.response.status);
    assert.deepEqual(result.body, i === 0 ? null : { code: missing.response.body.code });
  }
  assert.equal(complete.response.status, 200);
  assert.equal(missing.response.status, 400);
  const journey = exampleText('examples/licence-letter/journeys.yaml');
  const refusal = journey.match(/status: 400, code: ([\w.-]+)/)?.[1];
  assert.equal(refusal, 'document-generation.data-invalid');
  assert.equal(missing.response.body.code, refusal);
  assert.doesNotMatch(read('src/components/products/render/Explorer.astro'), /earlier error code|ancien code d’erreur/);
  assert.doesNotMatch(read('src/layouts/Product.astro'), /22 December 2026|made by Render/);
  assert.ok(read('src/components/products/render/Explorer.astro').includes('<code>' + refusal + '</code>'));
});

test('the French guide annotates the same English letter and keeps both API samples intact', async () => {
  const fr = await import('../src/data/fr/render-guide.ts');
  assert.deepEqual(fr.letterFields.map(field => field.id), letterFields.map(field => field.id));
  assert.deepEqual(fr.letterFields.map(field => field.label), ['Numéro', 'Titulaire', 'Statut', 'Date']);
  const issued = new Date(capture('make-the-letter').request.body.issuedAt);
  const frenchDate = issued.toLocaleDateString('fr-FR', { timeZone: 'UTC', dateStyle: 'long' }).replace(/^1 /, '1er ');
  assert.deepEqual(fr.letterFields.map(field => field.value), ['SUR-0042', 'Amina Diallo', 'En vigueur', frenchDate]);
  assert.deepEqual(fr.letterCalls.map(({ label }) => label), ['Avec le nom', 'Sans le nom']);
  assert.deepEqual(fr.letterCalls, letterCalls.map((call, i) => ({ ...call, label: fr.letterCalls[i].label })));
  const letter = read('src/components/products/render/Letter.astro');
  assert.match(letter, /PDF non signé \(en anglais\)/);
  assert.match(letter, /href=\{page.src\} hreflang=\{english\}/);
  assert.match(read('src/pages/fr/products/render.astro'), /<Letter \/>[\s\S]+<Explorer \/>[\s\S]+<GuideExercise productKey="render" \/>[\s\S]+<Integration \/>/);
});
