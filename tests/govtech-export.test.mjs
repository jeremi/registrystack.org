import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { studioPages } from '../src/data/govtech-site.ts';
import { serviceOptions } from '../src/data/govtech-commercial.ts';

const script = fileURLToPath(new URL('../scripts/build-govtech-root.mjs', import.meta.url));
const origin = 'https://govtech.studio';
const poster = '/films/govtech-stall-12-poster.png';
const print = name => '/illustrations/govtech/prints/' + name + '.webp';
const noindex = '<meta name="robots" content="noindex">';
const read = file => readFileSync(file, 'utf8');

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'govtech-export-'));
  t.after(() => rmSync(root, { recursive: true }));
  const out = join(root, 'export');
  const dist = join(root, 'dist');
  const put = (file, contents) => {
    mkdirSync(dirname(join(dist, file)), { recursive: true });
    writeFileSync(join(dist, file), contents);
  };
  for (const { href, key } of studioPages) {
    put(href.replace('/govtech/', '/govtech/fr/') + 'index.html', '<head>' + noindex + '<title>FR ' + key +
      '</title><meta name="description" content="Présentation de ' + key + '"></head><a href="/govtech/fr/demo/">Démo</a>');
    put(href + 'index.html', `<head>${noindex}<title>${key} &amp; "Studio"</title>
      <meta name="description" content="About &amp; ${key}"></head>
      <a href="/govtech/contact/?type=service#brief">Contact</a>
      <a href="/govtech/service-designer/">Service Designer</a>
      <a href="/govtech/service-builder/">Service Builder</a>
      <a href="/govtech/demo/#outputs">Sample specification</a>
      <script>const home = '/govtech/'</script>
      <script type="module" src="/_astro/search.js"></script>`);
  }
  put('_astro/search.js', 'import("./routes.js")');
  put('_astro/routes.js', 'export const url = "/govtech/solutions/#marketplace"');
  put('films/govtech-stall-12-transcript.md', 'Transcript');
  put('films/govtech-stall-12-transcript-fr.md', 'Transcription');
  put(poster, 'Poster');
  put('/illustrations/govtech/partners.webp', 'pricing');
  for (const name of ['waterfront', 'pharmacy', 'service-review', ...studioPages.map(page => page.key)]) put(print(name), name);
  for (const path of ['CNAME', 'index.html', 'tracking-bridge/index.html', '_astro/unused.js']) put(path, 'Parent');
  return {
    put, out, dist,
    run: (...flags) => spawnSync(process.execPath, [script, ...flags, out, dist], { encoding: 'utf8' }),
  };
}

test('default standalone preview keeps noindex and local developer links, and rewrites navigation', t => {
  const { put, run, out, dist } = fixture(t);
  put('govtech/index.html', noindex + '<a href="http://localhost:4321/">Developer</a>');
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(read(join(out, 'index.html')), /noindex.*http:\/\/localhost:4321/);
  for (const page of ['index.html', 'services/index.html']) {
    assert.doesNotMatch(read(join(out, page)), /application\/ld\+json/);
  }
  assert.doesNotMatch(read(join(out, 'contact/index.html')), /canonical|\/govtech\//);
  for (const path of ['service-designer', 'service-builder']) {
    const page = read(join(out, path, 'index.html'));
    assert.match(page, /noindex/);
    assert.ok(page.includes('href="/service-designer/"'));
    assert.ok(page.includes('href="/service-builder/"'));
  }
  assert.ok(read(join(out, 'demo/index.html')).includes('href="/demo/#outputs"'));
  assert.match(read(join(out, '_astro/routes.js')), /"\/solutions\/#marketplace"/);
  assert.match(read(join(dist, '_astro/routes.js')), /"\/govtech\/solutions\//);
  for (const file of ['robots.txt', 'sitemap.xml']) assert.ok(!existsSync(join(out, file)));
  assert.match(run().stderr, /EEXIST/);
});

test('the offline check accepts only matching preview and production metadata', async t => {
  const { checkStudioHead } = await import('../scripts/govtech-static-metadata.mjs');
  const { run, out } = fixture(t);
  const result = run('--production');
  assert.equal(result.status, 0, result.stderr);
  const path = '/fr/sectors/health-and-safety/';
  const page = read(join(out, path, 'index.html'));
  checkStudioHead(page, path, true);
  checkStudioHead(noindex, path, false);
  assert.throws(() => checkStudioHead(page, path, false), /preview/i);
  assert.throws(() => checkStudioHead(noindex, path, true), /production/i);
  assert.throws(() => checkStudioHead(page + noindex, path, true), /production/i);
  assert.throws(() => checkStudioHead(page + noindex, path, false), /preview/i);
  assert.throws(() => checkStudioHead(page.replace(origin + path, origin + '/'), path, true), /canonical/i);
  assert.throws(() => checkStudioHead(page.replace('hreflang="fr"', 'hreflang="en"'), path, true), /alternate/i);
});

test('production exports only Studio pages, their assets and their own discovery metadata', t => {
  const { run, out } = fixture(t);
  const result = run('--production');
  assert.equal(result.status, 0, result.stderr);
  const urls = [];
  const descriptions = new Map();
  for (const { href, key, print: cover } of studioPages) {
    const path = href.slice('/govtech'.length);
    const url = origin + path;
    urls.push(url);
    const html = read(join(out, path, 'index.html'));
    const art = { home: 'waterfront', demo: 'pharmacy', evaluation: 'service-review' }[key] ?? cover ?? key;
    const image = key === 'registry-studio' ? poster : key === 'pricing' ? '/illustrations/govtech/partners.webp' : print(art);
    assert.doesNotMatch(html.replaceAll(origin + image, ''), /noindex|\/govtech\//);
    assert.ok(html.includes('href="/contact/?type=service#brief"'));
    assert.ok(html.includes('href="/demo/#outputs"'));
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
    assert.ok(html.includes(`property="og:url" content="${url}"`));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    assert.equal(read(join(out, image)), image === poster ? 'Poster' : art);
    const alt = html.match(/property="og:image:alt" content="([^"]+)"/)?.[1];
    assert.ok(alt && alt !== 'undefined', 'Missing illustration description for ' + key);
    if (descriptions.has(image)) assert.equal(descriptions.get(image), alt);
    descriptions.set(image, alt);
    for (const prefix of ['property="og:', 'name="twitter:']) {
      assert.ok(html.includes(`${prefix}title" content="${key} &amp; &quot;Studio&quot;"`));
      assert.ok(html.includes(`${prefix}description" content="About &amp; ${key}"`));
      assert.ok(html.includes(`${prefix}image" content="${origin + image}"`));
      assert.ok(html.includes(`${prefix}image:alt" content="${alt}"`));
    }
    if (image !== poster) assert.doesNotMatch(html, /og:image:(width|height)/);
    else assert.match(html, /og:image:width" content="1280".*og:image:height" content="720"/s);
  }
  for (const { href, key } of studioPages) {
    const path = href.slice('/govtech'.length);
    const localPath = '/fr' + path;
    urls.push(origin + localPath);
    const en = read(join(out, path, 'index.html'));
    const fr = read(join(out, localPath, 'index.html'));
    assert.ok(fr.includes('href="/fr/demo/"'));
    assert.ok(fr.includes('rel="canonical" href="' + origin + localPath + '"'));
    assert.ok(fr.includes('property="og:description" content="Présentation de '));
    if (key === 'registry-studio') assert.match(fr, /property="og:image:alt" content="[^"]*permis de vente au marché/);
    assert.notEqual(en.match(/property="og:image:alt" content="([^"]+)"/)[1],fr.match(/property="og:image:alt" content="([^"]+)"/)[1]);
    for (const html of [en, fr]) {
      for (const lang of ['en', 'fr', 'x-default']) {
        const target = origin + (lang === 'fr' ? localPath : path);
        assert.ok(html.includes('rel="alternate" hreflang="' + lang + '" href="' + target + '"'), target);
      }
    }
  }
  const sitemap = read(join(out, 'sitemap.xml'));
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]), urls);
  assert.ok(read(join(out, 'robots.txt')).includes('Sitemap: ' + origin + '/sitemap.xml'));
  assert.equal(descriptions.size, 19, 'The sector and implementation guides reuse the existing illustrations');
  assert.equal(new Set(descriptions.values()).size, descriptions.size);
  assert.match(read(join(out, '_astro/routes.js')), /"\/solutions\/#marketplace"/);
  for (const file of ['CNAME', 'tracking-bridge', 'govtech', '_astro/unused.js']) assert.ok(!existsSync(join(out, file)));
});

