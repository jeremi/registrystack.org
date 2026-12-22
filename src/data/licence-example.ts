import type { ProductKey } from './product-guides.ts';
import { quickstart } from './quickstart.ts';
import { changes, decodedAnswer, exampleHref, exampleText, removal, excerpt, request as savedRequest, response, type Sample } from '../lib/examples.ts';

// One surveyor's licence register. The files and the captured exchanges live
// in examples/. Name the fields to show here. Never retype a value.
const register = 'examples/licence-register/';
const evidence = 'examples/licence-evidence/';
const letter = 'examples/licence-letter/';
const notice = 'examples/licence-notice/';
const saved = (name: string) => register + 'responses/' + name + '.json';

/** Who sends each request, by the name in the journey file. */
export const people: Record<string, string> = {
  officer: 'the officer',
  colleague: 'the colleague',
  supervisor: 'a supervisor',
  application: 'your application',
  'planning-office': 'the planning office',
};
const request = (source: string, fields?: string[]) => savedRequest(source, people, fields);

export const exampleFolder = exampleHref('examples/licence-register', 'tree');
/** The register, the review and the signed answer in one project. */
export const evidenceFolder = exampleHref('examples/licence-evidence', 'tree');

const reviewRule = excerpt(register + 'casework/casework.yaml', 'stages:', 6);
const ownReview = {
  request: request(saved('approve-own-proposal')),
  responses: [response(saved('approve-own-proposal'), ['code', 'detail'])],
};
const answer = ['validUntil', 'supportedValues/*/value'];

export const samples = {
  reviewRule: { rules: [reviewRule] },
  ownReview,
  approval: { request: request(saved('colleague-approves')), responses: [response(saved('colleague-approves'))] },
  history: {
    request: request(saved('read-history')),
    responses: [response(saved('read-history'), [
      'items/*/revisionId', 'items/*/createdAt', 'items/*/domainData/status', 'items/*/proposal/actionId',
    ])],
  },
  directEdit: {
    rules: [excerpt(register + 'registry/registry.yaml', 'mutationPolicy:', 2)],
    request: request(saved('edit-the-record-directly')),
    responses: [response(saved('edit-the-record-directly'), ['code', 'detail'])],
  },
  // From the same register as the list on Get started.
  refusedEdit: {
    request: request('examples/first-step/responses/edit-the-record-directly.json'),
    responses: [response('examples/first-step/responses/edit-the-record-directly.json', ['code', 'detail'])],
  },
  proposal: {
    rules: [excerpt(register + 'registry/registry.yaml', 'effects:', 6)],
    request: request(saved('propose-reinstatement')),
    responses: [response(saved('propose-reinstatement'), ['actionId', 'state'])],
  },
  selfReview: { rules: [reviewRule], ...ownReview },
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
  licenceFunction: { rules: [excerpt(evidence + 'evidence/functions/licence-active.rhai', 'fn derive(facts, selectors, context) {', 4)] },
  letter: {
    request: request(letter + 'responses/make-the-letter.json'),
    responses: [response(letter + 'responses/make-the-letter.json')],
    page: {
      source: letter + 'responses/letter-page-1.png',
      alt: 'One-page letter titled Licence reinstated, addressed to Amina Diallo, for licence SUR-0042, active from 22 December 2026.',
    },
  },
  letterTemplate: { rules: [excerpt(letter + 'templates/reinstatement.typ', 'Dear #d.holder,', 11)] },
  missingHolder: {
    request: request(letter + 'responses/missing-holder.json'),
    responses: [response(letter + 'responses/missing-holder.json', ['code', 'pointers'])],
  },
  notice: {
    request: request(notice + 'responses/send-in-english.json', ['to', 'template', 'locale', 'data']),
    responses: [
      response(notice + 'responses/send-in-english.json', ['id', 'status'], 'First answer'),
      response(notice + 'responses/repeat-the-request.json', ['id', 'status'], 'Second answer'),
    ],
  },
  noticeTexts: {
    rules: [
      excerpt(notice + 'templates/licence-reinstated/1/en/text.j2', 'Hello {{ holder }},', 5),
      excerpt(notice + 'templates/licence-reinstated/1/fr/text.j2', 'Bonjour {{ holder }},', 5),
    ],
  },
} satisfies Record<string, Sample>;

