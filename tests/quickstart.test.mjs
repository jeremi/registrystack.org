import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { districtBrief, districtPatchHref, quickstart } from '../src/data/quickstart.ts';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('both exercises use the same numbered BReg release and separate projects', () => {
  assert.equal(quickstart.release, 'v0.63.0');
  assert.equal(quickstart.installVerified, 'bash rstack-v0.63.0-install.sh --asset-dir "$PWD" breg');
  assert.equal(quickstart.install, [
    'curl -fsSLO https://github.com/registrystack/registry-stack/releases/download/v0.63.0/rstack-install.sh &&',
    '  bash rstack-install.sh breg',
  ].join('\n'));
  assert.equal(quickstart.path, 'export PATH="$HOME/.local/bin:$PATH"');
  assert.equal(quickstart.version, 'rstack breg --version');
  assert.equal(quickstart.init, 'rstack breg init contacts');
  assert.equal(quickstart.enter, 'cd contacts');
  assert.equal(quickstart.initExtension, 'rstack breg init district');
  assert.equal(quickstart.enterExtension, 'cd district');
  assert.equal(quickstart.start, 'rstack dev start');
  assert.equal(quickstart.startExtension, 'rstack --format json dev start');
  assert.deepEqual(quickstart.check.split(/\s*&&\s*/), [
    'rstack --format json breg check .',
    'rstack breg explain access .',
    'rstack dev check .',
  ]);
  assert.equal(quickstart.list, [
    'rstack breg list contacts --as editor',
    'rstack breg list contacts --as foreign-editor',
  ].join('\n'));
  assert.equal(quickstart.status, 'rstack dev status .');
  assert.equal(quickstart.stop, 'rstack dev stop');
  assert.doesNotMatch(Object.values(quickstart).join('\n'), /--clean|--recover|--preview/);
});

test('both briefs bound the edit and keep the expected read outcomes explicit', () => {
  for (const locale of ['en', 'fr']) {
    const brief = districtBrief(locale);
    for (const term of [
      quickstart.release, 'registry.yaml', 'dev-journeys.yaml', 'extension', 'internal',
      'directory-editor', 'readableFields', 'writableFields', 'rowBoundaries',
      '"042"', '201', '200', 'foreign-editor', '404', 'resource.not-found',
    ]) assert.ok(brief.includes(term), `${locale} brief must include ${term}`);
    assert.doesNotMatch(brief, /--clean|--recover/);
  }
  assert.match(districtBrief('en'), /do not start/i);
  assert.match(districtBrief('fr'), /ne démarre/i);
});

test('the download is a valid two-file patch and preserves the existing district boundary', () => {
  const patch = read('public' + districtPatchHref);
  const stats = execFileSync('git', ['--no-optional-locks', 'apply', '--numstat', '-'], {
    input: patch, encoding: 'utf8',
  });
  assert.deepEqual(stats.trim().split('\n').sort(), [
    '10\t0\tdev-journeys.yaml',
    '8\t2\tregistry.yaml',
  ]);
  const edits = patch.split('\n').filter((line) => /^[+-] /.test(line));
  assert.deepEqual(edits.filter((line) => line.startsWith('-')), [
    '-          readableFields: [name, email, jurisdiction]',
    '-          writableFields: [name, email, jurisdiction]',
  ]);
  assert.deepEqual(edits.filter((line) => line.startsWith('+')), [
    '+      - id: extension',
    '+        type: string',
    '+        required: false',
    '+        minimumLength: 1',
    '+        maximumLength: 8',
    '+        classification: internal',
    '+          readableFields: [name, email, jurisdiction, extension]',
    '+          writableFields: [name, email, jurisdiction, extension]',
    '+            extension: "042"',
    '+            /data/domainData/extension: "042"',
    '+      - id: other-district-read',
    '+        product: breg',
    '+        as: foreign-editor',
    '+        method: GET',
    '+        path: "/v1/records/contacts/{{contact}}"',
    '+        expect:',
    '+          status: 404',
    '+          code: resource.not-found',
  ]);
});

