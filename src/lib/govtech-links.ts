// Only developer handoffs may point at a second, local build.
// Keep documentation, the public legal notice and the catalogue on their own origins.
export function registryStackLinks(value?: string) {
  const canonical = 'https://registrystack.org';
  if (!value || value === canonical || value === canonical + '/') {
    return { home: canonical + '/', selfHosting: 'https://docs.registrystack.org/operate/' };
  }
  const local = /^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):([1-9]\d{0,4})\/?$/.exec(value);
  if (!local || Number(local[1]) > 65535) {
    throw new Error('PUBLIC_REGISTRY_STACK_URL must be the public site or an HTTP loopback origin with an explicit port.');
  }
  const origin = value.replace(/\/$/, '');
  return { home: origin + '/', selfHosting: origin + '/self-hosting/' };
}

export const registryStack = registryStackLinks(import.meta.env?.PUBLIC_REGISTRY_STACK_URL);
