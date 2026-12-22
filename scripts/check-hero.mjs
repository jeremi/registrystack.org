import { govTechLinks } from '../src/data/govtech.ts';
import { checkServiceLinks } from './check-service-links.mjs';
import { checkSamples } from './check-samples.mjs';
import { exampleFolders, runs } from '../src/data/licence-example.ts';
import { productGuides } from '../src/data/product-guides.ts';
import { buildArchive } from '../src/lib/archive.ts';
import { checkDeveloperJourney } from './developer-journey.mjs';
import { marketplaceMigrationEnabled } from '../src/lib/marketplace-routes.mjs';
import { existsSync, readFileSync } from 'node:fs';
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
await checkDeveloperJourney(browser, url);

const products = [
  { path: '/products/base-registry/', name: 'Base Registry Engine', tutorial: '/tutorials/first-breg/' },
  { path: '/products/evidence-gateway/', name: 'Registry Evidence', tutorial: '/tutorials/first-evidence-assertion/' },
  { path: '/products/casework/', name: 'Registry Casework', tutorial: '/tutorials/first-casework/' },
  { path: '/products/render/', name: 'Registry Render', tutorial: '/tutorials/first-render-document/' },
  { path: '/products/messaging/', name: 'Registry Messaging', tutorial: '/tutorials/first-messaging/' },
];
const institutions = new URL('/for-institutions/', url).href;
const productMenuHrefs = ['/products/', ...products.map(product => product.path), '/clients/', '/self-hosting/'];
const developerHrefs = ['/ai/', '/examples/', '/community/', 'https://docs.registrystack.org/', 'https://github.com/registrystack/registry-stack'];
const solutionMenuHrefs = [
  '/solutions/',
  ...[...readFileSync(resolve('src/data/solutions.ts'), 'utf8').matchAll(/slug: '(\/solutions\/[^']+)'/g)]
    .map((match) => match[1]),
];
const familySolutionHrefs = new Set(
  [...readFileSync(resolve('src/data/solutions.ts'), 'utf8')
    .matchAll(/slug: '(\/solutions\/[^']+)'[\s\S]*?kind: '(register-family|cross-cutting)'/g)]
    .filter((match) => match[2] === 'register-family')
    .map((match) => match[1]),
);
const redirects = [
  ['/why/', '/'],
  ['/problem/', '/'],
  ['/ecosystem/', '/'],
  ['/how-it-fits/', '/'],
  ['/use-cases/', '/solutions/'],
  ['/pilot/', '/pricing/'],
  ['/pilot/#support', '/pricing/#support'],
  ['/pilot/#scope', '/pricing/#scope'],
  ['/pilot/#stewardship', '/pricing/'],
  ['/notary/', '/products/evidence-gateway/'],
  ['/relay/', '/products/evidence-gateway/'],
  ['/products/registry-relay/', '/products/evidence-gateway/'],
  ['/solutions/base-registry/', '/products/base-registry/'],
  ['/solutions/evidence-gateway/', '/products/evidence-gateway/'],
  ['/solutions/protected-registry-apis/', '/products/evidence-gateway/'],
  ['/solutions/casework/', '/products/casework/'],
];

const isContactRoute = (href, type, context) => {
  if (!href) return false;
  const target = new URL(href, url);
  const allowed = new Set(['type', 'context', 'source']);
  if (target.origin !== new URL(url).origin || target.pathname !== '/contact/' ||
      [...target.searchParams.keys()].some((key) => !allowed.has(key)) ||
      target.searchParams.getAll('type').length !== 1 || target.searchParams.get('type') !== type) {
    return false;
  }
  const contexts = target.searchParams.getAll('context');
  return context === undefined ? contexts.length === 0 : contexts.length === 1 && contexts[0] === context;
};

