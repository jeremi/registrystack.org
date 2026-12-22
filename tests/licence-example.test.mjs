import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { exampleFolders, licenceStory, people, productRules, runs, samples } from '../src/data/licence-example.ts';
import { buildArchive } from '../src/lib/archive.ts';
import { excerpt, pick } from '../src/lib/examples.ts';
import { capabilityRows } from '../src/data/developer.ts';
import { homepage, pillars } from '../src/data/home.ts';
import { productGuides } from '../src/data/product-guides.ts';
import { quickstart } from '../src/data/quickstart.ts';

const text = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const json = path => JSON.parse(text(path));

// Every value shown must sit at the same path in the captured file. Array
// entries keep their order and none may be dropped or repeated.
function subset(part, whole, at = '') {
  if (Array.isArray(part)) {
    assert.ok(Array.isArray(whole) && part.length === whole.length, at);
    part.forEach((item, i) => subset(item, whole[i], at + '/' + i));
  } else if (part && typeof part === 'object') {
    assert.ok(whole && typeof whole === 'object', at);
    for (const [key, value] of Object.entries(part)) {
      assert.ok(Object.hasOwn(whole, key), at + '/' + key);
      subset(value, whole[key], at + '/' + key);
    }
    const order = Object.keys(whole).filter(key => Object.hasOwn(part, key));
    assert.deepEqual(Object.keys(part), order, at + ' keeps the order of the fields');
  } else assert.equal(part, whole, at);
}

test('the licence example ran on the release that the site documents', () => {
  assert.equal(json('examples/licence-register/responses/captured.json').release, quickstart.release);
});

test('every excerpt and response on a page comes from the example files', () => {
  let shown = 0;
  for (const [name, sample] of [...Object.entries(samples), ...Object.entries(productRules)]) {
    const { rules = [], request, responses = [] } = sample;
    for (const rule of rules) {
      const lines = text(rule.source).split('\n').slice(rule.first - 1, rule.last);
      const indent = lines[0].match(/^ */)[0].length;
      assert.equal(rule.code, lines.map(line => line.slice(indent)).join('\n'), name);
      assert.ok(rule.last - rule.first < 13, name + ' keeps the rule short');
      assert.ok(rule.href.endsWith(`/${rule.source}#L${rule.first}-L${rule.last}`), name);
      shown++;
    }
    if (request) {
      const captured = json(request.source).request;
      assert.equal(request.method, captured.method);
      assert.equal(request.path, captured.path);
      if (request.body) subset(request.body, captured.body, name);
      assert.equal(request.shortened, JSON.stringify(request.body) !== JSON.stringify(captured.body), name);
      shown++;
    }
    for (const response of responses) {
      const captured = json(response.source);
      const whole = captured.response.body;
      assert.equal(response.status, captured.response.status);
      if (response.body) subset(response.body, whole, name);
      assert.equal(response.shortened, JSON.stringify(response.body) !== JSON.stringify(whole), name);
      shown++;
    }
  }
  assert.ok(shown >= 8);
});

test('every request names the person who sends it, as in the journey file', () => {
  const sender = (project, step) => {
    const after = text('examples/' + project + '/journeys.yaml').split('- id: ' + step + '\n')[1];
    return after?.split('- id: ')[0].match(/^\s*as: (\S+)$/m)?.[1];
  };
  // The first two come from other projects, as their notes say. The last one
  // is a request outside the journey.
  const elsewhere = {
    'supervisor-reads-who-approved': 'supervisor', 'edit-without-the-policy': 'officer', 'same-key-other-content': 'application',
  };
  let saved = 0;
  for (const project of ['first-step', 'licence-register', 'licence-evidence', 'licence-letter', 'licence-notice']) {
    for (const file of readdirSync(new URL('../examples/' + project + '/responses/', import.meta.url))) {
      if (!file.endsWith('.json') || file === 'captured.json' || file === 'signing-key.json') continue;
      const step = file.replace('.json', '');
      const { as } = json('examples/' + project + '/responses/' + file);
      assert.equal(as, elsewhere[step] ?? sender(project, step), project + ' ' + file);
      saved++;
    }
  }
  assert.ok(saved >= 7);
  for (const { source, from } of Object.values(samples).flatMap(sample => sample.request ?? [])) {
    assert.ok(from && from === people[json(source).as], source);
  }
  assert.equal(json('examples/licence-register/responses/edit-without-the-policy.json').as, 'officer');
});

