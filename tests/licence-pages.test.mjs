import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { client, clerk, exampleFolders, exampleRows, firstStep, getExamples, licenceScreens, samples, signedAnswer } from '../src/data/licence-example.ts';
import { appBlocks, screens, screensNote } from '../src/data/screens.ts';
import { productGuides } from '../src/data/product-guides.ts';
import { quickstart } from '../src/data/quickstart.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const flat = path => read(path).replace(/\s+/g, ' ');
const pages = {
  start: 'src/components/learn/LicenceStart.astro',
  ai: 'src/components/learn/AssistantExercise.astro',
  examples: 'src/components/explore/Examples.astro',
  clients: 'src/components/explore/Clients.astro',
};
const steps = folder => [...read('examples/' + folder + '/journeys.yaml').matchAll(/- id: (\S+)\n\s+product: [\s\S]*?expect: \{status: (\d+)/g)]
  .map(([, id, status]) => [id, Number(status)]);

test('the archive command leaves no file behind', () => {
  assert.equal(getExamples, 'curl -fsSL \\\n  https://registrystack.org/examples/licence.tar.gz |\n  tar -xz');
});

test('Get started follows one project, and each command stands before its result', () => {
  assert.match(read('src/pages/get-started.astro'), /<LicenceStart\b/);
  const page = read(pages.start);
  assert.match(page, /Run a licence register\./);
  assert.match(page, /Then break its rule\./);
  let at = -1;
  for (const part of ['href={guides.verify}', 'text={quickstart.install}', 'text={quickstart.path}', 'getExamples', 'text={start}',
    'firstStep.passed', 'firstStep.steps', 'samples.refusedEdit', 'text={list}', 'firstStep.list',
    'firstStep.rule', 'text={again}', 'firstStep.failed', 'Put the two lines back', 'rstack install casework', "runs.casework.result", 'client.list',
    'id="customize"', 'text="rstack dev stop"']) {
    const next = page.indexOf(part, at + 1);
    assert.ok(next > at, part);
    at = next;
  }
  for (const id of ['install', 'model', 'start', 'customize', 'marketplace']) assert.ok(page.includes('id="' + id + '"'), id);
  // No start time, and no request that the reader would send by hand.
  assert.doesNotMatch(page, /\bseconds\b|\bminutes?\b|Bearer|dev token/i);
  assert.doesNotMatch(page, /contact director|phone extension/i);
  assert.match(flat(pages.start), /This start takes longer, because it also starts the review service\./);
  assert.match(flat(pages.start), /This journey has twelve steps\./);
  assert.doesNotMatch(read(pages.start), /\/#example|homepage/);
  assert.equal(read('examples/licence-register/journeys.yaml').match(/^      - id: /gm).length, 12);
});

test('the first project’s steps, rule and output come from its files', () => {
  assert.deepEqual(firstStep.steps.map(({ id, status }) => [id, status]), steps('first-step'));
  assert.deepEqual(firstStep.rule.text.split('\n').map(line => line.slice(1)),
    read('examples/first-step/registry.yaml').split('\n').filter(line => /mutationPolicy:|patch: proposal-required/.test(line)));
  assert.ok(firstStep.rule.text.split('\n').every(line => line.startsWith('-')));
  assert.equal(firstStep.passed, 'Journey first-licence passed');
  assert.equal(firstStep.failed, 'Journey first-licence failed\n  "edit-the-record-directly" expected HTTP 400, observed 200');
  assert.match(firstStep.list, /^Visible licences\n[\s\S]*SUR-0042[\s\S]*suspended/);
});

test('the assistant exercise applies to the first project and its results match the test', () => {
  assert.match(read('src/pages/ai/index.astro'), /<AssistantExercise\b/);
  const folder = mkdtempSync(join(tmpdir(), 'clerk-'));
  try {
    cpSync('examples/first-step', folder, { recursive: true });
    for (const change of ['add-a-clerk', 'let-the-clerk-edit']) {
      execFileSync('git', ['apply', resolve('examples/first-step/responses/' + change + '.diff')], {
        cwd: folder, env: { ...process.env, GIT_CEILING_DIRECTORIES: tmpdir() },
      });
    }
    assert.match(readFileSync(join(folder, 'registry.yaml'), 'utf8'), /clerk:[\s\S]*operations: \[get, list, patch\][\s\S]*writableFields: \[reference, holder, profession, status\]/);
  } finally {
    rmSync(folder, { recursive: true });
  }
  assert.deepEqual(clerk.change.map(({ name }) => name), ['registry.yaml', 'service.yaml', 'dev.yaml', 'journeys.yaml']);
  const added = clerk.change.at(-1).text;
  for (const { id, status } of clerk.steps) assert.match(added, new RegExp('- id: ' + id + '[\\s\\S]*?expect: \\{status: ' + status));
  assert.match(added, /code: profile\.not-authorized/);
  assert.match(clerk.prompt, /gets 403 with the code profile\.not-authorized\./);
  assert.match(read('examples/first-step/README.md'), /The officer gets 400, because the change needs a proposal\. A person who may not edit licences at all gets 403\./);
  assert.equal(clerk.passed, 'Journey first-licence passed');
  assert.equal(clerk.failed, 'Journey first-licence failed\n  "clerk-tries-to-edit" expected HTTP 403, observed 400');
  const page = flat(pages.ai);
  assert.match(page, /Let your assistant write the rule\./);
  assert.match(page, /The officer gets 400, because the change needs a proposal\. The clerk gets 403, because the clerk may not edit licences at all\./);
  // Two tries are too few to publish.
  assert.doesNotMatch(page, /assistants? (?:wrote|made|produced|added|passed|got)|we tried/i);
  for (const id of ['brief', 'model', 'uses', 'citizen-access']) assert.ok(page.includes('id="' + id + '"'), id);
  assert.ok(page.indexOf('id="brief"') < page.indexOf('id="model"'));
  assert.ok(page.includes('.claude/skills/registry-model/SKILL.md') && page.includes('.agents/skills/registry-model/SKILL.md'));
});

test('Examples tells one story in pictures before any command', () => {
  const page = read(pages.examples);
  const order = ['<Story', 'id="run"', '<Catalogue', 'id="midnight"', 'id="review"'].map(part => page.indexOf(part));
  assert.ok(order.every(at => at > 0), order.join());
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(page.indexOf('<Story') < page.indexOf('getExamples}'));
  const story = read('src/components/explore/Story.astro');
  assert.doesNotMatch(story, /CodeBlock|<pre|<code/);
  assert.deepEqual(licenceScreens.map(({ title }) => title),
    ['The surveyor asks.', 'An officer decides.', 'The register changes.', 'Another office checks.', 'The letter goes out.']);
  // The answer and the letter are the ones that the examples returned.
  assert.equal(signedAnswer, true);
  assert.match(story, /licence-letter\/responses\/letter-page-1\.png/);
});

test('Examples lists every folder, starting with the ordinary job', () => {
  assert.deepEqual(exampleRows.map(({ folder }) => folder),
    ['first-step', 'licence-register', 'licence-evidence', 'licence-letter', 'licence-notice', 'licence-client']);
  assert.equal(exampleRows[0].title, 'Keep a register.');
  for (const { folder, body, needs, href } of exampleRows) {
    assert.ok(body && needs, folder);
    assert.match(href, /^\/(?:products\/[a-z-]+|clients)\/$/);
    assert.equal(needs.includes('Docker'), folder !== 'licence-letter', folder);
  }
});

test('the site offers screens and says what they work with', () => {
  const section = flat('src/components/home/Screens.astro') + flat('src/components/ScreensNote.astro');
  assert.match(section, /copy them into your app, change them or build your own/i);
  // App Blocks need an app server that is not public yet. Say so beside the offer.
  assert.match(section, /screensNote\(appBlocks\.release, quickstart\.release\)/);
  assert.match(section, /You supply the app server/);
  assert.equal(screensNote('0.43', 'v0.60.0'), 'This early preview was made for Registry Stack 0.43 and hasn’t been updated for v0.60.0 yet.');
  assert.equal(screensNote('0.60', 'v0.60.0'), 'This is an early preview for Registry Stack 0.60.');
  assert.equal(screensNote('0.60', 'v0.61.2'), 'This early preview was made for Registry Stack 0.60 and hasn’t been updated for v0.61.2 yet.');
  for (const [name, screen] of Object.entries(screens)) {
    assert.ok(screen.alt.length > 40, name);
    for (const size of ['wide', 'narrow']) assert.ok(existsSync(new URL('../public/examples/screens/' + name + '-' + size + '.webp', import.meta.url)), name + ' ' + size);
  }
  for (const file of ['src/components/home/WhatIs.astro', 'src/components/home/Ownership.astro', 'src/pages/architecture/headless.astro', 'src/pages/faq.astro']) {
    assert.doesNotMatch(read(file), /You build the screens|You supply the screens|has no screens|The screens, system connections/, file);
  }
});

test('the client page shows both programs as they are in the archive', () => {
  for (const [key, file] of [['node', 'reinstate.mjs'], ['python', 'reinstate.py'], ['output', 'output.txt']]) {
    assert.equal(client[key], read('examples/licence-client/' + file).trimEnd());
  }
  assert.match(read(pages.clients), /locale === 'en'\s*\? \{ \.\.\.client,/);
  assert.match(client.output, /^SUR-0043 suspended\nSUR-0042 active\nproposal \S+ submitted$/);
  assert.match(client.node, /`reinstate-\$\{licence\.recordId\}-\$\{licence\.revisionId\}`/);
  assert.match(client.python, /f"reinstate-\{record\}-\{revision\}"/);
  const version = quickstart.release.slice(1);
  assert.equal(client.runNode, 'npm --prefix . install @registrystack/client-node@' + version + '\nnode reinstate.mjs');
  assert.equal(client.runPython, 'uv venv &&\n  uv pip install registry-stack-client==' + version + '\nuv run --no-project python reinstate.py');
  assert.doesNotMatch(read('src/data/licence-example.ts'), /client(?:-node@|==)\d/);
  assert.equal(client.start, getExamples + '\ncd licence/licence-register\nrstack dev start .');
  assert.match(read('examples/licence-client/connect.sh'), /^# In the folder of the running project: source \.\.\/licence-client\/connect\.sh\n/);
  assert.equal(client.connect, 'source ../licence-client/connect.sh\ncd ../licence-client');
  const page = flat(pages.clients);
  assert.match(page, /The licence stays suspended until a colleague approves\./);
  assert.match(page, /Your order may differ\./);
  assert.match(page, /href=\{exampleHref\('examples\/licence-client\/connect\.sh'\)\}>Read connect\.sh</);
});

test('the refused edit and the list on Get started come from one register', () => {
  const { path } = samples.refusedEdit.request;
  assert.match(samples.refusedEdit.request.source, /^examples\/first-step\/responses\//);
  assert.equal(path.split('/').at(-1), firstStep.list.split('\n')[1].trim());
});

test('after the review, the list shows the reinstated licence', () => {
  assert.match(client.list, /reference   SUR-0042\n    status      active/);
  assert.match(client.list, /reference   SUR-0043\n    status      suspended/);
});

test('a version typed in an example README is the release on the site', () => {
  let typed = 0;
  for (const folder of exampleFolders) {
    for (const [version] of read('examples/' + folder + '/README.md').matchAll(/(?<![\d.])\d+\.\d+\.\d+\b/g)) {
      assert.equal('v' + version, quickstart.release, folder);
      typed++;
    }
  }
  assert.ok(typed >= 3);
});

test('the eight pages beyond Get started and the homepage link the Beta to its known limitations', () => {
  const layout = read('src/layouts/Product.astro');
  assert.match(layout, /href=\{guides\.limitations\}[^>]*aria-label="Beta, known limitations"[^>]*>Beta</);
  for (const product of ['base-registry', 'casework', 'evidence-gateway', 'render', 'messaging']) {
    assert.match(read('src/pages/products/' + product + '.astro'), /layouts\/Product\.astro/, product);
  }
  const note = flat('src/components/learn/ReleaseNote.astro');
  assert.match(note, /\{quickstart\.release\} Beta\. Read the <ExploreLink href=\{guides\.limitations\}>known limitations<\/ExploreLink>\./);
  assert.match(read('src/components/learn/Needs.astro'), /<ReleaseNote \/>/);
  for (const page of Object.values(pages)) assert.match(read(page), /<(?:ReleaseNote|Needs)\b/, page);
});

test('Base Registry Engine explains approval with the licence', () => {
  const { integration } = productGuides('en')['base-registry'];
  assert.match(integration, /Your application supplies the screens.*your sign-in service.*Add Registry Casework when a colleague must approve\./);
  assert.match(productGuides('en')['base-registry'].plain.rule.body, /each edit needs a proposal first/);
  assert.doesNotMatch(integration, /clinic|district|facility/);
});
