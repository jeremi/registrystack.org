import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = name => readFileSync(new URL('../src/pages/' + name + '.astro', import.meta.url), 'utf8').replace(/\s+/g, ' ');

test('the public GovTech site and the invitation-only Registry Studio Preview have distinct descriptions', () => {
  for (const name of ['privacy', 'imprint']) {
    const copy = page(name);
    assert.match(copy, /GovTech Studio.*public website/);
    assert.match(copy, /Registry Studio Preview.*invitation/);
  }
});

test('live service planning includes software limitations and upgrade responsibilities', () => {
  assert.match(page('pricing'), /https:\/\/docs\.registrystack\.org\/explanation\/known-limitations\//);
});

test('the public notice accounts for first-party playback and local drafts', () => {
  const copy = page('privacy');
  assert.doesNotMatch(copy, /youtube-nocookie\.com/);
  assert.match(copy, /film.*directly from govtech\.studio/);
  assert.match(copy, /draft.*browser.*email app/);
  assert.match(copy, /Preview.*synthetic data/);
});
