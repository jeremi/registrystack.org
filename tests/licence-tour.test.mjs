import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { tour } from '../src/data/licence-tour.ts';

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const section = source('src/components/home/Screens.astro');

test('each step in the licence tour has its own illustration and explanation', () => {
  assert.deepEqual(Object.entries(tour).map(([visual, step]) => [visual, step.label]), [
    ['request', 'Request'],
    ['review', 'Review'],
    ['record', 'Register'],
    ['answer', 'Verify'],
    ['letter', 'Notify'],
  ]);
  for (const step of Object.values(tour)) assert.ok(step.title && step.body, step.label);
});

test('the homepage uses the captured answer and letter alongside the App Blocks screens', () => {
  assert.match(section, /licenceScreens\.map/);
  assert.match(section, /<Screen name=\{show\}/);
  assert.match(section, /signedAnswer \? 'Yes' : 'No'/);
  assert.match(section, /licence-letter\/responses\/letter-page-1\.png/);
  assert.match(section, /appBlocks\.release/);
});

test('readers can inspect source excerpts, download the projects or run the first exercises', () => {
  assert.match(section, /productRules\[key\]\.rules/);
  assert.match(section, /#rule-title/);
  assert.match(source('src/components/products/ProductIntro.astro'), /id="rule-title"/);
  assert.match(section, /href="\/examples\/licence\.tar\.gz"/);
  assert.ok(section.includes("localizedPath('/get-started/', locale)"));
  assert.ok(section.includes("localizedPath('/examples/#run', locale)"));
});
