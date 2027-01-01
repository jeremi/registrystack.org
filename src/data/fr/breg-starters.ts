import { bregModels as models } from '../breg-starters.ts';
import type { Starter } from '../starters';

const titles: Record<string, string> = {
  'professional-licensing': 'Autorisations d’exercer',
  'business-register': 'Entreprises',
  'farmer-registry': 'Agriculteurs et exploitations',
  'health-facilities': 'Établissements de santé',
  'education-institutions': 'Établissements d’enseignement',
  'public-transport-stops': 'Arrêts de transport en commun',
};

export function bregModels(starters: readonly Starter[]) {
  return models(starters).map(model => ({ ...model, title: titles[model.id] }));
}
