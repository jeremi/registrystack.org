import { platformParts } from '../src/data/platform.ts';
import { marketplaceMigrationEnabled } from '../src/lib/marketplace-routes.mjs';
import { existsSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const migrationEnabled = marketplaceMigrationEnabled(process.env.PUBLIC_MARKETPLACE_MIGRATION_ENABLED, process.env.MARKETPLACE_INDEXING_DECISION);
const htmlPath = resolve('dist/index.html');
const outputDir = resolve('test-results');

if (!existsSync(htmlPath)) {
  console.error('dist/index.html does not exist. Run npm run build first.');
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });

// The compact disclosure also carries the six links that sit beside it on desktop.
const headerMenus = ['Products'];
const menuSlug = (name) => name.toLowerCase().replaceAll(' ', '-');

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
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.mp4': 'video/mp4',
    '.vtt': 'text/vtt',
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

const viewports = [
  { name: 'mobile', width: 390, height: 1200 },
  { name: 'tablet', width: 768, height: 1200 },
  { name: 'desktop', width: 1440, height: 1200 },
];

const routes = [
  { name: 'home', path: '/' },
  { name: 'fr-home', path: '/fr/' },
  { name: 'for-institutions', path: '/for-institutions/' },
  { name: 'get-started', path: '/get-started/' },
  { name: 'community', path: '/community/' },
  { name: 'self-hosting', path: '/self-hosting/' },
  { name: 'clients', path: '/clients/' },
  { name: 'examples', path: '/examples/' },
  { name: 'fr-for-institutions', path: '/fr/for-institutions/' },
  { name: 'fr-get-started', path: '/fr/get-started/' },
  { name: 'fr-community', path: '/fr/community/' },
  { name: 'fr-self-hosting', path: '/fr/self-hosting/' },
  { name: 'fr-clients', path: '/fr/clients/' },
  { name: 'fr-examples', path: '/fr/examples/' },
  ...['check-a-fact', 'review-changes', 'verifiable-credentials'].flatMap(slug => [
    { name: 'examples-' + slug, path: `/examples/${slug}/` },
    { name: 'fr-examples-' + slug, path: `/fr/examples/${slug}/` },
  ]),
  { name: 'fr-ai', path: '/fr/ai/' },
  { name: 'fr-ai-citizen-access', path: '/fr/ai/citizen-access/' },
  { name: 'fr-contact', path: '/fr/contact/' },
  { name: 'fr-headless', path: '/fr/architecture/headless/' },
  { name: 'fr-digital-public-infrastructure', path: '/fr/digital-public-infrastructure/' },
  { name: 'fr-data-spaces', path: '/fr/data-spaces/' },
  { name: 'fr-security', path: '/fr/security/' },
  { name: 'fr-faq', path: '/fr/faq/' },
  { name: 'fr-about', path: '/fr/about/' },
  { name: 'fr-products', path: '/fr/products/' },
  { name: 'products', path: '/products/' },
  ...platformParts.map(part => ({ name: part.key, path: part.href })),
  ...platformParts.map(part => ({ name: 'fr-products-' + part.key, path: '/fr' + part.href })),
  { name: 'fr-products-studio', path: '/fr/products/studio/' },
  { name: 'studio', path: '/products/studio/' },
  { name: 'ai', path: '/ai/' },
  { name: 'ai-citizen-access', path: '/ai/citizen-access/' },
  { name: 'headless', path: '/architecture/headless/' },
  { name: 'digital-public-infrastructure', path: '/digital-public-infrastructure/' },
  { name: 'data-spaces', path: '/data-spaces/' },
  { name: 'starters', path: '/starters/' },
  { name: 'starter-professional-licensing', path: '/starters/professional-licensing/' },
  { name: 'starter-health-facilities', path: '/starters/health-facilities/' },
  { name: 'starter-public-funding-state-aid', path: '/starters/public-funding-state-aid/' },
  { name: 'blog', path: '/blog/' },
  { name: 'blog-question', path: '/blog/before-you-connect-a-registry-define-the-question/' },
  { name: 'blog-interface', path: '/blog/choose-a-registry-interface/' },
  { name: 'blog-audit', path: '/blog/reconstruct-registry-access/' },
  { name: 'privacy', path: '/privacy/' },
  { name: 'terms', path: '/terms/' },
  { name: 'imprint', path: '/imprint/' },
  { name: 'not-found', path: '/404.html' },
  { name: 'security', path: '/security/' },
  { name: 'contact', path: '/contact/' },
  { name: 'contact-proposal', path: '/contact/?type=proposal' },
  { name: 'contact-privacy', path: '/contact/?type=privacy&context=delete+tracked+information' },
  { name: 'faq', path: '/faq/' },
  { name: 'about', path: '/about/' },
].filter((route) => !migrationEnabled || !route.path.startsWith('/starters/'));

