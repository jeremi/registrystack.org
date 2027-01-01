import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { stages } from '../src/data/licence-trace.ts';
import { platformParts } from '../src/data/platform.ts';

const saved = source => JSON.parse(readFileSync(new URL('../' + source, import.meta.url), 'utf8'));
const [request, review, register, verify, notify] = stages;

test('five stages point to the products responsible for the recorded exchanges', () => {
  assert.deepEqual(stages.map(stage => stage.label), ['Request', 'Review', 'Register', 'Verify', 'Notify']);
  assert.deepEqual(stages.map(stage => stage.calls.map(call => call.part.key)), [
    ['base-registry'], ['casework'], ['base-registry'], ['evidence-gateway'], ['render', 'messaging'],
  ]);
  for (const { calls } of stages) {
    for (const { part, sample } of calls) {
      assert.equal(part, platformParts.find(item => item.key === part.key));
      assert.ok(sample.rules[0].code);
      const capture = saved(sample.request.source);
      assert.equal(sample.request.method, capture.request.method);
      assert.equal(sample.request.path, capture.request.path);
      for (const response of sample.responses) {
        assert.equal(response.source, sample.request.source);
        assert.equal(response.status, capture.response.status);
      }
    }
  }
});

test('the draft, review decision and licence revisions are distinct results', () => {
  const draft = request.calls[0].sample;
  assert.equal(draft.responses[0].body.state, 'draft');
  assert.match(draft.rules[0].code, /proposal-required/);
  const reviewTask = review.calls[0].sample;
  assert.equal(reviewTask.request.body.decision.outcome, 'approved');
  assert.equal(reviewTask.responses[0].status, 204);
  assert.match(reviewTask.rules[0].code, /excludeInitiator: true/);
  const history = register.calls[0].sample;
  assert.ok(history.request.path.endsWith('/' + draft.request.body.input.licence + '/revisions'));
  assert.match(history.rules[0].code, /revision: unchanged/);
  assert.deepEqual(history.responses[0].body.items.map(item => item.domainData.status), ['active', 'suspended']);
});

test('the same licence check shows both decoded answers from the signed responses', () => {
  const { checks } = verify;
  assert.equal(checks[1].label, 'After reinstatement');
  assert.match(register.body, /history request confirms/i);
  assert.deepEqual(checks.map(check => [check.id, check.value]), [['before', false], ['after', true]]);
  for (const check of checks) {
    const capture = saved('examples/licence-evidence/responses/ask-' + check.id + '.json');
    const payload = JSON.parse(Buffer.from(capture.response.body.payload, 'base64url'));
    assert.equal(check.value, payload.supportedValues[0].value);
    assert.equal(check.status, capture.response.status);
    const question = verify.calls[0].sample.request;
    assert.equal(question.path, capture.request.path);
    assert.equal(question.body.requirement, capture.request.body.requirement);
    assert.deepEqual(question.body.subjects[0].selector.values, capture.request.body.subjects[0].selector.values);
  }
});

test('the application requests the PDF separately from the queued notice', () => {
  const [pdf, notice] = notify.calls.map(call => call.sample);
  assert.equal(pdf.request.path, '/v1/render/reinstatement');
  assert.equal(pdf.responses[0].status, 200);
  assert.equal(notice.request.path, '/v1/messages');
  assert.equal(notice.responses[0].status, 202);
  assert.equal(notice.responses[0].body.status, 'queued');
});
