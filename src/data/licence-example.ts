import { decodedAnswer, exampleHref, excerpt, request as savedRequest, response, type Sample } from '../lib/examples.ts';

// One surveyor's licence register. The files and the captured exchanges live
// in examples/. Name the fields to show here. Never retype a value.
const register = 'examples/licence-register/';
const evidence = 'examples/licence-evidence/';
const saved = (name: string) => register + 'responses/' + name + '.json';

/** Who sends each request, by the name in the journey file. */
export const people: Record<string, string> = {
  officer: 'the officer',
  colleague: 'the colleague',
  supervisor: 'a supervisor',
  'planning-office': 'the planning office',
};
const request = (source: string, fields?: string[]) => savedRequest(source, people, fields);

export const exampleFolder = exampleHref('examples/licence-register', 'tree');

const reviewRule = excerpt(register + 'casework/casework.yaml', 'stages:', 6);
const ownReview = {
  request: request(saved('approve-own-proposal')),
  responses: [response(saved('approve-own-proposal'), ['code', 'detail'])],
};
const answer = ['validUntil', 'supportedValues/*/value'];

export const samples = {
  reviewRule: { rule: reviewRule },
  ownReview,
  approval: { request: request(saved('colleague-approves')), responses: [response(saved('colleague-approves'))] },
  history: {
    request: request(saved('read-history')),
    responses: [response(saved('read-history'), [
      'items/*/revisionId', 'items/*/createdAt', 'items/*/domainData/status', 'items/*/proposal/actionId',
    ])],
  },
  directEdit: {
    rule: excerpt(register + 'registry/registry.yaml', 'mutationPolicy:', 2),
    request: request(saved('edit-the-record-directly')),
    responses: [response(saved('edit-the-record-directly'), ['code', 'detail'])],
  },
  proposal: {
    rule: excerpt(register + 'registry/registry.yaml', 'effects:', 6),
    request: request(saved('propose-reinstatement')),
    responses: [response(saved('propose-reinstatement'), ['actionId', 'state'])],
  },
  selfReview: { rule: reviewRule, ...ownReview },
  reviewer: {
    request: request(saved('supervisor-reads-who-approved')),
    responses: [response(saved('supervisor-reads-who-approved'), [
      'actor/subject', 'decision', 'decisionReceipt/outcomeLabel', 'occurredAt',
    ])],
  },
  licenceCheck: {
    request: request(evidence + 'responses/ask-before.json', [
      'requirement', 'purpose', 'subjects/*/selector/values/reference',
    ]),
    responses: [
      decodedAnswer(evidence + 'responses/ask-before.json', answer, 'Before the approval'),
      decodedAnswer(evidence + 'responses/ask-after.json', answer, 'After the approval'),
    ],
  },
  licenceFunction: { rule: excerpt(evidence + 'evidence/functions/licence-active.rhai', 'fn derive(facts, selectors, context) {', 4) },
} satisfies Record<string, Sample>;

interface ProductSample { title: string; sample: Sample; note: string; limit?: string }

/** The two samples on each English product page. The first sits in the opening. */
export const productSamples: Record<string, [ProductSample, ProductSample] | undefined> = {
  'base-registry': [
    {
      title: 'Can an officer edit this licence directly?',
      sample: samples.directEdit,
      note: 'The officer has permission to edit licences. The register still refuses, because this record type requires a proposal. In this release the message is generic, so check the policy first. Remove these two lines and the same request returns 200.',
    },
    {
      title: 'Propose the change instead.',
      sample: samples.proposal,
      note: 'The proposal starts as a draft. It waits for a review once the officer submits it. The licence stays suspended until a colleague approves.',
      limit: 'This rule covers edits. An officer can still register a licence that is already active. To cover new licences too, require a proposal for them and add an action that creates them.',
    },
  ],
  casework: [
    {
      title: 'Can the officer approve their own request?',
      sample: samples.selfReview,
      note: 'One person must approve, and it cannot be the person who asked.',
    },
    {
      title: 'Who approved it?',
      sample: samples.reviewer,
      note: 'Only a supervisor of that queue’s team can look up the reviewer. The example files name no supervisor, so this answer comes from a copy that does.',
    },
  ],
  'evidence-gateway': [
    {
      title: 'Is this licence active?',
      sample: samples.licenceCheck,
      note: 'The answers are signed. You can check them with the key at `GET /.well-known/evidence/jwks.json`. Agree on the key with the register owner in advance. Check the issuer, audience and expiry as well as the signature.',
    },
    {
      title: 'The rule is a function you can read.',
      sample: samples.licenceFunction,
      note: 'It reads the status stored in the register. The answer is valid for five minutes.',
    },
  ],
};
