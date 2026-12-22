import type { Locale } from '../i18n.ts';

// The commercial site launches separately. Keep working local destinations
// until its English routes are available, including on the self-hosted build.
export function govTechLinks(locale: Locale, base = import.meta.env?.PUBLIC_GOVTECH_STUDIO_URL) {
  if (!base || locale !== 'en') return undefined;

  const root = base === 'https://govtech.studio' ? base + '/' : base;
  const local = /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\]):([1-9]\d{0,4})\/(?:govtech\/)?$/.exec(root);
  if (root !== 'https://govtech.studio/' && (!local || Number(local[1]) > 65535)) {
    throw new Error('PUBLIC_GOVTECH_STUDIO_URL must point to https://govtech.studio/ or a local preview.');
  }

  return {
    operations: root + 'services/#running',
    services: root + 'services/',
    studio: root + 'registry-studio/',
    project: root + 'contact/',
    partners: root + 'partners/',
  };
}
