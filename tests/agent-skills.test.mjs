import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = name => readFileSync(new URL('../src/components/' + name + '.astro', import.meta.url), 'utf8');
const ai = read('learn/AssistantExercise');
const skillsGuide = read('learn/AgentSkills');
const examples = read('explore/Examples');
const section = (source, id) => source.split('id="' + id + '"')[1]?.split('</section>')[0] ?? '';

test('only the enabled English guides offer the launcher and the new skills', () => {
  assert.match(examples, /const active = locale === 'en' && launcher/);
  assert.match(ai, /\{locale === 'en' && launcher && <AgentSkills active=\{launcher\} \/>\}/);
  assert.match(read('learn/LicenceStart'), /\{locale === 'en' && launcher && <LocalTrials active=\{launcher\} \/>\}/);
  assert.ok(!read('learn/BuildWithAi').includes('id="skills"'), 'French has no launcher');
});

test('all installation choices and prompts use the same data as the homepage', () => {
  const skills = section(skillsGuide, 'skills');
  for (const tool of ['claude', 'codex', 'skills']) assert.ok(skills.includes('text={active.' + tool + '}'), tool);
  assert.ok(skills.includes('active.tools.map'));
  assert.ok(skills.includes('{id}') && skills.includes('{prompt}'));
  assert.ok(skills.includes('active.preview') && skills.includes('GitHub read access'));
  assert.ok(/new session/i.test(skills));
  assert.ok(skills.includes('Launcher') && skills.includes('absolute') && skills.includes('Stop'));
  assert.ok(skills.includes('30 minutes'));
});

test('installing six skills leaves the clerk exercise and the model skill separate', () => {
  assert.match(section(skillsGuide, 'skills'), /href="#brief"[^.]*works without these skills/);
  const model = section(ai, 'model');
  assert.ok(model.includes('rstack breg init my-register') && model.includes('registry-model'));
  assert.ok(model.includes('href={skillHref}'));
  const clock = section(examples, 'clock-test');
  assert.ok(clock.includes('native') && clock.includes('PATH'));
  assert.ok(clock.includes('text={clockStart}') && clock.includes('text={clockTest}'));
  assert.ok(!clock.includes('active.evidence'));
});
