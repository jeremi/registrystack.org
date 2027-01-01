import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { licence, reviewSteps } from '../src/data/casework-guide.ts';
import { captureRelease } from '../src/data/quickstart.ts';
import { exampleText } from '../src/lib/examples.ts';

const saved = name => JSON.parse(exampleText('examples/licence-register/responses/' + name + '.json'));

test('the Casework page gives the review its own illustration and API walkthrough before the local exercise', () => {
  const page = readFileSync(new URL('../src/pages/products/casework.astro', import.meta.url), 'utf8');
  assert.match(page, /<Developer\s+title="Registry Casework \| Registry Stack"/);
  assert.match(page, /exploreLabel="Explore the API"/);
  const deadlines = readFileSync(new URL('../src/components/products/casework/Deadlines.astro', import.meta.url), 'utf8');
  assert.match(deadlines, /rstack casework init/);
  assert.match(page, /<GuideHero\s+productKey="casework"[\s\S]*<ReviewFile \/>[\s\S]*<ReviewApi \/>[\s\S]*<GuideExercise productKey="casework" \/>[\s\S]*<Deadlines \/>[\s\S]*<Fit \/>/);
});

test('the register proposal labels the licence number and limits the review to its three declared fields', () => {
  const schema = JSON.parse(exampleText('examples/licence-register/casework/schemas/reinstate-licence.schema.json'));
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(Object.keys(schema.properties).sort(), ['currentStatus', 'holder', 'reason']);

  const file = readFileSync(new URL('../src/components/products/casework/ReviewFile.astro', import.meta.url), 'utf8');
  const caption = file.match(/<figcaption>([\s\S]+?)<\/figcaption>/)[1];
  assert.match(caption, /Register proposal/);
  assert.match(caption, /t\('Illustration', 'Exemple fictif'\)\} · \{captureRelease\}/);
  assert.match(file, /t\('Licence', 'Autorisation'\)\} \{licence\.reference\}/);
  assert.match(file, /The reviewer sees only the holder’s name, current status and reason for the change\./);
});

test('the illustrated proposal belongs to the suspended licence in the recorded run', () => {
  const draft = saved('propose-reinstatement');
  const [after, before] = saved('read-history').response.body.items;
  assert.equal(captureRelease, saved('captured').release);
  assert.equal(before.recordId, draft.request.body.input.licence);
  assert.equal(after.proposal.proposalId, draft.response.body.id);
  assert.deepEqual(licence, {
    holder: before.domainData.holder,
    reference: before.domainData.reference,
    reason: draft.request.body.input.reason,
    current: before.domainData.status,
    proposed: after.domainData.status,
  });
  assert.equal(licence.reason, 'Outstanding fees paid');
  assert.equal(licence.holder, 'Amina Diallo');
  assert.equal(licence.reference, 'SUR-0042');
  assert.deepEqual([licence.current, licence.proposed], ['suspended', 'active']);
});

test('Casework refuses the claim and accepts a different officer’s decision on the same task', () => {
  const [claim, decision] = reviewSteps.map(step => step.sample);
  const own = saved('approve-own-proposal');
  const other = saved('colleague-approves');
  assert.match(claim.rules[0].code, /requiredApprovals: 1\s+excludeInitiator: true/);
  assert.equal(claim.request.path, own.request.path);
  assert.equal(claim.request.from, 'the officer');
  assert.match(claim.request.path, /\/claim$/);
  assert.equal(claim.request.body, null);
  assert.equal(claim.responses[0].status, 403);
  assert.deepEqual(claim.responses[0].body, { code: 'review.initiator-excluded', failedCheck: 'separation-of-duties' });
  assert.equal(claim.responses[0].shortened, true);
  assert.equal(decision.request.path, claim.request.path.replace(/\/claim$/, '/decisions'));
  assert.equal(decision.request.path, other.request.path);
  assert.equal(decision.request.from, 'the colleague');
  assert.match(decision.rules[0].code, /settlement: approved/);
  assert.deepEqual(decision.request.body, other.request.body);
  assert.deepEqual(decision.request.body.decision, { type: 'approve', outcome: 'approved' });
  assert.equal(decision.responses[0].status, 204);
  assert.equal(decision.responses[0].body, null);
});

test('the register response shows the actual revision change separately from the review', () => {
  assert.deepEqual(reviewSteps.map(step => step.id), ['claim', 'decision', 'history']);
  const { sample } = reviewSteps[2];
  assert.match(sample.rules[0].code, /commitGuards:[\s\S]*revision: unchanged/);
  assert.equal(sample.request.method, 'GET');
  assert.equal(sample.request.path, saved('read-history').request.path);
  assert.equal(sample.responses[0].status, 200);
  assert.deepEqual(sample.responses[0].body.items, [
    { revisionId: '2', domainData: { status: 'active' } },
    { revisionId: '1', domainData: { status: 'suspended' } },
  ]);
});

test('the French review keeps the same API exchanges before the local exercise', async () => {
  const page = readFileSync(new URL('../src/pages/fr/products/casework.astro', import.meta.url), 'utf8');
  assert.match(page, /<ReviewFile \/>[\s\S]*<ReviewApi \/>[\s\S]*<GuideExercise productKey="casework" \/>[\s\S]*<Deadlines \/>[\s\S]*<Fit \/>/);
  const { reviewSteps: french } = await import('../src/data/fr/casework-guide.ts');
  assert.deepEqual(french.map(step => step.id), reviewSteps.map(step => step.id));
  for (const [i, step] of french.entries()) {
    assert.deepEqual(step.sample, reviewSteps[i].sample);
    for (const key of ['label', 'body', 'title']) {
      assert.ok(step[key]);
      assert.notEqual(step[key], reviewSteps[i][key]);
    }
  }
  assert.match(french[0].body, /collègue/);
  assert.match(french[1].body, /204/);
  assert.match(french[2].body, /lève la suspension/);
});