// Exploring solutions, describing a service, understanding the products,
// trying a tutorial, and finding paid help must all work without JavaScript
// and with reduced motion.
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
  // Buyers can enter through customization, programme-level DPI, or a local
  // service without choosing a starter or relying on JavaScript.
  for (const route of ['/customization/', '/digital-public-infrastructure/', '/data-spaces/', '/solutions/local-government/']) {
    const response = await page.goto(new URL(route, url).href);
    if (response?.status() !== 200) {
      fail(`buyer route ${route} does not open successfully`);
      continue;
    }
    if (!await page.locator('main h1').isVisible()) fail(`buyer route ${route} has no visible title`);
    const nextSteps = page.locator('main a[href="/pricing/"], main a[href^="/contact/?type=service&context="]');
    if (!await nextSteps.count()) fail(`buyer route ${route} has no way to discuss delivery`);
    const serviceInquiries = page.locator('main a[data-journey="service-inquiry"]');
    for (const inquiry of await serviceInquiries.all()) {
      if (!isContactRoute(await inquiry.getAttribute('href'), 'service',
          new URL(await inquiry.getAttribute('href'), url).searchParams.get('context'))) {
        fail(`buyer route ${route} has a service inquiry without its contextual contact route`);
      }
    }
  }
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
  for (const [route, nextStep] of [
    ['/ai/service-design/', '/customization/'],
    ['/customization/', '/pricing/'],
    ['/ai/citizen-access/', 'https://docs.registrystack.org/configure/breg-mcp/'],
    ['/products/studio/', '/customization/'],
    ['/architecture/headless/', 'https://docs.registrystack.org/start/adopt/'],
  ]) {
    const [start, area] = route === '/architecture/headless/' ? ['/solutions/', 'main #products'] : ['/ai/', 'main #uses'];
    await page.goto(new URL(start, url).href);
    const link = page.locator(`${area} a[href="${route}"]:visible`).first();
    if (!await link.count()) {
      fail(`${start} must give readers a visible link to ${route}`);
      continue;
    }
    await link.click();
    if (new URL(page.url()).pathname !== route || !await page.locator('main h1').isVisible()) {
      fail(`the link from ${start} did not open ${route}`);
    } else if (!await page.locator(`main a[href^="${nextStep}"]:visible`).count()) {
      fail(`${route} must offer its next step at ${nextStep}`);
    }
  }
  for (const [route, exampleTarget, inquiryContext] of [
    ['/ai/service-design/', '#worked-example', 'AI-assisted service design'],
    ['/customization/', '#change-example', 'AI-assisted implementation'],
    ['/ai/citizen-access/', '#correction-example', 'AI for citizen access'],
  ]) {
    const landingUrl = new URL(route, url).href;
    await page.goto(landingUrl);
    const hero = page.locator('main .hero');
    const figure = hero.locator('figure figcaption').filter({ hasText: 'Fictional example' });
    if (route !== '/ai/' && (await figure.count() !== 1 || !await figure.isVisible())) {
      fail(`${route} must show a labelled illustration in its hero`);
    }

    const inquiry = hero.locator('a.button-primary[data-journey="service-inquiry"]');
    if (await inquiry.count() !== 1 || !isContactRoute(await inquiry.getAttribute('href'), 'service', inquiryContext)) {
      fail(`${route} must lead with a contextual service inquiry`);
    } else {
      await inquiry.click();
      if (!isContactRoute(page.url(), 'service', inquiryContext) || !await page.locator('#contact-title').isVisible()) {
        fail(`${route} hero inquiry must open the contact page with its service context`);
      }
      await page.goto(landingUrl);
    }
    await followAnchor(hero.locator('a.button-secondary'), exampleTarget, `${route} hero example`);
  }
  // Verify the specialist page's own example rather than requiring an
  // unrelated interface-choice page to advertise it.
  await page.goto(new URL('/data-spaces/', url).href);
  await followAnchor(page.locator('.hero .hero-actions a').first(), '#example', 'data spaces example');
  await page.goto(institutions);

  const heroPrimary = page.locator('.hero .hero-actions a').first();
  if (await heroPrimary.count() !== 1 || await heroPrimary.getAttribute('href') !== '/solutions/' || !await heroPrimary.isVisible()) {
    fail('hero primary action must visibly lead to /solutions/');
  } else {
    await heroPrimary.click();
    await page.waitForLoadState('domcontentloaded');
    if (new URL(page.url()).pathname !== '/solutions/' || !await page.locator('main h1').isVisible()) {
      fail('hero primary action did not open the solutions page');
    } else {
      if (await page.locator('#registers .solution-area-grid a').count() !== familySolutionHrefs.size) {
        fail('the solutions directory must retain every service family');
      }
      const licensing = page.locator('#registers a[href="/solutions/licensing/"]');
      if (await licensing.count() !== 1) {
        fail('the service catalogue must offer a route to licensing');
      } else {
        await licensing.click();
        await page.waitForLoadState('domcontentloaded');
        const localExample = page.locator('main a[href="/solutions/local-government/"]');
        if (await localExample.count() !== 1) {
          fail('the licensing page must provide a route to its local-permit example');
        } else {
          await localExample.click();
          await page.waitForLoadState('domcontentloaded');
          if (new URL(page.url()).pathname !== '/solutions/local-government/' || !await page.locator('main h1').isVisible()) {
            fail('the local-permit example must open from the licensing page');
          }
        }
      }
      for (const route of ['/solutions/check-a-fact/', '/solutions/review-changes/', '/solutions/verifiable-credentials/']) {
        await page.goto(institutions);
        if (await page.locator(`#shared-work a[href="${route}"]`).count() !== 1) {
          fail(`the institutional guide must offer a clear route to ${route}`);
        }
        await page.goto(`${url}solutions/`);
        const taskLink = page.locator(`main a[href="${route}"]`);
        if (await taskLink.count() !== 1) {
          fail(`the solutions overview must offer a clear route to ${route}`);
          continue;
        }
        await taskLink.click();
        await page.waitForLoadState('domcontentloaded');
        if (new URL(page.url()).pathname !== route || !await page.locator('main h1').isVisible()) {
          fail(`the solutions overview link did not open ${route}`);
        }
        for (const anchor of ['example', 'fit']) {
          const action = page.locator(`.hero-actions a[href="#${anchor}"]`);
          if (await action.count() !== 1 || await page.locator(`#${anchor}`).count() !== 1) {
            fail(`${route} must lead to its ${anchor} section`);
          }
        }
      }
      await page.goto(`${url}solutions/`);
      const inquiry = page.locator('.final-cta a[href^="/contact/?type=service&context="]');
      if (await inquiry.count() !== 1 || !isContactRoute(await inquiry.getAttribute('href'), 'service', 'Registry Stack')) {
        fail('the solutions closing invitation must let readers describe their service without choosing a configuration');
      }
      for (const route of solutionMenuHrefs.slice(1)) {
        const response = await page.goto(new URL(route, url).href);
        if (response?.status() !== 200) {
          fail(`${route} must open before a reader discusses a service`);
          continue;
        }
        const contact = page.locator('.final-cta .button-primary');
        const contactHref = await contact.getAttribute('href');
        const contactContext = new URL(contactHref, url).searchParams.get('context');
        if (await contact.count() !== 1 || !contactContext || !isContactRoute(contactHref, 'service', contactContext)) {
          fail(`${route} must offer a contextual service inquiry`);
        }
        if (familySolutionHrefs.has(route)) {
          const duplicateIds = await page.locator('[id]').evaluateAll(elements => {
            const ids = elements.map(element => element.id);
            return ids.filter((id, index) => ids.indexOf(id) !== index);
          });
          if (duplicateIds.length) fail(`${route} has duplicate IDs: ${duplicateIds.join(', ')}`);
          const key = route.split('/').filter(Boolean).at(-1);
          const collection = `https://marketplace.registrystack.org/collections/${key}/`;
          if (await page.locator(`#starters a[href="${collection}"]`).count() !== 1 ||
              await page.locator('main a[href^="/starters/"]').count() !== 0) {
            fail(`${route} must hand configuration browsing to its matching marketplace collection`);
          }
          if (!await page.locator('main a[href="/examples/#catalogue"]').count()) {
            fail(`${route} must retain the technical evaluation route`);
          }
        }
      }
    }
  }
  await page.goto(institutions);
  // Check visible choices and adoption facts, not the historical #customization
  // identifier, which is retained as an inbound anchor for the AI entry.
  const homeOrder = await page.evaluate(() => {
    const sections = [...document.querySelectorAll('main > section')];
    const linksTo = (section, path) => [...section.querySelectorAll('a')]
      .some(link => new URL(link.href).pathname === path);
    return {
      services: sections.findIndex(section => linksTo(section, '/solutions/licensing/') && linksTo(section, '/solutions/')),
      adoption: sections.findIndex(section => linksTo(section, '/pricing/') && /Apache[- ]2\.0/.test(section.innerText) && /Aubex/.test(section.innerText)),
      ai: sections.findIndex(section => linksTo(section, '/ai/')),
      technical: sections.findIndex(section => [...section.querySelectorAll('a')]
        .some(link => new URL(link.href).hostname === 'docs.registrystack.org' && new URL(link.href).pathname.startsWith('/tutorials/'))),
    };
  });
  if (Object.values(homeOrder).some(index => index < 0) ||
      Math.max(homeOrder.services, homeOrder.adoption) >= homeOrder.technical) {
    fail('institutional guide must show actual service choices and adoption/ownership before technical tutorials');
  }
  if (Math.max(homeOrder.services, homeOrder.adoption) >= homeOrder.ai) {
    fail('institutional guide must explain service fit and ownership before the AI overview route');
  }
  // The licensing detail sequence keeps all four steps readable: the highlight
  // moves, the text never changes. The pause control only exists when the
  // script is allowed to move the highlight.
  const checkWeek = async (label) => {
    const daySteps = page.locator('.register-week .day-step');
    if (await daySteps.count() !== 4 || !(await daySteps.evaluateAll((steps) => steps.every((step) => step.getBoundingClientRect().height > 0)))) {
      fail(`${label}: the working-week sequence must show four visible steps`);
    }
    if (await page.locator('.register-week .day-step.is-active').count() !== 1) {
      fail(`${label}: exactly one working-week step is highlighted`);
    }
    if (await page.locator('.register-week .day-pause').count() !== 0) {
      fail(`${label}: the working-week pause control must not appear without JavaScript or with reduced motion`);
    }
  };
  const studio = govTechLinks('en', process.env.PUBLIC_GOVTECH_STUDIO_URL);
  const heroInquiry = page.locator('.hero .hero-actions a').nth(1);
  const projectHref = await heroInquiry.getAttribute('href');
  const projectRoute = studio ? projectHref === studio.project : isContactRoute(projectHref, 'service', 'Registry Stack');
  if (!projectRoute || !await heroInquiry.isVisible()) {
    fail('the institutional hero must link directly to a project enquiry');
  }
  // A register family page tells the same kind of story for its own record,
  // and its hero leads to that figure.
  await page.goto(`${url}solutions/licensing/`);
  await followAnchor(page.locator('.hero .hero-actions a').first(), '#example', 'licensing hero primary action');
  await checkWeek('licensing');
  // Existing institutional readers can still reach both flagship tutorials.
  await page.goto(institutions + '#developers');
  const tutorialLinks = await page.locator('#developers a.developer-tutorial').evaluateAll(
    (links) => links.map((link) => {
      const { origin, pathname } = new URL(link.href);
      return { origin, pathname };
    }),
  );
  if (tutorialLinks.length !== 2 || products.slice(0, 2).some((product) =>
    tutorialLinks.filter((link) => link.origin === 'https://docs.registrystack.org' && link.pathname === product.tutorial).length !== 1)) {
    fail('developer chooser must link once to each maintained flagship tutorial');
  }
  if (!await page.locator('#developers #start-testing, #start-testing #developers').count()) {
    fail('the old start-testing anchor must still reach the developer chooser');
  }
  // The public name is intentional. URLs and element IDs may still use the CLI name.
  if (/\bBReg\b/.test(await page.locator('body').innerText())) {
    fail('institutional guide exposes the internal product abbreviation');
  }
  // The designed service remains readable without JavaScript and with reduced motion.
  const mockup = page.locator('figure.home-service-mockup');
  if (!await mockup.isVisible() || !await mockup.locator('figcaption').isVisible()) {
    fail('the designed service and its illustrative caption must remain visible');
  }
  for (const part of ['.application-content', '.staff-review', '.register-panel']) {
    if (!await mockup.locator(part).isVisible()) fail(`service mockup is missing visible ${part}`);
  }
  if (await mockup.locator('button, input, select, textarea, [role="button"]').count()) {
    fail('the static service illustration must not expose nonfunctional controls');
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
  for (const href of [...productMenuHrefs, ...developerHrefs, '/get-started/']) {
    if (navLinks.filter(link => link === href).length !== 1) fail(`expected a single visible navigation link to ${href}`);
  }
  const productNames = await menu.locator('.menu-products a strong').allTextContents();
  if (productNames.join() !== products.map(product => product.name).join()) fail('menu must name every released product in order');
  for (const href of ['/for-institutions/', '/solutions/', '/pricing/', '/security/', '/products/studio/']) {
    if (!await page.locator(`footer a[href="${href}"]`).isVisible()) fail(`footer must retain ${href}`);
  }
  for (const product of products) {
    if (await page.locator(`#capabilities a[href="${product.path}"]`).count() !== 1) {
      fail(`the interactive catalogue must include ${product.name} exactly once`);
    }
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
    await checkSamples(page, product.name);
    const run = runs[Object.keys(runs).find(key => product.path === '/products/' + key + '/')];
    if (await page.locator('#developers + figure [data-copy-text]').textContent() !== run.commands) fail(product.name + ' must show how to run its project');
    if (!(await page.locator('#developers + figure').innerText()).includes(run.result)) fail(product.name + ' must show what a passing run says');
    // The French pages keep the choices that need no script.
    await page.goto(new URL('/fr' + product.path, url).href);
    const sample = page.locator('.product-example');
    for (const label of await sample.locator('.options label').all()) {
      await label.click();
      const selected = await label.getAttribute('for');
      const answer = await sample.locator('#' + selected).getAttribute('aria-describedby');
      await sample.locator('#' + answer).waitFor({ state: 'visible', timeout: 2000 });
      if (await sample.locator('.result:visible').count() !== 1) fail(product.name + ' must show one matching result');
    }
    if (!await sample.locator('.options label').count()) fail(product.name + ' lost its French choices');
    await page.goto(new URL(product.path, url).href);
    await followAnchor(page.locator('.product-hero .product-actions a').first(), '#product-example', `${product.name} primary action`);
    await page.goto(new URL(product.path, url).href);
    await followAnchor(page.locator('.product-hero .product-actions a').nth(1), '#fit', `${product.name} implementation fit action`);
    const tutorial = page.locator(`#fit a[href^="https://docs.registrystack.org${product.tutorial}"]`);
    if (!await tutorial.count() || !await tutorial.first().isVisible() ||
        new URL(await tutorial.first().getAttribute('href')).pathname !== product.tutorial) {
      fail(`${product.name} is missing its maintained tutorial`);
    }
    const operations = page.locator(`#fit a[href^="${productGuides('en')[product.path.split('/')[2]].operations}"]`);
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

  await page.goto(`${url}products/`);
  const journey = page.locator('figure.product-service-journey');
  if (!await journey.isVisible() || !await journey.locator('figcaption').isVisible()) fail('product overview must show its service diagram and caption');
  for (const product of products) {
    if (!await journey.locator(`a[href="${product.path}"]`).isVisible()) fail(`product overview is missing the ${product.name} detail path`);
  }
  const implementationHref = studio?.services ?? '/pricing/#process';
  const implementation = page.locator(`main a[href="${implementationHref}"]`);
  if (!await implementation.isVisible()) fail('product overview must expose implementation responsibilities');

  await page.goto(`${url}pricing/`);
  // The light question comes before the brief and asks for no budget; the
  // brief keeps budget and timing optional. Its meaning is reviewed independently.
  const questionLinks = page.locator('main a[data-journey="ask-question"]');
  if (await questionLinks.count() !== 1 || !isContactRoute(await questionLinks.getAttribute('href'), 'question', 'Registry Stack') ||
      !await questionLinks.isVisible()) {
    fail('pricing page is missing its "Ask a question" action');
  }
  const briefLinks = page.locator('main a[data-journey="implementation-support-inquiry"]');
  if (await briefLinks.count() !== 1) fail('pricing page is missing its inquiry action');
  for (const inquiry of await briefLinks.all()) {
    if (!isContactRoute(await inquiry.getAttribute('href'), 'proposal')) {
      fail('pricing proposal action must preserve the proposal request type');
    }
  }
  const proposalGuidance = await page.locator('.pilot-brief').innerText();
  for (const [name, field] of [
    ['optional timing', /timing.*optional/i],
    ['optional budget', /budget.*optional/i],
  ]) {
    if (!field.test(proposalGuidance)) fail(`pricing proposal guidance is missing ${name}`);
  }
  const inquiryLinks = briefLinks;
  for (const inquiry of await inquiryLinks.all()) {
    for (const price of ['US$20,000', 'US$7,500']) {
      const priceBeforeInquiry = await inquiry.evaluate((link, expectedPrice) => {
        const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          if (!node.textContent.includes(expectedPrice)) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const rect = range.getBoundingClientRect();
          const style = getComputedStyle(node.parentElement);
          if (rect.width > 0 && rect.height > 0 && style.visibility === 'visible' && style.opacity !== '0' &&
              (node.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING) &&
              rect.top <= link.getBoundingClientRect().top) return true;
        }
        return false;
      }, price);
      if (!priceBeforeInquiry) fail(`the visible ${price} starting price must appear before each inquiry action`);
    }
  }
  if (!/\/\s*year/.test(await page.locator('#support .starting-fee').innerText())) {
    fail('the support starting price must state its annual billing period');
  }
  if (!await page.locator('main a[href="/examples/#catalogue"]').first().isVisible()) {
    fail('pricing page is missing the self-service developer path');
  }

  // The migration gate verifies redirected routes separately, without sending
  // browser fixtures to the live marketplace.
  if (!migrationEnabled) {
  await page.goto(`${url}starters/`);
  const collectionLinks = await page.locator('main .configuration-areas a[href^="https://marketplace.registrystack.org/collections/"]').evaluateAll((links) => links.map((a) => a.href));
  const expectedCollections = [...familySolutionHrefs].map((route) => `https://marketplace.registrystack.org/collections/${route.split('/').filter(Boolean).at(-1)}/`);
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
    // Static refresh cannot carry an incoming fragment without JavaScript.
    // Its fallback still opens the full pricing page and readable scope.
    if (options.javaScriptEnabled === false && from.startsWith('/pilot/')) target.hash = '';
    try {
      await page.waitForURL(target.href, { timeout: 5000 });
      if (!await page.locator('main h1').isVisible()) fail(`${from} redirects to a missing page`);
      if (from.startsWith('/pilot/')) {
        const section = new URL(to, url).hash || '#scope';
        if (!await page.locator(section).isVisible()) fail(`${from} redirects without readable ${section} content`);
      }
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
