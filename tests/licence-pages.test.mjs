import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { client, clerk, exampleFolders, exampleRows, firstStep, getExamples, licenceScreens, runs, samples, signedAnswer } from '../src/data/licence-example.ts';
import { screens, screensNote } from '../src/data/screens.ts';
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
    "id={t('customize', 'licence-customize')}", 'text="rstack dev stop"']) {
    const next = page.indexOf(part, at + 1);
    assert.ok(next > at, part);
    at = next;
  }
  for (const [en, fr] of [['model', 'licence'], ['start', 'licence-start'], ['customize', 'licence-customize']]) {
    assert.ok(page.includes(`id={t('${en}', '${fr}')}`), en);
  }
  for (const id of ['install', 'marketplace']) assert.ok(page.includes('id="' + id + '"'), id);
  // No start time, and no request that the reader would send by hand.
  assert.doesNotMatch(page, /\bseconds\b|\bminutes?\b|Bearer|dev token/i);
  assert.doesNotMatch(page, /contact director|phone extension/i);
  assert.match(flat(pages.start), /This start takes longer, because it also starts the review service\./);
  assert.match(flat(pages.start), /This journey has twelve steps\./);
  assert.doesNotMatch(read(pages.start), /\/#example|homepage/);
  assert.equal(read('examples/licence-register/journeys.yaml').match(/^      - id: /gm).length, 12);
});

test('a direct change requires a proposal on all three 0.63 projects', () => {
  for (const folder of ['first-step', 'licence-register', 'licence-evidence']) {
    const journey = read('examples/' + folder + '/journeys.yaml');
    assert.match(journey, /- id: edit-the-record-directly\n(?:(?!- id:)[\s\S])*?expect: \{status: 409, code: mutation\.proposal-required\}/, folder);
  }
  assert.equal(samples.refusedEdit.responses[0].status, 409);
  assert.equal(samples.refusedEdit.responses[0].body.code, 'mutation.proposal-required');
});