interface ProductSample { title: string; sample: Sample; note: string; limit?: string }

/** The samples on each English product page. The first sits in the opening. */
export const productSamples: Record<ProductKey, [ProductSample, ...ProductSample[]]> = {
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
  render: [
    {
      title: 'What does the holder receive?',
      sample: samples.letter,
      note: 'Your application asks for the letter and sends the data. Select the page to see all of it.',
    },
    {
      title: 'The template is a text file.',
      sample: samples.letterTemplate,
      note: 'Templates use Typst. With the same template, data, issue time and Render version, the unsigned file is the same, byte for byte.',
    },
    {
      title: 'What if the name is missing?',
      sample: samples.missingHolder,
      note: 'A template never prints with a gap. The data must match its schema.',
    },
  ],
  messaging: [
    {
      title: 'What if the reply gets lost?',
      sample: samples.notice,
      note: 'Your application did not get the first answer, so it sends the same request with the same key. Both answers have the same `id`, so there is one notice. Messaging remembers a key for seven days by default.',
    },
    {
      title: 'One template, two languages.',
      sample: samples.noticeTexts,
      note: 'The caller picks the language and sends the data. It cannot change the wording.',
      limit: 'A provider that accepts a message gives no proof that the person read it. With SMTP, you get no delivery report.',
    },
  ],
};

export const exampleFolders = ['first-step', 'licence-register', 'licence-evidence', 'licence-letter', 'licence-notice', 'licence-client'] as const;

/** Get the projects in examples/ with one command. The build makes the archive. */
export const getExamples = 'curl -fsSL \\\n  https://registrystack.org/examples/licence.tar.gz |\n  tar -xz';

const run = (folder: typeof exampleFolders[number], journey: string, products: string[], title: string, body: string) => ({
  folder,
  title,
  body,
  products,
  docker: !products.includes('render'),
  commands: `${getExamples}\ncd licence/${folder}\nrstack dev start .`,
  // The line that a passing run prints. The name comes from the journey file.
  result: `Journey ${excerpt(`examples/${folder}/journeys.yaml`, `- id: ${journey}`, 1).code.replace('- id: ', '')} passed`,
});

/** The project that each English product page runs. */
export const runs: Record<ProductKey, ReturnType<typeof run>> = {
  'base-registry': run('first-step', 'first-licence', ['breg'], 'Run this register.', 'It registers a licence, then tries to edit it directly.'),
  casework: run('licence-register', 'reinstate-a-licence', ['breg', 'casework'], 'Run the whole review.', 'The officer is refused, a colleague approves, and the register applies the change.'),
  'evidence-gateway': run('licence-evidence', 'reinstate-a-licence', ['breg', 'casework', 'evidence'], 'Ask before and after.', 'The same question returns false, then true once a colleague approves.'),
  render: run('licence-letter', 'reinstatement-letter', ['render'], 'Make the letter.', 'The start-up test requests the letter and checks the answer.'),
  messaging: run('licence-notice', 'tell-the-holder', ['messaging'], 'Send the notice.', 'It goes to a test gateway on your computer. No real message leaves it.'),
};

const first = 'examples/first-step/';
const firstOutput = (name: string) => exampleText(first + 'responses/' + name + '.txt');

/** Get started: the first project, its rule and what each run prints. */
export const firstStep = {
  steps: [
    { status: 201, id: 'register-licence', text: 'The officer registers a licence.' },
    { status: 200, id: 'read-licence', text: 'The officer reads it. It is suspended.' },
    { status: 400, id: 'edit-the-record-directly', text: 'The officer tries to make it active. The register refuses.' },
  ],
  rule: removal(excerpt(first + 'registry.yaml', 'mutationPolicy:', 2)),
  passed: firstOutput('start'),
  failed: firstOutput('start-without-the-rule'),
  list: firstOutput('list-licences'),
};

