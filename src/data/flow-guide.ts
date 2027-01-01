// The permit starter embeds products/flow/starters/permit, including the
// conflict example. The fixtures describe expected replies, not a live run.
export const permitRuns = [
  {
    id: 'approved', label: 'Approved', file: 'approved.json',
    review: 'approved', issue: 'committed', end: 'issued',
    detail: 'The register accepts the approval receipt and confirms the permit.',
  },
  {
    id: 'refused', label: 'Refused', file: 'refused.json',
    review: 'rejected', issue: null, end: 'refused',
    detail: 'The officer gives the reason “Venue unavailable”. Flow stops before asking the register to issue a permit.',
  },
  {
    id: 'conflict', label: 'File changed', file: 'conflict.json',
    review: 'approved', issue: 'conflict', end: 'application_changed',
    detail: 'The application changed after approval. The register reports a conflict and saves no permit.',
  },
] as const;

export const earlyEndings = [
  { file: 'missing.json', end: 'needs_information' },
  { file: 'unlisted.json', end: 'unlisted' },
] as const;

export const approvalInputs = [
  {
    id: 'application', label: 'Application', from: 'read.application', error: 'flow.mapping.origin',
    detail: 'This reference identifies what the officer reviewed. It cannot prove the officer approved it.',
  },
  {
    id: 'receipt', label: 'Review receipt', from: 'review.receipt', error: null,
    detail: 'The receipt comes from the approval step. The register still checks the request before it saves a permit.',
  },
] as const;

export const permitCommands = [
  'rstack flow init permits --template permit',
  'rstack flow inspect permits',
  'rstack flow check permits',
  'rstack flow test permits',
].join('\n');
