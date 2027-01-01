import { govTechLinks } from '../src/data/govtech.ts';
import { checkServiceLinks, checkSiteMoves } from './check-service-links.mjs';
import { catalogue } from '../src/data/product-overview.ts';
import { exampleDocs, quickstart } from '../src/data/quickstart.ts';
import { checkFrenchDirectory, checkFrenchExercise, checkFrenchGuide } from './check-french-products.mjs';
import { checkGuide as checkStudio } from './check-studio-guide.mjs';
import { checkBreg } from './check-breg.mjs';
import { checkProducts } from './check-products.mjs';
import { checkSamples } from './check-samples.mjs';
import { exampleFolders, runs } from '../src/data/licence-example.ts';
import { productGuides } from '../src/data/product-guides.ts';
import { buildArchive } from '../src/lib/archive.ts';
import { checkDeveloperJourney } from './developer-journey.mjs';
import { marketplaceCollectionHref, marketplaceMigrationEnabled } from '../src/lib/marketplace-routes.mjs';
import { registerFamilies } from '../src/data/solutions.ts';
import { localizedPath } from '../src/i18n.ts';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const htmlPath = resolve('dist/index.html');
if (!existsSync(htmlPath)) {
  console.error('dist/index.html does not exist. Run npm run build first.');
  process.exit(1);
}

checkServiceLinks(resolve('dist'));

