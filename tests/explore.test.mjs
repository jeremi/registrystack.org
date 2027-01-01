import assert from 'node:assert/strict';
import * as explore from '../src/data/explore.ts';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  apiReferences, clockCases, clockTest, contactOutput, contactPrograms, examples, sdkChoices,
} from '../src/data/explore.ts';
import { guides, quickstart } from '../src/data/quickstart.ts';

const read = (path) => readFileSync(new URL(`../src/${path}.astro`, import.meta.url), 'utf8');

test('both languages render each developer route from the same server-side component', () => {
  for (const [route, component] of Object.entries({
    examples: 'Examples', clients: 'Clients', 'self-hosting': 'SelfHosting',
  })) {
    for (const prefix of ['', 'fr/']) {
      assert.ok(read('pages/' + prefix + route).includes('components/explore/' + component + '.astro'));
    }
    const source = read('components/explore/' + component);
    assert.equal(source.match(/<h1[ >]/g)?.length, 1);
    assert.doesNotMatch(source, /<script|client:only/);
  }
});

test('both clock observations fall on 13 October in Bangkok, only the second on 14 October in Manila', () => {
  const local = (timeZone, time) => new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short', timeStyle: 'medium', timeZone,
  }).format(new Date(time));
  assert.deepEqual(clockCases.map(({ id, observedAt }) => [
    id, local('Asia/Bangkok', observedAt), local('Asia/Manila', observedAt),
  ]), [
    ['boundary-before-manila-midnight', '2026-10-13 22:59:59', '2026-10-13 23:59:59'],
    ['boundary-at-manila-midnight', '2026-10-13 23:00:00', '2026-10-14 00:00:00'],
  ]);
  assert.deepEqual(clockCases.map(({ expected }) => expected), [false, true]);
  assert.equal(clockTest, 'export REGISTRY_STACK_POSTURE=development\nrstack evidence test . --target local-target.yaml --deny-warnings');
  const example = read('components/explore/Examples');
  for (const part of ['id="midnight"', 'fixtures/adult-status.yaml', 'observationTimezone: Asia/Bangkok',
    'observationTimezone: Asia/Manila', 'rstack evidence init clock-trial', 'clockTest', '38']) {
    assert.ok(example.includes(part), part);
  }
});

