// Both suites use the same loopback target. No script should submit or follow a mail link.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const port = Number(process.argv[2] ?? 4428);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Expected a local preview port');
const standalone = process.argv.includes('--root');
export const base = new URL(standalone ? '/' : '/govtech/', 'http://127.0.0.1:' + port);
export const route = path => base.pathname + path;
const name = process.env.GOVTECH_BROWSER ?? 'chromium';
assert.ok(['chromium', 'firefox', 'webkit'].includes(name));
export const engine = { chromium, firefox, webkit }[name];
export const capture = label => fileURLToPath(new URL('../test-results/' +
  (standalone ? 'root-' : '') + (name === 'chromium' ? '' : name + '-') + label + '.png', import.meta.url));

export async function localOnly(context, errors) {
  await context.route('**/*', request => {
    const req = request.request();
    if (new URL(req.url()).origin !== base.origin || req.method() !== 'GET') {
      errors.push('Unexpected request during preview');
      return request.abort();
    }
    return request.continue();
  });
  context.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  context.on('weberror', error => errors.push(error.error().message));
}
