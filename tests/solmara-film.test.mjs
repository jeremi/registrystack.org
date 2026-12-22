import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = name => readFileSync(new URL('../public/films/registry-stack-solmara-' + name, import.meta.url));

test('the Solmara web cut can start before the whole download arrives', () => {
  const mp4 = read('720.mp4');
  assert.equal(mp4.toString('ascii', 4, 8), 'ftyp');
  assert.ok(mp4.indexOf('moov') > 0 && mp4.indexOf('moov') < mp4.indexOf('mdat'));
  assert.ok(mp4.includes('avc1') && mp4.includes('mp4a'));
  assert.deepEqual([...read('poster.jpg').subarray(0, 2)], [255, 216]);
});

test('the optional sound captions add information without repeating the burned-in dialogue', () => {
  const sounds = read('sounds.vtt').toString();
  assert.match(sounds, /^WEBVTT/);
  assert.match(sounds, /00:00:31\.220.*\n\[.*\]/);
  assert.match(sounds, /00:00:46\.020.*\n\[.*\]/);
  assert.doesNotMatch(sounds, /We also set the approval rule/);
});

test('the English captions follow the scripted test through approval and stop before issuance', () => {
  const text = read('en.vtt').toString().trim();
  assert.ok(text.startsWith('WEBVTT'));
  const cues = [...text.matchAll(/^(\d\d:\d\d:\d\d\.\d{3}) --> (\d\d:\d\d:\d\d\.\d{3})$/gm)];
  assert.equal(cues.length, 16);
  assert.equal(cues.at(-1)[2], '00:00:57.850');
  for (const [i, [, start, end]] of cues.entries()) {
    assert.ok(start < end && (!i || start >= cues[i - 1][2]));
  }
  assert.match(text.replace(/\s+/g, ' '), /A script plays the applicant and reviewer\..*approval matches the saved ID\..*All seven steps passed/);
  assert.doesNotMatch(text, /licence (?:is )?issued/i);
});