test('copying the setup prepares the directory for the fixture edit and the next command', () => {
  const page = read('components/explore/Examples');
  const start = page.match(/const clockStart = `([^`]+)`/u)?.[1];
  assert.deepEqual(start?.split('\n'), ['rstack evidence init clock-trial &&', '  cd clock-trial']);
  const version = page.indexOf('text="rstack evidence --version"');
  assert.ok(version > 0 && version < page.indexOf('text={clockStart}'));
  const path = page.indexOf('quickstart.path');
  assert.ok(path > 0 && path < page.indexOf('<code>rstack install evidence</code>'));
  assert.ok(page.includes('<code>rstack install evidence</code>'));
  const steps = ['text={clockStart}', '<code>fixtures/adult-status.yaml</code>', 'text={clockTest}'];
  let offset = -1;
  for (const step of steps) {
    offset = page.indexOf(step, offset + 1);
    assert.notEqual(offset, -1, step);
  }
  assert.doesNotMatch(page, /clock-trial\/fixtures\//);
});

test('a developer can start a local exercise for each additional service in either language', () => {
  for (const locale of ['en', 'fr']) {
    const rows = examples(locale);
    for (const key of ['flow', 'booking', 'adapter', 'documents', 'manifest', 'discovery']) {
      const trial = rows.find(row => row.href === '/products/' + key + '/#try-it');
      assert.ok(trial, key);
      assert.equal(trial.docker, false, key);
      assert.ok(trial.needs.includes('rstack'), key);
    }
    assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  }
});

test('the Adapter exercise reuses the draft ID in the second call', () => {
  const task = locale => examples(locale).find(row => row.id === 'adapter').result;
  assert.match(task('en'), /draft ID/);
  assert.match(task('fr'), /identifiant du brouillon/);
  assert.doesNotMatch(task('en'), /lost response/);
});

test('Both languages list the time zone rule, and French keeps the directory and its extension', () => {
  const en = examples('en');
  assert.equal(en.find(({ id }) => id === 'time-zone').href, '#midnight');
  assert.ok(!en.some(({ id }) => ['contacts', 'directory'].includes(id)));
  const fr = examples('fr');
  assert.equal(fr.find(({ id }) => id === 'time-zone').href, '#midnight');
  const [starter, change] = ['contacts', 'directory'].map(name => fr.findIndex(({ id }) => id === name));
  assert.ok(starter >= 0 && starter < change);
  assert.deepEqual([fr[starter].href, fr[starter].docker, fr[change].href], ['/get-started/#start', true, '/ai/#brief']);
});

test('the Examples opening links to the register models alongside both exercise routes', () => {
  const page = read('components/explore/Examples');
  const opening = page.split('<Story />')[0];
  for (const id of ['run', 'catalogue', 'models']) assert.ok(opening.includes(`href="#${id}"`), id);
  assert.equal(page.match(/<ExampleModels \/>/g)?.length, 1);
  assert.doesNotMatch(page, /href="\/solutions\//);
});

test('the catalogue links to three localised walkthroughs outside the exercise filters', () => {
  const catalogue = read('components/explore/Catalogue');
  const walkthroughs = catalogue.match(/<nav id="walkthroughs"[\s\S]*?<\/nav>/)?.[0] ?? '';
  assert.match(walkthroughs, /<ExploreLink/);
  assert.doesNotMatch(walkthroughs, /data-group=|href="\/solutions\//);
  for (const key of ['check-a-fact', 'review-changes', 'verifiable-credentials']) {
    assert.ok(walkthroughs.includes(`href="/examples/${key}/"`), key);
  }
});

test('the French Examples page keeps the same project files and five distinct viewpoints', async () => {
  const { licenceScreens, exampleRows } = await import('../src/data/licence-example.ts');
  const { stories, projects } = await import('../src/data/fr/examples.ts');
  assert.deepEqual(Object.keys(stories), licenceScreens.map(step => step.show));
  assert.deepEqual(Object.keys(projects), exampleRows.map(row => row.folder));
  assert.ok(Object.values(projects).every(row => row.title && row.body));
  const page = read('components/explore/Examples');
  assert.match(page, /<h1 id="licence-title">[\s\S]*Amina/);
  assert.equal(page.match(/<Catalogue \/>/g).length, 1);
  assert.ok(page.includes('id="run"'));
});

test('The French SDK page keeps the directory and operators start with the licence', () => {
  const clients = read('components/explore/Clients');
  assert.ok(clients.includes('href="/get-started/#start"'));
  assert.ok(read('components/explore/SelfHosting').includes("t('/get-started/#start', '/get-started/#licence-start')"));
  assert.ok(clients.includes('#set-the-registry-address-and-editor-file'));
  assert.ok(clients.indexOf('guides.changeEmail') < clients.indexOf('#set-the-registry-address-and-editor-file'));
  assert.ok(!clients.includes('#read-the-contacts'));
});

test('an inline link leaves punctuation adjacent to its label in both languages', () => {
  const link = read('components/explore/ExploreLink');
  assert.doesNotMatch(link, /\s+<\/a>/);
  assert.match(link, /\(en anglais\)/);
});

test('the shared exercises keep their links and disclose prerequisites in both languages', () => {
  const [en, fr] = ['en', 'fr'].map(examples);
  const shared = rows => rows.filter(({ id }) => !['contacts', 'directory'].includes(id));
  const targets = rows => shared(rows).map(({ id, href }) => [id, href]);
  assert.deepEqual(targets(en), targets(fr));
  for (const [i, entry] of shared(en).entries()) assert.notEqual(entry.title, shared(fr)[i].title);
  for (const rows of [en, fr]) {
    assert.equal(new Set(rows.map(({ id }) => id)).size, rows.length);
    for (const item of rows) {
      assert.equal(item.needs.includes('Docker'), item.docker, item.id);
      assert.ok(item.result && item.needs);
    }
  }
  assert.equal(en.find(({ id }) => id === 'age-check').href, 'https://docs.registrystack.org/tutorials/first-evidence-assertion/');
  for (const rows of [en, fr]) {
    for (const [id, tutorial] of [['letter', 'first-document-generation'], ['messages', 'first-notifications']]) {
      assert.equal(rows.find(row => row.id === id).href, 'https://docs.registrystack.org/tutorials/' + tutorial + '/');
    }
    const notice = rows.find(row => row.id === 'notice');
    assert.equal(notice.href, '#review');
    assert.equal(notice.docker, false);
    assert.match(notice.needs, rows === en ? /Flow \(Preview\)/ : /Flow \(préversion\)/);
    assert.match(notice.result, /simul/i);
  }
});

test('the review exercise compares the tagged Flow issuance simulations', () => {
  const guide = read('components/explore/Examples');
  for (const expected of ['id="review"', 'rstack install flow', 'rstack flow test products/flow/examples/issuance',
    'notify_delivered', 'notify_failed', 'review_rejected', 'flow-configuration/#documents-and-messages',
    'quickstart.release', 'captureRelease', 'Preview', 'Préversion']) {
    assert.ok(guide.includes(expected), expected);
  }
  assert.doesNotMatch(guide, /review-an-application-and-send-a-notice|Coordinator|reviewed-notice|Registry Messaging|rstack update/);
  assert.doesNotMatch(guide, /If you already have rstack/);
  assert.match(read('components/explore/Clients'), /mode === 'flow' && t\(' \(Preview\)', ' \(préversion\)'\)/);
});

test('the licence SDK instructions pin a fresh installation and identify the recorded output', () => {
  const instructions = readFileSync(new URL('../examples/licence-client/README.md', import.meta.url), 'utf8');
  assert.ok(instructions.includes('rstack v0.63.0'));
  assert.ok(instructions.includes('rstack install breg casework\nrstack dev check .\nrstack dev start .'));
  assert.match(instructions, /@registrystack\/client-node@0\.63\.0/);
  assert.match(instructions, /registry-stack-client==0\.63\.0/);
  assert.match(instructions, /output\.txt.{1,95}0\.63 development build/);
  const page = read('components/explore/Clients');
  assert.ok(page.includes('captureRelease'));
  assert.match(page, /rstack install breg casework/);
  assert.match(page, /expires after one hour or when the run stops/);
  assert.match(page, /expire au bout d’une heure ou dès l’arrêt du service/);
});

test('SDK links keep native and web packages distinct and point to the product APIs', () => {
  assert.deepEqual(Object.fromEntries(sdkChoices.map(({ id, pkg }) => [id, pkg])), {
    python: 'registry-stack-client',
    node: '@registrystack/client-node',
    rust: 'registry-breg-client',
    typescript: '@registrystack/client',
  });
  const routes = apiReferences.map(({ href }) => href);
  for (const path of ['breg-api', 'apis/registry-evidence', 'apis/registry-casework', 'apis/registry-documents',
    'apis/registry-booking', 'apis/registry-notifications', 'apis/document-generation', 'apis/discovery',
    'apis/evidence-oid4vci', 'apis/evidence-oid4vp', 'adapter-effective-contract']) {
    assert.ok(routes.includes('https://docs.registrystack.org/reference/' + path + '/'), path);
  }
  assert.ok(routes.includes(`https://github.com/registrystack/registry-stack/blob/${quickstart.release}/products/flow/generated/registry-flow.openapi.json`));
  assert.equal(new Set(routes).size, routes.length);
  assert.match(read('components/explore/Clients'), /id="api"/);
});

