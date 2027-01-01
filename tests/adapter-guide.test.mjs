import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { exchanges, excerpts, commands } from '../src/data/adapter-guide.ts';

const page = () => readFileSync(new URL('../src/components/products/adapter/Guide.astro', import.meta.url), 'utf8');

test('the starter sends only the declared record data to the draft endpoint', () => {
  const [caller, draft, finalise] = exchanges;
  assert.deepEqual(exchanges.map(step => [step.route, step.status]), [
    ['POST /v1/records/person', 201],
    ['POST /drafts', 200],
    ['POST /finalizations?source_id=source-17', 200],
  ]);
  assert.deepEqual(caller.input, { data: { recordId: 'person-17', domainData: { name: 'Example Person' } } });
  assert.deepEqual(draft.input, caller.input.data.domainData);
  assert.deepEqual(draft.output, { sourceId: 'source-17' });
  assert.equal(finalise.route.split('=')[1], draft.output.sourceId);
  assert.deepEqual(finalise.input, { command: 'finalize' });
  assert.deepEqual(caller.output, {
    data: finalise.output,
    meta: { registryId: 'facade-recovery-reference', datasetId: 'people', recordTypeId: 'person' },
  });
});

test('the project selects a scoped operation and the route maps the source identifier', () => {
  const [project, pack] = excerpts;
  assert.equal(project.file, 'project.yaml');
  assert.match(project.code, /operation: records-create\n +recordType: person\n +route: person-create-and-finalize/);
  assert.match(project.code, /maximumUpstreamCalls: 2/);
  assert.match(project.code, /scopes: \[records\.write\]/);
  assert.equal(pack.file, 'pack.yaml');
  assert.match(pack.code, /name: source_id\n +path: \$\.sourceId/);
  assert.match(pack.code, /source_id:\n +exchangeProperty: AdapterResume\.source_id/);
  assert.match(page(), /trusted machine clients/i);
  assert.match(page(), /href=\{l\('\/products\/base-registry\/'\)\}/);
});

test('the local exercise distinguishes validation from intercepted replay', () => {
  assert.deepEqual(commands.split('\n'), [
    'rstack adapter init ./adapter',
    'rstack adapter check ./adapter',
    'rstack adapter fixtures replay ./adapter',
  ]);
  assert.match(page(), /fixtures: contracts only, replay not run/);
  assert.match(page(), /fixtures\/recovery\.yaml/);
  assert.match(page(), /quickstart\.release/);
  assert.match(page(), /rstack install adapter/);
  assert.match(page(), /href=\{l\('\/get-started\/#launcher'\)\}/);
  assert.doesNotMatch(page(), /--live|rstack update/);
});
