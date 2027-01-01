import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ruleTabs, expectedResults } from '../src/data/home-rules.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const page = read('src/components/home/DeveloperExperience.astro');
const project = 'examples/licence-register/';

test('French labels refer to the same rules, refusals and separate Flow tutorial', async () => {
  const { rulesFr, resultsFr } = await import('../src/data/fr/home.ts');
  assert.deepEqual(Object.keys(rulesFr), ruleTabs.map(tab => tab.id));
  assert.deepEqual(Object.keys(resultsFr), expectedResults.map(result => result.id));
  assert.match(rulesFr.reviews.description, /approuver sa propre demande/);
  assert.match(rulesFr.workflows.description, /Flow.*préversion.*renouvellement/);
  assert.match(rulesFr.workflows.description, /dépôt.*archive|archive.*dépôt/);
  assert.match(rulesFr.tests.description, /suspendue.*de nouveau en vigueur/);
});

test('the rules open on Reviews and start the tutorial before asking for changes', () => {
  assert.deepEqual(ruleTabs.map(tab => tab.label), ['Records', 'Permissions', 'Reviews', 'Workflows', 'Tests']);
  assert.match(page, /data-initial="reviews"/);
  assert.match(page, /\/get-started\/.*Try changing a rule/);
  assert.match(page, /archive="\/examples\/licence\.tar\.gz"/);
  assert.match(read('src/components/learn/LicenceStart.astro'), /id="break-title"[\s\S]*firstStep\.rule/);
});

test('each licence tab links to the displayed lines in the same project', () => {
  const snippets = ruleTabs.filter(tab => tab.rule);
  assert.deepEqual(snippets.map(tab => tab.id), ['records', 'permissions', 'reviews', 'tests']);
  for (const { id, rule } of snippets) {
    const { source, first, last, href, code } = rule;
    assert.ok(source.startsWith(project), id);
    const lines = read(source).split('\n').slice(first - 1, last);
    assert.deepEqual(code.split('\n').map(line => line.trimStart()), lines.map(line => line.trimStart()), id);
    assert.ok(href.endsWith('/' + source + '#L' + first + '-L' + last), id);
  }
  assert.match(snippets[2].rule.code, /requiredApprovals: 1\s+excludeInitiator: true/);
  assert.match(snippets[3].rule.code, /expect:/);
});

test('the four expected results follow the current journey even when an older capture differs', () => {
  const names = ['edit-the-record-directly', 'approve-own-proposal', 'colleague-approves', 'read-history'];
  const saved = names.map(name => JSON.parse(read(project + 'responses/' + name + '.json')));
  const journey = read(project + 'journeys.yaml');
  const statuses = names.map(name => Number(journey.split('- id: ' + name + '\n')[1].match(/expect:\s*\{?status: (\d+)/)[1]));
  assert.deepEqual(expectedResults.map(result => result.status), statuses);
  assert.equal(statuses[0], 409);
  assert.deepEqual(statuses.slice(1), saved.slice(1).map(item => item.response.status));
  assert.deepEqual(saved.map(item => item.as), ['officer', 'officer', 'colleague', 'officer']);
  assert.equal(saved[1].response.body.code, 'review.initiator-excluded');
  assert.deepEqual(saved[3].response.body.items.map(item => item.domainData.status), ['active', 'suspended']);
});

test('Workflows points to the separate Registry Flow renewal simulation', () => {
  const flow = ruleTabs.find(tab => tab.id === 'workflows');
  assert.equal(flow.rule, undefined);
  assert.equal(flow.command, 'rstack flow test products/flow/examples/renewal');
  assert.equal(flow.href, 'https://docs.registrystack.org/start/flow/');
  assert.match(flow.description, /separate/i);
  assert.match(flow.description, /one office/i);
  assert.match(page, /Preview/);
});
