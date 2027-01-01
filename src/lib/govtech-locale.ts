import { registryStack } from './govtech-links.ts';
import { translator } from '../i18n.ts';
import { studioPages } from '../data/govtech-site.ts';

// Page data keeps one stable key and address. Localise only when building a route or link.
export function studioLocale(pathname: string, developerHome = registryStack.home) {
  const fr = pathname.startsWith('/govtech/fr/');
  const locale = fr ? 'fr' : 'en';
  const link = (href: string): string => {
    if (!fr) return href;
    if (href === developerHome || href === 'https://registrystack.org/') return href + 'fr/';
    if (!href.startsWith('/govtech/') || href.startsWith('/govtech/fr/')) return href;
    return '/govtech/fr/' + href.slice('/govtech/'.length);
  };
  return {
    fr, locale, t: translator(locale), link,
    en: fr ? ' (en anglais)' : '',
    english: fr ? 'en' as const : undefined,
  };
}

export const editions = [false, true].flatMap(fr => {
  const { link } = studioLocale(fr ? '/govtech/fr/' : '/govtech/');
  return studioPages.map(({key, href, print}) => ({key, href: link(href), print, fr}));
});

export function studioAlternates(href: string) {
  const path = href.replace(/^\/govtech\/(?:fr\/)?/, '/');
  return { en: path, fr: '/fr' + path, 'x-default': path };
}