test('the French guides expose setup, the brief and the downloadable patch without JavaScript', () => {
  assert.match(read('src/pages/fr/get-started.astro'), /<GetStarted\b/);
  assert.match(read('src/pages/fr/ai/index.astro'), /<BuildWithAi\b/);
  const start = read('src/components/learn/LicenceStart.astro');
  const directory = read('src/components/learn/GetStarted.astro');
  const clerk = read('src/components/learn/AssistantExercise.astro');
  const ai = read('src/components/learn/BuildWithAi.astro');
  for (const guide of [start, clerk]) {
    const intro = guide.match(/<header\b[\s\S]*?<\/header>/)?.[0];
    assert.ok(intro);
    assert.doesNotMatch(intro, /<footer\b/, 'a page header cannot contain a footer');
  }
  assert.match(start, /id="install"/);
  assert.match(start, /'Verified files', 'Fichiers vérifiés'/);
  assert.match(start, /sommes de contrôle.*lanceur téléchargé vérifie les signatures/i);
  assert.match(start, /href=\{guides\.verify\}/);
  for (const command of ['installLauncherVerified', 'installVerified', 'install', 'checkLauncher', 'checkInstall', 'init', 'start', 'list']) {
    assert.ok((start + directory).includes(`quickstart.${command}`));
  }
  assert.match(ai, /<PatchPreview\b/);
  assert.match(read('src/components/learn/PatchPreview.astro'), /readFileSync\([^;]+districtPatchHref/);
  for (const id of ['directory', 'brief', 'patch', 'uses', 'citizen-access']) {
    assert.ok((ai + clerk).includes(`id="${id}"`), `preserve links to #${id}`);
  }
  assert.match(ai, /districtBrief\(locale\)/);
  assert.match(ai, /href=\{districtPatchHref\}[^>]*download/);
  assert.match(ai, /quickstart\.initExtension/);
  assert.ok(ai.indexOf('quickstart.check') < ai.indexOf('quickstart.startExtension'));
  assert.doesNotMatch(ai, /quickstart\.init\b|--clean|--recover/);
});

test('copy controls target the static command or brief, excluding labels and results', () => {
  const block = read('src/components/learn/CodeBlock.astro');
  assert.match(block, /<figure\b[^>]*data-pane\b/);
  assert.match(block, /<Copy\b/);
  assert.match(block, /<pre[^>]*><code data-copy-text>\{text\}<\/code><\/pre>/);
});

test('the copyable commands keep manual review separate from starting and stopping a run', () => {
  assert.equal(quickstart.apply, 'git apply --check ../extension.patch &&\n  git apply ../extension.patch');
  const ai = read('src/components/learn/BuildWithAi.astro');
  const stop = read('src/components/learn/StopRun.astro');
  for (const source of [ai, read('src/components/learn/GetStarted.astro')]) {
    assert.match(source, /<StopRun\b/);
  }
  assert.match(stop, /quickstart\.status/);
  assert.match(stop, /quickstart\.stop/);
  assert.doesNotMatch(stop, /--clean|--recover/);
  assert.match(ai, /quickstart\.check/);
  assert.match(ai, /quickstart\.startExtension/);
  assert.match(ai, /quickstart\.list/);
});

test('the French model exercise precedes the optional directory change', () => {
  const page = read('src/components/learn/BuildWithAi.astro');
  assert.ok(page.includes('id="model"'));
  assert.ok(page.indexOf('id="model"') < page.indexOf('id="directory"'));
  assert.ok(page.includes('modelBrief(locale)'));
  for (const invocation of ['$registry-model', '/registry-model']) assert.ok(page.includes(invocation));
  for (const link of ['/get-started/#customize', '/get-started/#marketplace']) assert.ok(page.includes(link));
});

test('a direct arrival at the model skill can start a project and install the reviewed file', () => {
  const guide = read('src/components/learn/BuildWithAi.astro').split('id="model"')[1].split('</section>')[0];
  assert.match(guide, /\/get-started\/#model/);
  assert.match(guide, /enregistrez.{0,70}SKILL\.md/i);
  assert.match(guide, /racine du projet/i);
});

test('an existing project leaves the caller in their own folder and init reports failure', () => {
  for (const init of [quickstart.init, quickstart.initExtension]) {
    const result = spawnSync('bash', ['-c', `
      rstack() { printf '%s\\n' output.destination.invalid >&2; return 7; }
      cd() { printf '%s\\n' "entered $1"; }
      ${init}`], { encoding: 'utf8' });
    assert.equal(result.stderr, 'output.destination.invalid\n');
    assert.equal(result.stdout, '');
    assert.equal(result.status, 7);
  }
});
