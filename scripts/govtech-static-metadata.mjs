import assert from 'node:assert/strict';
import { studioAlternates } from '../src/lib/govtech-locale.ts';

export const studioOrigin = 'https://govtech.studio';

// Inspect the exact static tags emitted by the preview layout and the public export.
export function checkStudioHead(doc, path, production) {
  const canonical = doc.match(/<link\b[^>]*\brel="canonical"[^>]*>/g) ?? [];
  const alternates = doc.match(/<link\b[^>]*\brel="alternate"[^>]*>/g) ?? [];
  if (!production) {
    assert.ok(doc.includes('name="robots" content="noindex"'), 'Expected a noindex preview on ' + path);
    assert.equal(canonical.length + alternates.length, 0, 'Unexpected discovery links in preview on ' + path);
    return;
  }
  assert.doesNotMatch(doc, /<meta\b[^>]*\bname="[^"]*(?:bot|crawler|spider|slurp)[^"]*"/i,
    'Unexpected crawler directive in production on ' + path);
  assert.deepEqual(canonical, ['<link rel="canonical" href="' + studioOrigin + path + '">'], 'Wrong canonical on ' + path);
  assert.deepEqual(alternates, Object.entries(studioAlternates('/govtech' + path)).map(([language, href]) =>
    '<link rel="alternate" hreflang="' + language + '" href="' + studioOrigin + href + '">'), 'Wrong alternates on ' + path);
}
