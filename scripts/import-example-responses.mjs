#!/usr/bin/env node
// Replace the saved responses in examples/ with those of a new run.
//   node scripts/import-example-responses.mjs CAPTURE_DIR RELEASE
// CAPTURE_DIR holds licence-register/exchanges-1, licence-evidence and extras,
// each with one .http file per step. It also holds what the application sent
// and received for the letter and the notice:
//   letter/{request.json,headers.txt,missing-holder.txt,letter-page-1.png}
//   notice/{request-en,request-fr,request-other}.json
//   notice/{request-en,request-fr}.key (the synthetic idempotency keys)
//   list-licences.txt and output.txt (CLI and client output)
//   notice/{en-1,en-2,fr-1,other-content}.txt
// The project's journey file says who sends each request. The steps that are
// not in it name the person here. Only Content-Type survives the import.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [captures, release] = process.argv.slice(2);
if (!captures || !/^v\d+\.\d+\.\d+(?:-dev)?$/.test(release ?? '')) {
  console.error('Usage: node scripts/import-example-responses.mjs CAPTURE_DIR vX.Y.Z[-dev]');
  process.exit(1);
}

const register = 'licence-register/exchanges-1';
const steps = [
  ['licence-register', 'edit-the-record-directly', register],
  ['licence-register', 'propose-reinstatement', register],
  ['licence-register', 'approve-own-proposal', register],
  ['licence-register', 'colleague-approves', register],
  ['licence-register', 'read-history', register],
  ['licence-register', 'supervisor-reads-who-approved', 'extras',
    { by: 'supervisor', note: 'From a separate run that also named a supervisor for the team. This project names none.' }],
  ['licence-register', 'edit-the-record-directly', 'extras/control-no-policy',
    { save: 'edit-without-the-policy', by: 'officer', note: 'From a smaller project with the register only, without a mutationPolicy. This project keeps the policy and refuses the request.' }],
  ['licence-evidence', 'ask-before', 'licence-evidence', { decode: true }],
  ['licence-evidence', 'ask-after', 'licence-evidence', { decode: true }],
];

function message(text) {
  const [head, ...rest] = text.trim().split(/\n\n/);
  const [first, ...headers] = head.split('\n');
  const type = headers.find(line => /^content-type:/i.test(line))?.replace(/^[^:]+:\s*/, '');
  const body = rest.join('\n\n').trim();
  return { first, ...(type && { contentType: type }), body: body ? JSON.parse(body) : null };
}

function sender(project, step) {
  const [, after = ''] = readFileSync(resolve('examples', project, 'journeys.yaml'), 'utf8').split(`- id: ${step}\n`);
  const as = after.split('- id: ')[0].match(/^\s*as: (\S+)$/m)?.[1];
  if (!as) throw new Error(`${project}/journeys.yaml: no person for ${step}`);
  return as;
}

// Read everything before writing, so a missing capture leaves examples/ as it was.
const files = steps.map(([project, step, folder, { save = step, by, note, decode } = {}]) => {
  const names = readdirSync(join(captures, folder)).filter(name => new RegExp(`^\\d+-${step}\\.http$`).test(name));
  if (names.length !== 1) throw new Error(`${folder}: expected one capture of ${step}, found ${names.length}`);
  const [sent, received] = readFileSync(join(captures, folder, names[0]), 'utf8').split('----- response -----\n').map(message);
  const { first: line, ...request } = sent;
  const { first: outcome, ...response } = received;
  const [method, path] = line.split(' ');
  return [`${project}/responses/${save}.json`, {
    as: by ?? sender(project, step),
    ...(note && { note }),
    request: { method, path, ...request },
    response: { status: Number(outcome.split(' ')[1]), ...response },
    ...(decode && { decodedPayload: JSON.parse(Buffer.from(response.body.payload, 'base64url')) }),
  }];
});
files.push(['licence-evidence/responses/signing-key.json', {
  request: { method: 'GET', path: '/.well-known/evidence/jwks.json', body: null },
  response: { status: 200, contentType: 'application/jwk-set+json', body: JSON.parse(readFileSync(join(captures, 'licence-evidence/jwks.json'), 'utf8')) },
}]);

// The letter and the notice were sent with curl, which prints the answer only.
const captured = name => readFileSync(join(captures, name), 'utf8');
function answer(name) {
  const { first, ...response } = message(captured(name).replaceAll('\r', ''));
  return { status: Number(first.split(' ')[1]), ...response };
}
const post = (path, body) => ({ method: 'POST', path, contentType: 'application/json', body });
const letter = JSON.parse(captured('letter/request.json'));
const withoutHolder = Object.fromEntries(Object.entries(letter.data).filter(([key]) => key !== 'holder'));
files.push(['licence-letter/responses/make-the-letter.json', {
  as: sender('licence-letter', 'make-the-letter'),
  note: 'The response is a PDF. letter-page-1.png shows its only page.',
  request: post('/v1/render/reinstatement', letter),
  response: answer('letter/headers.txt'),
}], ['licence-letter/responses/missing-holder.json', {
  as: sender('licence-letter', 'missing-holder'),
  request: post('/v1/render/reinstatement', { ...letter, data: withoutHolder }),
  response: answer('letter/missing-holder.txt'),
}]);
// Preserve the two random keys that send-notice.sh used, including retries.
const keys = Object.fromEntries(['en', 'fr'].map(locale => {
  const key = captured(`notice/request-${locale}.key`).trim();
  if (!/^[a-f0-9]{32}$/.test(key)) throw new Error(`Invalid ${locale} notice idempotency key`);
  return [locale, key];
}));
if (keys.en === keys.fr) throw new Error('Each notice requires its own idempotency key');
for (const [step, locale, file, body = locale] of [
  ['send-in-english', 'en', 'en-1'], ['repeat-the-request', 'en', 'en-2'], ['send-in-french', 'fr', 'fr-1'],
  ['same-key-other-content', 'en', 'other-content', 'other'],
]) {
  const { method, path, ...sent } = post('/v1/messages', JSON.parse(captured(`notice/request-${body}.json`)));
  files.push([`licence-notice/responses/${step}.json`, {
    as: body === 'other' ? 'application' : sender('licence-notice', step),
    request: { method, path, idempotencyKey: keys[locale], ...sent },
    response: answer(`notice/${file}.txt`),
  }]);
}
const list = captured('list-licences.txt');
const output = captured('output.txt');
const history = files.find(([name]) => name.endsWith('/read-history.json'))[1].response.body.items;

if (!list.includes(history[0].recordId)) throw new Error('Licence list does not match the recorded review');
if (!/^(?:SUR-004[23] (?:active|suspended)\n){2}proposal [a-f0-9-]{36} submitted\n?$/.test(output)) {
  throw new Error('Unexpected client output');
}
for (const project of ['licence-letter', 'licence-notice']) mkdirSync(resolve('examples', project, 'responses'), { recursive: true });
copyFileSync(join(captures, 'letter/letter-page-1.png'), resolve('examples/licence-letter/responses/letter-page-1.png'));
writeFileSync(resolve('examples/licence-register/responses/list-licences.txt'), list);
writeFileSync(resolve('examples/licence-client/output.txt'), output);
for (const [name, content] of files) writeFileSync(resolve('examples', name), JSON.stringify(content, null, 2) + '\n');
writeFileSync(resolve('examples/licence-register/responses/captured.json'),
  JSON.stringify({ release, date: history[0].createdAt.slice(0, 10) }) + '\n');
console.log(`Saved ${files.length} exchanges from ${release}.`);