test('public website and service descriptions identify the same Aubex provider and preserve the comparison terms', t => {
  const { run, out } = fixture(t);
  const result = run('--production');
  assert.equal(result.status, 0, result.stderr);
  const graph = file => {
    const html = read(join(out, file));
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.equal(scripts.length, 1, file);
    const data = JSON.parse(scripts[0][1]);
    assert.equal(data['@context'], 'https://schema.org');
    assert.doesNotMatch(scripts[0][1], /"Offer"|"priceValidUntil"|"SoftwareApplication"|\/govtech\//);
    return data['@graph'];
  };
  const publisher = {
    '@type': 'Organization', '@id': 'https://registrystack.org/#organization',
    name: 'Aubex', legalName: 'Aubex Consulting LLC', url: 'https://registrystack.org/about/',
  };
  const home = graph('index.html');
  assert.deepEqual(home.find(node => node['@type'] === 'Organization'), publisher);
  const website = home.find(node => node['@type'] === 'WebSite');
  assert.equal(website.url, origin + '/');
  assert.equal(website.name, 'GovTech Studio');
  assert.equal(website.publisher['@id'], publisher['@id']);
  const services = graph('services/index.html');
  const french = graph('fr/services/index.html').filter(node => node['@type'] === 'Service');
  assert.equal(french.length,serviceOptions.length);
  assert.ok(french.every(node => node.url.startsWith(origin + '/fr/services/#')));
  assert.ok(french.some(node => node.name === 'Mise en œuvre d’un registre pilote'));
  assert.deepEqual(services.find(node => node['@type'] === 'Organization'), publisher);
  const entries = services.filter(node => node['@type'] === 'Service');
  assert.equal(entries.length, serviceOptions.length);
  for (const { id, name, need, fee } of serviceOptions) {
    const service = entries.find(node => node.url === origin + '/services/#' + id);
    assert.equal(service.name, name);
    assert.equal(service.provider['@id'], publisher['@id']);
    assert.equal(service.brand.name, website.name);
    assert.ok(service.description.includes(need));
    assert.ok(service.description.includes(fee));
  }
  assert.doesNotMatch(read(join(out, 'registry-studio/index.html')), /application\/ld\+json/);
});

test('production refuses preview links and tracking before creating the destination', t => {
  const { put, out, dist, run } = fixture(t);
  const path = 'govtech/index.html';
  const home = read(join(dist, path));
  for (const href of ['http://localhost:4321/', 'http://127.0.0.1:4321/', 'http://[::1]:4321/', 'https://registrystack.org/govtech/']) {
    put(path, home + `<a href="${href}">Preview</a>`);
    const result = run('--production');
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /preview URL/);
    assert.ok(!existsSync(out));
  }
  put(path, home);
  put('_astro/routes.js', 'window.umami.track("click")');
  assert.match(run('--production').stderr, /tracking/);
  assert.ok(!existsSync(out));
});
