import { exampleText, excerpt, request, response } from '../lib/examples.ts';
import { people, productRules } from './licence-example.ts';
import { history, revisions } from './breg-guide.ts';

const project = 'examples/licence-register/';
const files = project + 'responses/';
const claim = files + 'approve-own-proposal.json';
const approval = files + 'colleague-approves.json';
const proposal = JSON.parse(exampleText(files + 'propose-reinstatement.json'));
const [before, after] = revisions;

export const licence = {
  holder: before.domainData.holder,
  reference: before.domainData.reference,
  reason: proposal.request.body.input.reason as string,
  current: before.domainData.status,
  proposed: after.domainData.status,
};

// The refusal happened at claim, before the officer could send a decision.
// Only the register's history shows whether the licence actually changed.
export const reviewSteps = [
  {
    id: 'claim', label: 'Claim task', title: 'The requester cannot claim the task',
    body: 'Both officers belong to the licensing team. This stage requires one approval and excludes the officer who submitted the proposal. The task stays open for a colleague.',
    sample: {
      ...productRules.casework,
      request: request(claim, people),
      responses: [response(claim, ['code', 'failedCheck'])],
    },
  },
  {
    id: 'decision', label: 'Record decision', title: 'A second officer approves',
    body: 'An authorised colleague claims the same task and chooses “Reinstate the licence”. The 204 response confirms that Casework recorded the decision. Check the register to see whether the licence changed.',
    sample: {
      rules: [excerpt(project + 'casework/casework.yaml', 'outcomes:', 6)],
      request: request(approval, people),
      responses: [response(approval)],
    },
  },
  {
    id: 'history', label: 'Check register', title: 'Base Registry Engine applies the change',
    body: 'The register checks the approval and makes sure the licence still matches the revision the officer submitted. It then reinstates the licence. The history shows the newest revision first.',
    sample: {
      rules: [excerpt(project + 'registry/registry.yaml', 'commitGuards:', 3)],
      ...history,
    },
  },
];
