import type { Locale } from '../i18n.ts';
import { isArchiveOnlyStarter, marketplaceCollectionHref, marketplacePackHref } from '../lib/marketplace-routes.mjs';
import { registerFamilies, starterOrderForArea } from './solutions.ts';
import { registerFamilies as frenchFamilies } from './fr/solutions.ts';
import { frenchModelTitle } from './fr/example-models.ts';
import type { Starter } from './starters';

// Use the current listing name where the legacy catalogue and Marketplace differ.
const renamed: Record<string, string> = { 'social-registry': 'Programme enrolment register' };

export function exampleModels(starters: readonly Starter[], locale: Locale) {
  const titles = new Map(starters.map(({ id, title }) => [id, title]));
  function titleFor(id: string) {
    const title = titles.get(id);
    if (!title) throw new Error(`Missing model in the starter catalogue: ${id}`);
    return locale === 'fr' ? frenchModelTitle(id) : renamed[id] ?? title;
  }

  const areas = locale === 'fr' ? frenchFamilies : registerFamilies;
  const families = areas.map(area => ({
    id: 'models-' + area.key,
    name: area.name,
    href: marketplaceCollectionHref(area.key),
    models: starterOrderForArea(area)
      .filter(id => !isArchiveOnlyStarter(id))
      .map(id => ({ title: titleFor(id), href: marketplacePackHref(id) })),
  }));
  const archived = starters
    .filter(({ id }) => isArchiveOnlyStarter(id))
    .map(({ id }) => ({ title: titleFor(id), href: `/starters/${id}/` }));
  return { families, archived };
}
