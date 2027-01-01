import { exampleText } from '../lib/examples.ts';

const saved = (name: string) => JSON.parse(exampleText('examples/licence-register/responses/' + name + '.json'));
const { input } = saved('propose-reinstatement').request.body;
const before = saved('read-history').response.body.items.find(
  (item: { revisionId: string }) => item.revisionId === '1',
);
if (!before || before.recordId !== input.licence) throw new Error('Missing licence before reinstatement');

function field(key: string, label: string, value: string) {
  if (!value) throw new Error('Missing licence review value for ' + key);
  return { key, label, value };
}

// Compare two designs using the same sample values. Neither is a captured reviewer screen.
const holder = field('holder', 'Holder', before.domainData.holder);
const reference = field('reference', 'Licence number', before.domainData.reference);
const status = field('currentStatus', 'Status', before.domainData.status);
const reason = field('reason', 'Reason', input.reason);

export const identifiers = [holder, reference];
export const reviewDesigns = [
  {
    id: 'current', label: 'Current design', fields: [holder, status, reason],
    note: 'The review includes the holder’s name. The licence number stays in the register.',
  },
  {
    id: 'proposed', label: 'Proposed change', fields: [reference, status, reason],
    note: 'The reviewer would see the licence number in place of the name. The record stays the same.',
  },
];

export const designBrief = `In reinstate-licence, show the licence number instead of the holder’s name in the review. Keep the status and reason. Leave the licence record and approval rule unchanged.

Propose a diff for reviewContext and readableContextFields in registry/registry.yaml. Explain how to update the Casework schema and its contract. Propose a test that the review includes reference and omits holder. Show your plan before editing any files.`;
