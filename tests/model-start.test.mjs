import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { modelStart } from '../src/data/home.ts';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const guide = read('components/learn/GetStarted.astro');

const source = read('components/learn/ModelStart.astro');
const section = id => {
  const match = source.match(new RegExp('<section[^>]*id="' + id + '"[\\s\\S]*?</section>'));
  assert.ok(match, 'missing section #' + id);
  return match[0];
};

test('both guide pages keep the editable model and the optional directory', () => {
  for (const [path, term] of [['', /model/i], ['fr/', /modèle/i]]) {
    const page = read('pages/' + path + 'get-started.astro');
    assert.match(page, term);
    assert.match(page, /<GetStarted\b/);
  }
  const intro = guide.match(/<header\b[\s\S]*?<\/header>/)[0];
  for (const id of ['model', 'marketplace']) assert.ok(intro.includes('href="#' + id + '"'));
  assert.match(intro, /contact directory/i);
  assert.match(intro, /annuaire/i);
  assert.match(intro, /jurisdiction/);
  assert.doesNotMatch(intro, /school|école/i);
  assert.ok(guide.includes('<ModelStart'));
  assert.ok(guide.lastIndexOf('<ModelStart') < guide.indexOf('id="start"'));
  for (const id of ['install', 'version', 'start', 'compare']) assert.ok(guide.includes('id="' + id + '"'));
  assert.match(guide, /<StopRun\b/);
});

test('English offers a local register and a signed age check before the optional SDK example', () => {
  const page = read('pages/get-started.astro');
  assert.match(page, /build a register.*check a fact/i);
  assert.match(page, /signed age check/i);
  const intro = guide.split('</header>')[0];
  assert.match(intro, /href="#model">Build a register/);
  assert.match(intro, /active \? '#try-evidence' : docs \+ 'tutorials\/first-evidence-assertion\/'\}>Check a fact/);
  assert.match(intro, /active && .*href="#trials"/);
  assert.match(intro, /without Docker/);
  assert.match(intro, /existing register/i);
  assert.match(intro, /tutorials\/connect-an-institution-source\//);
  assert.ok(guide.lastIndexOf('<ModelStart') < guide.indexOf('<LocalTrials'));
});

test('the contact register comes first with setup and access guidance before each launcher command', () => {
  const trials = read('components/learn/LocalTrials.astro');
  const [setup, register, evidence] = trials.split(/id="try-(?:breg|evidence)"/);
  assert.match(setup, /id="trials"/);
  assert.match(register, /Contact register[\s\S]*text=\{active\.breg\}/i);
  assert.match(evidence, /Signed age check[\s\S]*text=\{active\.evidence\}/i);
  for (const trial of [register, evidence]) {
    const before = trial.split('<CodeBlock')[0];
    assert.match(before, /href="#trials"/);
    assert.match(before, /Node\.js 22\.20\+/);
    assert.match(before, /active\.preview[\s\S]*private GitHub/);
  }
  assert.match(register.split('<CodeBlock')[0], /Docker.*local Unix socket/);
  assert.match(register, /same role[\s\S]*\?[\s\S]*text=\{active\.breg\}/);
  assert.match(evidence.split('<CodeBlock')[0], /without Docker/);
  assert.match(evidence, /active\.preview[\s\S]*tutorials\/first-evidence-assertion\/[\s\S]*native CLI/);
});

test('the launcher distinguishes an unavailable answer and asks about the second district before the result', () => {
  const trials = read('components/learn/LocalTrials.astro');
  assert.match(trials, /active\.preview[\s\S]*tutorials\/first-evidence-assertion\/[\s\S]*native CLI/);
  assert.match(trials, /Evidence unavailable.*code 1/);
  assert.match(trials, /unknown|cannot tell|do not treat/i);
  assert.match(trials, /Node\.js 22\.20\+/);
  assert.match(trials, /same role[\s\S]*\?[\s\S]*Other district[\s\S]*empty list/i);
});

test('the separate SDK exercise asks for a prediction and gives the client requirements', () => {
  const compare = guide.split('id="compare"')[1].split('</section>')[0];
  assert.match(compare, /same role[\s\S]*\?[\s\S]*text=\{otherSearch\}/i);
  assert.match(compare, /Python 3\.11\+ or Node\.js 24\.11\+/);
});

test('Marketplace starters point to their own release and checks before the local example', () => {
  const marketplace = section('marketplace');
  assert.match(marketplace, /releases\/tag\/v0\.59\.0/);
  assert.ok(marketplace.indexOf('free on request') < marketplace.indexOf('marketplacePackHref('));
  assert.ok(marketplace.indexOf('v0.59.0') < marketplace.indexOf('marketplacePackHref('));
  assert.match(marketplace, /README\.md/);
  assert.match(marketplace, /registry\.yaml/);
  assert.match(marketplace, /quickstart\.release/);
  assert.match(section('run'), /Marketplace.*README\.md/is);
});

