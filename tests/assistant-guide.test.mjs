import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { districtSkillHref, modelStart, skillHref, starterModels } from '../src/data/home.ts';
import { guides, quickstart } from '../src/data/quickstart.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const index = read('src/data/llms.txt');
const entry = path => {
  const line = index.split('\n').find(line => line.includes(path + ')'));
  assert.ok(line, 'Missing assistant guide link to ' + path);
  return line;
};
const model = read('src/components/learn/ModelStart.astro');
const skill = read('public' + skillHref);

test('the assistant index lists the entire released catalogue and explains upgrade limits', async () => {
  const { platformParts } = await import('../src/data/platform.ts');
  for (const part of platformParts) assert.ok(index.includes('[' + part.name + '](https://registrystack.org' + part.href + ')'), part.name);
  assert.match(index, /new installations only/);
  assert.match(entry('/examples/verifiable-credentials/'), /status list.*revok|revok.*status list/i);
  assert.doesNotMatch(index, /Registry (?:Scheduling|Render|Messaging)\b|does not publish a credential status list/);
});

test('the software release and local requirements are distinct from paid services', () => {
  assert.ok(index.includes('Registry Stack ' + quickstart.release + ' Beta'));
  for (const path of ['/get-started/#install', '/examples/#midnight', '/examples/verifiable-credentials/']) {
    assert.ok(entry(path).includes(quickstart.release), path);
  }
  assert.match(entry('/get-started/#install'), /BReg.*Docker/);
  assert.match(entry('/get-started/#launcher'), /v0\.63\.0.*without Docker.*rstack doctor/);
  assert.match(entry('/get-started/#install'), /new installation.*new databases/i);
  assert.match(entry('/examples/#midnight'), /without Docker/);
  assert.match(index, /GovTech Studio by Aubex.*synthetic data.*separate quote/i);
});

test('request each model from the Marketplace and follow its matching release', () => {
  const version = model.match(/releases\/tag\/(v[\d.]+)/)?.[1];
  assert.ok(version);
  const packs = entry('/get-started/#marketplace');
  for (const { href } of starterModels('en')) assert.ok(index.includes(href), href);
  for (const text of [packs, skill]) {
    assert.ok(text.includes(version));
    assert.match(text, /README\.md/);
  }
  assert.match(packs, /free on request/i);
  assert.doesNotMatch(entry('/contact/'), /access to a (model|starting configuration)/i);
});

test('the model skill is a proposal, and both published skills name the release', () => {
  assert.match(entry(skillHref), /propos.*test.*review/i);
  for (const path of [skillHref, districtSkillHref]) {
    assert.ok(read('public' + path).includes(quickstart.release));
  }
});

test('separate validation, startup and schema tests in both the index and the local guide', () => {
  for (const cmd of [modelStart.check, modelStart.checkPlan, modelStart.run]) assert.ok(index.includes(cmd), cmd);
  assert.match(index, /dev-journeys\.yaml.*startup|startup.*dev-journeys\.yaml/i);
  for (const text of [model, index]) {
    assert.match(text, /tests\/journeys\.yaml/);
    assert.match(text, /empty PostgreSQL/);
  }
  assert.ok(guides.schemaTest.endsWith('/configure/breg-journeys/#run-a-schema-test'));
  assert.ok(model.includes('href={guides.schemaTest}'));
  entry(guides.schemaTest);
});

test('technical answers link to the matching HTML and Markdown guides', () => {
  for (const slug of ['tutorials/first-breg', 'tutorials/first-evidence-assertion',
    'tutorials/connect-an-institution-source', 'configure/breg-journeys', 'configure/run-a-project-with-rstack-dev']) {
    const url = 'https://docs.registrystack.org/' + slug;
    assert.ok(index.includes('](' + url + '/'), slug);
    entry(url + '.md');
  }
});

test('the signed age answer distinguishes no match from a negative result', () => {
  for (const text of [entry('/tutorials/first-evidence-assertion/'), read('src/components/explore/Examples.astro')]) {
    assert.match(text, /no match.*unavailable/i);
    assert.match(text, /signature.*(issuer|signed)/i);
  }
});
