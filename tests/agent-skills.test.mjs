import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = name => readFileSync(new URL('../src/components/' + name + '.astro', import.meta.url), 'utf8');
const ai = read('learn/BuildWithAi');
const examples = read('explore/Examples');
const section = (source, id) => source.split('id="' + id + '"')[1]?.split('</section>')[0] ?? '';

test('only the enabled English guides offer the launcher and the new skills', () => {
  for (const page of [ai, examples]) {
    assert.match(page, /const active = locale === 'en' && launcher/);
  }
  assert.ok(ai.includes('href="#skills"'));
  assert.ok(ai.match(/\{active && \(\s*<section id="skills"/));
  assert.ok(examples.match(/\{active && \([^{]*href="\/get-started\/#try-breg"[^{]*href="\/get-started\/#try-evidence"/));
});

test('all installation choices and prompts use the same data as the homepage', () => {
  const skills = section(ai, 'skills');
  for (const tool of ['claude', 'codex', 'skills']) assert.ok(skills.includes('text={active.' + tool + '}'), tool);
  assert.ok(skills.includes('active.tools.map'));
  assert.ok(skills.includes('{id}') && skills.includes('{prompt}'));
  assert.ok(skills.includes('active.preview') && skills.includes('GitHub read access'));
  assert.ok(/new session/i.test(skills));
  assert.ok(skills.includes('Launcher') && skills.includes('absolute') && skills.includes('Stop'));
  assert.ok(skills.includes('30 minutes'));
});

test('installing six skills leaves the model proposal and extension exercise separate', () => {
  const model = section(ai, 'model');
  assert.ok(model.includes('active ?') && model.includes('homepage command'));
  assert.ok(model.includes('registry-model') && model.includes('six skills'));
  assert.ok(ai.includes('href={skillHref}') && ai.includes('href={districtSkillHref}'));
  assert.ok(section(ai, 'directory').includes('PATH'));
  const clock = section(examples, 'clock-test');
  assert.ok(clock.includes('native') && clock.includes('PATH'));
  assert.ok(clock.includes('text={clockStart}') && clock.includes('text={clockTest}'));
  assert.ok(!clock.includes('active.evidence'));
});

test('the English guide opens with the licensing prompt and checks it against the released example', () => {
  const lead = ai.split('</header>')[0];
  assert.match(lead, /locale === 'en' \? \(\s*<div id="approval"/);
  assert.match(lead, /<CodeBlock brief [^>]*text=\{approval\.prompt\}/);
  assert.ok(lead.includes('href={licensing.source}'));
  assert.match(lead, /Design and test a register/);
  assert.match(lead, /href="#model">Plan a register model/);
  assert.ok(lead.includes('href="#review-tests"'));
  assert.ok(lead.includes('The running service needs no AI model.'));
  const review = section(ai, 'review-tests');
  assert.ok(review && ai.indexOf('id="review-tests"') < ai.indexOf('id="skills"'));
  for (const marker of ['href={approval.href}', 'href={journey.href}', 'excludeInitiator', 'read-approval',
    'applicant', 'reviewer', 'Existing test', 'Proposed test']) {
    assert.ok(review.includes(marker), marker);
  }
  assert.ok(section(ai, 'model').includes('modelBrief(locale)'));
  assert.ok(section(ai, 'worked-example').includes('Optional'));
});
