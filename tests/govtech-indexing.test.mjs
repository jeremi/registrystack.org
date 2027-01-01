import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { studioPages } from '../src/data/govtech-site.ts';

const run = (name, ...args) => promisify(execFile)(process.execPath, [
  fileURLToPath(new URL('../scripts/' + name + '.mjs', import.meta.url)), ...args,
]);
const check = (...args) => run('check-govtech-indexing', ...args);

async function fixture(t, amend = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'govtech-indexing-'));
  t.after(() => rmSync(root, { recursive: true }));
  const out = join(root, 'production');
  for (const { href, key } of studioPages) {
    const fr = href.replace('/govtech/', '/govtech/fr/');
    mkdirSync(join(root, fr), { recursive: true });
    writeFileSync(join(root, fr, 'index.html'), '<head><title>FR ' + key + '</title><meta name="description" content="Version française"><meta name="robots" content="noindex"></head>');
    mkdirSync(join(root, href), { recursive: true });
    writeFileSync(join(root, href, 'index.html'), `<head><title>${key}</title>
      <meta name="description" content="About ${key}"><meta name="robots" content="noindex"></head>`);
  }
  mkdirSync(join(root, 'films'));
  for (const name of ['poster.png', 'transcript.md', 'transcript-fr.md']) writeFileSync(join(root, 'films/govtech-stall-12-' + name), name);
  mkdirSync(join(root, 'illustrations/govtech/prints'), { recursive: true });
  writeFileSync(join(root, 'illustrations/govtech/partners.webp'), 'pricing');
  for (const name of ['waterfront', 'pharmacy', 'service-review', ...studioPages.map(page => page.key)]) {
    writeFileSync(join(root, 'illustrations/govtech/prints', name + '.webp'), name);
  }
  await run('build-govtech-root', '--production', out, root);

  const visits = [];
  const server = createServer((req, res) => {
    visits.push(req.method + ' ' + req.url);
    const file = req.url === '/robots.txt' ? 'robots.txt' : join(req.url, 'index.html');
    const body = readFileSync(join(out, file), 'utf8');
    res.end(amend(req.url, res, body) ?? body);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const sitemap = join(out, 'sitemap.xml');
  const local = () => check('--local', String(server.address().port), sitemap);
  return { visits, sitemap, local };
}

test('checks the production export using just the robots file and both sets of public page paths', async t => {
  const { local, visits } = await fixture(t, (_path, res) => {
    res.setHeader('X-Robots-Tag', 'index, follow, max-image-preview:none');
  });
  assert.match((await local()).stdout, /58 pages/);
  assert.equal(visits.length, 2 * studioPages.length + 1);
  assert.deepEqual(visits.sort(), ['GET /robots.txt', ...studioPages.flatMap(p => ['', '/fr'].map(base => 'GET ' + base + p.href.slice('/govtech'.length)))].sort());
});

test('reports blocking header and meta directives, robots drift, wrong canonicals and unfollowed redirects', async t => {
  const { local, visits } = await fixture(t, (path, res, body) => {
    if (path === '/robots.txt') return body + 'User-agent: ExampleBot\nDisallow: /services/\n';
    if (path === '/') res.setHeader('X-Robots-Tag', ['index, follow', 'googlebot: NOINDEX, nofollow']);
    if (path === '/partners/') res.setHeader('X-Robots-Tag', 'bingbot:none');
    if (path === '/services/') return body.replace('</head>', "<META content='follow, NoIndex' NAME='robots'></head>");
    if (path === '/about/') return body.replace('</head>', '<meta content=none name=Googlebot></head>');
    if (path === '/contact/') return body.replace('href="https://govtech.studio/contact/"', 'href="/"');
    if (path === '/fr/security/') return body.replace('hreflang="en"', 'hreflang="fr"');
    if (path === '/security/') res.writeHead(302, { Location: '/contact/' });
    if (path === '/solutions/') res.statusCode = 404;
  });
  await assert.rejects(local, ({ stderr }) => {
    for (const issue of [/robots\.txt/, /^\/ .*X-Robots-Tag/m, /\/partners\/ .*X-Robots-Tag/,
      /\/services\/ .*meta/, /\/about\/ .*meta/, /\/contact\/ .*canonical/, /\/security\/ .*302/, /\/solutions\/ .*404/, /\/fr\/security\/ .*alternate/]) {
      assert.match(stderr, issue);
    }
    return true;
  });
  assert.equal(visits.length, 2 * studioPages.length + 1);
});

test('requires explicit destination and the complete trusted Studio sitemap before any GET', async t => {
  const { local, visits, sitemap } = await fixture(t);
  for (const args of [[], [sitemap], ['--local', '1234@example.invalid', sitemap], ['--local', '65536', sitemap]]) {
    await assert.rejects(check(...args), /Usage/);
  }
  const xml = readFileSync(sitemap, 'utf8');
  for (const replacement of ['', '<loc>https://govtech.studio/</loc>', '<loc>https://example.invalid/</loc>']) {
    writeFileSync(sitemap, xml.replace('<loc>https://govtech.studio/contact/</loc>', replacement));
    await assert.rejects(local, /production sitemap/);
  }
  assert.deepEqual(visits, []);
});
