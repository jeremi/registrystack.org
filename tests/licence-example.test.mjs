import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { people, samples } from '../src/data/licence-example.ts';
import { excerpt, pick } from '../src/lib/examples.ts';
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
  for (const [name, sample] of Object.entries(samples)) {
    const { rule, request, responses = [] } = sample;
    if (rule) {
      const lines = text(rule.source).split('\n').slice(rule.first - 1, rule.last);
      const indent = lines[0].match(/^ */)[0].length;
      assert.equal(rule.code, lines.map(line => line.slice(indent)).join('\n'), name);
      assert.ok(rule.last - rule.first < 12, name + ' keeps the rule short');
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
      const whole = response.decoded ? captured.decodedPayload : captured.response.body;
      assert.equal(response.status, captured.response.status);
      if (response.body) subset(response.body, whole, name);
      assert.equal(response.shortened, JSON.stringify(response.body) !== JSON.stringify(whole), name);
      shown++;
    }
  }
  assert.ok(shown >= 15);
});

test('every request names the person who sends it, as in the journey file', () => {
  const sender = (project, step) => {
    const after = text('examples/' + project + '/journeys.yaml').split('- id: ' + step + '\n')[1];
    return after?.split('- id: ')[0].match(/^\s*as: (\S+)$/m)?.[1];
  };
  // These two exchanges come from other projects. Their notes say so.
  const elsewhere = { 'supervisor-reads-who-approved': 'supervisor', 'edit-without-the-policy': 'officer' };
  const requests = Object.values(samples).flatMap(sample => sample.request ?? []);
  assert.ok(requests.length >= 7);
  for (const { source, from } of requests) {
    const [, project, , file] = source.split('/');
    const step = file.replace('.json', '');
    const as = json(source).as;
    assert.equal(as, elsewhere[step] ?? sender(project, step), source);
    assert.ok(from && from === people[as], source);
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
  for (const project of ['licence-register', 'licence-evidence']) {
    const folder = 'examples/' + project + '/responses/';
    for (const name of readdirSync(new URL('../' + folder, import.meta.url))) {
      if (name === 'captured.json') continue;
      const saved = json(folder + name);
      assert.deepEqual(Object.keys(saved).filter(key => !['as', 'note', 'request', 'response', 'decodedPayload'].includes(key)), [], name);
      assert.ok(Object.keys(saved.request).every(key => ['method', 'path', 'contentType', 'body'].includes(key)), name);
      assert.ok(Object.keys(saved.response).every(key => ['status', 'contentType', 'body'].includes(key)), name);
      assert.doesNotMatch(text(folder + name), /authorization|bearer|if-match"/i, name);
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
  assert.match(home, /Nobody approves their own change\./);
});

test('the page copy states what the example shows', () => {
  const copy = [
    text('src/components/home/DeveloperExperience.astro'), text('src/data/licence-example.ts'), text('src/layouts/Product.astro'),
    ...['base-registry', 'casework', 'evidence-gateway'].map(key => JSON.stringify(productGuides('en')[key])),
  ].join('\n');
  // The history has pseudonymous references. Casework names the reviewer.
  assert.doesNotMatch(copy, /history (?:shows|names|records|says|tells)[^.]*\bwho\b/i);
  assert.doesNotMatch(copy, /(?:verified|checked) the signature|signature (?:is|was) (?:valid|verified)/i);
  assert.match(copy, /An officer can still register a licence that is already active\./);
  // The first version has no proposal, and the published project has no supervisor.
  assert.doesNotMatch(copy, /Each entry[^.]*proposal/);
  assert.match(copy, /The example files name no supervisor/);
  assert.match(copy, /To cover new licences too, require a proposal for them/);
  assert.match(copy, /Agree on the key with the register owner in advance\./);
  assert.match(copy, /Only a supervisor of that queue’s team can look up the reviewer\./);
});

test('the homepage defines a register, then says when a framework is enough', () => {
  const { lead, description } = homepage('en');
  assert.match(lead, /^A register is the official list that a service relies on/);
  assert.match(lead, /REST API on PostgreSQL and a history of every change\.$/);
  assert.ok(description.length <= 165);
  assert.equal(homepage('fr').lead, homepage('fr').description);
  const why = text('src/components/home/Pillars.astro');
  assert.match(why, /Why not PostgreSQL and an API framework\?/);
  assert.match(why, /a framework may be all you need\./);
  assert.deepEqual(pillars.map(({ key, label }) => [key, label]), [
    ['code', 'Rules in files, tests in Git'],
    ['governance', 'Access and approval rules'],
    ['sovereignty', 'Your servers, your PostgreSQL'],
    ['ai', 'Works with your coding assistant'],
  ]);
});