const failures = [];
const browser = await chromium.launch();

for (const route of routes) {
for (const viewport of viewports) {
  const label = `${route.name} ${viewport.name}`;
  const page = await browser.newPage({ viewport });
  await page.goto(`http://127.0.0.1:${port}${route.path}`);
  if (route.name === 'clients' || route.name === 'fr-clients') {
    const toggle = page.locator('.commands details summary');
    for (const separate of [true, false]) {
      await toggle.click();
      const commands = await page.locator('.commands pre:visible').evaluateAll(nodes =>
        nodes.map(node => ({ text: node.textContent, clipped: node.scrollWidth > node.clientWidth + 1 })));
      const setup = await page.locator('#run').innerText();
      if (setup.includes('rstack install breg casework') === separate || setup.includes('rstack dev stop') === separate ||
          commands.length !== 4 || commands.some(command => command.clipped) ||
          commands.slice(0, 2).some(command => command.text.includes('--install-root') !== separate)) {
        failures.push(`${label}: show only the selected installation steps and keep the full commands readable`);
      }
    }
  }
  if (route.name === 'home' || route.name === 'fr-home') {
    const artwork = await page.locator('.mast').evaluate(mast => ({
      grid: getComputedStyle(mast, '::before').backgroundImage,
      skyline: mast.querySelector('.skyline') !== null,
      loadedCity: performance.getEntriesByType('resource').some(entry =>
        /\/illustrations\/city(?:-small|-medium)?\.png$/.test(new URL(entry.name).pathname)),
    }));
    if (artwork.grid !== 'none' || artwork.skyline || artwork.loadedCity) {
      failures.push(`${label}: keep the hero free of the grid and skyline assets`);
    }
  }
  // Each explainer picture loads as it scrolls into view and keeps the shape
  // its width and height declare, so the screenshots below show it in place.
  for (const image of await page.locator('.media-figure img').all()) {
    await image.scrollIntoViewIfNeeded();
    const picture = await image.evaluate((element) => new Promise((done) => {
      const report = () => done({
        src: element.currentSrc || element.getAttribute('src'),
        ratio: element.naturalHeight > 0 ? element.naturalWidth / element.naturalHeight : 0,
        declared: element.width / element.height,
      });
      if (element.complete) report();
      else {
        element.addEventListener('load', report, { once: true });
        element.addEventListener('error', report, { once: true });
      }
    }));
    if (picture.ratio === 0) failures.push(`${label}: picture ${picture.src} did not load`);
    else if (Math.abs(picture.ratio / picture.declared - 1) > 0.01) {
      failures.push(`${label}: picture ${picture.src} is ${picture.ratio.toFixed(3)}:1 but declares ${picture.declared.toFixed(3)}:1`);
    }
  }
  // Return to the top so the sticky header sits where the screenshots and
  // layout checks expect it. The site scrolls smoothly, so jump instead.
  if (await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return window.scrollY;
  }) !== 0) failures.push(`${label}: could not return to the top of the page before the screenshot`);
  // Each film's poster, video and full-size links are served with their media
  // type, and its English captions parse into cues.
  if (viewport.name === 'desktop') {
    const mediaUrls = await page.locator('.media-figure').evaluateAll((figures) => figures.flatMap((figure) =>
      [...figure.querySelectorAll('video[poster], source[src], track[src], a[href]')]
        .map((element) => element.getAttribute('poster') ?? element.getAttribute('src') ?? element.getAttribute('href'))));
    for (const url of mediaUrls) {
      const response = await page.request.get(new URL(url, page.url()).href);
      if (!response.ok() || response.headers()['content-type'] === 'application/octet-stream') {
        failures.push(`${label}: media file ${url} is not served (${response.status()} ${response.headers()['content-type']})`);
      }
    }
    // A default caption track may have loaded before the check starts.
    const captions = page.locator('.media-figure track');
    await captions.evaluateAll((tracks) => tracks.forEach(element => { element.track.mode = 'hidden'; }));
    await page.waitForFunction(() => [...document.querySelectorAll('.media-figure track')]
      .every(element => element.readyState === element.LOADED || element.readyState === element.ERROR));
    const captionCues = await captions.evaluateAll((tracks) => tracks.map(element => element.track.cues?.length ?? 0));
    if (captionCues.some((count) => count === 0)) failures.push(`${label}: a film's captions did not load`);
  }
  // Include an expanded answer in the FAQ layout and clipping checks.
  const walkthrough = /^\/(?:fr\/)?examples\/[^/]+\/$/.test(route.path);
  if (walkthrough || route.name === 'faq' || route.name === 'fr-faq') {
    await page.locator('.faq-item summary').first().click();
  }
  await page.screenshot({ path: resolve(outputDir, `${route.name}-${viewport.name}.png`), fullPage: true });
  if (route.name === 'faq' || route.name === 'fr-faq') {
    await page.locator('main > section').nth(1).screenshot({ path: resolve(outputDir, `${route.name}-answers-${viewport.name}.png`) });
  }
  if (route.path.endsWith('/examples/')) {
    await page.locator('#models').screenshot({ path: resolve(outputDir, `${route.name}-models-${viewport.name}.png`) });
  }
  if (walkthrough) {
    for (const id of ['example', 'fit']) {
      await page.locator('#' + id).screenshot({ path: resolve(outputDir, `${route.name}-${id}-${viewport.name}.png`) });
    }
  }
  if (route.name === 'starters') {
    await page.locator('.hero').screenshot({ path: resolve(outputDir, `starters-hero-${viewport.name}.png`) });
  }
  if (/^\/(?:fr\/)?products\/[^/]+\/$/.test(route.path)) {
    const section = platformParts.some(part => part.href === route.path.replace(/^\/fr\//, '/') && !part.example) ? 'walkthrough' : 'fit';
    await page.locator('main > section:has(h1)').screenshot({ path: resolve(outputDir, `${route.name}-hero-${viewport.name}.png`) });
    await page.locator('#' + section).screenshot({ path: resolve(outputDir, `${route.name}-${section}-${viewport.name}.png`) });
  }

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    // Hidden preference controls, closed navigation links, and email recovery
    // before a form error do not participate in the visible layout.
    clippedButtons: [...document.querySelectorAll('a, button')].filter((element) => {
      if (element.closest('[hidden], dialog:not([open])')) return false;
      // Inactive radio panels use CSS so they also work without scripts.
      // developer-journey.mjs selects each panel and checks its Copy button.
      const program = element.closest('.sample .program');
      if (program && getComputedStyle(program).display === 'none') return false;
      if (element.closest('details:not([open])')) return false;
      if (element.matches('.top-nav > a.nav-wide') && !element.getClientRects().length) return false;
      if (element.closest('[data-form-enhanced] .starter-request-fallback:not(.show-recovery)')) return false;
      const rect = element.getBoundingClientRect();
      return rect.width <= 0 || rect.height <= 0;
    }).length,
    undersizedNavTargets: [...document.querySelectorAll('.top-nav a, .site-footer nav a')].filter((element) => {
      if (element.closest('details:not([open])')) return false;
      if (element.matches('.top-nav > a.nav-wide') && !element.getClientRects().length) return false;
      const rect = element.getBoundingClientRect();
      return rect.width < 36 || rect.height < 36;
    }).length,
    overlappingText: [...document.querySelectorAll('h1, h2, h3, p, li, a')].some((element) => {
      // Standards move inside their own horizontal scroll area. Check the
      // visible boundary and that a single standard can fit inside it.
      const banner = element.closest('#standards-row');
      if (banner) {
        if (!['auto', 'scroll'].includes(getComputedStyle(banner).overflowX)) return true;
        if (element.getBoundingClientRect().width > banner.clientWidth) return true;
      }
      const rect = (banner || element).getBoundingClientRect();
      return rect.right > document.documentElement.clientWidth + 1 || rect.left < -1;
    }),
    // A closing call to action with a start-aligned heading starts its buttons
    // on the same edge, so the actions read as part of that block.
    misalignedCtaActions: [...document.querySelectorAll('.final-cta')].filter((section) => {
      const heading = section.querySelector('h2');
      const action = section.querySelector('.hero-actions > a, .hero-actions > button');
      if (!heading || !action || !['start', 'left'].includes(getComputedStyle(heading).textAlign)) return false;
      return Math.abs(action.getBoundingClientRect().left - heading.getBoundingClientRect().left) > 2;
    }).length,
  }));

  if (metrics.scrollWidth > metrics.clientWidth + 1) {
    failures.push(`${label}: horizontal scroll ${metrics.scrollWidth} > ${metrics.clientWidth}`);
  }
  if (metrics.clippedButtons > 0) {
    failures.push(`${label}: ${metrics.clippedButtons} clipped interactive element(s)`);
  }
  if (metrics.undersizedNavTargets > 0) {
    failures.push(`${label}: ${metrics.undersizedNavTargets} nav/footer link target(s) below 36px`);
  }
  if (metrics.overlappingText) {
    failures.push(`${label}: text extends outside viewport`);
  }
  if (metrics.misalignedCtaActions > 0) {
    failures.push(`${label}: closing call-to-action buttons do not start on the heading's edge`);
  }

  // The local test sits beside the introduction on desktop and below it on smaller screens.
  if (route.path.endsWith('/for-institutions/')) {
    const layout = await page.locator('.guide-intro').evaluate((intro) => {
      const lead = intro.querySelector('.dev-lead').getBoundingClientRect();
      const actions = intro.querySelector('.guide-actions').getBoundingClientRect();
      const test = intro.querySelector('#developers').getBoundingClientRect();
      return {
        gap: actions.top - lead.bottom,
        stacked: test.top >= actions.bottom + 16,
        beside: test.left >= actions.right + 16 && test.top < actions.bottom,
      };
    });
    if (layout.gap < 16) failures.push(`${label}: local test button too close to the introduction`);
    if (viewport.name === 'desktop' ? !layout.beside : !layout.stacked) {
      failures.push(`${label}: unexpected layout for the local test and introduction`);
    }
    const links = await page.locator('#shared-work a').evaluateAll(nodes =>
      nodes.map(node => node.getBoundingClientRect().toJSON()));
    if (links.length !== 3 || links.some((link, index) => index > 0 && link.top < links[index - 1].bottom + 16)) {
      failures.push(`${label}: expected three distinct walkthrough links`);
    }
    for (const section of ['registers', 'open-source', 'developers']) {
      await page.locator(`#${section}`).screenshot({
        path: resolve(outputDir, `${route.name}-${section}-${viewport.name}.png`),
      });
    }
    await page.locator('.site-footer').screenshot({
      path: resolve(outputDir, `${route.name}-footer-${viewport.name}.png`),
    });
  }

  // The product menu must present every listed route at
  // tappable size once opened, on every checked route and viewport.
  {
    const menus = await page.evaluate(() =>
      [...document.querySelectorAll('.nav-group')].map((details) => {
        details.setAttribute('open', '');
        const compact = details.querySelector('summary .nav-compact').getClientRects().length > 0;
        const links = [...details.querySelectorAll('a')].filter(link => compact || !link.closest('.menu-pages')).map((link) => {
          const rect = link.getBoundingClientRect();
          return { width: rect.width, height: rect.height, href: link.getAttribute('href') };
        });
        details.removeAttribute('open');
        return { links, compact };
      }),
    );
    // The overview, Studio, starter catalogue and hosting links accompany all components.
    const expectedMenuLinks = 4 + platformParts.length;
    if (menus.length !== headerMenus.length ||
        menus.some(menu => menu.links.length !== expectedMenuLinks + (menu.compact ? 6 : 0) ||
          !menu.links.some(link => link.href?.endsWith('/examples/#models')))) {
      failures.push(`${label}: nav disclosure link counts do not match expected menus`);
    } else if (menus.flatMap((menu) => menu.links).some((rect) => rect.width < 36 || rect.height < 36)) {
      failures.push(`${label}: open nav menu links are below 36px`);
    }
  }

  if (route.path === '/') {
    const productsMenu = page.locator('.nav-group').first();
    await productsMenu.locator('summary').click();
    await page.screenshot({ path: resolve(outputDir, `home-products-menu-${viewport.name}.png`) });
    await productsMenu.locator('summary').click();
  }

  await page.close();
}
}