test('a missing excerpt or field stops the build', () => {
  const file = 'examples/licence-register/casework/casework.yaml';
  assert.throws(() => excerpt(file, 'stages: {}', 6), /casework\.yaml/);
  assert.throws(() => excerpt(file, 'purpose: approval', 900), /casework\.yaml/);
  assert.throws(() => excerpt('examples/licence-register/registry/registry.yaml', 'operation: create', 1), /registry\.yaml/);
  assert.throws(() => pick({ code: 'a' }, ['detail']), /detail/);
  assert.throws(() => pick({ items: [{ id: 1 }] }, ['items/*/name']), /name/);
  assert.deepEqual(pick({ b: 1, items: [{ id: 1, x: 2 }, { id: 2 }], a: 3 }, ['a', 'items/*/id', 'items/*/x']),
    { items: [{ id: 1, x: 2 }, { id: 2 }], a: 3 });
});

test('the saved exchanges hold no credentials and only the content type header', () => {
  for (const project of ['first-step', 'licence-register', 'licence-evidence', 'licence-letter', 'licence-notice']) {
    const folder = 'examples/' + project + '/responses/';
    for (const name of readdirSync(new URL('../' + folder, import.meta.url))) {
      if (name === 'captured.json' || name.endsWith('.png')) continue;
      assert.doesNotMatch(text(folder + name), /authorization|bearer|if-match"/i, name);
      if (!name.endsWith('.json')) continue;
      const saved = json(folder + name);
      assert.deepEqual(Object.keys(saved).filter(key => !['as', 'note', 'request', 'response', 'decodedPayload'].includes(key)), [], name);
      assert.ok(Object.keys(saved.request).every(key => ['method', 'path', 'contentType', 'body', ...(project === 'licence-notice' ? ['idempotencyKey'] : [])].includes(key)), name);
      assert.ok(Object.keys(saved.response).every(key => ['status', 'contentType', 'body'].includes(key)), name);
    }
  }
});

test('the decoded answers match their signed form', () => {
  const values = ['ask-before', 'ask-after'].map(name => {
    const { response, decodedPayload } = json('examples/licence-evidence/responses/' + name + '.json');
    assert.deepEqual(JSON.parse(Buffer.from(response.body.payload, 'base64url')), decodedPayload);
    assert.ok(response.body.protected && response.body.signature);
    return decodedPayload.supportedValues[0].value;
  });
  assert.deepEqual(values, [false, true]);
});

test('a repeated notice keeps its key and its message', () => {
  const folder = 'examples/licence-notice/responses/';
  const [first, again, french] = ['send-in-english', 'repeat-the-request', 'send-in-french'].map(name => json(folder + name + '.json'));
  assert.deepEqual(again.request, first.request);
  assert.equal(again.response.body.id, first.response.body.id);
  assert.notEqual(french.request.idempotencyKey, first.request.idempotencyKey);
  assert.notEqual(french.response.body.id, first.response.body.id);
  const changed = json(folder + 'same-key-other-content.json');
  assert.equal(changed.response.status, 409);
  assert.equal(changed.response.body.code, 'idempotency.key-reused');
  assert.equal(changed.request.idempotencyKey, first.request.idempotencyKey);
  assert.notDeepEqual(changed.request.body, first.request.body);
});

test('the letter and the notice follow the licence in the register’s history', () => {
  const [latest] = json('examples/licence-register/responses/read-history.json').response.body.items;
  assert.equal(latest.domainData.status, 'active');
  for (const [step, locale] of [['send-in-english', 'en'], ['send-in-french', 'fr']]) {
    const { idempotencyKey } = json('examples/licence-notice/responses/' + step + '.json').request;
    assert.equal(idempotencyKey, [latest.recordId, latest.revisionId, locale].join('-'));
  }
  assert.equal(json('examples/licence-letter/responses/make-the-letter.json').request.body.issuedAt, latest.createdAt);
});

test('one archive holds the six folders without their responses', () => {
  assert.deepEqual(exampleFolders, ['first-step', 'licence-register', 'licence-evidence', 'licence-letter', 'licence-notice', 'licence-client']);
  const archive = buildArchive(exampleFolders);
  assert.ok(archive.equals(buildArchive(exampleFolders)), 'the same files give the same archive');
  const files = folder => readdirSync(folder, { recursive: true }).map(name => folder + '/' + name)
    .filter(path => statSync(path).isFile() && !/\/(?:responses\/|\.)/.test(path));
  const expected = exampleFolders.flatMap(folder => files('examples/' + folder)).sort();
  assert.ok(expected.includes('examples/licence-notice/providers/mail-gateway/provider.yaml'));
  const folder = mkdtempSync(join(tmpdir(), 'licence-'));
  try {
    writeFileSync(join(folder, 'licence.tar.gz'), archive);
    execFileSync('tar', ['-xzf', 'licence.tar.gz'], { cwd: folder });
    const unpacked = readdirSync(join(folder, 'licence'), { recursive: true })
      .filter(name => statSync(join(folder, 'licence', name)).isFile()).map(name => 'examples/' + name).sort();
    assert.deepEqual(unpacked, expected);
    for (const path of expected) {
      const copy = join(folder, path.replace('examples/', 'licence/'));
      assert.ok(readFileSync(copy).equals(readFileSync(path)), path);
      assert.equal(Boolean(statSync(copy).mode & 0o100), path.endsWith('.sh'), path + ' mode');
    }
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test('every product page runs one project from the archive', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(runs).map(([key, run]) => [key, run.folder])), {
    'base-registry': 'first-step', casework: 'licence-register', 'evidence-gateway': 'licence-evidence',
    render: 'licence-letter', messaging: 'licence-notice',
  });
  for (const [key, run] of Object.entries(runs)) {
    assert.deepEqual(run.commands.split('\n'), [
      'curl -fsSL \\', '  https://registrystack.org/examples/licence.tar.gz |', '  tar -xz',
      'cd licence/' + run.folder, 'rstack dev start .',
    ]);
    const journeys = text('examples/' + run.folder + '/journeys.yaml');
    assert.equal(run.result, 'Journey ' + journeys.match(/^journeys:\n  - id: (\S+)$/m)[1] + ' passed');
    const declared = [...text('examples/' + run.folder + '/dev.yaml').split(/^products:\n/m)[1].split(/^\S/m)[0].matchAll(/^  (\w+):/gm)].map(match => match[1]);
    assert.deepEqual([...run.products].sort(), declared.sort(), key);
    assert.equal(run.docker, key !== 'render');
  }
});

test('the Products story gives each component one step in order', () => {
  assert.deepEqual(licenceStory.map(step => step.key), ['base-registry', 'casework', 'evidence-gateway', 'render', 'messaging']);
  // The application asks for the letter and the notice. Nothing else triggers them.
  for (const step of licenceStory.slice(3)) assert.match(step.body, /^Your application/);
  const messaging = JSON.stringify(productGuides('en').messaging);
  assert.match(messaging, /seven days by default/);
  assert.match(messaging, /gives no proof that the person read it/);
});

test('the published key checks both signed answers', async () => {
  const { keys } = json('examples/licence-evidence/responses/signing-key.json').response.body;
  for (const name of ['ask-before', 'ask-after']) {
    const { protected: header, payload, signature } = json('examples/licence-evidence/responses/' + name + '.json').response.body;
    const { kid, alg } = JSON.parse(Buffer.from(header, 'base64url'));
    assert.equal(alg, 'ES256');
    const algorithm = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', keys.find(entry => entry.kid === kid), algorithm, false, ['verify']);
    const signed = value => crypto.subtle.verify(algorithm, key, Buffer.from(signature, 'base64url'), Buffer.from(value));
    assert.equal(await signed(header + '.' + payload), true, name);
    assert.equal(await signed(header + '.' + payload + 'x'), false, name + ' changed');
  }
});

test('the same edit passes once the policy is gone', () => {
  const [refused, accepted] = ['edit-the-record-directly', 'edit-without-the-policy']
    .map(name => json('examples/licence-register/responses/' + name + '.json'));
  assert.deepEqual([refused.response.status, accepted.response.status], [400, 200]);
  assert.deepEqual(accepted.request.body, refused.request.body);
  assert.match(accepted.note, /smaller project/);
});

test('the samples show all parts at once without scripts or tabs', () => {
  const component = text('src/components/Exchange.astro');
  assert.doesNotMatch(component, /<script|data-switch|data-choice|role="tab|type="radio"/);
  assert.match(component, /Shortened/);
  const home = text('src/components/home/DeveloperExperience.astro');
  assert.doesNotMatch(home, /data-switch|data-choice|data-pane|role="tab/);
  assert.match(home, /Write your rules in files\. Test them before you deploy\./);
});

test('the page copy states what the example shows', () => {
  const copy = [
    text('src/components/home/DeveloperExperience.astro'), text('src/data/licence-example.ts'), text('src/layouts/Product.astro'),
    ...['base-registry', 'casework', 'evidence-gateway', 'render', 'messaging'].map(key => JSON.stringify(productGuides('en')[key])),
  ].join('\n');
  // The history has pseudonymous references. Casework names the reviewer.
  assert.doesNotMatch(copy, /history (?:shows|names|records|says|tells)[^.]*\bwho\b/i);
  assert.doesNotMatch(copy, /(?:verified|checked) the signature|signature (?:is|was) (?:valid|verified)/i);
  // The rule covers edits. A new licence needs no proposal.
  assert.match(copy, /An officer can register a licence, but can’t edit it directly\./);
  // The application that asked reads the outcome, not who decided.
  assert.match(copy, /The reviewer’s identity and notes stay in Casework\./);
});

test('the homepage says what Registry Stack is and names its parts before it shows code', () => {
  const { lead, description } = homepage('en');
  assert.match(lead, /^Open-source components for keeping official records/);
  assert.ok(description.length <= 165);
  assert.equal(homepage('fr').lead, homepage('fr').description);
  const what = text('src/components/home/WhatIs.astro');
  assert.match(what, /What is Registry Stack\?/);
  assert.match(what, /A register is the official list that a service relies on/);
  assert.deepEqual([...new Set(capabilityRows.map(row => row.group))].sort(), ['connect', 'records', 'services']);
  for (const group of ['records', 'services', 'connect']) assert.ok(what.includes("key: '" + group + "'"), group);
  const [english] = text('src/components/home/Home.astro').split('{locale === \'en\' ? (\n      <>')[1].split(') : (');
  assert.deepEqual([...english.matchAll(/<(\w+) \/>/g)].map(match => match[1]),
    ['WhatIs', 'Screens', 'Catalogue', 'Pillars', 'DeveloperExperience', 'Standards', 'Integrations']);
  // One code sample on the whole page.
  assert.equal(text('src/components/home/DeveloperExperience.astro').match(/<Exchange/g).length, 1);
  assert.doesNotMatch(english + what, /<Exchange|<Code/);
});

test('the homepage and the product pages make no comparison with databases or frameworks', () => {
  const pages = [
    ...['WhatIs', 'Pillars', 'DeveloperExperience', 'Home'].map(name => text('src/components/home/' + name + '.astro')),
    JSON.stringify([homepage('en'), pillars, productGuides('en')]),
  ].join('\n');
  assert.doesNotMatch(pages, /framework|better than|unlike |instead of (?:PostgreSQL|a database)|Why not/i);
  assert.match(text('src/components/home/Pillars.astro'), /Why Registry Stack\?/);
  assert.deepEqual(pillars.map(({ key, label }) => [key, label]), [
    ['code', 'Rules in files, tests in Git'],
    ['governance', 'Access and approval rules'],
    ['sovereignty', 'Your servers, your PostgreSQL'],
    ['ai', 'Works with your coding assistant'],
  ]);
});
