#!/usr/bin/env node
// Replace the saved responses in examples/ with those of a new run.
//   node scripts/import-example-responses.mjs CAPTURE_DIR RELEASE
// CAPTURE_DIR holds licence-register/exchanges-1, licence-evidence and extras,
// each with one .http file per step. The project's journey file says who sends
// each request. Two steps are not in it, so they name the person here. Only Content-Type survives the import.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [captures, release] = process.argv.slice(2);
if (!captures || !/^v\d+\.\d+\.\d+$/.test(release ?? '')) {
  console.error('Usage: node scripts/import-example-responses.mjs CAPTURE_DIR vX.Y.Z');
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
const history = files.find(([name]) => name.endsWith('/read-history.json'))[1].response.body.items;

for (const [name, content] of files) writeFileSync(resolve('examples', name), JSON.stringify(content, null, 2) + '\n');
writeFileSync(resolve('examples/licence-register/responses/captured.json'),
  JSON.stringify({ release, date: history[0].createdAt.slice(0, 10) }) + '\n');
console.log(`Saved ${files.length} exchanges from ${release}.`);
