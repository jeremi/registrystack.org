import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { movedPaths, siteMove } from '../src/data/site-moves.ts';
import { govTechLinks } from '../src/data/govtech.ts';
import { htmlHrefs } from './check-links-http.mjs';

export function checkServiceLinks(directory, base = process.env.PUBLIC_GOVTECH_STUDIO_URL) {
  assert.ok(!existsSync(join(directory, 'govtech')), 'The developer build must not publish a second copy of GovTech Studio');
  const page = (route) => readFileSync(join(directory, route, 'index.html'), 'utf8');
  const main = (route) => page(route).split('<main')[1]?.split('</main>')[0] ?? '';
  const link = (route, href) => assert.ok([...htmlHrefs(main(route))].includes(href), route + ' must link to ' + href);
  for (const locale of ['en', 'fr']) {
    const prefix = locale === 'fr' ? '/fr' : '';
    const links = govTechLinks(locale, base);
    link(prefix + '/', prefix + '/self-hosting/');
    link(prefix + '/', links.operations);
    link(prefix + '/self-hosting/', links.operations);
    link(prefix + '/products/', links.services);
    link(prefix + '/products/', prefix + '/self-hosting/');
    link(prefix + '/products/studio/', links.builder);
    link(prefix + '/products/studio/', links.builderAccess);
    link(prefix + '/for-institutions/', links.services);
    link(prefix + '/contact/', links.proposal);
    link(prefix + '/contact/', prefix + '/examples/#models');
    const footer = page(prefix + '/').split('<footer').at(-1);
    for (const href of [links.sectors, links.services, links.customization, links.partners, links.project, prefix + '/examples/#models']) {
      assert.ok(footer.includes('href="' + href + '"'), 'Footer link missing ' + href);
    }
  }
  link('/products/', 'https://docs.registrystack.org/configure/adapter-consultation/#reads');
  link('/products/', 'https://docs.registrystack.org/configure/adapter/#typed-payment-hosting');
  for (const route of ['/products/', '/data-spaces/']) {
    link(route, 'https://docs.registrystack.org/configure/discovery/#add-a-dcat-or-dsp-catalogue');
  }
  const sitemap = readFileSync(join(directory, 'sitemap-0.xml'), 'utf8');
  for (const path of movedPaths) {
    const html = page(path);
    const target = siteMove(path, base);
    assert.ok(!sitemap.includes('https://registrystack.org' + path + '</loc>'), path + ' leaked into the sitemap');
    assert.match(html, /name="robots" content="noindex"/, path);
    assert.ok(html.includes('href="' + target.href + '"'), path + ' needs a manual link');
    assert.ok(html.includes('content="0;url=' + target.href + '"'), path + ' needs a native refresh');
    for (const href of [target.href, ...Object.values(target.anchors)]) {
      if (!href.startsWith('/')) continue;
      const [route, id] = href.split('#');
      const destination = page(route);
      if (id) assert.ok(destination.includes('id="' + id + '"'), path + ' missing target ' + href);
    }
  }
}

// Exercise the generated documents without contacting the public site.
// The delivery site's own export checks validate its pages and section IDs.
export async function checkSiteMoves(browser, origin, base = process.env.PUBLIC_GOVTECH_STUDIO_URL) {
  const studio = govTechLinks('en', base);
  for (const javaScriptEnabled of [true, false]) {
    const page = await browser.newPage({ javaScriptEnabled });
    try {
      await page.route(studio.root + '**', route => route.fulfill({ contentType: 'text/html', body: '<title>Destination</title>' }));
      for (const path of movedPaths) {
        const { href, anchors } = siteMove(path, base);
        const cases = [['', href]];
        if (javaScriptEnabled) {
          cases.push(['#unknown', href]);
          for (const [hash, to] of Object.entries(anchors)) cases.push(['#' + hash, to]);
        }
        for (const [hash, to] of cases) {
          const start = new URL(path + '?context=private&source=ignored' + hash, origin);
          await page.goto(start.href, { waitUntil: 'commit' });
          await page.waitForURL(new URL(to, origin).href, { waitUntil: 'domcontentloaded', timeout: 5000 });
        }
      }
    } finally {
      await page.close();
    }
  }
}
