// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstSentence, sourceHost, starterHoldsText, starterLead, starterRequestHref, starterSnapshotScope } from '../src/data/starter-words.ts';
import { starterOrderForArea } from '../src/data/solutions.ts';
import catalogue from '../src/data/starters.json' with { type: 'json' };
import upstream from '../src/upstream/starters.json' with { type: 'json' };

test('the four scope notes describe the single recorded decision in the pinned catalogue', () => {
  assert.equal(upstream.source.release, 'catalogue-2026-10-20', 'review the snapshot scope notes after a catalogue sync');
  const scopes = [
    ['environmental-enforcement', 'enforcement-action', 'internal', 'record-enforcement-action', /enforcement action/],
    ['planning-register', 'planning-decision', 'internal', 'record-planning-decision', /planning decision/],
    ['immigration-status', 'visa-authorization', 'restricted', 'record-issued-visa', /issued visas/i],
    ['industrial-property-rights', 'industrial-property-right', 'public', 'record-granted-industrial-right', /granted industrial property rights/i],
  ];
  for (const [id, record, classification, action, scope] of scopes) {
    const starter = catalogue.starters.find((entry) => entry.id === id);
    assert.deepEqual(starter.recordTypes.map((type) => [type.id, type.classification]), [[record, classification]], id);
    assert.deepEqual(starter.actions.map((entry) => entry.id), [action], id);
    assert.deepEqual(starter.accessProfiles.map((role) => [role.id, role.recordTypes, role.actions]),
      [['recorder', [record], [action]], ['reader', [record], []]], id);
    const note = starterSnapshotScope(id);
    assert.match(note.lead, scope, id);
    if (classification === 'internal') {
      assert.equal(starter.summary, starter.task, id);
      assert.equal(starter.summary, starter.recordTypes[0].description, id);
      assert.match(note.lead, /does not publish/, id);
      assert.doesNotMatch(note.recordDescription, /publish/i, id);
    }
  }
  assert.deepEqual(catalogue.starters.filter(({ id }) => starterSnapshotScope(id)).map(({ id }) => id).sort(),
    scopes.map(([id]) => id).sort());
});

test('firstSentence stops at the first sentence end', () => {
  assert.equal(firstSentence('Record a licence. The example is a council.'), 'Record a licence.');
  assert.equal(firstSentence('One sentence only.'), 'One sentence only.');
  // An abbreviation followed by a lowercase word does not end the sentence.
  assert.equal(firstSentence('Keep e.g. permits and fees. Then more.'), 'Keep e.g. permits and fees.');
});

test('starterLead prefers the plain summary', () => {
  assert.equal(starterLead({ summary: 'A plain sentence.', task: 'Record a licence. More.' }), 'A plain sentence.');
});

test('starterLead falls back to the first sentence of the task', () => {
  assert.equal(starterLead({ summary: '', task: 'Record a licence. More.' }), 'Record a licence.');
  assert.equal(starterLead({ summary: '   ', task: 'Record a licence. More.' }), 'Record a licence.');
  assert.equal(starterLead({ task: 'Record a licence. More.' }), 'Record a licence.');
});

test('sourceHost names a source by its host without www', () => {
  assert.equal(sourceHost('https://www.sra.org.uk/consumers/register/'), 'sra.org.uk');
  assert.equal(sourceHost('https://architects-register.org.uk/'), 'architects-register.org.uk');
  assert.equal(sourceHost('https://datacatalogue.gov.ie/dataset/registered-teachers'), 'datacatalogue.gov.ie');
});

test('the legacy starter request helper accepts public context without personal fields', () => {
  const href = starterRequestHref('Professional licensing');
  assert.equal(href, '/contact/?type=starter&context=Professional+licensing');
  const url = new URL(href, 'https://registrystack.org');
  assert.equal(url.searchParams.has('email'), false);
  assert.equal(url.searchParams.has('message'), false);
});

test('both archive templates point to the matching model list and keep project enquiries context-free', () => {
  for (const path of ['index', '[id]']) {
    const source = readFileSync(new URL(`../src/pages/starters/${path}.astro`, import.meta.url), 'utf8');
    assert.ok(source.includes("'/examples/#models-' + area.key"), path);
    assert.ok(source.includes("govTechLinks('en').project"), path);
    assert.doesNotMatch(source, /area\.slug|starterRequestHref|describeServiceHref|\/solutions\//);
  }
});

test('starterHoldsText drops the sentence the lead already says', () => {
  // The lead is the first sentence of the task: the rest of the task remains.
  assert.equal(starterHoldsText({ summary: '', task: 'Record a licence. The example is a council.' }), 'The example is a council.');
  // The plain summary repeats the first sentence of the task word for word.
  assert.equal(starterHoldsText({ summary: 'Record a licence.', task: 'Record a licence. The example is a council.' }), 'The example is a council.');
  // A summary in its own words leaves the task whole.
  assert.equal(starterHoldsText({ summary: 'Who holds a licence.', task: 'Record a licence. More.' }), 'Record a licence. More.');
  // A one-sentence task says nothing the lead has not said.
  assert.equal(starterHoldsText({ summary: '', task: 'Record a licence.' }), '');
});

test('starterOrderForArea puts the featured starter first, then the ones to open first', () => {
  const area = { starters: ['c', 'a', 'b', 'd'], openFirst: ['b', 'a'] };
  assert.deepEqual(starterOrderForArea(area), ['b', 'a', 'c', 'd']);
  assert.deepEqual(starterOrderForArea({ starters: ['c', 'a', 'b'], featuredStarter: 'b' }), ['b', 'c', 'a']);
  assert.deepEqual(starterOrderForArea({ starters: ['c', 'a', 'b'] }), ['c', 'a', 'b']);
});