// A desktop menu must fit inside a short viewport, including the narrowest
// unstacked header. Keyboard focus should enter at the first link and reach
// the last link, scrolling the panel when needed.
for (const width of [1280, 960]) {
const shortDesktop = await browser.newPage({ viewport: { width, height: 720 } });
for (const [index, name] of headerMenus.entries()) {
  await shortDesktop.goto(`http://127.0.0.1:${port}/`);
  const menu = shortDesktop.locator('.nav-group').nth(index);
  const summary = menu.locator('summary');
  const panel = menu.locator('.nav-group-panel');
  const links = panel.locator('a:visible');
  await summary.focus();
  await shortDesktop.keyboard.press('Enter');

  const panelBounds = await panel.boundingBox();
  if (!panelBounds || panelBounds.y + panelBounds.height > 721) {
    failures.push(`${width}x720: ${name} menu extends below the viewport`);
  }
  if (!panelBounds || panelBounds.x < -1 || panelBounds.x + panelBounds.width > width + 1) {
    failures.push(`${width}x720: ${name} menu extends beyond the side of the viewport`);
  }

  await shortDesktop.keyboard.press('Tab');
  const firstReachable = await links.first().evaluate((link) => {
    const rect = link.getBoundingClientRect();
    return document.activeElement === link && rect.top >= 0 && rect.bottom <= window.innerHeight;
  });
  if (!firstReachable) failures.push(`${width}x720: keyboard cannot reach the first ${name} menu link`);

  const linkCount = await links.count();
  for (let position = 1; position < linkCount; position += 1) {
    await shortDesktop.keyboard.press('Tab');
  }
  const lastReachable = await links.last().evaluate((link) => {
    const rect = link.getBoundingClientRect();
    return document.activeElement === link && rect.top >= 0 && rect.bottom <= window.innerHeight;
  });
  if (!lastReachable) failures.push(`${width}x720: keyboard cannot reach the last ${name} menu link`);
}
await shortDesktop.close();
}

