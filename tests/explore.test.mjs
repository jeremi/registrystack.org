import assert from 'node:assert/strict';
import * as explore from '../src/data/explore.ts';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  apiReferences, clockCases, clockTest, contactOutput, contactPrograms, examples, sdkChoices,
} from '../src/data/explore.ts';
import { guides, quickstart } from '../src/data/quickstart.ts';
import { translator } from '../src/i18n.ts';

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

test('the catalogue keeps the starter directory distinct from the AI extension', () => {
  for (const locale of ['en', 'fr']) {
    const catalogue = examples(translator(locale));
    const starter = catalogue.findIndex(({ href }) => href === '/get-started/#start');
    const change = catalogue.findIndex(({ id }) => id === 'directory');
    assert.ok(starter >= 0 && starter < change);
    assert.equal(catalogue[starter].docker, true);
    assert.notEqual(catalogue[starter].title, catalogue[change].title);
  }
});

test('SDK setup, self-hosting and the catalogue use the untouched directory', () => {
  const clients = read('components/explore/Clients');
  assert.ok(clients.includes('href="/get-started/#start"'));
  assert.ok(read('components/explore/SelfHosting').includes('href="/get-started/#start"'));
  assert.ok(clients.includes('#set-the-registry-address-and-editor-file'));
  assert.ok(clients.indexOf('guides.changeEmail') < clients.indexOf('#set-the-registry-address-and-editor-file'));
  assert.ok(!clients.includes('#read-the-contacts'));
});

test('an inline link leaves punctuation adjacent to its label in both languages', () => {
  const link = read('components/explore/ExploreLink');
  assert.doesNotMatch(link, /\s+<\/a>/);
  assert.match(link, /\(en anglais\)/);
});

test('filters preserve the district and age routes and disclose prerequisites in both languages', () => {
  const en = examples(translator('en'));
  const fr = examples(translator('fr'));
  const targets = (rows) => rows.map(({ id, href }) => [id, href.split('#worked-example')[0]]);
  assert.deepEqual(targets(en), targets(fr));
  assert.equal(new Set(en.map((entry) => entry.id)).size, en.length);
  assert.equal(en.find(({ id }) => id === 'directory').href, '/ai/#worked-example');
  assert.equal(fr.find(({ id }) => id === 'directory').href, '/ai/');
  assert.equal(en.find(({ id }) => id === 'age-check').href, 'https://docs.registrystack.org/tutorials/first-evidence-assertion/');
  for (const [i, entry] of en.entries()) {
    assert.notEqual(entry.title, fr[i].title);
    for (const item of [entry, fr[i]]) {
      assert.equal(item.needs.includes('Docker'), item.docker, item.id);
      assert.ok(item.result && item.needs);
    }
  }
  const guide = read('components/explore/Examples');
  for (const expected of ['review-an-application-and-send-a-notice/', 'notice-accepted',
    'application-changed', 'notice-permission-gone', 'review-rejected', 'Mailpit']) {
    assert.ok(guide.includes(expected), expected);
  }
});

test('SDK links keep native and web packages distinct and point to the product APIs', () => {
  assert.deepEqual(Object.fromEntries(sdkChoices.map(({ id, pkg }) => [id, pkg])), {
    python: 'registry-stack-client',
    node: '@registrystack/client-node',
    rust: 'registry-breg-client',
    typescript: '@registrystack/client',
  });
  const routes = apiReferences.map(({ path }) => path);
  for (const path of ['breg-api', 'apis/registry-evidence', 'apis/registry-casework', 'apis/registry-documents',
    'apis/registry-scheduling', 'apis/registry-messaging', 'apis/registry-coordinator', 'apis/render', 'apis/discovery']) {
    assert.ok(routes.includes(path), path);
  }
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
  assert.equal(guides.verify, `https://github.com/registrystack/registry-stack/blob/${quickstart.release}/release/VERIFY.md`);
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
