export const correctionSteps = [
  {
    id: 'brief',
    label: 'Request',
    title: 'Agree who can submit a correction',
    body: 'In Service Designer, staff ask AI to compare the proposed rule with the address form. Who can ask for a correction? The office decides that residents can request changes only to their own record.',
    owner: 'Civil registration office',
    document: 'Service brief',
    rows: [
      ['Keep', 'Correct a contact address'],
      ['Add', 'Correct a phone number'],
      ['Who can submit', 'Only the resident named on the record'],
    ],
  },
  {
    id: 'draft',
    label: 'Draft',
    title: 'Compare the draft with the current service',
    body: 'In Service Builder, developers use AI to draft the new field and its tests. Staff compare both versions and check that the same limits apply to phone numbers.',
    owner: 'Delivery team',
    document: 'Proposed changes',
    rows: [
      ['Version 4', 'Address only'],
      ['Version 5', 'Address or phone number'],
      ['Unchanged', 'Own record only'],
    ],
  },
  {
    id: 'tests',
    label: 'Tests',
    title: 'Check the requests the service should refuse',
    body: 'Staff try four requests with fictional records. Residents can request a correction to their own address or phone number. The form refuses requests to change a date of birth or someone else’s record.',
    owner: 'Registration staff',
    document: 'Test results for version 5',
    rows: [
      ['My phone number', 'Allowed'],
      ['My contact address', 'Allowed'],
      ['Someone else’s record', 'Refused'],
      ['Change my date of birth', 'Refused'],
    ],
  },
  {
    id: 'handover',
    label: 'Handover',
    title: 'Approve the release and keep the tests',
    body: 'All four results match the agreed rules. The office approves version 5. Its IT team releases the change and keeps the files and tests to use next time.',
    owner: 'Civil registration office',
    document: 'Release decision',
    rows: [
      ['Version 5', 'Approved'],
      ['Operator', 'The office’s IT team'],
      ['Handover', 'Service files, tests and instructions'],
    ],
  },
] as const;

export const securityReferences = [
  {
    label: 'Security model',
    href: 'https://docs.registrystack.org/security/',
    detail: 'Which checks the software makes and which controls your operator supplies.',
  },
  {
    label: 'Known limitations',
    href: 'https://docs.registrystack.org/explanation/known-limitations/',
    detail: 'Check the limits of the software against your service requirements.',
  },
  {
    label: 'Source code and releases',
    href: 'https://github.com/registrystack/registry-stack',
    detail: 'Inspect the open-source core and its release history on GitHub.',
  },
  {
    label: 'Release verification',
    href: 'https://github.com/registrystack/registry-stack/blob/main/release/VERIFY.md',
    detail: 'How to check a download against the signed checksums for its release.',
  },
] as const;
