import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { answers, licence, sample, timeout } from '../src/data/evidence-gateway-guide.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const project = 'examples/licence-evidence/';

test('the planning office asks one question and receives only the dated result', () => {
  assert.deepEqual(answers.map(({ id, value }) => [id, value]), [['before', false], ['after', true]]);
  assert.equal(licence, 'SUR-0042');
  for (const answer of answers) {
    const { as, request, response } = JSON.parse(read(project + 'responses/ask-' + answer.id + '.json'));
    const payload = JSON.parse(Buffer.from(response.body.payload, 'base64url'));
    assert.equal(as, 'planning-office');
    assert.equal(request.body.subjects[0].selector.values.reference, licence);
    assert.equal(payload.requestNonce, request.body.requestNonce);
    assert.equal(payload.purpose, 'licence-check');
    assert.equal(payload.audience, 'urn:solmara:planning-office');
    assert.equal(answer.status, response.status);
    assert.equal(answer.status, 200);
    assert.deepEqual(payload.supportedValues, [
      { providesValueFor: 'urn:solmara:concept:licence-active', value: answer.value },
    ]);
    for (const field of ['observedAt', 'issuedAt', 'validUntil']) assert.equal(answer[field], payload[field]);
    assert.equal(Date.parse(answer.validUntil) - Date.parse(answer.issuedAt), 300_000);
    assert.doesNotMatch(JSON.stringify(answer), /SUR-0042|Amina|Diallo|requestNonce|subjectBinding/);
  }
  const [before, after] = answers;
  assert.ok(Date.parse(after.issuedAt) > Date.parse(before.issuedAt));
  assert.doesNotMatch(read('src/components/products/evidence-gateway/Explorer.astro'), /five seconds|cinq secondes/);
  assert.ok(Date.parse(after.issuedAt) < Date.parse(before.validUntil));
});

test('the explorer shows the actual rule and a shortened request without the test nonce', () => {
  const { request, rules: [rule] } = sample;
  assert.equal(rule.source, project + 'evidence/functions/licence-active.rhai');
  assert.equal(rule.code, read(rule.source).trimEnd());
  assert.equal(request.source, project + 'responses/ask-before.json');
  assert.equal(request.from, 'the planning office');
  assert.equal(request.method + ' ' + request.path, 'POST /v1/evidence');
  assert.equal(request.shortened, true);
  assert.deepEqual(request.body, {
    requirement: 'urn:solmara:requirement:licence-active:v1',
    purpose: 'licence-check',
    subjects: [{ selector: { values: { reference: licence } } }],
  });
});

test('a source timeout is an unsigned test case, separate from both captures', () => {
  const fixture = read(project + 'evidence/fixtures/licence-active.yaml');
  const failure = fixture.split('- id: source-failure\n')[1].split('\n- id:')[0];
  assert.match(failure, /sourceFailure: timeout/);
  assert.match(failure, /signed: false/);
  assert.equal(timeout.problem, failure.match(/publicProblem: (\S+)/)[1]);
  assert.equal(timeout.problem, 'source.unavailable');
  assert.equal(timeout.status, 503);
  assert.ok(!('value' in timeout) && !('validUntil' in timeout));
});

test('the English page keeps the licence exercise separate from deployment settings and developer links', () => {
  const page = read('src/pages/products/evidence-gateway.astro');
  assert.match(page, /<Developer\s+title="Registry Evidence \| Registry Stack"/);
  assert.match(page, /<GuideHero\s+productKey="evidence-gateway"[\s\S]+<LicenceAnswer\s+\/>[\s\S]+<Explorer\s+\/>[\s\S]+<GuideExercise productKey="evidence-gateway" \/>[\s\S]+<Preview\s+\/>[\s\S]+<Fit\s+\/>/);
  const component = name => read('src/components/products/evidence-gateway/' + name + '.astro');
  const explorer = component('Explorer');
  assert.match(explorer, /id="api-explorer" aria-labelledby="rule-title"/);
  assert.match(explorer, /<h2 id="rule-title">/);
  assert.match(explorer, /<Exchange [^>]*archive="\/examples\/licence\.tar\.gz"/);
  const preview = component('Preview');
  assert.match(preview, /id="release-preview"/);
  assert.match(preview, /quickstart\.release/);
  assert.match(preview, /new installations only/i);
  assert.match(preview, /allowedClients/);
  assert.match(preview, /evidence\.denied/);
  assert.match(preview, /rstack evidence doctor/);
  assert.ok(preview.includes('/tutorials/build-and-deploy-evidence-project/#check-live-dependencies'));
  const fit = component('Fit');
  assert.match(fit, /id="fit"/);
  assert.match(fit, /href=\{localizedPath\('\/examples\/#midnight', locale\)\}/);
  assert.match(fit, /href=\{localizedPath\('\/products\/#service-example', locale\)\}/);
  assert.match(fit, /href=\{evidence\.tutorial\}/);
  assert.match(fit, /href=\{evidence\.reference\}/);
  assert.match(fit, /href=\{guide\.operations\}/);
});

test('the licence and access examples show their contents even if the script cannot load', () => {
  for (const [component, initial] of [['LicenceAnswer', 'before'], ['Preview', 'region']]) {
    const source = read('src/components/products/evidence-gateway/' + component + '.astro');
    assert.ok(source.includes('data-switch data-initial="' + initial + '"'));
    assert.match(source, /data-controls hidden role="group" aria-label=\{t\('[^']+', '[^']+'\)\}/);
    assert.match(source, /aria-live="polite"/);
    assert.match(source, /<button type="button" data-choice=\S+ aria-controls=/);
    assert.match(source, /<div data-pane=/);
    assert.doesNotMatch(source, /<[^>]*data-pane=[^>]*\bhidden\b/);
  }
});

test('French labels distinguish the two recorded checks from an unsigned timeout', async () => {
  const fr = await import('../src/data/fr/evidence-gateway-guide.ts');
  assert.deepEqual(fr.answers.map(({ label }) => label), ['Avant examen', 'Après mise à jour']);
  assert.deepEqual(fr.answers, answers.map((answer, i) => ({ ...answer, label: fr.answers[i].label })));
  assert.deepEqual(fr.timeout, { ...timeout, label: 'Délai dépassé' });
  const page = read('src/pages/fr/products/evidence-gateway.astro');
  assert.match(page, /service de l’urbanisme/);
  assert.match(page, /<LicenceAnswer \/>[\s\S]+<Explorer \/>[\s\S]+<GuideExercise productKey="evidence-gateway" \/>[\s\S]+<Preview \/>[\s\S]+<Fit \/>/);
});
