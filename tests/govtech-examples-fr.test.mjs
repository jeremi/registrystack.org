import test from 'node:test';
import assert from 'node:assert/strict';
import { solutionDetails } from '../src/data/govtech-solutions.ts';
import { solutionDetails as french } from '../src/data/fr/govtech-solutions.ts';
import { searchPacks } from '../src/lib/govtech-search.mjs';

test('French examples cover the same services, questions and linked configuration choices', () => {
  assert.deepEqual(french.map(page => page.slug), solutionDetails.map(page => page.slug));
  for (const [i, page] of french.entries()) {
    const original = solutionDetails[i];
    assert.match(page.caption, /exemple fictif/i);
    assert.match(page.design, /\bIA\b/);
    assert.equal(page.stages.length, 4);
    assert.equal(new Set(page.stages.map(stage => stage.label)).size, 4);
    for (const [j, stage] of page.stages.entries()) {
      assert.equal(stage.fields.length, 3);
      for (const key of ['label', 'title', 'action', 'source']) {
        assert.ok(stage[key] && stage[key] !== original.stages[j][key], page.slug + ' ' + key);
      }
    }
    assert.equal(page.questions.length, original.questions.length);
    assert.equal(page.changes.length, original.changes.length);
    assert.deepEqual(page.configurations.map(item => item.href), original.configurations.map(item => item.href));
    for (const { href, title } of page.configurations) {
      assert.equal(searchPacks(href.split('/').at(-2), 'fr')[0].title, title);
    }
    assert.doesNotMatch(JSON.stringify(page), / [?!]|[—;]|\bthe\b|\byour\b/i);
  }
});

test('the French examples distinguish approval, registration and a dated answer', () => {
  for (const { slug, stages } of french) {
    if (slug === 'verification') {
      assert.match(stages[3].action, /hôpital décide/i);
      assert.match(stages[3].action, /portefeuille/);
      assert.match(stages[3].fields.flat().join(' '), /2 juin/);
      continue;
    }
    const approval = stages.findIndex(stage => /approuve/.test(stage.action));
    assert.ok(approval > 0 && approval < 3, slug);
    const record = i => stages[i].fields.at(-1);
    assert.deepEqual(record(approval), record(approval - 1));
    assert.notDeepEqual(record(approval), record(approval + 1));
    assert.match(stages[approval + 1].action, /habilité/);
  }
});
