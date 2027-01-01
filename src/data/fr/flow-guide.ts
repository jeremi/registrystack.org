import { permitRuns as runs, approvalInputs as inputs } from '../flow-guide.ts';

const scenarios = {
  approved: {
    label: 'Accord',
    detail: 'Le registre accepte le justificatif de la décision et confirme la délivrance de l’autorisation.',
  },
  refused: {
    label: 'Refus',
    detail: 'L’agent refuse la demande car la salle est indisponible. Flow s’arrête sans solliciter le registre.',
  },
  conflict: {
    label: 'Dossier modifié',
    detail: 'La demande a changé depuis l’accord de l’agent. Le registre signale un conflit et n’enregistre aucune autorisation.',
  },
};

const sources = {
  application: {
    label: 'Demande',
    detail: 'La référence indique quelle demande l’agent a examinée. Elle ne prouve pas qu’il l’a approuvée.',
  },
  receipt: {
    label: 'Justificatif',
    detail: 'Le justificatif provient de l’étape d’approbation. Le registre vérifie encore la demande avant d’enregistrer l’autorisation.',
  },
};

export const permitRuns = runs.map(run => ({ ...run, ...scenarios[run.id] }));
export const approvalInputs = inputs.map(input => ({ ...input, ...sources[input.id] }));
