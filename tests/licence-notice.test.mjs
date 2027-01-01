import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

const example = resolve('examples/licence-notice');
const opaque = /^[a-f0-9]{32}$/;
const run = promisify(execFile);

test('the example gateway treats a refused sign-in as a transient delivery failure', () => {
  const script = readFileSync(join(example, 'providers/mail-gateway/scripts/interpret.rhai'), 'utf8');
  const transient = script.match(/if ([^{}\n]+) \{\s*return #\{ outcome: "transient" \};/);
  assert.ok(transient);
  assert.deepEqual([...transient[1].matchAll(/response\.status == (\d+)/g)].map(match => Number(match[1])), [401, 429, 503]);
});

test('the local journey reuses an opaque key only for the identical English request', () => {
  const yaml = readFileSync(join(example, 'journeys.yaml'), 'utf8');
  const posts = yaml.split('      - id: ').filter(step => step.includes('method: POST'));
  const keys = posts.map(step => step.match(/Idempotency-Key: ([^}]+)/)[1]);
  assert.equal(keys.length, 3);
  for (const key of keys) assert.match(key, opaque);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[0], keys[2]);
  const bodies = posts.map(step => step.split('        body:\n')[1].split('        expect:')[0]);
  assert.equal(bodies[0], bodies[1]);
  assert.match(bodies[0], /locale: en/);
  assert.match(bodies[2], /locale: fr/);
});

test('the application saves the key before sending and can retry a lost response', async t => {
  const cwd = mkdtempSync(join(tmpdir(), 'notice-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'headers'), 'X-Example: application\n');
  const calls = [];
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    calls.push({ key: req.headers['idempotency-key'], body, path: req.url, method: req.method });
    if (calls.length === 1) return res.destroy();
    res.writeHead(202).end();
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port;
  const revision = {
    recordId: 'original-record', revisionId: 'revision-2', createdAt: '2026-12-22T12:00:00Z',
    domainData: { holder: 'Amina Diallo', reference: 'SUR-0042', status: 'active' },
  };
  const send = (locale, data = revision, ...directory) => {
    const result = run('bash', [join(example, 'send-notice.sh'), url, 'headers', locale, ...directory],
      { cwd, env: { ...process.env, NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1' } });
    result.child.stdin.end(JSON.stringify({ items: [data] }));
    return result;
  };
  await assert.rejects(send('en'), { code: 52 });
  const stored = join(cwd, '.notice/request-en');
  const first = calls[0];
  assert.match(first.key, opaque);
  assert.equal(first.method, 'POST');
  assert.equal(first.path, '/v1/messages');
  assert.equal(readFileSync(stored + '.key', 'utf8').trim(), first.key);
  assert.equal(statSync(stored + '.key').mode & 0o077, 0);
  assert.equal(readFileSync(stored + '.json', 'utf8').trim(), first.body);
  assert.equal(JSON.parse(first.body).locale, 'en');
  await send('en');
  assert.deepEqual(calls[1], first);
  await assert.rejects(send('en', { ...revision, createdAt: '2026-12-23T12:00:00Z' }), /different request/);
  assert.equal(calls.length, 2);
  await send('en');
  assert.deepEqual(calls[2], first);
  await send('fr');
  await send('en', revision, 'another notice');
  assert.equal(JSON.parse(calls[3].body).locale, 'fr');
  assert.equal(calls[4].body, first.body);
  for (const { key } of calls) assert.match(key, opaque);
  assert.equal(new Set(calls.map(call => call.key)).size, 3);

  writeFileSync(stored + '.key', '');
  await assert.rejects(send('en'), /saved key/);
  await assert.rejects(send('en', {}, 'incomplete'), /latest revision/);
  assert.equal(calls.length, 5);
});

test('the documented commands send two identical English requests and one fresh French notice', async t => {
  const cwd = mkdtempSync(join(tmpdir(), 'notice-doc-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const readme = readFileSync(join(example, 'README.md'), 'utf8');
  const commands = readme.split('```sh\n').find(block => block.includes('bash send-notice.sh')).split('```')[0];
  writeFileSync(join(cwd, 'send-notice.sh'), readFileSync(join(example, 'send-notice.sh')));
  const stub = 'curl() { cat; printf "\\n"; }\nexport -f curl\n';
  const { stdout } = await run('bash', ['-euc', stub + commands], {
    cwd, env: { ...process.env, NOTIFICATIONS_URL: 'http://127.0.0.1:1', HEADER_FILE: 'mock' },
  });
  const calls = stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(calls.map(call => call.locale), ['en', 'en', 'fr']);
  assert.deepEqual(calls[0], calls[1]);
  assert.deepEqual(calls[2], { ...calls[0], locale: 'fr' });
});
