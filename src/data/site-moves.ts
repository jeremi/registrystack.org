import { govTechLinks } from './govtech.ts';
import { solutionAreas } from './solutions.ts';

const oldPaths = [
  '/use-cases/', '/solutions/', '/solutions/local-government/',
  ...solutionAreas.map(area => area.slug),
  '/pricing/', '/pilot/', '/customization/', '/ai/service-design/',
];

export const movedPaths = oldPaths.flatMap(path => [path, '/fr' + path]);

interface Move {
  href: string;
  anchors: Record<string, string>;
}

function sections(href: string, ids: string[]) {
  return Object.fromEntries(ids.map(id => [id, href + '#' + id]));
}

// Resolve only known bookmarks. Never relay enquiry data or arbitrary fragments
// to the other site. Model lists and technical walkthroughs stay on this site.
export function siteMove(path: string, base?: string): Move {
  if (!movedPaths.includes(path)) throw new Error('Unknown former page ' + path);
  const fr = path.startsWith('/fr/');
  const prefix = fr ? '/fr' : '';
  const slug = path.slice(prefix.length);
  const studio = govTechLinks(fr ? 'fr' : 'en', base);
  const examples = prefix + '/examples/';
  switch (slug) {
    case '/use-cases/':
    case '/solutions/':
      return { href: studio.sectors, anchors: {
        registers: examples + '#models', 'registers-title': examples + '#models',
        services: examples + '#walkthroughs', 'shared-work-title': examples + '#walkthroughs',
        products: prefix + '/products/', 'products-title': prefix + '/products/',
      } };
    case '/pilot/':
    case '/pricing/':
      return { href: slug === '/pilot/' ? studio.implementation : studio.pricing, anchors: {
        scope: studio.pricing, pilot: studio.implementation, process: studio.implementation,
        support: studio.support, hosting: studio.hosting, inquiry: studio.project,
        'options-title': studio.pricing, 'support-title': studio.support, 'hosting-title': studio.hosting,
        'implementation-title': studio.implementation, 'process-title': studio.implementation,
        'inquiry-title': studio.project, 'brief-title': studio.proposal,
        'self-service': prefix + '/self-hosting/', 'self-service-title': prefix + '/self-hosting/',
      } };
    case '/customization/':
      return { href: studio.customization, anchors: {
        ...sections(studio.customization, ['change-example', 'change-checks', 'how-customization-works', 'studio']),
        'next-title': studio.project,
      } };
    case '/ai/service-design/':
      return { href: studio.design, anchors: {
        ...sections(studio.services, ['worked-example', 'outputs']), 'next-title': studio.project,
      } };
  }
  const area = solutionAreas.find(area => area.slug === slug);
  if (area?.kind === 'cross-cutting') {
    const href = examples + area.key + '/';
    const ids = ['example', 'fit', 'faq', 'solution-fit-title', 'solution-faq-title'];
    if (area.key === 'check-a-fact') ids.push('check-example-title', 'check-change-title');
    if (area.key === 'verifiable-credentials') ids.push('credential-value-title');
    if (area.key === 'review-changes') ids.push('what-your-office-calls-it', 'review-change-title');
    return { href, anchors: { ...sections(href, ids), questions: href + '#faq' } };
  }
  const models = examples + '#models' + (area ? '-' + area.key : '');
  const href = studio.sectors + (area?.key ?? 'local-government') + '/';
  return { href, anchors: {
    ...sections(href, ['example', 'fit']), 'what-changes': href + '#example',
    'solution-fit-title': href + '#fit', questions: href + '#fit', faq: href + '#fit',
    starters: models, 'solution-starters-title': models,
  } };
}