test('the first run distinguishes the unchanged directory from the optional extension test', () => {
  assert.match(section('customize'), /optional (?:edit|change)|skip this (?:edit|change)/i);
  assert.match(section('run'), /unchanged directory|original directory/i);
  assert.match(section('run'), /if you (?:added|applied)/i);
});

test('either starting point leads to the same editable project guidance', () => {
  const create = section('model');
  assert.match(create, /href="#install"/);
  assert.match(create, /contact directory/i);
  assert.match(create, /annuaire/i);
  assert.match(create, /text=\{modelStart.init\}/);
  assert.match(create, /text=\{modelStart.schema\}/);
  assert.match(create, /derive-a-registry-from-publicschema/);
  const marketplace = section('marketplace');
  assert.match(marketplace, /<ExploreLink[^>]*MARKETPLACE_ORIGIN/);
  assert.match(marketplace, /marketplacePackHref\(/);
  assert.match(marketplace, /on request|request access/i);
  assert.match(marketplace, /sur demande|demandez l’accès/i);
  for (const route of [create, marketplace]) assert.match(route, /href="#customize"/);
  const customise = section('customize');
  for (const term of ['registry.yaml', 'recordTypes', 'reference', 'readableFields', 'writableFields', 'rowBoundaries']) {
    assert.ok(customise.includes(term), 'missing model detail ' + term);
  }
  assert.ok(customise.includes('/ai/#model'));
});

test('check offline before running the local tests and stopping the project', () => {
  const commands = [...source.matchAll(/text=\{modelStart\.(\w+)\}/g)].map(([, key]) => key);
  assert.deepEqual(commands, ['init', 'schema', 'check', 'checkPlan', 'run', 'stop']);
  assert.ok(source.indexOf('id="customize"') < source.indexOf('modelStart.check'));
  assert.match(source, /dev-journeys.yaml/);
  assert.doesNotMatch(source, /--clean|--recover|dev try/);
});

test('the first edit matches the generated directory and separates other designs', () => {
  const edit = section('customize');
  const [directory, otherModels] = edit.split('<PatchPreview');
  assert.ok(otherModels && !/school|école/i.test(directory), 'show the contact edit before the school example');
  assert.match(directory, /contact directory/i);
  assert.match(directory, /annuaire/i);
  for (const term of ['extension', '042', 'foreign-editor', '404']) assert.ok(directory.includes(term));
  assert.match(otherModels, /school/i);
  assert.match(otherModels, /école/i);
  assert.match(section('marketplace'), /0\.59\.0/);
});

test('the PublicSchema household example uses its own startup check and single account', () => {
  assert.match(section('model'), /Household \(publicschema-identity\)/);
  assert.match(section('check'), /tests\/journeys\.yaml/);
  const localRun = section('run');
  for (const term of ['dev-journeys.yaml', 'dev.yaml', 'operator', 'GET', '200']) assert.ok(localRun.includes(term), term);
  assert.match(localRun, /one test account/i);
  assert.match(localRun, /un seul compte/i);
  assert.doesNotMatch(localRun, /Try reading the same record with two test accounts|Demandez la même fiche avec deux comptes/);
  assert.match(localRun, /href="#start"/);
});

test('the English guide checks the startup plan and names the result the plain CLI prints', () => {
  const localRun = section('run');
  assert.match(localRun, /modelStart\.checkPlan/);
  assert.ok(localRun.indexOf('modelStart.checkPlan') < localRun.indexOf('modelStart.run'));
  assert.equal(modelStart.checkPlan, 'rstack dev check my-register');
  assert.match(localRun, /Journey directory-contact passed/);
  assert.doesNotMatch(localRun, /check each test result/i);
});

test('the editor checks use the same record before the first start and finish in my-register', () => {
  const run = section('run');
  const expectation = run.slice(0, run.indexOf('text={modelStart.run}'));
  assert.match(expectation, /<h3>[^<]*with the (optional )?phone extension patch<\/h3>/i);
  for (const value of ['editor', 'foreign-editor', '042', '404']) assert.ok(expectation.includes(value), value);
  assert.ok(run.indexOf('Journey directory-contact passed') < run.indexOf('text={modelStart.stop}'));
  assert.doesNotMatch(guide, /Give the contact a phone extension/);
});

test('the optional SDK project hands off a running directory before the stop step', () => {
  const sdk = guide.slice(guide.indexOf('id="start"'));
  assert.ok(sdk.includes('guides.changeEmail'));
  assert.ok(sdk.indexOf('guides.changeEmail') < sdk.indexOf('<StopRun'));
  assert.match(sdk, /keep (?:the |this )?(?:register|directory|project) running/i);
});

test('both kinds of project can resume after checking the installed version', () => {
  const version = guide.split('id="version"')[1]?.split('</CodeBlock>')[0] ?? '';
  for (const id of ['model', 'start']) assert.ok(version.includes('href="#' + id + '"'), id);
});
