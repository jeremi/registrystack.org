import type { licenceScreens } from './licence-example.ts';

type Visual = (typeof licenceScreens)[number]['show'];

// The longer walkthrough on Examples owns the order, pictures and products.
export const tour = {
  request: {
    label: 'Request',
    title: 'Amina asks to reinstate her licence',
    body: 'An officer proposes the change on her behalf. Amina can follow the request while her licence stays suspended.',
  },
  review: {
    label: 'Review',
    title: 'A second officer decides',
    body: 'The first officer cannot approve their own request. A colleague reviews it and approves. That decision alone leaves the register unchanged.',
  },
  record: {
    label: 'Register',
    title: 'The register checks the approval',
    body: 'The register checks that no one has changed the licence since the proposal. It marks the licence active and keeps the previous version.',
  },
  answer: {
    label: 'Verify',
    title: 'The planning office checks one fact',
    body: 'Before accepting a plan, the office asks if Amina’s licence is active. It gets a signed answer without seeing the rest of her record.',
  },
  letter: {
    label: 'Notify',
    title: 'The licence office prepares a letter',
    body: 'The application requests a PDF for Amina. It can also ask a provider to send a separate notice. The exercise uses a local test gateway.',
  },
} as const satisfies Record<Visual, { label: string; title: string; body: string }>;