test('the Node.js sample reads the selected profile and prints the synthetic directory in order', () => {
  const setup = `
    import assert from 'node:assert/strict';
    const PROFILE = 'directory-editor';
    const contract = { registryIdentifier: 'local-directory', registryVersion: '0.1.0' };
    const client = {
      async listRecords(...args) {
        assert.deepEqual(args, ['contacts', { accessProfile: PROFILE }]);
        const items = [
          { domainData: { name: 'Moving contact', email: 'new@example.test' } },
          { domainData: { name: 'Registered contact', email: 'registered@example.test' } },
          { domainData: { name: 'Example contact', email: 'contact@example.test' } },
        ];
        return { value: { items } };
      },
    };
  `;
  const program = contactPrograms.node.replace("import { PROFILE, client, contract } from './registry.mjs';", setup);
  const stdout = execFileSync(process.execPath, ['--input-type=module'], { input: program, encoding: 'utf8' });
  assert.equal(stdout.trim(), contactOutput);
  assert.match(contactPrograms.python, /client\.list_records\("contacts", access_profile=PROFILE\)/);
  for (const sample of Object.values(contactPrograms)) assert.doesNotMatch(sample, /Bearer|Authorization/);
});

test('the deployment example keeps the local project separate and includes recovery and operator guidance', () => {
  const page = read('components/explore/SelfHosting');
  assert.equal(guides.verify, `https://docs.registrystack.org/v/${quickstart.release.slice(1)}/operate/advanced/check-a-release/`);
  for (const item of ['PostgreSQL 17', 'OpenID Connect', 'GET /ready', 'operate/breg/',
    'operate/deployment-posture/', 'operate/advanced/back-up-and-restore/',
    'operate/advanced/upgrade-and-retire/', 'operate/breg-monitor/', 'href={guides.verify}']) {
    assert.ok(page.includes(item), item);
  }
});

test('the quick read in each language is part of the longer runnable example', () => {
  assert.match(explore.directoryReads?.node ?? '', /await client\.listRecords\('contacts'/);
  assert.match(explore.directoryReads.python, /client\.list_records\("contacts"/);
  for (const lang of ['python', 'node']) {
    assert.ok(contactPrograms[lang].includes(explore.directoryReads[lang]));
    assert.ok(explore.directoryReads[lang].includes('PROFILE'));
  }
});
