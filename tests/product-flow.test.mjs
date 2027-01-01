import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { flowPreview } from '../src/data/home-rules.ts';

const preview = readFileSync(new URL('../src/components/products/FlowPreview.astro', import.meta.url), 'utf8');

test('the Flow preview uses the installed checker with the matching example separately from the tutorial', () => {
  assert.match(preview, /Flow preview/i);
  assert.match(preview, /one office/i);
  assert.match(preview, /simulated replies/i);
  assert.match(preview, /Registry Stack source/);
  assert.match(preview, /rstack install flow/);
  assert.match(preview, /quickstart\.release/);
  assert.match(preview, /<code data-copy-text>\{flowPreview.command\}<\/code>/);
  assert.match(preview, /href=\{flowPreview.href\}/);
  assert.equal(flowPreview.command, 'rstack flow test products/flow/examples/renewal');
});

test('both renewal outcomes are readable before the decision controls load', () => {
  assert.match(preview, /data-controls hidden/);
  assert.match(preview, /data-initial="approved"/);
  for (const [choice, file, end] of [
    ['approved', 'success.json', 'done'],
    ['declined', 'declined.json', 'review_rejected'],
  ]) {
    assert.ok(preview.includes('data-choice="' + choice + '"'));
    const result = preview.match(new RegExp('<p data-pane="' + choice + '"([^>]*)>(.*?)</p>', 's'));
    assert.ok(result, choice);
    assert.doesNotMatch(result[1], /hidden/);
    assert.ok(result[2].includes(file));
    assert.ok(result[2].includes(end));
  }
});
