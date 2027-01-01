import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';

const folder = new URL('../public/skills/registry-model/', import.meta.url);
const skill = new URL('SKILL.md', folder);

test('the model skill ships as one portable file with matching discovery metadata', async () => {
  assert.deepEqual(await readdir(folder), ['SKILL.md']);
  const [start, name, description, end] = (await readFile(skill, 'utf8')).split(/\r?\n/);
  assert.deepEqual([start, name, end], ['---', 'name: registry-model', '---']);
  assert.match(description, /^description: .+BReg.+$/);
});

test('only the new-project scaffold is shown as a CLI command', async () => {
  const source = await readFile(skill, 'utf8');
  const commands = [...source.matchAll(/`(rstack [^`]+)`/g)].map(match => match[1]);
  assert.deepEqual(commands, ['rstack breg init my-register']);
  assert.doesNotMatch(source, /https?:\/\/|^```(?:sh|bash|shell)/m);
});

test('the proposal separates startup checks from project journeys and accounts for missing callers', async () => {
  const source = await readFile(skill, 'utf8');
  const paragraphs = source.split(/\n\n/);
  const startup = paragraphs.find(text => text.includes('`dev-journeys.yaml`'));
  assert.ok(startup);
  assert.match(startup, /startup/i);
  assert.match(startup, /allowed/i);
  assert.match(startup, /denied/i);
  assert.ok(paragraphs.some(text => text !== startup && text.includes('`tests/journeys.yaml`')));
  assert.match(source, /`dev.yaml`/);
  assert.match(source, /PublicSchema[^.]*`operator`/);
  assert.match(source, /unrun/);
});