test('the first project’s steps, rule and output come from its files', () => {
  assert.deepEqual(firstStep.steps.map(({ id, status }) => [id, status]), steps('first-step'));
  assert.deepEqual(firstStep.rule.text.split('\n').map(line => line.slice(1)),
    read('examples/first-step/registry.yaml').split('\n').filter(line => /mutationPolicy:|patch: proposal-required/.test(line)));
  assert.ok(firstStep.rule.text.split('\n').every(line => line.startsWith('-')));
  assert.equal(firstStep.passed, 'Journey first-licence passed');
  assert.equal(firstStep.failed, 'Journey first-licence failed\n  "edit-the-record-directly" expected HTTP 409, observed 200');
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
  assert.match(read('examples/first-step/README.md'), /The officer gets 409, because the change needs a proposal\. A person who may not edit licences at all gets 403\./);
  assert.equal(clerk.passed, 'Journey first-licence passed');
  assert.equal(clerk.failed, 'Journey first-licence failed\n  "clerk-tries-to-edit" expected HTTP 403, observed 409');
  const page = flat(pages.ai);
  assert.doesNotMatch(page, /The skill is already there/);
  assert.match(page, /rstack breg init my-register/);
  assert.match(page, /Let your assistant write the rule\./);
  assert.match(page, /The officer gets 409, because the change needs a proposal\. The clerk gets 403, because the clerk may not edit licences at all\./);
  // Two tries are too few to publish.
  assert.doesNotMatch(page, /assistants? (?:wrote|made|produced|added|passed|got)|we tried/i);
  for (const id of ['model', 'uses', 'citizen-access']) assert.ok(page.includes('id="' + id + '"'), id);
  const brief = page.indexOf("id={t('brief', 'licence-brief')}");
  assert.ok(brief > 0 && brief < page.indexOf('id="model"'));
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
  const section = flat('src/components/home/Applications.astro') + flat('src/components/ScreensNote.astro');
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

test('the client helper passes both installation paths to all three calls and keeps failures local', () => {
  const script = `
rstack() {
  if [[ $mode == separate ]]; then
    [[ "$1" == --install-root && "$2" == "/new release" && "$3" == --bin-dir && "$4" == "/new bin" ]] || return 9
    shift 4
  fi
  case "$*" in
    "dev status . --format json")
      if [[ $mode == ambiguous ]]; then
        printf '%s\\n' '{"runs":[{"run_id":"this","status":"ready"},{"run_id":"other","status":"ready"}]}'
      else
        printf '%s\\n' '{"runs":[{"run_id":"this","status":"ready"}]}'
      fi ;;
    "dev status this --format json")
      printf '%s\\n' '{"products":{"breg":"http://127.0.0.1:1234"}}' ;;
    "dev token this --as officer --format json")
      [[ $mode != missing ]] || return 1
      printf '%s\\n' '{"credentials":[{"product":"breg","header_file":"example headers"}]}' ;;
    *) return 9 ;;
  esac
}
mode=default
source ../licence-client/connect.sh || exit 1
[[ $REGISTRY_URL == http://127.0.0.1:1234 && $OFFICER_FILE == "example headers" ]] || exit 2
mode=separate
source ../licence-client/connect.sh --install-root "/new release" --bin-dir "/new bin" || exit 3
[[ $REGISTRY_URL == http://127.0.0.1:1234 && $OFFICER_FILE == "example headers" ]] || exit 4
for mode in ambiguous missing; do
  if source ../licence-client/connect.sh 2>/dev/null; then exit 5; fi
  [[ -z \${REGISTRY_URL-} && -z \${OFFICER_FILE-} ]] || exit 6
done
if source ../licence-client/connect.sh --install-root "/new release" 2>/dev/null; then exit 7; fi
`;
  assert.equal(execFileSync('bash', ['--noprofile', '--norc', '-c', script], {
    cwd: resolve('examples/licence-register'), encoding: 'utf8',
  }), '');
});

test('the site and the download show how to connect to a separate installation', () => {
  const command = 'source ../licence-client/connect.sh --install-root "$install_root" --bin-dir "$bin_dir"';
  const joinLines = text => text.replaceAll('\\\n  ', '');
  for (const code of [client.startSeparate, client.connectSeparate]) {
    assert.ok(code.split('\n').filter(line => line.includes('--')).every(line => line.length <= 34));
  }
  assert.equal(joinLines(client.connectSeparate), command + ' &&\n  cd ../licence-client');
  const launcher = 'rstack --install-root "$install_root" --bin-dir "$bin_dir"';
  const start = joinLines(client.startSeparate);
  assert.ok(start.startsWith(launcher + ' install breg casework &&\n'));
  assert.ok(start.endsWith(launcher + ' dev start .'));
  assert.equal(client.stopSeparate, launcher + ' dev stop');
  assert.ok(read('examples/licence-client/README.md').includes(client.stopSeparate));
  const page = read(pages.clients);
  assert.ok(page.indexOf('class="standard-install"') < page.indexOf('rstack install breg casework'));
  assert.ok(page.includes('{client.stopSeparate}'));
  assert.ok(read(pages.clients).includes('text={client.startSeparate}'));
  assert.ok(read('examples/licence-client/README.md').includes(command));
  assert.ok(read(pages.clients).includes('text={client.connectSeparate}'));
  assert.ok(read(pages.clients).includes('href="/get-started/#version"'));
});

test('the client page shows both programs as they are in the archive', () => {
  for (const [key, file] of [['node', 'reinstate.mjs'], ['python', 'reinstate.py'], ['output', 'output.txt']]) {
    assert.equal(client[key], read('examples/licence-client/' + file).trimEnd());
  }
  for (const key of ['node', 'python', 'output']) assert.ok(read(pages.clients).includes('client.' + key));
  const lines = client.output.split('\n');
  assert.match(lines.pop(), /^proposal [a-f0-9-]{36} submitted$/);
  assert.deepEqual(lines.sort(), ['SUR-0042 active', 'SUR-0043 suspended']);
  assert.match(client.node, /`reinstate-\$\{licence\.recordId\}-\$\{licence\.revisionId\}`/);
  assert.match(client.python, /f"reinstate-\{record\}-\{revision\}"/);
  const version = quickstart.release.slice(1);
  assert.equal(client.runNode, 'npm --prefix . install @registrystack/client-node@' + version + '\nnode reinstate.mjs');
  assert.equal(client.runPython, 'uv venv &&\n  uv pip install registry-stack-client==' + version + '\nuv run --no-project python reinstate.py');
  assert.doesNotMatch(read('src/data/licence-example.ts'), /client(?:-node@|==)\d/);
  assert.equal(client.start, getExamples + '\ncd licence/licence-register\nrstack dev start .');
  assert.match(read('examples/licence-client/connect.sh'), /source \.\.\/licence-client\/connect\.sh/);
  assert.equal(client.connect, 'source ../licence-client/connect.sh &&\n  cd ../licence-client');
  const page = flat(pages.clients);
  assert.match(page, /The licence stays suspended until a colleague approves and the register authorises the change\./);
  assert.match(page, /Your order may differ\./);
  assert.match(page, /href=\{exampleHref\('examples\/licence-client\/connect\.sh'\)\}>.*?Read connect\.sh/);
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

test('the licence projects install the components they run on the site release', () => {
  for (const { folder, products } of Object.values(runs)) {
    const instructions = read('examples/' + folder + '/README.md');
    assert.ok(instructions.includes('rstack ' + quickstart.release), folder);
    assert.ok(instructions.includes('rstack install ' + products.join(' ') + '\nrstack dev check .\nrstack dev start .'), folder);
    assert.doesNotMatch(read('examples/' + folder + '/dev.yaml'), /^products:/m, folder);
    assert.match(read('examples/' + folder + '/service.yaml'), /^products:/m, folder);
  }
  const sdk = read('examples/licence-client/README.md');
  assert.ok(sdk.includes(client.runNode));
  assert.ok(sdk.includes(client.runPython));
});

test('the letter uses Document Generation with the render profile and endpoint', () => {
  const letter = name => read('examples/licence-letter/' + name);
  assert.deepEqual(runs.render.products, ['document-generation']);
  assert.equal(runs.render.docker, false);
  assert.match(letter('labels/en.yaml'), /formats\/document-generation\/labels\/v1alpha1\nkind: DocumentGenerationLabels/);
  assert.match(letter('document-generation.yaml'), /formats\/document-generation\/project\/v1alpha1\nkind: DocumentGenerationProject/);
  assert.match(letter('service.yaml'), /documentGeneration:\n    path: \.[\s\S]*document-generation: \[render\]/);
  assert.match(letter('dev.yaml'), /audiences:\n  document-generation: /);
  assert.match(letter('journeys.yaml'), /product: document-generation[\s\S]*path: \/v1\/render\/reinstatement[\s\S]*code: document-generation\.data-invalid/);
  assert.match(letter('make-letter.sh'), /\$1\/v1\/render\/reinstatement/);
});

test('the notice grants the application permission to send through Notifications', () => {
  const notice = name => read('examples/licence-notice/' + name);
  assert.deepEqual(runs.messaging.products, ['notifications']);
  assert.match(notice('notifications.yaml'), /formats\/notifications\/project\/v1alpha1\nkind: NotificationsProject/);
  assert.match(notice('notifications.yaml'), /requiredScopes: \["notifications:send"\]\n    requesterClients: \[licence-application\]/);
  assert.match(notice('service.yaml'), /notifications:\n    path: \.[\s\S]*notifications: \[application\]/);
  assert.match(notice('dev.yaml'), /audiences:\n  notifications: /);
  assert.match(notice('journeys.yaml'), /product: notifications[\s\S]*path: \/v1\/messages/);
  assert.match(notice('providers/mail-gateway/provider.yaml'), /formats\/notifications\/provider\/v1alpha1\nkind: NotificationsProvider/);
  assert.match(notice('templates/licence-reinstated/1/template.yaml'), /formats\/notifications\/template\/v1alpha1\nkind: NotificationsTemplate/);
  assert.match(notice('send-notice.sh'), /\$1\/v1\/messages/);
});

test('only the planning office client can ask Evidence for the licence status', () => {
  const target = read('examples/licence-evidence/evidence/local-target.yaml');
  assert.match(target, /allowedClients: \[planning-office\]$/m);
  assert.match(read('examples/licence-evidence/dev.yaml'), /planning-office:\n    subject: planning-office\n    client: planning-office/);
});

test('the English product guides start the downloaded project in the folder that owns the test', () => {
  const exercise = read('src/components/products/GuideExercise.astro');
  assert.match(exercise, /href="\/examples\/licence\.tar\.gz" download/);
  assert.match(exercise, /text=\{run.localCommands\}/);
  assert.match(runs['evidence-gateway'].body, /register applies/);
  assert.match(exercise, /run\.products\.includes\('breg'\)/);
  for (const [key, run] of Object.entries(runs)) {
    assert.ok(exampleFolders.includes(run.folder), key);
    assert.equal(run.localCommands, 'tar -xzf licence.tar.gz &&\n  cd licence/' + run.folder + ' &&\n  rstack dev start .', key);
    assert.match(read('examples/' + run.folder + '/README.md'), /rstack dev stop/);
  }
});

test('the example pages link the Beta to its known limitations', () => {
  const hero = read('src/components/products/GuideHero.astro');
  assert.match(hero, /Run an example with Registry Stack .*quickstart\.release/);
  assert.match(hero, /href=\{guides\.limitations\}[^>]*Beta, known limitations/);
  assert.match(read('src/components/products/BregRecord.astro'), /href=\{guides\.limitations\}/);
  for (const product of ['casework', 'evidence-gateway', 'render', 'messaging']) {
    const guide = read('src/pages/products/' + product + '.astro');
    assert.match(guide, /<GuideHero\b/, product);
    assert.ok(guide.includes('<GuideExercise productKey="' + product + '"'), product);
    assert.match(read('src/pages/fr/products/' + product + '.astro'), /<GuideExercise\b/, product);
  }
  const note = flat('src/components/learn/ReleaseNote.astro');
  assert.match(note, /\{quickstart\.release\}.*?Beta.*?<ExploreLink href=\{guides\.limitations\}>.*?known limitations.*?<\/ExploreLink>\./);
  assert.match(read('src/components/learn/Needs.astro'), /<ReleaseNote \/>/);
  for (const page of Object.values(pages)) assert.match(read(page), /<(?:ReleaseNote|Needs)\b/, page);
});

test('Base Registry Engine explains approval with the licence', () => {
  const { integration } = productGuides('en')['base-registry'];
  assert.match(integration, /Your application supplies the screens.*your sign-in service.*Add Registry Casework when a colleague must approve\./);
  assert.match(productGuides('en')['base-registry'].plain.rule.body, /each edit needs a proposal first/);
  assert.doesNotMatch(integration, /clinic|district|facility/);
});