const server = createServer(async (request, response) => {
  const { readFile } = await import('node:fs/promises');
  const { extname, join, normalize } = await import('node:path');
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  const pathname = url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname;
  const relative = normalize(pathname).replace(/^\/+/, '');
  const filePath = join(resolve('dist'), relative);
  const type = {
    '.css': 'text/css',
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.svg': 'image/svg+xml',
    '.mp4': 'video/mp4',
    '.vtt': 'text/vtt',
    '.jpg': 'image/jpeg',
  }[extname(filePath)] ?? 'application/octet-stream';
  try {
    const body = await readFile(filePath);
    response.writeHead(200, { 'content-type': type });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end('not found');
  }
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const { port } = server.address();
const url = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch();
const migrationEnabled = marketplaceMigrationEnabled(process.env.PUBLIC_MARKETPLACE_MIGRATION_ENABLED, process.env.MARKETPLACE_INDEXING_DECISION);
const failures = [];
await checkSiteMoves(browser, url);
await checkDeveloperJourney(browser, url);

const products = [
  { path: '/products/base-registry/', name: 'Base Registry Engine' },
  { path: '/products/evidence-gateway/', name: 'Registry Evidence' },
  { path: '/products/casework/', name: 'Registry Casework' },
  { path: '/products/render/', name: 'Registry Document Generation' },
  { path: '/products/messaging/', name: 'Registry Notifications' },
];
const productMenuHrefs = ['/products/', ...catalogue.map(part => part.href), '/products/studio/', '/clients/', '/self-hosting/'];
const developerHrefs = ['/ai/', '/examples/', '/community/', 'https://docs.registrystack.org/', 'https://github.com/registrystack/registry-stack'];
const redirects = [
  ['/why/', '/'],
  ['/problem/', '/'],
  ['/ecosystem/', '/'],
  ['/how-it-fits/', '/'],
  ['/notary/', '/products/evidence-gateway/'],
  ['/relay/', '/products/evidence-gateway/'],
  ['/products/registry-relay/', '/products/evidence-gateway/'],
  ['/solutions/base-registry/', '/products/base-registry/'],
  ['/solutions/evidence-gateway/', '/products/evidence-gateway/'],
  ['/solutions/protected-registry-apis/', '/products/evidence-gateway/'],
  ['/solutions/casework/', '/products/casework/'],
];

// Follow local examples without sending browser fixtures to the commercial site.
// The separate handoff checks cover retired service and sector routes.
for (const options of [
  { viewport: { width: 1440, height: 1000 }, javaScriptEnabled: false },
  { viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' },
]) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const mode = options.javaScriptEnabled === false ? 'no JavaScript' : 'reduced motion';
  const fail = (message) => failures.push(`${mode}: ${message}`);
  await page.goto(url);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content', exact: true });
  if (!await skip.evaluate((link) => link === document.activeElement)) fail('the first keyboard stop must skip repeated navigation');
  await page.keyboard.press('Enter');
  if (!await page.locator('main').evaluate((main) => main === document.activeElement)) fail('the skip link must focus the main content without JavaScript');
  const followAnchor = async (link, target, label) => {
    if (await link.count() !== 1 || await link.getAttribute('href') !== target) {
      fail(`${label} must lead to ${target}`);
      return;
    }
    await link.click();
    if (new URL(page.url()).hash !== target || !await page.locator(target).isVisible()) {
      fail(`${label} did not reach a visible ${target} destination`);
    }
  };
  await page.goto(url);

  // On narrow viewports the same developer links live inside the menu.
  const menu = page.locator('.nav-group');
  const openNavigation = async () => {
    if (await page.locator('summary .nav-compact').isVisible()) await menu.locator('summary').click();
  };
  await openNavigation();
  const aiLink = page.locator('.top-nav a[href="/ai/"]:visible');
  if (await aiLink.count() !== 1) fail('navigation must offer a visible AI exercise');
  else {
    await aiLink.click();
    if (new URL(page.url()).pathname !== '/ai/' || !await page.locator('main #brief').isVisible()) {
      fail('AI navigation must open the exercise');
    }
  }
  for (const lang of ['en', 'fr']) {
    const local = path => localizedPath(path, lang);
    const studio = govTechLinks(lang, process.env.PUBLIC_GOVTECH_STUDIO_URL);
    const visit = async path => {
      const route = local(path);
      const response = await page.goto(new URL(route, url).href);
      if (response?.status() !== 200 || new URL(page.url()).pathname !== route ||
          !await page.locator('main h1').isVisible() || await page.locator('html').getAttribute('lang') !== lang) {
        fail(`${route} must open in ${lang} with a visible title`);
      }
    };
    const followPage = async (container, path) => {
      const route = local(path);
      const link = page.locator(`${container} a[href="${route}"]`);
      if (await link.count() !== 1 || !await link.isVisible()) {
        fail(`${page.url()} must offer a visible link to ${route} in ${container}`);
        return false;
      }
      await link.click();
      if (page.url() !== new URL(route, url).href || !await page.locator('main h1').isVisible()) {
        fail(`the link from ${container} did not open ${route}`);
        return false;
      }
      return true;
    };
    for (const [route, target] of [
      ['/digital-public-infrastructure/', '#shared-capabilities'],
      ['/data-spaces/', '#example'],
    ]) {
      await visit(route);
      await followAnchor(page.locator(`main a[href="${target}"]`).first(), target, local(route));
      if (!await page.locator(`main a[href="${studio.project}"]`).first().isVisible()) {
        fail(`${local(route)} must offer a direct project enquiry`);
      }
    }
    await visit('/ai/');
    if (await followPage('main #uses', '/products/studio/')) {
      await checkStudio(page, options.javaScriptEnabled !== false);
    }
    await visit('/ai/');
    if (await followPage('main #uses', '/ai/citizen-access/')) {
      const hero = page.locator('main .hero');
      const caption = hero.locator('figure figcaption').filter({ hasText: lang === 'fr' ? 'Exemple fictif' : 'Fictional example' });
      if (!await caption.isVisible()) fail(`${lang} citizen access must label the fictional illustration`);
      if (!await hero.locator(`a[href="${studio.project}"]`).isVisible()) {
        fail(`${lang} citizen access needs a direct enquiry without form parameters`);
      }
      await followAnchor(hero.locator('a[href="#correction-example"]'), '#correction-example', 'citizen access');
      if (!await page.locator('main a[href="https://docs.registrystack.org/configure/citizen-chat-assistant/"]').first().isVisible()) {
        fail(`${lang} citizen access must offer its integration guide`);
      }
    }

    await visit('/');
    if (!await followPage('#services', '/for-institutions/')) continue;
    if (!await page.locator('#developers #start-testing').isVisible() ||
        await page.locator('#developers li:visible').count() !== 3) {
      fail(`${lang} institutions must be able to follow the local test from either bookmark`);
    }
    if (!/Apache[- ]2\.0/.test(await page.locator('#open-source').innerText()) ||
        !await page.locator(`#open-source a[href="${studio.services}"]`).isVisible()) {
      fail(`${lang} institutional guide must distinguish the core licence from paid services`);
    }
    for (const route of ['/products/', '/self-hosting/', '/security/', '/examples/#models']) {
      if (!await page.locator(`main a[href="${local(route)}"]`).first().isVisible()) fail(`${lang} institutional guide must link to ${route}`);
    }
    if (/\bBReg\b/.test(await page.locator('main').innerText())) fail('institutional guide exposes the internal product abbreviation');
    await followAnchor(page.locator('#get-started a[href="#shared-work"]'), '#shared-work', 'institutional guide');
    for (const key of ['check-a-fact', 'review-changes', 'verifiable-credentials']) {
      const route = local('/examples/' + key + '/');
      if (!await page.locator(`#shared-work a[href="${route}"]`).isVisible()) fail(`missing institutional example ${route}`);
    }
    if (await followPage('#open-source', '/architecture/headless/') &&
        !await page.locator('main a[href="https://docs.registrystack.org/start/adopt/"]').first().isVisible()) {
      fail(`${lang} headless architecture must lead to the adoption guide`);
    }
    await visit('/for-institutions/');
    await followPage('#get-started', '/get-started/');
  }

  // All product choices remain available on desktop and in the compact menu.
  await page.goto(url);
  await menu.locator('summary').click();
  const navLinks = await page.locator('.top-nav a:visible').evaluateAll(links => links.map(link => link.getAttribute('href')));
  const community = page.locator('.community-menu');
  if (await community.isVisible()) {
    await community.locator('summary').click();
    const communityLinks = await community.locator('a:visible').evaluateAll(links => links.map(a => a.getAttribute('href')));
    if (!communityLinks.includes('/blog/') || !communityLinks.some(href => href.endsWith('/releases'))) fail('community menu must include field notes and releases');
    navLinks.push(...communityLinks);
    await community.locator('summary').click();
  }
  for (const href of [...productMenuHrefs, ...developerHrefs, '/get-started/', '/examples/#models']) {
    if (navLinks.filter(link => link === href).length !== 1) fail(`expected a single visible navigation link to ${href}`);
  }
  const productNames = await menu.locator('.menu-products a strong').allTextContents();
  if (productNames.join() !== [...catalogue.map(part => part.name), 'Service Builder'].join()) fail('menu must name every component and Service Builder in catalogue order');
  for (const href of ['/for-institutions/', '/examples/', '/security/', '/products/studio/']) {
    if (!await page.locator(`footer a[href="${href}"]`).isVisible()) fail(`footer must retain ${href}`);
  }
  for (const product of products) {
    if (await page.locator(`#capabilities a[href="${product.path}"]`).count() !== 1) {
      fail(`the interactive catalogue must include ${product.name} exactly once`);
    }
  }

  for (const part of catalogue.filter(item => !item.example)) {
    await page.goto(url);
    const link = page.locator('#capabilities a[href="' + part.href + '"]');
    await link.click();
    await page.waitForLoadState('load');
    if (new URL(page.url()).pathname !== part.href || !(await page.title()).includes(part.name)) fail(part.name + ' guide missing');
    const main = page.locator('main');
    for (const id of ['walkthrough', 'try-it']) {
      if (!await main.locator('a[href="#' + id + '"]').first().isVisible() || !await main.locator('#' + id).isVisible()) fail(part.name + ' missing ' + id);
    }
    for (const href of [part.tutorial, part.reference]) {
      if (!await main.locator('a[href="' + href + '"]').first().isVisible()) fail(part.name + ' missing ' + href);
    }
    if (await main.locator('a[href="/examples/licence.tar.gz"]').count()) fail(part.name + ' incorrectly offers the older licence example');
    const { checkGuide } = await import('./check-' + part.key + '-guide.mjs');
    await checkGuide(page, options.javaScriptEnabled !== false);
    await checkFrenchExercise(page, url, part, options.javaScriptEnabled !== false);
  }

  // Follow the actual product links, then verify both next steps on the page
  // they open. Merely checking hrefs would miss a stale or broken destination.
  for (const product of products) {
    await page.goto(url);
    const link = page.locator(`#capabilities a[href="${product.path}"]`).first();
    if (!await link.isVisible()) {
      fail(`homepage is missing its ${product.name} product link`);
      continue;
    }
    await link.click();
    await page.waitForLoadState('domcontentloaded');
    if (new URL(page.url()).pathname !== product.path || !await page.locator('h1').isVisible() ||
        !(await page.title()).includes(product.name)) {
      fail(`${product.name} link did not open its product page`);
      continue;
    }
    const key = product.path.split('/')[2];
    const js = options.javaScriptEnabled !== false;
    if (key === 'base-registry') await checkBreg(page, js);
    else {
      const { checkGuide } = await import('./check-' + key + '-guide.mjs');
      await checkGuide(page, js);
    }
    await checkSamples(page, product.name);
    const run = runs[key];
    const exercise = page.locator('#product-example');
    if (!(await exercise.innerText()).includes(quickstart.release) ||
        !await exercise.locator('a[download][href="/examples/licence.tar.gz"]').isVisible()) {
      fail(product.name + ' must identify and offer the recorded project');
    }
    if (await page.locator('#developers + figure [data-copy-text]').textContent() !== run.localCommands) fail(product.name + ' must show how to run its project');
    if (!(await page.locator('#developers + figure').innerText()).includes(run.result)) fail(product.name + ' must show what a passing run says');
    await page.goto(new URL('/fr' + product.path, url).href);
    await checkFrenchGuide(page, catalogue.find(part => part.key === key), js);
    await page.goto(new URL(product.path, url).href);
    await followAnchor(page.locator('.product-hero .product-actions a').first(), '#product-example', `${product.name} primary action`);
    await page.goto(new URL(product.path, url).href);
    await followAnchor(page.locator('.product-hero .product-actions a').nth(1), '#api-explorer', `${product.name} API action`);
    const release = page.locator('.product-hero .facts a', { hasText: quickstart.release });
    const target = key === 'base-registry' ? '#breg-preview' : '#release-preview';
    await followAnchor(release, target, product.name + ' release changes');
    if (!(await page.locator(target).innerText()).includes('0.63')) fail(product.name + ' must link to its release changes');
    const tutorialPath = new URL(catalogue.find(part => part.key === key).tutorial).pathname;
    const tutorial = page.locator(`#fit a[href^="https://docs.registrystack.org${tutorialPath}"]`);
    if (!await tutorial.count() || !await tutorial.first().isVisible() ||
        new URL(await tutorial.first().getAttribute('href')).pathname !== tutorialPath) {
      fail(`${product.name} is missing its maintained tutorial`);
    }
    const href = productGuides('en')[key].operations;
    const deployment = key === 'render' || key === 'messaging' ? exampleDocs(href) : href;
    const operations = page.locator(`#fit a[href="${deployment}"]`);
    if (!await operations.count() || !await operations.first().isVisible()) {
      fail(`${product.name} is missing its deployment guide`);
    }
    const unnamedSections = await page.locator('main > section').evaluateAll((sections) => sections.filter((section) => {
      if (section.getAttribute('aria-label')?.trim()) return false;
      const labels = section.getAttribute('aria-labelledby')?.split(/\s+/) ?? [];
      return labels.length === 0 || labels.some((id) => !document.getElementById(id)?.textContent.trim());
    }).length);
    if (unnamedSections > 0) fail(`${product.name} has ${unnamedSections} section(s) without an accessible name`);
  }

  const archive = await page.request.get(new URL('/examples/licence.tar.gz', url).href);
  if (!archive.ok() || !buildArchive(exampleFolders).equals(await archive.body())) fail('the example archive must match the example folders');

  await checkFrenchDirectory(page, url, options.javaScriptEnabled !== false);
  await checkProducts(page, url, options.javaScriptEnabled !== false);
  const implementationHref = govTechLinks('en', process.env.PUBLIC_GOVTECH_STUDIO_URL).services;
  const implementation = page.locator(`main a[href="${implementationHref}"]`);
  if (!await implementation.first().isVisible()) fail('product overview must expose implementation responsibilities');

  // The migration gate verifies redirected routes separately, without sending
  // browser fixtures to the live marketplace.
  if (!migrationEnabled) {
  await page.goto(`${url}starters/`);
  const collectionLinks = await page.locator('main .configuration-areas a[href^="https://marketplace.registrystack.org/collections/"]').evaluateAll((links) => links.map((a) => a.href));
  const expectedCollections = registerFamilies.map(area => marketplaceCollectionHref(area.key));
  if (collectionLinks.length !== expectedCollections.length || expectedCollections.some((href) => !collectionLinks.includes(href))) fail('the former catalogue must retain seven exact collection handoffs');
  if (await page.locator('main .starter-card').count()) fail('the former catalogue must not repeat the marketplace pack listing');

  // Old bookmarks remain readable, while current models and access requests
  // have one home in the marketplace.
  await page.goto(`${url}starters/professional-licensing/`);
  if (!await page.locator('main h1').isVisible()) fail('the archived reference must remain readable');
  const currentConfiguration = page.locator('main .hero a[data-journey="marketplace-current-configuration"]');
  if (await currentConfiguration.count() !== 1 || await currentConfiguration.getAttribute('href') !== 'https://marketplace.registrystack.org/packs/professional-licensing/') fail('the archived reference must lead to its exact current pack');
  if (await page.locator('main [data-starter-request-form], main a[download], main a[href$=".zip"]').count()) fail('archived references must not offer outdated local access or downloads');

  }

  await page.goto(`${url}contact/`);
  const contactLink = page.locator('footer a[href^="/contact/?type=question"]');
  if (!await contactLink.isVisible()) fail('the footer must offer a question form');
  for (const route of ['/ai/', '/examples/', '/community/', ...productMenuHrefs, '/get-started/']) {
    await page.goto(new URL(route, url).href);
    await menu.locator('summary').click();
    if (route === '/community/' && await community.isVisible()) await community.locator('summary').click();
    const currentEntries = await page.locator('.top-nav a[aria-current="page"]:visible').evaluateAll(
      links => links.map(link => new URL(link.href).pathname),
    );
    if (currentEntries.join() !== route) fail(`${route} must mark only its own navigation entry as current`);
  }

  // Contact source attribution must not rewrite a same-document skip link,
  // reload the page or replace the referring service's source query.
  await page.goto(`${url}contact/?type=question&context=Registry+Studio&source=%2Fproducts%2Fstudio%2F`);
  const contactBeforeSkip = new URL(page.url());
  const contactSkip = page.getByRole('link', { name: 'Skip to main content', exact: true });
  if (await contactSkip.getAttribute('href') !== '#main-content') fail('contact skip link must remain a fragment');
  await contactSkip.focus();
  await page.keyboard.press('Enter');
  if (new URL(page.url()).search !== contactBeforeSkip.search ||
      !await page.locator('main').evaluate((main) => main === document.activeElement)) fail('contact skip navigation must preserve source and focus');

  for (const [from, to] of redirects) {
    await page.goto(new URL(from, url).href);
    const target = new URL(to, url);
    try {
      await page.waitForURL(target.href, { timeout: 5000 });
      if (!await page.locator('main h1').isVisible()) fail(`${from} redirects to a missing page`);
    } catch {
      fail(`${from} did not redirect to ${target.pathname}${target.hash}`);
    }
  }
  await context.close();
}

await browser.close();
server.close();

if (failures.length > 0) {
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exit(1);
}

console.log('homepage evaluation journey passed');
