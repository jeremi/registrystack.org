import { people, productRules } from './licence-example.ts';
import { exampleText, excerpt, request } from '../lib/examples.ts';

const project = 'examples/licence-evidence/';
const source = (id: 'before' | 'after') => project + 'responses/ask-' + id + '.json';

export const sample = {
  ...productRules['evidence-gateway'],
  request: request(source('before'), people, ['requirement', 'purpose', 'subjects/*/selector/values']),
};

// The reference belongs to the question. It isn't in either signed answer.
export const licence: string = JSON.parse(exampleText(source('before'))).request.body.subjects[0].selector.values.reference;

function recorded(id: 'before' | 'after', label: string) {
  const { status, body } = JSON.parse(exampleText(source(id))).response;
  const { supportedValues, observedAt, issuedAt, validUntil } = JSON.parse(Buffer.from(body.payload, 'base64url').toString('utf8'));
  const value = supportedValues[0].value;
  if (typeof value !== 'boolean' || ![observedAt, issuedAt, validUntil].every(time => Number.isFinite(Date.parse(time)))) {
    throw new Error('Expected a dated licence answer in ' + source(id));
  }
  return { id, label, status, value, observedAt, issuedAt, validUntil };
}

export const answers = [recorded('before', 'Before review'), recorded('after', 'After update')];

// The journey records two successes. The timeout is a separate offline fixture.
const failure = excerpt(project + 'evidence/fixtures/licence-active.yaml', '- id: source-failure', 5);
const problem = failure.code.match(/sourceFailure: timeout\s+expected:\s+publicProblem: (\S+)\s+signed: false/);
if (!problem) throw new Error('Missing unsigned timeout in ' + failure.source);
export const timeout = { id: 'timeout', label: 'Source timeout', status: 503, problem: problem[1] };