const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
await page.goto(`http://127.0.0.1:${port}/`);
const focusableCount = await page.locator('a[href], button').count();
for (let i = 0; i < Math.min(focusableCount, 20); i += 1) {
  await page.keyboard.press('Tab');
  const visibleFocus = await page.evaluate(() => {
    const active = document.activeElement;
    if (!active) return false;
    const rect = active.getBoundingClientRect();
    const style = getComputedStyle(active);
    return rect.width > 0 && rect.height > 0 && style.outlineStyle !== 'none';
  });
  if (!visibleFocus) {
    failures.push(`keyboard focus is not visibly outlined at tab stop ${i + 1}`);
    break;
  }
}
// Closing a disclosure from one of its links must leave a usable keyboard
// position instead of dropping focus back to the page body. Every header menu
// behaves the same way.
for (const [index, name] of headerMenus.entries()) {
  await page.goto(`http://127.0.0.1:${port}/`);
  const menu = page.locator('.nav-group').nth(index);
  await menu.locator('summary').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  const enteredMenu = await menu.locator('a').first().evaluate((link) => link === document.activeElement);
  await page.keyboard.press('Escape');
  const restoredMenuFocus = await menu.evaluate((group) =>
    !group.open && document.activeElement === group.querySelector('summary'));
  if (!enteredMenu || !restoredMenuFocus) {
    failures.push(`Escape from a ${name} menu link must close the menu and return focus to its summary`);
  }
}
await page.close();
// At the stacked-header breakpoint, changing sections must not require
// finding a trigger halfway down another menu's expanded content.
for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 720 }, { width: 768, height: 1200 }]) {
  for (const javaScriptEnabled of [true, false]) {
    const context = await browser.newContext({ viewport, javaScriptEnabled });
    const menuPage = await context.newPage();
    await menuPage.goto(`http://127.0.0.1:${port}/`);
    for (const [index, name] of headerMenus.entries()) {
      const menu = menuPage.locator('.nav-group').nth(index);
      await menu.locator('summary').click();
      const panel = menu.locator('.nav-group-panel');
      const bounds = await panel.boundingBox();
      const triggers = await menuPage.locator('.top-nav > a, .nav-group summary').evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().bottom));
      if (!bounds || triggers.some((bottom) => bottom > bounds.y + 1) || bounds.x < -1 || bounds.x + bounds.width > viewport.width + 1 || bounds.y + bounds.height > viewport.height + 1) {
        failures.push(`${viewport.width}x${viewport.height} JS=${javaScriptEnabled}: ${name} must open below all triggers and fit inside the viewport`);
      }
      await menu.locator('summary').focus();
      const links = panel.locator('a:visible');
      for (let i = 0; i < await links.count(); i++) await menuPage.keyboard.press('Tab');
      const lastReachable = await links.last().evaluate((link) => {
        const rect = link.getBoundingClientRect();
        return link === document.activeElement && rect.top >= 0 && rect.bottom <= window.innerHeight;
      });
      if (!lastReachable) failures.push(`${viewport.width} JS=${javaScriptEnabled}: the last ${name} link must be reachable within its scroll panel`);
      const paintedAboveContent = await links.last().evaluate((link) => {
        const rect = link.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return hit && link.closest('.nav-group-panel').contains(hit);
      });
      if (!paintedAboveContent) failures.push(`${viewport.width} JS=${javaScriptEnabled}: ${name} panel is obscured by page content`);
      await menuPage.screenshot({ path: resolve(outputDir, `responsive-${menuSlug(name)}-${viewport.width}x${viewport.height}-${javaScriptEnabled ? 'js' : 'no-js'}.png`), fullPage: false });
      await menu.locator('summary').click();
      if (await menu.evaluate((element) => element.open)) failures.push(`${viewport.width}: ${name} must close from its trigger`);
    }
    await context.close();
  }
}

