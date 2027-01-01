import { people, productRules } from './licence-example.ts';
import { platformParts } from './platform.ts';
import { exampleText, excerpt, request, response, type Rule } from '../lib/examples.ts';

const register = 'examples/licence-register/';
const evidence = 'examples/licence-evidence/responses/ask-';

function call(key: keyof typeof productRules, source: string, fields: {
  request?: string[];
  response?: string[];
  rules?: Rule[];
} = {}) {
  const part = platformParts.find(item => item.key === key);
  if (!part) throw new Error('Missing product for licence example: ' + key);
  return {
    part,
    sample: {
      rules: fields.rules ?? productRules[key].rules,
      request: request(source, people, fields.request),
      // Evidence shows the decoded value in place of the signed envelope.
      responses: key === 'evidence-gateway' ? [] : [response(source, fields.response)],
    },
  };
}

function check(id: 'before' | 'after', label: string) {
  const { status, body } = JSON.parse(exampleText(evidence + id + '.json')).response;
  const { supportedValues } = JSON.parse(Buffer.from(body.payload, 'base64url').toString('utf8'));
  const value = supportedValues[0].value;
  if (typeof value !== 'boolean') throw new Error('Expected a yes or no answer for ' + id);
  return { id, label, status, value };
}

export const stages = [
  {
    label: 'Request', title: 'An officer proposes reinstatement',
    body: 'The register requires a proposal to change a licence. The officer creates this draft, then submits it for review. Amina’s licence stays suspended.',
    calls: [call('base-registry', register + 'responses/propose-reinstatement.json', {
      response: ['actionId', 'state'],
    })],
  },
  {
    label: 'Review', title: 'A second officer approves',
    body: 'The officer who submitted the proposal cannot approve it. A colleague records the decision in Casework. The decision alone leaves the register unchanged.',
    calls: [call('casework', register + 'responses/colleague-approves.json')],
  },
  {
    label: 'Register', title: 'The register checks and applies the change',
    body: 'The register checks the approval and makes sure the licence hasn’t changed since the proposal. It reinstates the licence. The history request confirms the new status and shows both revisions, newest first.',
    calls: [call('base-registry', register + 'responses/read-history.json', {
      response: ['items/*/domainData/status', 'items/*/revisionId'],
      rules: [excerpt(register + 'registry/registry.yaml', 'commitGuards:', 3)],
    })],
  },
  {
    label: 'Verify', title: 'Is licence SUR-0042 active?',
    body: 'The planning office checks before approval and again after the register applies the change. It gets a signed answer each time without seeing the rest of Amina’s record.',
    calls: [call('evidence-gateway', evidence + 'before.json', {
      request: ['requirement', 'subjects/*/selector/values'],
    })],
    checks: [check('before', 'Before approval'), check('after', 'After reinstatement')],
  },
  {
    label: 'Notify', title: 'The application requests a PDF and a separate notice',
    body: 'The first request returns a PDF letter without a digital seal. The second queues an email for a local test gateway. The 202 response leaves delivery unconfirmed.',
    calls: [
      call('render', 'examples/licence-letter/responses/make-the-letter.json', { request: ['data/reference', 'data/status'] }),
      call('messaging', 'examples/licence-notice/responses/send-in-english.json', {
        request: ['template', 'locale'], response: ['status'],
      }),
    ],
  },
];
