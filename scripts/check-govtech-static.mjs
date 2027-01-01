// Verify the rendered preview or a standalone export, without a browser or network access.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { servicesFor } from '../src/lib/govtech-enquiry.ts';
import { contactEmail } from '../src/data/contact.ts';
import { solutionPages, studioPages, sectorPages } from '../src/data/govtech-site.ts';
import { checkStudioHead, studioOrigin } from './govtech-static-metadata.mjs';

test('both editions distinguish software access from implementation and repeat the demo outcomes accurately', () => {
  for (const [prefix, outcome, access] of [
    ['', /Reply disputed.*Fresh check requested/i, /Ask about access and fees/],
    ['fr/', /Réponse contestée.*Nouvelle vérification demandée/i, /Demander les conditions d’accès et les tarifs/],
  ]) {
    const example = main(prefix).split('id="builder"')[1].split('</section>')[0];
    assert.match(visible(example), outcome);
    const pricing = main(prefix + 'services/').split('id="pricing"')[1].split('</section>')[0];
    assert.match(visible(pricing), access);
    assert.ok(links(pricing).includes(route(prefix + 'contact/?type=preview&context=GovTech+Studio')));
  }
});

test('each French link to an English-only resource is labelled in the text and markup', () => {
  for (const { href, fr } of editions) {
    if (!fr) continue;
    const doc = html(href.slice('/govtech/'.length));
    for (const [tag, body] of [...doc.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(m => [m[1], m[2]])) {
      if (!/href="https?:/.test(tag) || tag.includes('href="' + studioLocale('/govtech/fr/', developer.href).link(developer.href) + '"')
        || tag.includes('href="' + developer.origin + '/fr/examples/#models')) continue;
      assert.ok(tag.includes('hreflang="en"'), href + ' ' + visible(body));
      assert.ok(visible(body).includes('(en anglais)'), href + ' ' + visible(body));
    }
  }
});

import { studioPages as frenchPages } from '../src/data/fr/govtech-site.ts';
import { editions, studioLocale } from '../src/lib/govtech-locale.ts';

const standalone = process.argv[2] === '--root';
const dist = process.argv[3] ?? fileURLToPath(new URL('../dist/', import.meta.url));
assert.ok(isAbsolute(dist), 'Use an absolute output directory');
const prefix = standalone ? '/' : '/govtech/';
const route = path => prefix + path;
const directory = join(dist, prefix);
const production = standalone && existsSync(join(dist, 'sitemap.xml'));
const read = file => readFileSync(file, 'utf8');
const html = path => read(join(directory, path, 'index.html'));
const visible = source => source.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const main = path => html(path).split(/<main\b[^>]*>/)[1].split('</main>')[0];
const links = source => [...source.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(m => m[1].replaceAll('&amp;', '&'));
const origin = 'http://localhost';
const developer = new URL(process.env.PUBLIC_REGISTRY_STACK_URL || 'https://registrystack.org/');
const selfHosting = developer.origin === 'https://registrystack.org'
  ? 'https://docs.registrystack.org/operate/'
  : new URL('/self-hosting/', developer).href;

test('sector stories lead to published configurations, implementation and public enquiry', () => {
  for (const locale of ['', 'fr/']) {
    const target = path => route(locale + path);
    assert.ok(links(main(locale + 'solutions/')).includes(target('sectors/')));
    const directory = main(locale + 'sectors/');
    assert.ok(directory.includes('id="sector-search"'));
    for (const {slug, key} of sectorPages) {
      const path = 'sectors/' + slug + '/';
      assert.ok(links(directory).includes(target(path)));
      const sector = main(locale + path);
      for (const id of ['example', 'fit']) assert.ok(sector.includes('id="' + id + '"'), path);
      if (developer.origin === 'https://registrystack.org') {
        const collection = slug === 'local-government' ? '' : 'collections/' + slug + '/';
        assert.ok(links(sector).includes('https://marketplace.registrystack.org/' + collection), path);
        assert.ok(!links(sector).some(href => href.includes('/examples/#models')), path);
      } else {
        const hash = slug === 'local-government' ? '#models' : '#models-' + slug;
        assert.ok(links(sector).includes(developer.origin + '/' + locale + 'examples/' + hash), path);
      }
      assert.ok(links(sector).includes(target('customization/')));
      assert.ok(links(sector).includes(target('services/?for=' + key)));
      assert.ok(links(sector).some(href => href.startsWith(target('contact/?type=service&context='))));
    }
    const implementation = main(locale + 'customization/');
    for (const id of ['change-example', 'change-checks', 'how-customization-works', 'studio']) {
      assert.ok(implementation.includes('id="' + id + '"'), id);
    }
    assert.ok(links(implementation).includes(target('services/#implementation')));
    assert.ok(links(implementation).some(href => href.startsWith(target('contact/?type=proposal&context='))));
    const services = main(locale + 'services/');
    assert.ok(links(services).includes(target('customization/')));
    for (const id of ['pricing', 'implementation', 'running', 'support', 'hosting', 'operator', 'design', 'worked-example', 'outputs']) {
      assert.ok(services.includes('id="' + id + '"'), id);
    }
    assert.ok(links(services).includes('#worked-example'));
    assert.ok(links(services).includes('#outputs'));
  }
});

test('only the expected English and French pages are delivered with matching indexing policy and no tracking or live login', () => {
  const files = readdirSync(directory, { recursive: true }).filter(file => file.endsWith('.html'));
  assert.equal(files.length, 58);
  assert.deepEqual(files.sort(), editions.map(page => page.href.slice('/govtech/'.length) + 'index.html').sort());
  if (standalone) {
    const folders = new Set(editions.map(p => p.href.split('/')[2]).filter(Boolean));
    const discovery = production ? ['robots.txt', 'sitemap.xml'] : [];
    assert.deepEqual(readdirSync(dist).sort(), ['_astro', 'films', 'illustrations', 'index.html', ...folders, ...discovery].sort());
    assert.deepEqual(readdirSync(join(dist, 'illustrations')), ['govtech']);
    const films = ['720.mp4', 'en.vtt', 'fr.vtt', 'poster.webp', 'transcript-fr.md', 'transcript.md'];
    if (production) {
      films.push('poster.png');
      assert.equal(read(join(dist, 'robots.txt')), 'User-agent: *\nAllow: /\nSitemap: ' + studioOrigin + '/sitemap.xml\n');
      const urls = [...read(join(dist, 'sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
      assert.deepEqual(urls.sort(), editions.map(page => studioOrigin + page.href.slice('/govtech'.length)).sort());
    }
    const expected = films.map(name => 'govtech-stall-12-' + name);
    for (const product of ['designer', 'builder']) {
      for (const lang of ['en', 'fr']) {
        const cut = 'govtech-' + product + '-' + lang;
        expected.push(cut + '-720.mp4', cut + '-poster.webp', cut + '.vtt');
      }
    }
    assert.deepEqual(readdirSync(join(dist, 'films')).sort(), expected.sort());
  } else {
    assert.doesNotMatch(read(join(dist, 'sitemap-0.xml')), /\/govtech\//);
  }
  for (const file of files) {
    const doc = read(join(directory, file));
    checkStudioHead(doc, '/' + file.replace(/index\.html$/, ''), production);
    assert.ok(!/Registry(?:\s|\+|%20)Studio/i.test(doc), file + ' uses an outdated product name');
    assert.ok(!/data-website-id|data-umami|app\.govtech\.studio|Demo sign-in|<iframe/.test(doc), file);
    assert.equal((doc.match(/<h1\b/g) ?? []).length, 1, file);
    const ids = [...doc.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, 'Duplicate ID in ' + file);
    for (const match of doc.matchAll(/\s(?:aria-controls|aria-labelledby|aria-describedby|for)="([^"]+)"/g)) {
      for (const id of match[1].split(' ')) assert.ok(ids.includes(id), file + ' references missing ' + id);
    }
    const fr = file.startsWith('fr/');
    const baseFile = fr ? file.slice(3) : file;
    const targetRoute = path => route((fr ? 'fr/' : '') + path);
    const other = route((fr ? '' : 'fr/') + baseFile.replace(/index\.html$/, ''));
    const { link } = studioLocale(fr ? '/govtech/fr/' : '/govtech/', developer.href);
    const page = (fr ? frenchPages : studioPages).find(item => item.href === '/govtech/' + baseFile.replace(/index\.html$/, ''));
    assert.ok(doc.includes('<html lang="' + (fr ? 'fr' : 'en') + '"'), file);
    const expected = (page.description ?? page.lead).replaceAll('&', '&amp;').replaceAll('"','&quot;');
    assert.ok(doc.includes('name="description" content="' + expected + '"'), file + ' description');
    assert.equal(visible(doc.match(/<h1\b[^>]*>.*?<\/h1>/s)[0]), visible(page.title), file);
    const header = doc.split('</header>')[0];
    assert.ok(links(header).includes(other), 'Matching language switch on ' + file);
    assert.ok(header.includes('hreflang="' + (fr ? 'en' : 'fr') + '"'), file);
    for (const path of ['service-designer/', 'service-builder/', 'how-it-works/', 'demo/', 'demo/#outputs', 'solutions/', 'partners/', 'services/', 'security/', 'pricing/', 'evaluation/']) {
      const target = path === 'services/' ? servicesFor(page.key).slice('/govtech/'.length) : path;
      assert.ok(links(header).includes(targetRoute(target)), file + ' navigation to ' + target);
    }
    const topic = baseFile === 'service-designer/index.html' ? 'Service+Designer'
      : ['service-builder/index.html', 'registry-studio/index.html'].includes(baseFile) ? 'Service+Builder' : 'GovTech+Studio';
    assert.ok(links(header).includes(baseFile === 'contact/index.html' ? '#brief' : targetRoute('contact/?type=preview&context=' + topic)), file);
    assert.ok(!links(header).includes(targetRoute('registry-studio/')), file);
    assert.ok(links(header).includes(targetRoute('solutions/#marketplace')), 'Catalogue link on ' + file);
    assert.ok(!header.includes('marketplace.registrystack.org'), file);
    assert.ok(links(doc).includes(selfHosting), 'Self-hosting on ' + file);
    assert.ok(links(doc).includes(link(developer.href)), 'Developer home on ' + file);
    assert.ok(links(doc).includes('https://registrystack.org/imprint/'), 'Public legal notice on ' + file);
    assert.ok(links(doc).includes('https://docs.registrystack.org/'), 'Public docs on ' + file);
    assert.equal(doc.includes('id="pack-search"'), baseFile === 'solutions/index.html', file);
    for (const href of links(doc)) {
      const target = new URL(href, origin + route(file.replace(/index\.html$/, '')));
      if (target.protocol === 'mailto:') {
        assert.equal(target.pathname, contactEmail);
        continue;
      }
      if (target.origin !== origin) {
        if (target.origin === developer.origin && [link(developer.href), selfHosting].includes(href)) continue;
        if (target.origin === developer.origin && target.pathname === (fr ? '/fr/examples/' : '/examples/') &&
          !target.search && /^#models(?:-[a-z-]+)?$/.test(target.hash)) continue;
        assert.equal(target.protocol, 'https:');
        if (target.host === 'registrystack.org') assert.ok(['/terms/', '/privacy/', '/imprint/'].includes(target.pathname), href);
        continue;
      }
      assert.ok(target.pathname.startsWith(prefix), file + ' links outside the preview ' + href);
      if (target.pathname !== other) assert.ok(target.pathname.startsWith(route('fr/')) === fr, file + ' changed language on ' + href);
      const dest = target.pathname.slice(prefix.length) + 'index.html';
      assert.ok(files.includes(dest), file + ' links to missing page ' + href);
      if (target.hash) assert.ok(read(join(directory, dest)).includes('id="' + target.hash.slice(1) + '"'), file + ' links to missing fragment ' + href);
    }
    for (const match of doc.matchAll(/\s(?:src|poster|srcset|href)="([^"]+)"/g)) {
      for (const part of match[1].split(', ')) {
        const asset = part.split(' ')[0];
        if (/^\/(_astro|films|illustrations)\//.test(asset)) assert.ok(existsSync(join(dist, asset)), file + ' missing ' + asset);
      }
    }
  }
});

test('the pharmacy demo and local drafts do not load a submission client or tracking code', () => {
  const checked = new Set();
  function inspect(url) {
    const file = join(dist, url.pathname);
    if (checked.has(file)) return;
    checked.add(file);
    const source = read(file);
    assert.ok(!/mautic|starter-request\.|fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/i.test(source),
      'Unexpected network or storage client in ' + url.pathname);
    for (const dep of source.matchAll(/(?:from|import)\s*["']([^"']+\.js)["']/g)) inspect(new URL(dep[1], url));
  }
  const doc = ['contact/', 'demo/', 'pricing/', 'evaluation/', ''].map(path => html(path) + html('fr/' + path)).join('');
  for (const script of doc.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) inspect(new URL(script[1], origin));
  for (const script of doc.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    assert.ok(!/mautic|starter-request\.|fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/i.test(script[1]),
      'Unexpected inline network or storage client');
  }
  assert.ok(doc.includes('draft-email'));
  if (standalone) {
    for (const file of readdirSync(join(dist, '_astro')).filter(file => file.endsWith('.css'))) {
      const css = read(join(dist, '_astro', file));
      for (const url of css.matchAll(/url\(["']?([^)'"]+)/g)) {
        if (url[1].startsWith('data:')) continue;
        assert.ok(existsSync(join(dist, new URL(url[1], origin + '/_astro/').pathname)), 'Missing CSS asset ' + url[1]);
      }
    }
    for (const file of readdirSync(join(dist, '_astro')).filter(file => file.endsWith('.js'))) {
      const source = read(join(dist, '_astro', file));
      assert.ok(!/["']\/govtech\/|app\.govtech\.studio|mautic/i.test(source), 'Unrelated origin or preview path in ' + file);
    }
  }
});

test('the homepage presents both tools and keeps the optional walkthrough on its own page', () => {
  const page = main('');
  const hero = page.split('id="opening"')[1].split('</section>')[0];
  assert.equal(visible(hero.match(/<h1\b[^>]*>.*?<\/h1>/s)[0]), 'Design and build public services with AI.');
  assert.ok(hero.includes('waterfront.webp'));
  assert.doesNotMatch(visible(hero), /pharmacy|director|company number/i);
  assert.ok(links(hero).includes(route('demo/')));
  assert.equal(links(hero).length, 2);
  assert.match(visible(page), /hosted/i);
  assert.match(visible(page), /open.source/i);
  assert.ok(links(page).includes(route('demo/#outputs')));
  assert.ok(links(page).includes(route('services/')));
  assert.doesNotMatch(visible(hero), /planned AI features|in development|scripted|preview by invitation/i);
  assert.doesNotMatch(visible(page), /planned AI features|developing both hosted products/i);
  assert.ok(links(hero).includes(route('contact/?type=preview&context=GovTech+Studio')));
  assert.ok(!/<section[^>]*id="marketplace"|id="pack-search"/.test(page));
  assert.doesNotMatch(page, /<video\b|<section[^>]*id="(?:demo|how|outputs|stories)"|data-question=/);
  for (const id of ['products', 'designer', 'builder', 'process', 'technology', 'access']) {
    assert.ok(page.includes('id="' + id + '"'), id);
  }
  for (const name of ['Service Designer', 'Service Builder']) {
    assert.ok(visible(page).includes(name));
    assert.ok(links(page).includes(route(name.toLowerCase().replace(' ', '-') + '/')));
  }
  for (const story of solutionPages) assert.ok(links(main('solutions/')).includes(route('solutions/' + story.key + '/')));
  assert.ok(links(html('').split('<footer')[1]).includes(selfHosting), 'Keep direct access to the operator guide');
});

test('every annual figure carries its own localised US dollar unit, even without scripts', () => {
  for (const prefix of ['', 'fr/']) {
    const pricing = main(prefix + 'pricing/');
    const amounts = [...pricing.matchAll(/<a class="rate"[^>]*>[\s\S]*?<strong[^>]*>([\s\S]*?)<\/strong>|<td[^>]*>([^<]*\d[^<]*)<\/td>/g)]
      .map(([, price, fallback]) => visible(price ?? fallback).replace(/\s/g, ''));
    assert.equal(amounts.length, 20, prefix);
    for (const amount of amounts) assert.match(amount, prefix ? /^\d+\$US$/ : /^US\$\d+,\d{3}$/);
  }
});

test('the bilingual site invites selected teams and never advertises an open trial or quarterly fee', () => {
  for (const { href } of editions) {
    const page = html(href.slice('/govtech/'.length));
    assert.doesNotMatch(visible(page), /30[-\s](?:day|jours)|free trial|essai gratuit|start free|trimestr|quarterly|credit card|carte bancaire/i, href);
    assert.ok(links(page).includes(route(href.startsWith('/govtech/fr/') ? 'fr/services/#build-week' : 'services/#build-week')));
  }
  for (const prefix of ['', 'fr/']) {
    const pricing = main(prefix + 'pricing/');
    const fallback = visible(pricing.split('id="all-rates"')[1].split('</details>')[0]);
    for (const value of ['1000', '1200', '14400', '19200', '24000']) {
      assert.ok(fallback.replace(/[,\s]/g, '').includes(value), prefix + value);
    }
    for (const dest of ['services/', 'partners/', 'evaluation/', 'services/#build-week']) {
      assert.ok(links(pricing).includes(route(prefix + dest)), dest);
    }
    const workshop = main(prefix + 'services/').split('id="build-week"')[1].split('</section>')[0];
    for (const section of [pricing, workshop]) {
      const offer = visible(section);
      for (const term of [/Service Build Week/, /15[,\s]000/, /12 (months|mois)/, /Service Builder Starter/, /prototype/i]) {
        assert.match(offer, term);
      }
    }
    assert.match(visible(pricing), /volume discounts|tarifs dégressifs/i);
    assert.match(visible(pricing), /private installation|installation privée/i);
    assert.match(visible(main(prefix + 'evaluation/')), /selected organisations and partners|organisations et partenaires.*sélectionn/i);
    for (const page of ['', 'service-designer/', 'service-builder/', 'services/', 'partners/']) {
      assert.ok(links(main(prefix + page)).includes(route(prefix + 'pricing/')), page + ' links to software fees');
    }
  }
});

test('the live service is portable, the commercial tools are hosted and integrations are documented', () => {
  const home = main('');
  const panel = home.split('id="technology"')[1].split('</section>')[0];
  const builder = main('service-builder/');
  const how = main('how-it-works/').split('id="integrations"')[1].split('</section>')[0];
  for (const section of [panel, builder]) {
    const text = visible(section);
    assert.match(text, /on premises/i);
    assert.match(text, /your own cloud/i);
    assert.match(text, /Registry Stack core/i);
    assert.match(text, /Apache[ -]2\.0/);
    assert.doesNotMatch(text, /any cloud|100% open source|zero lock-in|all (?:service )?code is open source/i);
  }
  assert.match(visible(panel), /Aubex hosts Service Designer and Service Builder/i);
  assert.match(visible(panel), /open standards/i);
  assert.match(visible(home), /authorised officer decides/i);
  assert.ok(links(panel).includes(route('how-it-works/#integrations')));
  assert.ok(links(panel).includes(route('services/#running')), 'Compare operator choices from the homepage');
  assert.match(visible(builder), /business registration example/i);
  assert.match(visible(builder), /custom code/i);
  assert.ok(links(builder).includes('https://github.com/registrystack/registry-stack/tree/main/products/platform/examples/service-previews/business-registration'));
  assert.ok(links(builder).includes(route('security/#operations')));
  assert.match(visible(how), /OpenID Connect/i);
  assert.match(visible(how), /OpenAPI/);
  assert.ok(links(how).includes('https://docs.registrystack.org/reference/breg-api/'));
  assert.ok(links(how).includes('https://docs.registrystack.org/operate/advanced/connect-an-oidc-issuer/'));
  assert.match(visible(main('how-it-works/')), /PostgreSQL/);
});

test('the service code default and exceptions are separate from the core licence and hosted access', () => {
  for (const [path, id] of [
    ['', 'technology'], ['service-builder/', 'project'], ['how-it-works/', 'technology'],
    ['security/', 'operations'], ['services/', 'implementation'], ['about/', 'purpose-title'],
  ]) {
    const text = visible(main(path).split('id="' + id + '"')[1].split('</section>')[0]);
    assert.match(text, /code[^.]*open.source[^.]*(?:default|unless)/i, path + '#' + id);
    assert.match(text, /(?:agree|agreed)[^.]*exception|exception[^.]*agree/i, path + '#' + id);
    assert.doesNotMatch(text, /(?:service|custom) code[^.]*Apache|Apache[^.]*custom code/i);
  }
});

test('the readable specification travels independently of the implementation platform', () => {
  const specification = main('service-designer/').split('id="specification"')[1].split('</section>')[0];
  assert.match(visible(specification), /export[^.]*PDF[\s\S]*any platform/i);
  const standards = specification.match(/<details\b[^>]*>[\s\S]*?<\/details>/)?.[0] ?? '';
  for (const term of ['PSD-AP', 'CPSV-AP', 'CCCEV', 'BPMN', 'L4']) {
    assert.ok(visible(standards).includes(term), term);
  }
  assert.match(visible(main('partners/')), /any platform/i);
  assert.doesNotMatch(visible(main('')), /PSD-AP|CPSV-AP|CCCEV/);
});

test('both hosted products explain their own deliverables and link to a relevant trial', () => {
  for (const [slug, label, trial, next, ownership] of [
    ['service-designer/', 'Service Designer', 'demo/', 'service-builder/', /any (?:delivery |implementation )?partner/i],
    ['service-builder/', 'Service Builder', 'demo/#builder', 'service-designer/', /without (?:Service Builder|Studio)/i],
  ]) {
    const body = main(slug);
    const text = visible(body);
    for (const phrase of [label, 'AI', 'fictional data', 'by invitation', 'hosted', 'commercial']) {
      assert.ok(text.toLowerCase().includes(phrase.toLowerCase()), slug + ' ' + phrase);
    }
    assert.match(text, ownership);
    assert.doesNotMatch(text, /Registry Studio|Policy Studio|planned AI|coming soon/i);
    assert.equal((body.match(/type="radio"/g) ?? []).length, 3);
    for (const dest of [trial, next, 'contact/?type=preview&context=' + label.replace(' ', '+')]) {
      assert.ok(links(body).includes(route(dest)), slug + ' to ' + dest);
    }
  }
  assert.ok(links(main('service-designer/')).includes(route('demo/#outputs')));
  assert.ok(links(main('service-builder/')).includes(selfHosting));
});

test('the fictional demo exposes the source excerpts, unanswered question and human review', () => {
  const tour = main('demo/');
  assert.match(tour, /id="outputs"/);
  assert.match(tour, /id="pharmacy-service"/);
  assert.match(visible(tour), /Service Builder/);
  const demo = tour.split('id="demo"')[1].split('</section>')[0];
  const text = visible(demo);
  for (const expected of [/fictional/i, /scripted/i, /PH-01/, /4\.2/, /CO-3/, /Upload a copy of your appointment letter\./,
    /obtain confirmation from the Companies Office/, /who.*when/i, /review change/i, /add to draft/i, /undo/i]) assert.match(text, expected);
  assert.doesNotMatch(demo, /<input|<textarea|<form\b/);
  assert.match(text, /another purpose/i);
  assert.match(visible(demo.split('id="draft-added"')[1].split('id="builder"')[0]), /another purpose/i);
  const configuration = tour.split('data-step="configuration" role=')[1].split('data-step="applicant"')[0];
  assert.match(visible(configuration), /another purpose/i);
  assert.match(visible(demo.split('<details')[1] ?? ''), /scripted/i);
  assert.equal((demo.match(/data-case=/g) || []).length, 3);
});

test('a booked inspection holds the permit, a pass only enables an officer’s decision', () => {
  const example = main('solutions/').split('id="how"')[1].split('</section>')[0];
  for (const [state, expected] of [['original', /ready for review/i], ['booked', /permit pending/i], ['passed', /ready for review/i]]) {
    assert.ok(example.includes('id="permit-' + state + '"'), state);
    const outcome = example.split('id="outcome-' + state + '"')[1].split('</article>')[0];
    assert.match(visible(outcome), expected);
    assert.doesNotMatch(visible(outcome), /permit issued|automatically approved/i);
  }
  assert.match(visible(example), /council approves/i);
  assert.match(visible(example), /officer decides/i);
  assert.match(visible(example), /local partner/i);
});

test('each product page serves only its own localised film with text and a link to the companion film', () => {
  for (const lang of ['en', 'fr']) {
    const locale = lang === 'fr' ? 'fr/' : '';
    for (const product of ['designer', 'builder']) {
      const doc = main(locale + 'service-' + product + '/');
      const prefix = '/films/govtech-' + product + '-' + lang;
      const tags = [...doc.matchAll(/<video\b[^>]*>/g)];
      assert.equal(tags.length, 1, prefix);
      const video = tags[0][0];
      assert.ok(video.includes(prefix + '-720.mp4') && video.includes(prefix + '-poster.webp'));
      assert.ok(video.includes('controls') && video.includes('playsinline') && video.includes('preload="none"'));
      assert.doesNotMatch(video, /autoplay|muted/);
      assert.ok(doc.includes('srclang="' + lang + '"') && doc.includes(prefix + '.vtt'));
      assert.ok(doc.includes('id="film"') && doc.includes('00:00') && doc.includes('['));
      const other = product === 'designer' ? 'builder' : 'designer';
      assert.ok(links(doc).includes(route(locale + 'service-' + other + '/#film')));
    }
  }
});

test('both film pages retain their bookmarks and lead to Service Builder', () => {
  for (const locale of ['', 'fr/']) {
    const path = locale + 'registry-studio/';
    const film = main(path);
    assert.match(html(path), /<title>[^<]*Service Builder/);
    for (const id of ['film', 'workspace', 'product-title', 'access-title']) assert.ok(film.includes('id="' + id + '"'), path);
    assert.ok(links(film).includes(route(locale + 'service-builder/')));
    assert.ok(links(film).includes(route(locale + 'contact/?type=preview&context=Service+Builder')));
  }
});

test('the film explains how to access the hosted tool', () => {
  const product = main('registry-studio/');
  const copy = visible(product);
  for (const phrase of [/commercial/i, /by invitation/i, /fictional data/i, /illustrat/i, /English narration/i, /Registry Stack/]) assert.match(copy, phrase);
  assert.doesNotMatch(copy, /sign in to|login/i);
  assert.ok(links(product).includes(route('services/#running')));
});

test('Stall 12 is an on-demand illustration with native controls, captions and a text alternative', () => {
  for (const path of ['solutions/', 'registry-studio/']) {
    const page = main(path);
    const video = page.match(/<video\b[^>]*>/)?.[0] ?? '';
    assert.ok(video.includes('controls') && video.includes('playsinline') && video.includes('preload="none"'));
    assert.doesNotMatch(video, /muted|autoplay/);
    for (const file of ['720.mp4', 'poster.webp', 'en.vtt']) assert.ok(page.includes('/films/govtech-stall-12-' + file));
    assert.ok(page.includes('kind="captions"') && page.includes('srclang="en"'));
    const text = visible(page);
    assert.match(text, /Play Stall 12 with sound/);
    assert.match(text, /50 (s|seconds)/);
    assert.match(text, /Report received\. Permit pending\./);
    assert.match(text, /An officer checks.*then approves the permit\./);
    assert.match(text, /English narration and captions/);
    assert.doesNotMatch(page, /registry-stack-studio-film/);
  }
});

test('readers can compare hosting and see access terms before visiting the Marketplace', () => {
  assert.ok(links(html('')).includes(route('services/#running')));
  assert.match(visible(main('')), /fictional data/i);
  assert.match(visible(main('services/')), /Development and test hosting/i);
  assert.match(visible(main('solutions/')), /86 .*free on request/i);
});

test('operator help, annual support and local enquiries are separate journeys', () => {
  const pricing = main('services/');
  const running = pricing.split('id="running"')[1];
  assert.ok(links(running).includes(selfHosting));
  assert.match(visible(running), /production/i);
  assert.match(visible(running), /quote separately/i);
  assert.match(visible(running), /written proposal/i);
  for (const context of ['Annual technical support', 'Hosting and operations']) {
    assert.ok(links(running).some(href => href.startsWith(route('contact/')) && new URL(href, origin).searchParams.get('context') === context), context);
  }
  const contact = main('contact/');
  assert.ok(links(contact).includes('mailto:' + contactEmail));
  assert.ok(visible(contact).includes(contactEmail));
  assert.ok(contact.includes('method="dialog"') && !/<form\b[^>]*action=/.test(contact));
  assert.ok(contact.includes('value="preview"') && contact.includes('id="draft-email"'));
  assert.ok(contact.indexOf('value="preview"') < contact.indexOf('value="proposal"'), 'Offer access before paid implementation');
  for (const path of ['service-designer/', 'service-builder/']) {
    assert.ok(links(main('demo/')).includes(route(path)), 'Return to ' + path + ' from the demo');
  }
});

test('an institution can request a proposal with no existing systems, roles or dates', () => {
  const prompt = /what the service must do and who will use it\./i;
  const optional = /systems[^.]*roles[^.]*dates are optional/i;
  const closing = main('services/').split('id="next-title"')[1];
  const contact = main('contact/');
  for (const text of [visible(closing), visible(contact.split('id="brief-questions"')[1].split('<form')[0])]) {
    assert.match(text, prompt);
    assert.match(text, optional);
  }
  assert.match(contact, /<textarea\b[^>]*id="message"[^>]*\brequired\b/);
});