// The licence samples stay inside their boxes, and related parts sit side by
// side where there is room.
for (const path of ['/', '/products/', '/products/base-registry/', '/products/casework/', '/products/evidence-gateway/',
  '/products/render/', '/products/messaging/', '/get-started/']) {
  for (const width of [1440, 768, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await page.goto(`http://127.0.0.1:${port}${path}`);
    const inspect = () => {
      const visible = selector => [...document.querySelectorAll(selector)].filter(node => !node.closest('[hidden]'));
      return {
        clipped: visible('.exchange :is(.part, pre, .line, figcaption)')
          .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.textContent.trim().slice(0, 60)),
        steps: visible('#example .results li').map(node => Math.round(node.getBoundingClientRect().top)),
        // A continued line must start further right than its beginning.
        flush: visible('.exchange pre .line, .exchange .request p.line').filter(row => {
          const range = document.createRange();
          range.selectNodeContents(row);
          const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const start = node.data.search(/\S/);
            if (start >= 0) { range.setStart(node, start); break; }
          }
          const lefts = new Map();
          for (const box of range.getClientRects()) {
            const middle = Math.round((box.top + box.bottom) / 2 / 6);
            lefts.set(middle, Math.min(lefts.get(middle) ?? Infinity, box.left));
          }
          const [first, ...rest] = [...lefts].sort((a, b) => a[0] - b[0]).map(([, left]) => left);
          return rest.some(left => left < first + 4);
        }).map(row => row.textContent.trim().slice(0, 60)),
        copied: visible('.exchange pre').filter(block => {
          getSelection().selectAllChildren(block);
          return getSelection().toString().trimEnd() !== block.textContent.trimEnd();
        }).length,
      };
    };
    if (path === '/products/' && width === 1440) {
      const operations = page.locator('#group-services article:nth-child(n+3) code');
      const tops = await operations.evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().top)));
      if (new Set(tops).size !== 1) failures.push('Products: misaligned service operations');
    }
    if (path === '/products/base-registry/') {
      for (const summary of await page.locator('#starter-models summary').all()) {
        const record = summary.locator('..');
        if (!await record.locator('dl').isVisible()) await summary.press('Enter');
        const broken = await record.locator('dl code').evaluateAll(nodes => nodes
          .filter(node => node.getClientRects().length !== 1 || node.closest('li').scrollWidth > node.closest('li').clientWidth + 1)
          .map(node => node.textContent));
        if (broken.length) failures.push('BReg ' + width + ': split or clipped field labels ' + broken.join(', '));
      }
    }
    if (width === 1440 && ['/products/casework/', '/products/messaging/'].includes(path)) {
      const tabs = page.locator('#api-explorer [data-choice]');
      await tabs.last().hover();
      const markers = await tabs.evaluateAll(items => items.map(button => {
        const { borderBottomColor, background, boxShadow } = getComputedStyle(button);
        return [borderBottomColor, background, boxShadow].join(' ');
      }));
      if (markers[0] === markers.at(-1)) failures.push(path + ' hovering another call looks like a second selection');
    }
    // Hidden text cannot be selected. Inspect each snippet in its active tab.
    const tabs = path === '/' ? ['records', 'permissions', 'reviews', 'tests']
      : path === '/products/' ? ['request', 'review', 'register', 'verify', 'notify']
      : path === '/products/base-registry/' ? ['records', 'permissions', 'validation', 'actions', 'proposals', 'history']
      : path === '/products/casework/' ? ['claim', 'decision', 'history']
      : path === '/products/render/' ? ['complete', 'missing']
      : path === '/products/messaging/' ? ['first', 'retry', 'changed'] : [null];
    for (const tab of tabs) {
      if (path === '/') await page.locator('#customization [data-choice="' + tab + '"]').click();
      if (path === '/products/') await page.locator('#service-example [data-stage="' + tab + '"]').click();
      if (tab && path.startsWith('/products/') && path !== '/products/') await page.locator('#api-explorer [data-choice="' + tab + '"]').click();
      const { clipped, steps, flush, copied } = await page.evaluate(inspect);
      const label = `${path} samples at ${width} ${tab ?? ''}`;
      if (flush.length) failures.push(`${label}: no hanging indent on ${flush.join(' | ')}`);
      if (copied) failures.push(`${label}: ${copied} samples copy with different spaces`);
      if (clipped.length) failures.push(`${label}: clipped ${clipped.join(' | ')}`);
      if (path === '/' && (steps.length !== 4 || steps.some((top, i) => i > 0 && top <= steps[i - 1]))) failures.push(`${label}: the licence outcomes are out of order`);
    }
    await page.close();
  }
}

