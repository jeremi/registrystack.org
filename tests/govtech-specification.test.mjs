import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { transform } from '@astrojs/compiler';
import { specification } from '../src/data/govtech-specification.ts';

test('all documents have a native selector and a visible state without scripts', async () => {
  const file = new URL('../src/components/govtech/SpecificationExplorer.astro', import.meta.url);
  const source = await readFile(file, 'utf8');
  const { diagnostics } = await transform(source, { filename: file.pathname });
  assert.deepEqual(diagnostics, []);
  assert.match(source, /<input\s+type="radio"/);
  assert.match(source, /<legend>/);
  assert.match(source, /Fictional draft/);
  for (let i = 1; i <= specification.length; i++) {
    assert.ok(source.includes(`input:nth-of-type(${i}):checked ~ article:nth-of-type(${i})`));
  }
});

test('each of the six pharmacy licence documents has a distinct selector and readable content', () => {
  assert.deepEqual(specification.map(item => item.id),
    ['flow', 'decisions', 'evidence', 'scenarios', 'questions', 'summary']);
  assert.equal(new Set(specification.map(item => item.label)).size, specification.length);
  for (const document of specification) {
    assert.ok(document.title);
    assert.ok(document.rows.length >= 2);
    for (const [label, content] of document.rows) assert.ok(label && content);
  }
});

test('the evidence distinguishes the form and the Act from the team’s proposal', () => {
  const { rows } = specification.find(item => item.id === 'evidence');
  assert.deepEqual(rows[0], ['Form PH-01, p. 2, field 4.2', '“Upload a copy of your appointment letter.”']);
  assert.deepEqual(rows[1], ['Companies Act CO-3',
    '“The deciding office shall check the applicant’s identity and obtain confirmation from the Companies Office of the company’s current registration and that person’s current appointment.”']);
  assert.match(rows[2][0], /proposal/i);
  assert.match(rows[2][1], /routine upload/i);
});

test('the proposal keeps the identity and Companies Office checks', () => {
  const flow = specification.find(item => item.id === 'flow').rows.flat().join(' ');
  assert.match(flow, /identity/);
  assert.match(flow, /Companies Office.*registration.*appointment/);
});

test('the decision table and test scenarios preserve a response and a pending case', () => {
  for (const id of ['decisions', 'scenarios']) {
    const { rows } = specification.find(item => item.id === id);
    const dispute = rows.find(([label]) => /dispute/i.test(label));
    assert.match(dispute.join(' '), /newer letter/i);
    assert.match(dispute[1], /confirm again|reconfirm|fresh confirmation/i);
    const pending = rows.find(([label]) => /no reply/i.test(label));
    assert.match(pending[1], /pending/i);
    assert.match(pending[1], /ask again/i);
    assert.doesNotMatch(pending[1], /refuse|reject/i);
  }
});

test('the applicant update still needs an owner and timing', () => {
  const { rows } = specification.find(item => item.id === 'questions');
  assert.match(rows[0][0], /^Who .*\?$/);
  assert.match(rows[1][0], /^When .*\?$/);
});

test('the handover keeps the unresolved dependency on the purpose of the letter', () => {
  for (const id of ['questions', 'summary']) {
    const text = specification.find(item => item.id === id).rows.flat().join(' ');
    assert.match(text, /another purpose/, id);
    assert.match(text, /4\.2/, id);
  }
});
