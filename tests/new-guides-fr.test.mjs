import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { alternatePaths } from '../src/i18n.ts';

const examples = {
  flow: ['permitRuns', 'approvalInputs'],
  documents: ['access', 'stages'],
  adapter: ['exchanges'],
  manifest: ['files', 'validation'],
  discovery: ['attempts'],
  booking: ['bookingCalls'],
};

const editorial = ['label', 'note', 'title', 'detail', 'body', 'result'];
const source = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');

for (const [key, collections] of Object.entries(examples)) {
  test(key + ' has reciprocal routes and a localized introduction', () => {
    const en = '/products/' + key + '/';
    const fr = '/fr' + en;
    assert.deepEqual(alternatePaths(en), { en, fr });
    assert.deepEqual(alternatePaths(fr), { en, fr });
    const page = source('pages/products/' + key + '.astro');
    const translated = source('pages/fr/products/' + key + '.astro');
    for (const field of ['title', 'accent', 'lead', 'description', 'exploreLabel']) {
      const pattern = new RegExp(field + '="([^"]+)"');
      const original = page.match(pattern)?.[1];
      const french = translated.match(pattern)?.[1];
      assert.ok(original && french, field);
      assert.notEqual(french, original, field);
    }
  });

  test(key + ' translates the explanation and keeps every example value', async () => {
    const en = await import('../src/data/' + key + '-guide.ts');
    const fr = await import('../src/data/fr/' + key + '-guide.ts');
    for (const name of collections) {
      const original = en[name];
      const translated = fr[name];
      assert.equal(translated.length, original.length);
      for (const [i, row] of original.entries()) {
        const copy = translated[i];
        assert.deepEqual(Object.keys(copy), Object.keys(row));
        for (const [field, value] of Object.entries(row)) {
          if (editorial.includes(field) && !(name === 'validation' && field === 'result')) {
            assert.ok(copy[field].trim(), field);
            if (value !== 'Application') assert.notEqual(copy[field], value, name + '.' + field);
          } else {
            assert.deepEqual(copy[field], value, name + '.' + field);
          }
        }
      }
    }
  });
}
