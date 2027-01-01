import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { access, commands, stages } from '../src/data/documents-guide.ts';

const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');

test('only the named officer can download the approved copy through an active grant', () => {
  assert.deepEqual(access.map(({ id, approved, original, custodian }) =>
    [id, approved, original, custodian]), [
    ['before', 404, 404, 200],
    ['active', 200, 404, 200],
    ['revoked', 404, 404, 200],
  ]);
  const visual = read('components/products/documents/Grant.astro');
  assert.match(visual, /letter-page-1\.png/);
  assert.match(visual, /licence\.reference/);
  assert.match(visual, /captureRelease/);
  assert.match(visual, /simulation/i);
});

test('the custodian waits for verification and revokes a grant separately from erasure', () => {
  assert.deepEqual(stages.flatMap(step => step.routes), [
    'POST /v1/documents',
    'PUT /v1/uploads/{uploadId}/content',
    'GET /v1/documents/{documentId}',
    'POST /v1/documents/{documentId}/grants',
    'GET /v1/documents/{documentId}/versions/{versionId}/content',
    'DELETE /v1/document-grants/{grantId}',
  ]);
  assert.match(stages[0].detail, /ready/);
  assert.match(stages[0].detail, /each copy separately[\s\S]*documentId[\s\S]*versionId/i);
  assert.match(stages[1].detail, /versionId/);
  assert.match(stages[2].detail, /in progress/);
  const page = read('components/products/documents/Guide.astro');
  assert.match(page, /productKey="documents"/);
  assert.match(page, /href=\{l\('\/products\/render\/'\)\}/);
  assert.match(page, /institutional-custody/);
  assert.match(page, /Idempotency-Key/);
});

test('the offline project check uses a fresh directory and never starts a service', () => {
  assert.deepEqual(commands.split('\n'), [
    'rstack documents init my-documents',
    'rstack documents check my-documents --runtime-config my-documents/runtime.example.yaml',
  ]);
  const page = read('components/products/documents/Guide.astro');
  assert.match(page, /checked: 0 errors, 0 warnings in 2 files/);
  assert.match(page, /cleanupGraceHours/);
  assert.match(page, /rstack install documents/);
  assert.match(page, /href=\{l\('\/get-started\/#launcher'\)\}/);
  assert.match(page, /config\.out-of-range/);
  assert.match(page, /quickstart\.release/);
});
