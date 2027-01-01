import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { transform } from '@astrojs/compiler';
import { bregModels } from '../src/data/breg-starters.ts';
import catalogue from '../src/data/starters.json' with { type: 'json' };
import { marketplacePackHref } from '../src/lib/marketplace-routes.mjs';

const models = bregModels(catalogue.starters);

test('the six cards keep their Marketplace destinations and the original field previews', () => {
  const expected = [
    ['professional-licensing', 'licence', ['licence-number', 'profession', 'authority']],
    ['business-register', 'organization', ['name', 'formation-date', 'jurisdiction']],
    ['farmer-registry', 'farmer-registration', ['farm', 'purpose', 'valid-from']],
    ['health-facilities', 'health-facility', ['name', 'operator', 'location-reference']],
    ['education-institutions', 'provider-site', ['name', 'provider', 'site-reference']],
    ['public-transport-stops', 'stop', ['name', 'kind', 'location']],
  ];
  assert.deepEqual(models.map(model => model.id), expected.map(([id]) => id));
  for (const [i, { id, href, records }] of models.entries()) {
    assert.equal(href, marketplacePackHref(id));
    const expanded = records.filter(record => record.open);
    assert.deepEqual(expanded.map(record => record.id), [expected[i][1]]);
    assert.deepEqual(expanded[0].fields.map(field => field.id), expected[i][2]);
  }
});

test('each type shows three catalogue fields including all its references and their exact targets', () => {
  for (const { id, records } of models) {
    const { recordTypes } = catalogue.starters.find(entry => entry.id === id);
    assert.deepEqual(records.map(record => record.id), recordTypes.map(type => type.id), id);
    for (const record of records) {
      const type = recordTypes.find(type => type.id === record.id);
      assert.equal(record.fields.length, 3);
      assert.equal(new Set(record.fields.map(field => field.id)).size, 3);
      for (const field of record.fields) {
        assert.deepEqual(field, type.fields.find(source => source.id === field.id));
      }
      const links = record.fields.filter(field => field.type === 'reference');
      assert.deepEqual(links.map(({ id, target }) => ({ field: id, target })), type.references);
      for (const link of links) assert.ok(records.some(r => r.id === link.target), link.target);
    }
  }
});

test('a broken relationship fails the build with the name of the offending field', () => {
  const starters = structuredClone(catalogue.starters);
  const facility = starters.find(s => s.id === 'health-facilities').recordTypes.find(r => r.id === 'health-facility');
  facility.fields.find(f => f.id === 'operator').target = 'unknown';
  assert.throws(() => bregModels(starters), /health-facilities\/health-facility\/operator/);
});

test('record disclosures and Marketplace links work in the static page', async () => {
  const file = new URL('../src/components/products/BregStarters.astro', import.meta.url);
  const source = await readFile(file, 'utf8');
  const { diagnostics, scripts } = await transform(source, { filename: file.pathname });
  assert.deepEqual(diagnostics.filter(item => item.severity === 1), []);
  assert.equal(scripts.length, 0);
  assert.match(source, /card title[\s\S]*Marketplace/i);
  assert.match(source, /<section[^>]*id="starter-models"/);
  assert.match(source, /models\.map[\s\S]*<a href=\{model\.href\}/);
  assert.match(source, /<details[^>]*open=\{record\.open\}[^>]*>\s*<summary>/);
  assert.match(source, /\{field\.target\}/);
});

test('French titles keep all 15 catalogue types and 12 exact reference targets', async () => {
  const { bregModels: frenchModels } = await import('../src/data/fr/breg-starters.ts');
  const french = frenchModels(catalogue.starters);
  assert.equal(french.length, 6);
  assert.equal(french[0].title, 'Autorisations d’exercer');
  const records = french.flatMap(model => model.records);
  assert.equal(records.length, 15);
  assert.equal(records.flatMap(record => record.fields).filter(field => field.type === 'reference').length, 12);
  for (const [i, model] of french.entries()) {
    assert.ok(model.title);
    assert.notEqual(model.title, models[i].title);
    assert.deepEqual(model, { ...models[i], title: model.title });
  }
});
