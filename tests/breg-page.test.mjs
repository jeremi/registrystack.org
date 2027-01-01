import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { localizedPath } from '../src/i18n.ts';
import { exampleText } from '../src/lib/examples.ts';
import { clerk, firstStep, runs } from '../src/data/licence-example.ts';
import { revisions, rules, permissions, policyRuns, statusChoices, proposal, history } from '../src/data/breg-guide.ts';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const captured = name => JSON.parse(exampleText('examples/licence-register/responses/' + name + '.json'));

test('the English BReg page uses the 0.63 release and retains entry points from the licence walkthrough', () => {
  for (const route of ['/products/base-registry/', '/products/casework/', '/products/evidence-gateway/']) {
    assert.equal(localizedPath(route, 'fr'), '/fr' + route, route);
  }
  const page = read('src/pages/products/base-registry.astro');
  assert.match(page, /<BregRecord[\s\S]*<BregExplorer[\s\S]*<BregExercise[\s\S]*<BregPreview[\s\S]*<BregStarters[\s\S]*<BregFit/);
  assert.match(read('src/pages/fr/products/base-registry.astro'), /<BregRecord\b/);
  assert.match(read('src/components/products/BregExercise.astro'), /id="rule-title"/);
});

test('both revisions use the four recorded fields and belong to the same proposal target', () => {
  const saved = captured('read-history');
  const draft = captured('propose-reinstatement');
  assert.deepEqual(revisions.map(r => [r.revisionId, r.domainData.status]), [['1', 'suspended'], ['2', 'active']]);
  assert.equal(revisions[0].domainData.reference, 'SUR-0042');
  for (const [i, revision] of revisions.entries()) {
    const original = saved.response.body.items[1-i];
    assert.equal(original.recordId, draft.request.body.input.licence);
    assert.deepEqual(revision, { revisionId: original.revisionId, domainData: original.domainData });
  }
  assert.equal(proposal.request.path, draft.request.path);
  assert.equal(proposal.responses[0].body.state, 'draft');
  assert.deepEqual(history.responses[0].body.items.map(x => x.revisionId), ['2', '1']);
});

test('six explorer choices use file excerpts and show the actual permission and vocabulary differences', () => {
  assert.deepEqual(rules.map(rule => rule.label), ['Records', 'Permissions', 'Validation', 'Actions', 'Proposals', 'History']);
  for (const { rule } of rules) {
    const source = exampleText(rule.source).split('\n').slice(rule.first - 1,rule.last);
    assert.deepEqual(rule.code.split('\n').map(l => l.trim()), source.map(l => l.trim()));
  }
  assert.deepEqual(permissions.map(p => [p.id, p.read, p.edit]), [['officer',200,409],['clerk',200,403]]);
  assert.ok(clerk.change.find(c => c.name === 'registry.yaml').text.includes(permissions[1].operations));
  assert.deepEqual(statusChoices.map(s => [s.value,s.accepted]), [['active',true],['suspended',true],['pending',false]]);
  assert.ok(rules[2].rule.code.includes('values: [' + statusChoices.filter(s=>s.accepted).map(s=>s.value).join(', ') + ']'));
  assert.match(rules[3].rule.code, /operation: patch\s+set:\s+status: \{value: active\}/);
  assert.match(rules[1].rule.code, /^officer:/);
  assert.match(rules[4].rule.code,/authority: casework/);
  assert.match(rules[5].rule.code,/revision: unchanged/);
});

test('the standalone exercise changes only the rule and preserves both captured test outcomes', () => {
  assert.deepEqual(runs['base-registry'].products,['breg']);
  assert.deepEqual(policyRuns.map(p => [p.id,p.status,p.output]), [
    ['required',409,firstStep.passed],['removed',200,firstStep.failed],
  ]);
  assert.equal(policyRuns[0].output,runs['base-registry'].result);
  assert.equal(policyRuns[0].status,JSON.parse(exampleText('examples/first-step/responses/edit-the-record-directly.json')).response.status);
  assert.ok(firstStep.failed.includes('observed ' + policyRuns[1].status));
  assert.match(policyRuns[1].output,/expected HTTP 409, observed 200/);
});

test('the French guide walks through the same register, permissions and captured tests', async () => {
  const page = read('src/pages/fr/products/base-registry.astro');
  assert.match(page, /<BregRecord[\s\S]*<BregExplorer[\s\S]*<BregExercise[\s\S]*<BregPreview[\s\S]*<BregStarters[\s\S]*<BregFit/);
  const french = await import('../src/data/fr/breg-guide.ts');
  const exercise = read('src/components/products/BregExercise.astro');
  assert.match(exercise, /ne peut pas modifier la fiche directement/);
  assert.deepEqual(french.rules.map(rule => rule.label), ['Fiches', 'Droits d’accès', 'Validation', 'Actions', 'Propositions', 'Historique']);
  for (const [en, fr, copy] of [
    [rules, french.rules, ['label', 'title', 'body']],
    [permissions, french.permissions, ['name', 'reason']],
    [policyRuns, french.policyRuns, ['label', 'result', 'note']],
  ]) {
    assert.equal(en.length, fr.length);
    for (const [i, original] of en.entries()) {
      const expected = { ...original };
      for (const key of copy) {
        assert.ok(fr[i][key]?.trim(), original.id);
        if (en !== rules || key !== 'label') assert.notEqual(fr[i][key], original[key]);
        expected[key] = fr[i][key];
      }
      assert.deepEqual(fr[i], expected);
    }
  }
  assert.match(french.rules.find(rule => rule.id === 'proposals').body, /suspendue/);
  assert.match(french.rules.find(rule => rule.id === 'history').body, /registre vérifie/i);
  assert.match(french.policyRuns[1].note, /test/);
});