// A reader sees every line of the two client programs without scrolling.
for (const program of ['node', 'python']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`http://127.0.0.1:${port}/clients/#${program}-example`);
  const block = page.locator(`#${program}-example pre`);
  if (!await block.isVisible()) failures.push(`the ${program} program must be visible`);
  const { hidden, colours } = await block.evaluate(node => ({
    hidden: node.scrollWidth - node.clientWidth,
    colours: new Set([...node.querySelectorAll('span')].map(span => getComputedStyle(span).color)).size,
  }));
  if (hidden > 0) failures.push(`the ${program} program scrolls sideways by ${hidden}px at 1440`);
  if (colours < 3) failures.push(`the ${program} program has no syntax colours`);
  await page.close();
}

// Choosing another tool must leave the row of tabs under the pointer.
for (const path of ['/', '/fr/']) {
  for (const width of [1440, 1024, 390]) {
    const start = await browser.newPage({ viewport: { width, height: 900 } });
    await start.goto(`http://127.0.0.1:${port}${path}`);
    await start.evaluate(() => document.fonts.ready);
    const tabs = start.locator('#start-testing .switches button');
    const tops = new Set();
    for (let index = 0; index < await tabs.count(); index += 1) {
      await tabs.nth(index).click();
      tops.add(await start.locator('#start-testing .switches').evaluate((row) => Math.round(row.getBoundingClientRect().top + scrollY)));
    }
    if (tops.size !== 1) failures.push(`${path} ${width}px: choosing a tool moves the tabs (${[...tops].join(', ')})`);
    await start.close();
  }
  // The agent commands wrap between words and path segments, with no gap that
  // looks like an empty line.
  for (const width of [390, 320]) {
    const start = await browser.newPage({ viewport: { width, height: 900 } });
    await start.goto(`http://127.0.0.1:${port}${path}`);
    await start.evaluate(() => document.fonts.ready);
    const commands = await start.locator('#quick-example').count() ? ['example'] : ['claude', 'codex'];
    for (const id of commands) {
      await start.locator(`#start-testing [data-choice="${id}"]`).click();
      const { broken, gaps, clipped } = await start.locator(`#quick-${id} code`).evaluate((code) => {
        const nodes = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
        const broken = [];
        const tops = [];
        while (nodes.nextNode()) {
          const text = nodes.currentNode;
          for (const part of text.data.matchAll(/@?[^\s/@]+/g)) {
            const range = document.createRange();
            range.setStart(text, part.index);
            range.setEnd(text, part.index + part[0].length);
            const lines = [...new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))];
            if (lines.length > 1) broken.push(part[0]);
            tops.push(...lines);
          }
        }
        const lineHeight = parseFloat(getComputedStyle(code).lineHeight);
        const rows = [...new Set(tops)].sort((left, right) => left - right);
        return {
          broken,
          gaps: rows.filter((top, index) => index > 0 && top - rows[index - 1] > lineHeight * 1.5).length,
          clipped: code.scrollWidth > code.clientWidth + 1,
        };
      });
      if (broken.length) failures.push(`${path} ${width}px: the ${id} command breaks inside ${broken.join(', ')}`);
      if (gaps) failures.push(`${path} ${width}px: the ${id} command shows an empty line`);
      if (clipped) failures.push(`${path} ${width}px: the ${id} command is cut off`);
    }
    await start.close();
  }
}