/** Build with AI: the change that the prompt asks for, and how its test can fail. */
export const clerk = {
  prompt: 'In this licence register, add a clerk who can read licences and cannot change them. Follow the way the officer is set up in registry.yaml, service.yaml and dev.yaml. Then add two steps to journeys.yaml: the clerk reads the licence and gets 200, and the clerk tries to edit it and gets 403 with the code profile.not-authorized. Use the sample data. Show me the changes before you write them.',
  change: changes(first + 'responses/add-a-clerk.diff'),
  mistake: changes(first + 'responses/let-the-clerk-edit.diff'),
  steps: [
    { status: 200, id: 'clerk-reads-licence', text: 'The clerk reads the licence.' },
    { status: 403, id: 'clerk-tries-to-edit', text: 'The clerk tries to edit it. The register refuses.' },
  ],
  passed: firstOutput('start'),
  failed: firstOutput('start-when-the-clerk-may-edit'),
};

const programs = 'examples/licence-client/';
const version = quickstart.release.slice(1);

/** Client SDKs: two programs that do the same, and the commands to run them. */
export const client = {
  node: exampleText(programs + 'reinstate.mjs'),
  python: exampleText(programs + 'reinstate.py'),
  output: exampleText(programs + 'output.txt'),
  /** The licences after the review, before the program runs. */
  list: exampleText(register + 'responses/list-licences.txt'),
  start: runs.casework.commands,
  connect: 'source ../licence-client/connect.sh\ncd ../licence-client',
  runNode: `npm --prefix . install @registrystack/client-node@${version}\nnode reinstate.mjs`,
  runPython: `uv venv &&\n  uv pip install registry-stack-client==${version}\nuv run --no-project python reinstate.py`,
};

const needs = (key: keyof typeof runs) => [...(runs[key].docker ? ['Docker'] : []), ...runs[key].products].join(' · ');

/** Every folder in the archive, for the Examples page. */
export const exampleRows = [
  {
    folder: 'first-step', title: 'Refuse a direct edit.', href: '/products/base-registry/', needs: needs('base-registry'),
    body: 'An officer registers a licence, then tries to edit it. The register refuses.',
  },
  {
    folder: 'licence-register', title: 'Approve a change.', href: '/products/casework/', needs: needs('casework'),
    body: 'The officer asks to reinstate the licence. A colleague approves, and the register applies the change.',
  },
  {
    folder: 'licence-evidence', title: 'Answer a question.', href: '/products/evidence-gateway/', needs: needs('evidence-gateway'),
    body: 'A planning office asks if the licence is active. The signed answer is false, then true.',
  },
  {
    folder: 'licence-letter', title: 'Make the letter.', href: '/products/render/', needs: needs('render'),
    body: 'Render fills in a template with the details of the licence and returns a PDF.',
  },
  {
    folder: 'licence-notice', title: 'Send the notice.', href: '/products/messaging/', needs: needs('messaging'),
    body: 'The notice goes to a test gateway on your computer. No real message leaves it.',
  },
  {
    folder: 'licence-client', title: 'Ask from your app.', href: '/clients/',
    needs: 'licence-register, running · Docker · jq · Node.js or Python',
    body: 'A Node.js or Python program asks to reinstate a suspended licence.',
  },
];

/** One licence through the five components, for the Products page. */
export const licenceStory: { key: ProductKey; title: string; body: string; route: string }[] = [
  {
    key: 'base-registry', title: 'Keep the record',
    body: 'The register refuses a direct edit. The change needs a proposal.',
    route: 'POST /v1/actions/{action}/proposals',
  },
  {
    key: 'casework', title: 'Review the change',
    body: 'A colleague approves. The officer who asked cannot.',
    route: 'POST /v1/review-tasks/{task_id}/decisions',
  },
  {
    key: 'evidence-gateway', title: 'Answer a question',
    body: 'A planning office asks if the licence is active. It gets a signed yes or no.',
    route: 'POST /v1/evidence',
  },
  {
    key: 'render', title: 'Write the letter',
    body: 'Your application requests a PDF from the updated licence.',
    route: 'POST /v1/render/{documentType}',
  },
  {
    key: 'messaging', title: 'Tell the holder',
    body: 'Your application sends one notice in the holder’s language.',
    route: 'POST /v1/messages',
  },
];
