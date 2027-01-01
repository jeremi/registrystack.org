import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { transform } from '@astrojs/compiler';
import { capabilityRows } from '../src/data/developer.ts';
import { products } from '../src/data/products.ts';

async function component(name) {
  const filename = name + '.astro';
  const source = await readFile(new URL('../src/components/home/' + filename, import.meta.url), 'utf8');
  const { scripts, diagnostics } = await transform(source, { filename });
  assert.deepEqual(diagnostics.filter(d => d.severity === 1), []);
  assert.equal(scripts.length, 0);
  return source;
}

test('the illustrated catalogue keeps one static, localised link per filterable entry', async () => {
  const source = await component('Catalogue');
  assert.match(source, /<CapabilityArt product=\{row.key\}/);
  assert.match(source, /<li[^>]*data-capability=\{row.group\}[^>]*>\s*<a href=\{l\(row.href\)\}/);
  assert.match(source, /\{row\[locale\]\}/);
  assert.match(source, /\{row.name\}/);
  assert.match(source, /data-filters hidden/);
  const illustrated = capabilityRows.filter(row => row.href.startsWith('/')).map(row => row.key);
  assert.deepEqual(illustrated.sort(), products.map(p => p.key).sort());
});

test('each product guide has its own decorative diagram outside the link name', async () => {
  const art = await component('CapabilityArt');
  assert.match(art, /aria-hidden="true"/);
  const scenes = Array.from(art.matchAll(/product === '([^']+)' &&/g), match => match[1]);
  assert.deepEqual(scenes.sort(), products.map(p => p.key).sort());
  const ids = Array.from(art.matchAll(/\bid="([^"]+)"/g), match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, id] of art.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id);
});
