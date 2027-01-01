import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clerk, firstStep } from '../src/data/licence-example.ts';

const read = file => readFileSync(new URL('../src/' + file + '.astro', import.meta.url), 'utf8');
const learn = name => read('components/learn/' + name);
const start = learn('LicenceStart');
const ai = learn('AssistantExercise');
const clients = read('components/explore/Clients');

test('both routes teach the licence first and retain the French directory bookmarks', () => {
  for (const [route, shared, extra, ids] of [
    ['get-started', 'LicenceStart', 'GetStarted', ['start', 'compare']],
    ['ai/index', 'AssistantExercise', 'BuildWithAi', ['directory', 'worked-example', 'brief', 'patch', 'test']],
  ]) {
    const page = read('pages/fr/' + route);
    assert.ok(read('pages/' + route).includes('<' + shared));
    const first = page.indexOf('<' + shared);
    assert.ok(first > 0 && first < page.indexOf('<' + extra), route);
    assert.doesNotMatch(learn(extra), /<h1\b/);
    for (const id of ids) assert.ok(learn(extra).includes('id="' + id + '"'), id);
  }
  assert.ok(start.includes("'licence-start'") && start.includes("'licence'"));
  assert.ok(ai.includes("'licence-brief'") && ai.includes('/get-started/#licence'));
  assert.ok(learn('Needs').includes('Prérequis'));
  assert.ok(learn('ReleaseNote').includes('limites connues'));
});

test('the translated steps preserve the IDs and HTTP statuses from the two projects', async () => {
  const { frenchSteps, clerkPrompt } = await import('../src/data/fr/licence-example.ts');
  for (const steps of [firstStep.steps, clerk.steps]) {
    const fr = frenchSteps(steps);
    assert.deepEqual(fr.map(({ id, status }) => [id, status]), steps.map(({ id, status }) => [id, status]));
    for (const [i, step] of fr.entries()) assert.ok(step.text && step.text !== steps[i].text, step.id);
  }
  for (const term of ['clerk', 'lecture seule', 'registry.yaml', 'dev.yaml', 'service.yaml', 'journeys.yaml', '200', '403', 'profile.not-authorized']) {
    assert.ok(clerkPrompt.includes(term), term);
  }
  assert.ok(start.includes('frenchSteps(firstStep.steps)'));
  assert.ok(ai.includes('frenchSteps(clerk.steps)') && ai.includes('clerkPrompt'));
});

test('the guides distinguish a required proposal from missing permission and explain the reset', () => {
  assert.ok(start.includes('409 mutation.proposal-required'));
  assert.ok(ai.includes('profile.not-authorized') && ai.includes('mutation.proposal-required'));
  for (const source of [start, ai]) {
    assert.ok(source.includes('journaux d’audit') && source.includes('audit logs'));
    assert.ok(source.includes('rstack dev stop') && source.includes('rstack dev start . --clean'));
  }
  assert.ok(start.includes('registry/registry.yaml') && start.includes('captureRelease'));
  assert.ok(start.includes('/clients/#run'));
});

test('both SDK pages use the same archive, distinguish the two licences and date the recorded output', () => {
  for (const key of ['node', 'python', 'output', 'start', 'connect', 'runNode', 'runPython']) {
    assert.ok(clients.includes('client.' + key), key);
  }
  for (const term of ['SUR-0042', 'SUR-0043', 'captureRelease', 'jeton', 'idempotence', 'contactPrograms', 'contactOutput']) {
    assert.ok(clients.includes(term), term);
  }
  assert.ok(clients.includes('id="directory"') && clients.includes('id="run"'));
  assert.ok(clients.includes('href="/get-started/#start"'));
});

test('direct AI arrivals can install the tools and recover from a failed journey', () => {
  const header = ai.split('</header>')[0];
  assert.ok(header.includes('/get-started/#install') && header.includes('Docker'));
  for (const source of [start, ai]) {
    assert.ok(source.includes('stays running') && source.includes('reste actif'));
  }
});

test('the French directory offers the project check before startup and reports the expected journey', () => {
  const model = learn('ModelStart');
  const run = model.split('id="run"')[1].split('</section>')[0];
  assert.match(run, /Vérifiez.*[\s\S]*?modelStart\.checkPlan[\s\S]*?modelStart\.run/);
  assert.match(run, /Pour l’annuaire.*Journey directory-contact passed/);
  assert.ok(clients.includes('Python · python read.py'));
});
