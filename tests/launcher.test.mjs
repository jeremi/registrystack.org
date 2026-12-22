import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { setup } from '../src/data/home.ts';
import { assistantGuide, launcherFor } from '../src/data/launcher.ts';

const base = () => readFileSync(new URL('../src/data/llms.txt', import.meta.url), 'utf8');

test('only explicit setup modes enable the GitHub commands', () => {
  for (const mode of [undefined, '', 'false', 'true', 'npm', 'prod']) {
    assert.equal(launcherFor(mode), null);
    assert.deepEqual(setup('en', launcherFor(mode)), setup('en'));
    assert.doesNotMatch(JSON.stringify(setup('en')), /registrystack\/(cli|skills)\b/);
  }
  assert.equal(launcherFor('preview').preview, true);
  assert.equal(launcherFor('github').preview, false);
});

test('the English try panel leads with a writable register and keeps the native installer', () => {
  for (const mode of ['preview', 'github']) {
    const launch = launcherFor(mode);
    const items = setup('en', launch);
    assert.deepEqual(items.map(x => x.id), ['npx', 'cli', 'claude', 'codex', 'ai']);
    assert.deepEqual(items.map(x => x.label), ['npx', 'CLI', 'Claude Code', 'Codex', 'Skills']);
    assert.equal(items[0].code, 'npx github:registrystack/cli try breg');
    assert.equal(items[1].code, setup('en')[0].code);
    assert.equal(launch.evidence, 'npx github:registrystack/cli try evidence');
    assert.equal(items[2].code, 'claude plugin marketplace add registrystack/skills &&\n  claude plugin install registrystack-skills@registrystack');
    assert.equal(items[3].code, 'codex plugin marketplace add registrystack/skills &&\n  codex plugin add registrystack-skills@registrystack');
    assert.equal(items[4].code, 'npx skills@1.11.0 add registrystack/skills');
    assert.deepEqual(setup('fr', launch), setup('fr'));
  }
});

test('the agent bundle covers six distinct tasks', () => {
  const { tools } = launcherFor('github');
  assert.deepEqual(tools.map(tool => tool.id), [
    'registrystack-try-contact-register', 'registrystack-try-signed-age-check', 'registrystack-install-tools',
    'registrystack-create-register', 'registrystack-answer-from-existing-source', 'registrystack-integrate-client-app',
  ]);
  assert.match(tools[0].prompt, /contact (?:register|list)/i);
  assert.match(tools[1].prompt, /age check/i);
  assert.equal(new Set(tools.map(tool => tool.prompt)).size, 6);
});

test('the assistant guide advertises only active commands and keeps the two design skills', () => {
  assert.equal(assistantGuide(base(), null), base());
  assert.doesNotMatch(base(), /registrystack\/(cli|skills)\b|#trials|#try-breg|#skills\)/);
  for (const mode of ['preview', 'github']) {
    const launch = launcherFor(mode);
    const result = assistantGuide(base(), launch);
    assert.ok(result.indexOf(launch.breg) < result.indexOf(launch.evidence));
    for (const term of [launch.evidence, launch.breg, launch.skills, '/get-started/#try-evidence',
      '/get-started/#try-breg', '/ai/#skills', '/skills/registry-model/', '/skills/registry-district/']) {
      assert.ok(result.includes(term), term);
    }
    assert.equal(result.includes('private GitHub'), launch.preview);
    assert.match(result, /does not add .rstack. to .*PATH/);
  }
});