// These pages share the dark developer theme and its 1200px column.
for (const path of ['/security/', '/contact/', '/blog/', '/blog/choose-a-registry-interface/', '/products/studio/',
  '/fr/security/', '/fr/contact/', '/fr/products/studio/',
  ...routes.map(route => route.path).filter(path => path.endsWith('/for-institutions/') || /\/examples\/[^/]+\/$/.test(path))]) {
  const themed = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await themed.goto(`http://127.0.0.1:${port}${path}`);
  const { light, left } = await themed.evaluate(() => {
    const luminance = (color) => {
      const [red, green, blue, alpha = 1] = color.match(/[\d.]+/g).map(Number);
      return alpha < 0.5 ? 0 : (red * 0.2126 + green * 0.7152 + blue * 0.0722) / 255;
    };
    return {
      light: [document.documentElement, document.body, ...document.querySelectorAll('main, main > *, main article, main input, main textarea')]
        .filter((element) => luminance(getComputedStyle(element).backgroundColor) > 0.2)
        .map((element) => element.className || element.tagName),
      left: document.querySelector('main h1').getBoundingClientRect().left,
    };
  });
  if (light.length) failures.push(`${path} still has light surfaces: ${light.join(', ')}`);
  if (Math.abs(left - 120) > 1) failures.push(`${path} title starts at ${left}px, not on the 1200px column`);
  await themed.close();
}

await browser.close();
server.close();

if (failures.length > 0) {
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exit(1);
}

console.log('visual and keyboard checks passed');
