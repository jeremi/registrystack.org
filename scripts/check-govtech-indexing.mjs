// Manual deployment check. Never discover destinations from the network.
import { readFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { editions, studioAlternates } from '../src/lib/govtech-locale.ts';

const origin = 'https://govtech.studio';
const [mode, ...args] = process.argv.slice(2);
const sitemap = args.pop();
const [port] = args;
const local = mode === '--local' && args.length === 1 && /^[1-9]\d{0,4}$/.test(port) && Number(port) <= 65535;
if (!sitemap || !isAbsolute(sitemap) || !(local || (mode === '--public' && !args.length))) {
  throw new Error('Usage: node scripts/check-govtech-indexing.mjs (--public | --local PORT) ABSOLUTE_PRODUCTION_SITEMAP');
}
const host = local ? 'http://127.0.0.1:' + port : origin;
const expected = new Map(editions.map(({ href }) => [origin + href.slice('/govtech'.length), studioAlternates(href)]));
const urls = [...readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
if (urls.length !== editions.length || new Set(urls).size !== urls.length || !urls.every(url => expected.has(url))) {
  throw new Error('Expected the complete GovTech production sitemap, with each public page listed once.');
}

// The export has one simple policy. A custom crawl policy needs separate review.
const policy = ['User-agent: *', 'Allow: /', 'Sitemap: ' + origin + '/sitemap.xml'].join('\n');
const issues = [];
async function get(path) {
  const response = await fetch(host + path, {
    method: 'GET', redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(15000),
  });
  if (response.status !== 200) {
    issues.push(path + ' returned HTTP ' + response.status);
    await response.body?.cancel();
    return;
  }
  return response;
}

// Accept scoped and comma-separated directives. A preview size of "none" only affects images.
const blocks = value => /(?:^|[\s,:])(?:noindex|none)(?=$|[\s,])/i.test(
  value.replace(/\bmax-image-preview\s*:\s*none\b/gi, ''),
);
function attribute(tag, key) {
  const match = tag.match(new RegExp(String.raw`\s${key}\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))`, 'i'));
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim();
}

const robots = await get('/robots.txt');
if (robots) {
  const rules = (await robots.text()).split('\n').map(line => line.split('#')[0].trim()).filter(Boolean);
  if (rules.join('\n') !== policy) issues.push('/robots.txt differs from the public export policy');
}
for (const url of urls) {
  const path = url.slice(origin.length);
  const response = await get(path);
  if (!response) continue;
  if (blocks(response.headers.get('x-robots-tag') ?? '')) issues.push(path + ' blocked by X-Robots-Tag');
  const html = (await response.text()).replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const links = html.split(/<\/head>/i)[0].match(/<link\b[^>]*>/gi) ?? [];
  const canonical = links.filter(tag => /(?:^|\s)canonical(?:\s|$)/i.test(attribute(tag, 'rel')));
  if (canonical.length !== 1 || attribute(canonical[0], 'href') !== url) issues.push(path + ' expected one canonical for ' + url);
  const alternates = links.filter(tag => /(?:^|\s)alternate(?:\s|$)/i.test(attribute(tag, 'rel')));
  const targets = Object.entries(expected.get(url));
  if (alternates.length !== targets.length || !targets.every(([lang, target]) =>
    alternates.some(tag => attribute(tag, 'hreflang') === lang && attribute(tag, 'href') === origin + target))) {
    issues.push(path + ' expected matching en, fr and x-default alternate links');
  }
  const meta = html.match(/<meta\b[^>]*>/gi) ?? [];
  if (meta.some(tag => /bot|crawler|spider|slurp/i.test(attribute(tag, 'name')) && blocks(attribute(tag, 'content')))) {
    issues.push(path + ' blocked by robots meta');
  }
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked robots.txt and ${urls.length} pages at ${host}. Canonicals and language alternates match and the check found no indexing blocks.`);
}
