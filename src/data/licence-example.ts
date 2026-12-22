import type { ProductKey } from './product-guides.ts';
import { quickstart } from './quickstart.ts';
import { changes, exampleHref, exampleText, removal, excerpt, request as savedRequest, response, type Rule, type Sample } from '../lib/examples.ts';

// One surveyor's licence register. The files and the captured exchanges live
// in examples/. Name the fields to show here. Never retype a value.
const register = 'examples/licence-register/';

/** Who sends each request, by the name in the journey file. */
export const people: Record<string, string> = {
  officer: 'the officer',
  colleague: 'the colleague',
  supervisor: 'a supervisor',
  application: 'your application',
  'planning-office': 'the planning office',
};
const request = (source: string, fields?: string[]) => savedRequest(source, people, fields);

/** The register, the review and the signed answer in one project. */
export const evidenceFolder = exampleHref('examples/licence-evidence', 'tree');

const reviewRule = excerpt(register + 'casework/casework.yaml', 'stages:', 6);

export const samples = {
  reviewRule: { rules: [reviewRule] },
  // From the same register as the list on Get started.
  refusedEdit: {
    request: request('examples/first-step/responses/edit-the-record-directly.json'),
    responses: [response('examples/first-step/responses/edit-the-record-directly.json', ['code', 'detail'])],
  },
} satisfies Record<string, Sample>;

/** The one sample on each English product page. */
export const productRules: Record<ProductKey, { rules: Rule[] }> = {
  'base-registry': { rules: [excerpt(register + 'registry/registry.yaml', 'mutationPolicy:', 2)] },
  casework: { rules: [reviewRule] },
  'evidence-gateway': { rules: [excerpt('examples/licence-evidence/evidence/functions/licence-active.rhai', 'fn derive(facts, selectors, context) {', 4)] },
  render: { rules: [excerpt('examples/licence-letter/templates/reinstatement.typ', 'Dear #d.holder,', 3)] },
  messaging: { rules: [excerpt('examples/licence-notice/templates/licence-reinstated/1/en/text.j2', 'Hello {{ holder }},', 5)] },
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

/** What the planning office learned after the review, from the signed answer. */
const answer = JSON.parse(exampleText('examples/licence-evidence/responses/ask-after.json')).response.body.payload;
export const signedAnswer: boolean = JSON.parse(Buffer.from(answer, 'base64url').toString('utf8')).supportedValues[0].value;

/** The same licence as the people in the example see it, before any code. */
export const licenceScreens = [
  {
    title: 'The surveyor asks.', show: 'request', by: ['base-registry'],
    text: 'Amina asks for the licence to be reinstated. It stays suspended while the request waits.',
  },
  {
    title: 'An officer decides.', show: 'review', by: ['casework'],
    text: 'The request reaches the licensing team. An officer approves it or sends it back.',
  },
  {
    title: 'The register changes.', show: 'record', by: ['base-registry'],
    text: 'The licence is active again. The register keeps what it said before, and when it changed.',
  },
  {
    title: 'Another office checks.', show: 'answer', by: ['evidence-gateway'],
    text: 'Before accepting a plan, the planning office asks one question. It gets a signed answer and never sees the rest of the record.',
  },
  {
    title: 'The letter goes out.', show: 'letter', by: ['render', 'messaging'],
    text: 'The licence details fill in a letter for Amina. A notice can follow by message.',
  },
] as const satisfies readonly { title: string; show: string; by: readonly ProductKey[]; text: string }[];

/** Every folder in the archive, for the Examples page. */
export const exampleRows = [
  {
    folder: 'first-step', title: 'Keep a register.', href: '/products/base-registry/', needs: needs('base-registry'),
    body: 'An officer registers a licence and reads it back. A direct edit is refused, because a change needs a request.',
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
