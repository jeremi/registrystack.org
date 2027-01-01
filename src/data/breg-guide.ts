import { exampleText, excerpt, request, response } from '../lib/examples.ts';
import { clerk, firstStep, people, samples } from './licence-example.ts';

const solo = 'examples/first-step/registry.yaml';
const reviewed = 'examples/licence-register/registry/registry.yaml';
const files = 'examples/licence-register/responses/';

type Revision = {
  revisionId: string;
  domainData: { holder: string; profession: string; reference: string; status: string };
};

// Only the licence fields travel to the page. Display the timeline in order,
// and keep the API response in its original, newest-first order.
const historySource = files + 'read-history.json';
const items: Revision[] = JSON.parse(exampleText(historySource)).response.body.items;
export const revisions = items.map(({ revisionId, domainData }) => ({ revisionId, domainData })).reverse();
export const history = {
  request: request(historySource, people),
  responses: [response(historySource, ['items/*/domainData/status', 'items/*/revisionId'])],
};

const draft = files + 'propose-reinstatement.json';
export const proposal = {
  request: request(draft, people),
  responses: [response(draft, ['actionId', 'state'])],
};

const officerProfile = excerpt(solo, 'officer:', 8);
export const rules = [
  {
    id: 'records', label: 'Records', title: 'Give each record a route.',
    body: 'The licence record type has a route called licences. Use it to read Amina’s record. The response includes her licence fields in domainData.',
    rule: excerpt(solo, 'recordTypes:', 5),
  },
  {
    id: 'permissions', label: 'Permissions', title: 'Who can edit a licence?',
    body: 'The officer has permission to edit, but the record requires a proposal. Compare this with the read-only clerk from the AI exercise.',
    rule: officerProfile,
  },
  {
    id: 'validation', label: 'Validation', title: 'Decide which values belong.',
    body: 'The status field uses a vocabulary. Try a value against the list here. This checks only the status, without writing a record.',
    rule: excerpt(solo, 'vocabularies:', 3),
  },
  {
    id: 'actions', label: 'Actions', title: 'Define a change by name.',
    body: 'In the reviewed project, the officer supplies a licence and a reason. The reinstate-licence action specifies the new status.',
    rule: excerpt(reviewed, 'plan:', 8),
  },
  {
    id: 'proposals', label: 'Proposals', title: 'Start a proposal for review.',
    body: 'The request creates a draft. When the officer submits it, Registry Casework asks a colleague to decide. Approval alone leaves the licence suspended.',
    rule: excerpt(reviewed, 'execution:', 8),
  },
  {
    id: 'history', label: 'History', title: 'Check the revision before saving.',
    body: 'The register checks the approval and confirms that the licence has not changed since the proposal. Once it applies the change, an authorised reader can see both revisions.',
    rule: excerpt(reviewed, 'commitGuards:', 3),
  },
];

const clerkProfile = clerk.change.find(change => change.name === 'registry.yaml');
function operations(text?: string) {
  const grant = text?.match(/operations: \[[^\]]+\]/)?.[0];
  if (!grant) throw new Error('Missing profile operations in the licence exercise');
  return grant;
}
export const permissions = [
  { id: 'officer', name: 'Officer', operations: operations(officerProfile.code),
    read: firstStep.steps[1].status, edit: firstStep.steps[2].status, reason: 'A direct edit needs a proposal.' },
  { id: 'clerk', name: 'Clerk', operations: operations(clerkProfile?.text),
    read: clerk.steps[0].status, edit: clerk.steps[1].status, reason: 'The clerk has no edit permission.' },
];

const allowed: string[] = JSON.parse(exampleText(
  'examples/licence-register/casework/schemas/reinstate-licence.schema.json',
)).properties.currentStatus.enum;
export const statusChoices = [...allowed, 'pending'].map(value => ({ value, accepted: allowed.includes(value) }));

export const patchRule = excerpt(solo, 'mutationPolicy:', 2);
const observed = firstStep.failed.match(/observed (\d{3})\b/);
if (!observed) throw new Error('Missing HTTP status in the failed licence test');
export const policyRuns = [
  { id: 'required', label: 'Rule enabled', status: samples.refusedEdit.responses[0].status,
    output: firstStep.passed, result: 'Edit refused', note: 'The licence stays suspended. The test expected the register to refuse the edit.' },
  { id: 'removed', label: 'Rule removed', status: Number(observed[1]),
    output: firstStep.failed, result: 'Edit accepted', note: 'The officer can now make the licence active directly. The test catches the missing safeguard.' },
];
