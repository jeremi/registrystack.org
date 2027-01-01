import { samples } from './licence-example.ts';
import { exampleText, excerpt } from '../lib/examples.ts';

const project = 'examples/licence-register/';
const registry = project + 'registry/registry.yaml';

export const flowPreview = {
  id: 'workflows' as const, label: 'Workflows',
  // The Flow tutorial uses a Registry Stack checkout, outside the licence archive.
  command: 'rstack flow test products/flow/examples/renewal',
  href: 'https://docs.registrystack.org/start/flow/',
  description: 'Registry Flow is experimental. This separate example simulates a licence renewal in one office. Install Flow with rstack install flow and run the test from the matching Registry Stack source checkout. The licence download does not include this example.',
};

export const ruleTabs = [
  {
    id: 'records', label: 'Records',
    rule: excerpt(registry, 'recordTypes:', 8),
    description: 'The register accepts new licences. To edit an existing licence, the officer must propose a change.',
  },
  {
    id: 'permissions', label: 'Permissions',
    rule: excerpt(registry, 'officer:', 9),
    description: 'The officer can read a licence and its history. Even with permission to edit, the officer still needs a proposal.',
  },
  {
    id: 'reviews', label: 'Reviews',
    rule: samples.reviewRule.rules[0],
    description: 'One reviewer must approve the change. The officer who asked for it cannot act as the reviewer.',
  },
  flowPreview,
  {
    id: 'tests', label: 'Tests',
    rule: excerpt(project + 'journeys.yaml', '- id: read-history', 10),
    description: 'The test reads the licence history. It expects the new status to be active and the previous one to be suspended.',
  },
] as const;

// The downloadable tests can change independently of the recorded API tour.
const journey = exampleText(project + 'journeys.yaml');
function result<Step extends string>(step: Step, label: string) {
  const block = journey.split('- id: ' + step + '\n')[1]?.split('- id: ')[0];
  const match = block?.match(/expect:\s*\{?status: (\d{3})\b/);
  if (!match) throw new Error('Missing expected HTTP status for ' + step);
  return { id: step, label, status: Number(match[1]) };
}

export const expectedResults = [
  result('edit-the-record-directly', 'Direct edit refused'),
  result('approve-own-proposal', 'Self-approval refused'),
  result('colleague-approves', 'A colleague approves the request'),
  result('read-history', 'The register records the change'),
];
