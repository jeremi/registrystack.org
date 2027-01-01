// The three Designer test cases in the order shown in the specification.
export const outcomes = ['confirmed', 'disputed', 'missing'] as const;
export type Outcome = typeof outcomes[number];
export type Step = 'configuration' | 'applicant' | 'officer' | 'pending' | 'issued' | 'licence' | 'public';

export const publicEntry = {
  Pharmacy: 'Lydessa Hill Pharmacy',
  Site: '5 Hill Street',
  Term: '1 January to 31 December 2027',
} as const;

export function serviceStep(outcome: Outcome, step: Step, action: string): Step {
  switch (step) {
    case 'configuration':
      if (action === 'try') return 'applicant';
      break;
    case 'applicant':
      if (action === 'back') return 'configuration';
      if (action === 'submit') return 'officer';
      break;
    case 'officer':
      if (action === 'back') return 'applicant';
      if (action === 'approve' && outcome === 'confirmed') return 'issued';
      if (action === 'ask' && outcome !== 'confirmed') return 'pending';
      break;
    case 'pending':
      if (action === 'back') return 'officer';
      break;
    case 'issued':
      if (action === 'public' || action === 'licence') return action;
      break;
    case 'licence':
    case 'public':
      if (action === 'back') return 'issued';
      break;
  }
  return step;
}
