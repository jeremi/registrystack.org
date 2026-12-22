import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { transform } from '@astrojs/compiler';

const component = new URL('../src/components/home/PillarArt.astro', import.meta.url);

test('the four pillar scenes are responsive decorative artwork without scripts or labels', async () => {
  const source = await readFile(component, 'utf8');
  const { scripts, diagnostics } = await transform(source, { filename: component.pathname });
  assert.deepEqual(diagnostics.filter(d => d.severity === 1), []);
  assert.equal(scripts.length, 0);
  assert.match(source, /<svg\b[^>]*viewBox="0 0 520 210"[^>]*aria-hidden="true"/);
  assert.match(source, /width="100%"/);
  assert.doesNotMatch(source.match(/<svg\b[^>]*>/)[0], /\b(?:height|width)="auto"/);
  assert.doesNotMatch(source, /<(?:script|text|image|foreignObject|animate\w*)\b|@keyframes/i);
  const scenes = Array.from(source.matchAll(/kind === '([^']+)' &&/g), match => match[1]);
  assert.deepEqual(scenes.sort(), ['ai', 'code', 'governance', 'sovereignty']);
});

test('each illustration resolves its own SVG references when all four share the page', async () => {
  const source = await readFile(component, 'utf8');
  const ids = new Set();
  for (const [, kind, scene] of source.matchAll(/kind === '([^']+)' && \(([\s\S]+?)\n  \)}/g)) {
    const local = Array.from(scene.matchAll(/\bid="([^"]+)"/g), match => match[1]);
    for (const id of local) {
      assert.ok(id.startsWith('pillar-' + kind + '-'), id);
      assert.ok(!ids.has(id), id);
      ids.add(id);
    }
    for (const [, id] of scene.matchAll(/(?:url\(#|href="#)([\w-]+)/g)) {
      assert.ok(local.includes(id), kind + ' must define ' + id);
    }
  }
  assert.ok(ids.size >= 4);
});
