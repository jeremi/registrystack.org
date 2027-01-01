import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { permitRuns, earlyEndings, approvalInputs, permitCommands } from '../src/data/flow-guide.ts';

test('the permit starter distinguishes the review, the register reply and the expected ending', () => {
  assert.deepEqual(permitRuns.map(({ file, review, issue, end }) => [file, review, issue, end]), [
    ['approved.json', 'approved', 'committed', 'issued'],
    ['refused.json', 'rejected', null, 'refused'],
    ['conflict.json', 'approved', 'conflict', 'application_changed'],
  ]);
  assert.match(permitRuns[1].detail, /Venue unavailable/);
  assert.deepEqual(earlyEndings.map(({ file, end }) => [file, end]), [
    ['missing.json', 'needs_information'], ['unlisted.json', 'unlisted'],
  ]);
});

test('the checker rejects the application as proof and accepts the review receipt', () => {
  assert.deepEqual(approvalInputs.map(({ from, error }) => [from, error]), [
    ['read.application', 'flow.mapping.origin'], ['review.receipt', null],
  ]);
  assert.deepEqual(permitCommands.split('\n'), [
    'rstack flow init permits --template permit', 'rstack flow inspect permits', 'rstack flow check permits', 'rstack flow test permits',
  ]);
});

test('the offline permit exercise hands off authority to Casework and the register', () => {
  const page = readFileSync(new URL('../src/components/products/flow/Guide.astro', import.meta.url), 'utf8');
  assert.match(page, /<PreviewGuide\s+productKey="flow"/);
  assert.match(page, /one office/);
  assert.doesNotMatch(page, /all five endings/i);
  assert.match(page, /five permit examples/);
  assert.match(page, /href=\{l\('\/products\/casework\/'\)\}/);
  assert.match(page, /href=\{l\('\/products\/base-registry\/'\)\}/);
  assert.match(page, /Coordinator[\s\S]*original installation/);
  assert.match(page, /cannot (?:migrate|resume)/);
});
