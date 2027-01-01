import type { Locale } from '../i18n.ts';

export function govTechLinks(locale: Locale, base = import.meta.env?.PUBLIC_GOVTECH_STUDIO_URL) {
  const origin = !base || base === 'https://govtech.studio' ? 'https://govtech.studio/' : base;
  const local = /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\]):([1-9]\d{0,4})\/(?:govtech\/)?$/.exec(origin);
  if (origin !== 'https://govtech.studio/' && (!local || Number(local[1]) > 65535)) {
    throw new Error('PUBLIC_GOVTECH_STUDIO_URL must point to https://govtech.studio/ or a local preview.');
  }

  const root = origin + (locale === 'fr' ? 'fr/' : '');
  return {
    root,
    sectors: root + 'sectors/',
    customization: root + 'customization/',
    design: root + 'services/#design',
    pricing: root + 'services/#pricing',
    implementation: root + 'services/#implementation',
    support: root + 'services/#support',
    hosting: root + 'services/#hosting',
    operations: root + 'services/#running',
    services: root + 'services/',
    builder: root + 'service-builder/',
    builderAccess: root + 'contact/?type=preview&context=Service+Builder',
    project: root + 'contact/',
    proposal: root + 'contact/?type=proposal',
    partners: root + 'partners/',
  };
}
