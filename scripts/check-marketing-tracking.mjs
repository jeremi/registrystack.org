// Browser acceptance for the shared consent and Mautic journey. Every HTTP(S)
// request is fulfilled from a local build or a deterministic fixture. The
// optional native-Mautic check exercises the real upstream tracker separately.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import AxeBuilder from '@axe-core/playwright';
import { chromium, firefox, webkit } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, 'node_modules/.cache');
await mkdir(cache, { recursive: true });
const scratch = await mkdtemp(join(cache, 'shared-marketing-tracking-'));
const websiteDist = join(scratch, 'website');
const configuredDocsDist = process.env.DOCS_TRACKING_DIST?.trim();
const docsDist = configuredDocsDist ? resolve(configuredDocsDist) : null;
const configuredMarketplaceDist = process.env.MARKETPLACE_TRACKING_DIST?.trim();
const marketplaceDist = configuredMarketplaceDist ? resolve(configuredMarketplaceDist) : null;
const configuredScreenshotDir = process.env.TRACKING_SCREENSHOT_DIR?.trim();
const screenshotDir = configuredScreenshotDir ? resolve(configuredScreenshotDir) : null;
if (screenshotDir) await mkdir(screenshotDir, { recursive: true });

const mainOrigin = 'https://registrystack.org';
const docsOrigin = 'https://docs.registrystack.org';
const marketplaceOrigin = 'https://marketplace.registrystack.org';
const trackerOrigin = 'https://mautic.example.test';
const formsOrigin = 'https://forms.example.test';
const starterContactPath = '/contact/?type=starter&context=Professional+licensing';
const bridgeLoadBlockerUrl = 'https://bridge-load.example.invalid/hold.gif';
const kioskEndpoint = `${formsOrigin}/form/submit?formId=1&privacy=kiosk`;
const trackedEndpoint = `${formsOrigin}/form/submit?formId=2&privacy=consented`;
const desktopViewport = { width: 1280, height: 900 };
const mobileViewport = { width: 390, height: 844 };
const consentKey = 'registrystack.shared-marketing-tracking.v2';
const localRefusalKey = 'registrystack.tracking-local-refusal.v2';
const identityKey = 'registrystack.shared-mautic-identity.v2';
const ownerKey = 'registrystack.shared-mautic-bootstrap-owner.v1';
const marketplaceEnrollmentKey = 'registrystack.marketplace-tracking-enrollment.v1';
const nativeIdentityKeys = ['mtc_id', 'mautic_device_id'];
const legacyConsentKey = 'registrystack.marketing-tracking';
const blockedStorageScript = `<script>
  for (const method of ['getItem', 'setItem', 'removeItem']) {
    Object.defineProperty(Storage.prototype, method, {
      configurable: true,
      value() { throw new DOMException('Storage blocked by acceptance fixture.', 'SecurityError'); },
    });
  }
</script>`;
const bridgeRequestProbeScript = `<script>
  window.addEventListener('message', event => {
    const type = event.data?.type;
    if (!['read', 'choose', 'pageview', 'associate'].includes(type)) return;
    void fetch('/__acceptance/bridge-request?type=' + encodeURIComponent(type), {
      method: 'POST',
      keepalive: true,
    });
  });
</script>`;
const resultAliases = [
  'email', 'organization', 'role', 'message', 'starter_id', 'source_page',
  'request_token', 'request_type', 'request_context',
];

const build = spawnSync('npm', ['run', 'build', '--', '--outDir', websiteDist], {
  cwd: root,
  encoding: 'utf8',
  maxBuffer: 8 * 1024 * 1024,
  env: {
    ...process.env,
    // Keep fixture builds in the uncut-over website mode; form regressions use
    // the real contact page. Candidate redirects are checked by check:marketplace.
    PUBLIC_MARKETPLACE_MIGRATION_ENABLED: '',
    MARKETPLACE_INDEXING_DECISION: '',
    PUBLIC_STARTER_REQUEST_ENDPOINT: kioskEndpoint,
    PUBLIC_STARTER_REQUEST_TRACKED_ENDPOINT: trackedEndpoint,
    PUBLIC_MAUTIC_URL: trackerOrigin,
    PUBLIC_UMAMI_WEBSITE_ID: '',
  },
});
assert.equal(build.status, 0, build.stderr || build.stdout);

if (docsDist) {
  await access(join(docsDist, 'index.html'));
  const docsIndex = await readFile(join(docsDist, 'index.html'), 'utf8');
  assert.match(
    docsIndex,
    /data-registry-shared-tracking[^>]+data-shared-tracking-bridge-url="https:\/\/registrystack\.org\/tracking-bridge\/"/,
    'DOCS_TRACKING_DIST must be a canonical Registry Docs build with shared tracking enabled.',
  );
}

if (marketplaceDist) {
  await access(join(marketplaceDist, 'index.html'));
  const marketplaceIndex = await readFile(join(marketplaceDist, 'index.html'), 'utf8');
  assert.match(
    marketplaceIndex,
    /data-marketplace-analytics[^>]+data-shared-tracking-enabled="true"/,
    'MARKETPLACE_TRACKING_DIST must be a canonical marketplace build with shared tracking enabled.',
  );
}

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.vtt': 'text/vtt; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
};

async function staticAsset(directory, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const relative = decoded.replace(/^\/+/, '');
  const file = resolve(directory, relative === '' || decoded.endsWith('/')
    ? join(relative, 'index.html')
    : relative);
  if (file !== directory && !file.startsWith(`${directory}${sep}`)) return null;
  try {
    return {
      body: await readFile(file),
      contentType: contentTypes[extname(file)] ?? 'application/octet-stream',
    };
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'EISDIR') return null;
    throw error;
  }
}

const fallbackClient = await readFile(join(root, 'src/lib/shared-tracking-client.mjs'), 'utf8');
const fallbackProtocol = await readFile(join(root, 'src/lib/tracking-protocol.mjs'), 'utf8');
const fallbackDocsHtml = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="referrer" content="strict-origin"><title>Registry Docs acceptance</title></head>
  <body>
    <main><h1>Registry Docs acceptance</h1><a href="/privacy/">Privacy</a></main>
    <footer><a href="/privacy/">Privacy</a><button type="button" data-tracking-preferences-open>Tracking preferences</button></footer>
    <aside data-registry-shared-tracking aria-labelledby="docs-tracking-title" hidden>
      <h2 id="docs-tracking-title">Cookies on Registry Stack</h2>
      <p>Optional tracking covers the main website and documentation.</p>
      <p data-tracking-error role="alert" hidden>Shared tracking is unavailable. Tracking remains off.</p>
      <button type="button" data-choice="accepted">Accept optional cookies</button>
      <button type="button" data-choice="rejected">Reject optional cookies</button>
    </aside>
    <script type="module">
      import { buildMauticPageview, createSharedTrackingClient } from '/shared-tracking-client.mjs';
      const panel = document.querySelector('[data-registry-shared-tracking]');
      const error = panel.querySelector('[data-tracking-error]');
      let sentGeneration = null;
      let pendingGeneration = null;
      const showError = () => { panel.hidden = false; error.hidden = false; };
      const client = createSharedTrackingClient({ onFailure: showError });
      const render = state => {
        if (state.choice === null) { panel.hidden = false; return; }
        panel.hidden = true;
        if (state.choice !== 'accepted' || !state.generation ||
            state.generation === sentGeneration || state.generation === pendingGeneration) return;
        pendingGeneration = state.generation;
        const pageview = buildMauticPageview({
          canonicalUrl: location.origin + location.pathname,
          currentUrl: location.href,
          pageTitle: document.title,
          referrer: document.referrer,
        });
        client.pageview(pageview).then(() => { sentGeneration = state.generation; })
          .catch(showError).finally(() => { pendingGeneration = null; });
      };
      client.subscribe(render);
      document.querySelector('[data-tracking-preferences-open]').addEventListener('click', () => {
        panel.hidden = false;
      });
      for (const button of panel.querySelectorAll('[data-choice]')) {
        button.addEventListener('click', () => client.choose(button.dataset.choice).then(render).catch(showError));
      }
      client.read().then(render).catch(showError);
    </script>
  </body>
</html>`;

function fallbackDocsAsset(pathname) {
  if (pathname === '/shared-tracking-client.mjs') {
    return { body: fallbackClient, contentType: contentTypes['.js'] };
  }
  if (pathname === '/tracking-protocol.mjs') {
    return { body: fallbackProtocol, contentType: contentTypes['.js'] };
  }
  if (pathname.endsWith('/')) {
    return { body: fallbackDocsHtml, contentType: contentTypes['.html'] };
  }
  return null;
}

function successfulFormResponse(data) {
  return {
    success: 1,
    results: Object.fromEntries(
      resultAliases.map(alias => [alias, data[`mauticform[${alias}]`]]),
    ),
  };
}

const trackerScript = `(() => {
  const queued = window.mt?.q ? [...window.mt.q] : [];
  const deliver = (command, event, data, callbacks = {}) => {
    if (command !== 'send' || event !== 'pageview') return;
    const body = new URLSearchParams(data);
    const device = localStorage.getItem('mtc_id') && localStorage.getItem('mautic_device_id');
    if (device) body.set('mautic_device_id', device);
    fetch(${JSON.stringify(`${trackerOrigin}/mtc/event`)}, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
      credentials: 'include',
    }).then(response => response.json()).then(response => {
      if (response.id) {
        localStorage.setItem('mtc_id', response.id);
        localStorage.setItem('mautic_device_id', response.device_id);
        document.cookie = 'mtc_id=' + response.id + '; Path=/; SameSite=Lax';
        document.cookie = 'mautic_device_id=' + response.device_id + '; Path=/; SameSite=Lax';
      }
      document.dispatchEvent(new CustomEvent('mauticPageEventDelivered', {
        detail: { response },
      }));
      callbacks.onload?.({ response });
    }).catch(() => callbacks.onerror?.());
  };
  window.mt = deliver;
  for (const args of queued) deliver(...args);
})();`;

function createRecords(engine) {
  return {
    engine,
    errors: [],
    formSubmissions: [],
    pageviews: [],
    blocked: [],
    bridgeLoads: 0,
    bridgeRequests: [],
    docsCookieHeaders: [],
    marketplaceCookieHeaders: [],
    nativeRequests: [],
    nativeEventRequests: 0,
    nextDevice: 0,
    nextContact: 0,
    contacts: new Map(),
  };
}

function deferred() {
  let release;
  const promise = new Promise(resolvePromise => { release = resolvePromise; });
  return { promise, release };
}

function delay(milliseconds) {
  return new Promise(resolvePromise => setTimeout(resolvePromise, milliseconds));
}

async function seedTrackingState(context, { consent, owner, identity, rawDevice }) {
  const page = await context.newPage();
  await page.goto(`${mainOrigin}/__acceptance/storage-seed`);
  await page.evaluate(({ keys, consent, owner, identity, rawDevice }) => {
    localStorage.setItem(keys.consent, JSON.stringify(consent));
    if (identity) localStorage.setItem(keys.identity, JSON.stringify(identity));
    if (rawDevice) {
      localStorage.setItem('mtc_id', 'legacy-contact');
      localStorage.setItem('mautic_device_id', rawDevice);
    }
    if (owner) localStorage.setItem(keys.owner, JSON.stringify(owner));
  }, { keys: { consent: consentKey, owner: ownerKey, identity: identityKey }, consent, owner, identity, rawDevice });
  return page;
}

async function readSharedValue(context, key) {
  // Refusal legitimately removes bridge frames. Inspect persisted main-origin
  // state through the test context without creating another tracking page.
  const state = await context.storageState();
  const raw = state.origins.find(origin => origin.origin === mainOrigin)
    ?.localStorage.find(item => item.name === key)?.value;
  return raw ? JSON.parse(raw) : null;
}

async function advanceOutageClock(page) {
  await page.clock.fastForward(31_000);
  await delay(100);
}

async function configureContext(context, records, {
  blockBridge = false,
  blockStorage = false,
  excludeNativeVisitors = false,
  bridgeControl,
} = {}) {
  context.on('page', page => {
    page.on('pageerror', error => records.errors.push(`${page.url()}: ${error.message}`));
  });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());

    // The canonical docs and marketplace fixtures include the separate
    // aggregate analytics script. Supply only the offline test URL here.
    if (url.href === 'https://stats.example.test/script.js' &&
        request.method() === 'GET' && request.resourceType() === 'script' &&
        [docsOrigin, marketplaceOrigin].includes(new URL(request.frame().url()).origin)) {
      await route.fulfill({ status: 200, contentType: 'application/javascript', body: umamiStubScript });
      return;
    }

    if (url.href === bridgeLoadBlockerUrl && bridgeControl?.loadBlockerGate) {
      bridgeControl.loadBlockerStarted = true;
      await bridgeControl.loadBlockerGate.promise;
      await route.fulfill({
        status: 200,
        contentType: 'image/gif',
        body: Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=', 'base64'),
      });
      return;
    }

    if (url.origin === mainOrigin) {
      if (url.pathname === '/__acceptance/bridge-request') {
        records.bridgeRequests.push(url.searchParams.get('type'));
        await route.fulfill({ status: 204, body: '' });
        return;
      }
      if (
        bridgeControl?.moduleDelayGate &&
        /^\/_astro\/tracking-bridge\.astro_astro_type_script_index_0_lang\.[^/]+\.js$/.test(url.pathname)
      ) {
        bridgeControl.moduleRequests += 1;
        bridgeControl.moduleDelayStarted = true;
        bridgeControl.moduleDelayStartedAt ??= Date.now();
        await bridgeControl.moduleDelayGate.promise;
      }
      if (url.pathname === '/tracking-bridge/') {
        records.bridgeLoads += 1;
      }
      if (bridgeControl?.failLoads > 0 && url.pathname === '/tracking-bridge/') {
        bridgeControl.failLoads -= 1;
        records.blocked.push(url.href);
        await route.abort('failed');
        return;
      }
      if (blockBridge && url.pathname === '/tracking-bridge/') {
        records.blocked.push(url.href);
        await route.fulfill({
          status: 503,
          contentType: contentTypes['.html'],
          body: '<!doctype html><title>Tracking bridge unavailable</title>',
        });
        return;
      }
      if (
        bridgeControl?.delayLoadNumber === records.bridgeLoads &&
        url.pathname === '/tracking-bridge/'
      ) {
        bridgeControl.delayStarted = true;
        bridgeControl.delayStartedAt = Date.now();
        if (bridgeControl.delayLoadMs !== undefined) {
          await delay(bridgeControl.delayLoadMs);
        } else {
          await bridgeControl.delayGate.promise;
        }
      }
      const asset = await staticAsset(websiteDist, url.pathname);
      if (blockStorage && url.pathname === '/tracking-bridge/' && asset) {
        asset.body = asset.body.toString().replace('<head>', `<head>${blockedStorageScript}`);
      }
      if (bridgeControl?.instrument && url.pathname === '/tracking-bridge/' && asset) {
        asset.body = asset.body.toString().replace('<head>', `<head>${bridgeRequestProbeScript}`);
      }
      if (bridgeControl?.holdBridgeLoad && url.pathname === '/tracking-bridge/' && asset) {
        asset.body = asset.body.toString().replace(
          '</body>',
          `<img src="${bridgeLoadBlockerUrl}" alt="" hidden></body>`,
        );
      }
      await route.fulfill(asset ? { status: 200, ...asset } : { status: 404, body: 'Not found' });
      return;
    }

    if (url.origin === docsOrigin) {
      records.docsCookieHeaders.push(request.headers().cookie ?? '');
      const asset = docsDist ? await staticAsset(docsDist, url.pathname) : fallbackDocsAsset(url.pathname);
      if (asset) {
        await route.fulfill({ status: 200, ...asset });
      } else if (docsDist && request.resourceType() === 'document') {
        const notFound = await staticAsset(docsDist, '/404.html');
        await route.fulfill({ status: 404, ...notFound });
      } else {
        await route.fulfill({ status: 404, body: 'Not found' });
      }
      return;
    }

    if (url.origin === marketplaceOrigin && marketplaceDist) {
      records.marketplaceCookieHeaders.push(request.headers().cookie ?? '');
      const asset = await staticAsset(marketplaceDist, url.pathname);
      await route.fulfill(asset ? { status: 200, ...asset } : { status: 404, body: 'Not found' });
      return;
    }

    if (url.origin === trackerOrigin) {
      records.nativeRequests.push(url.href);
      if (url.pathname === '/mtc.js') {
        await route.fulfill({ status: 200, contentType: contentTypes['.js'], body: trackerScript });
        return;
      }
      assert.equal(url.pathname, '/mtc/event');
      records.nativeEventRequests += 1;
      if (excludeNativeVisitors) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: {
            'access-control-allow-origin': mainOrigin,
            'access-control-allow-credentials': 'true',
          },
          json: { success: 1, id: null, device_id: null, events: [false] },
        });
        return;
      }
      if (bridgeControl?.failNativeEvents > 0) {
        bridgeControl.failNativeEvents -= 1;
        records.blocked.push(url.href);
        await route.abort('failed');
        return;
      }
      if (bridgeControl?.delayNativeEventNumber === records.nativeEventRequests) {
        bridgeControl.nativeDelayStarted = true;
        bridgeControl.nativeDelayStartedAt = Date.now();
        await delay(bridgeControl.delayNativeEventMs);
        bridgeControl.nativeDelayCompletedAt = Date.now();
      }
      const data = Object.fromEntries(new URLSearchParams(request.postData() ?? ''));
      let deviceId = data.mautic_device_id;
      if (!deviceId) deviceId = `a${String(++records.nextDevice).padStart(22, '0')}`;
      let contactId = records.contacts.get(deviceId);
      if (!contactId) {
        contactId = String(++records.nextContact);
        records.contacts.set(deviceId, contactId);
      }
      records.pageviews.push({ ...data, deviceId, contactId });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'access-control-allow-origin': mainOrigin,
          'access-control-allow-credentials': 'true',
        },
        json: { id: contactId, device_id: deviceId },
      });
      return;
    }

    if (url.origin === formsOrigin) {
      assert.equal(url.pathname, '/form/submit');
      const data = Object.fromEntries(new URLSearchParams(request.postData() ?? ''));
      records.formSubmissions.push({ url: url.href, data, receivedAt: Date.now() });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': mainOrigin },
        json: successfulFormResponse(data),
      });
      return;
    }

    records.blocked.push(url.href);
    await route.abort('blockedbyclient');
  });
}

async function waitFor(predicate, message, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) return;
    await new Promise(resolvePromise => setTimeout(resolvePromise, 25));
  }
  assert.fail(message);
}

async function observeWithin(predicate, timeoutMs = 3_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) return true;
    await delay(25);
  }
  return false;
}

async function submitForm(page, { email, message = '' }) {
  const form = page.locator('[data-starter-request-form]');
  await form.waitFor({ state: 'visible' });
  await form.locator('[data-starter-request-fields]').waitFor({ state: 'visible' });
  await form.getByRole('textbox', { name: 'Email address' }).fill(email);
  const messageBox = form.locator('textarea[name="message"]');
  if (message && await messageBox.count()) await messageBox.fill(message);
  await form.locator('button[type="submit"]').click();
  await form.locator('[data-starter-request-success]').waitFor({ state: 'visible' });
  return form;
}

function latestSubmission(records) {
  const submission = records.formSubmissions.at(-1);
  assert.ok(submission, 'Expected a captured form submission.');
  return submission;
}

function assertKioskSubmission(submission) {
  const url = new URL(submission.url);
  assert.equal(url.searchParams.get('formId'), '1');
  assert.equal(url.searchParams.get('privacy'), 'kiosk');
  assert.equal(submission.data['mauticform[formId]'], '1');
  assert.equal(submission.data.mautic_device_id, undefined);
}

async function assertNoIdentityInDocs(page, records, deviceIds) {
  const storage = await page.evaluate(() => Object.fromEntries(
    Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
      .filter(Boolean)
      .map(key => [key, localStorage.getItem(key)]),
  ));
  for (const key of [consentKey, identityKey, ...nativeIdentityKeys]) {
    assert.equal(storage[key], undefined, `Registry Docs must not store ${key}.`);
  }
  const serialized = JSON.stringify(storage);
  for (const deviceId of deviceIds) assert.ok(!serialized.includes(deviceId));
  const docsDocumentCookies = await page.evaluate(() => document.cookie);
  for (const key of nativeIdentityKeys) {
    assert.ok(!docsDocumentCookies.includes(`${key}=`), `Registry Docs can read ${key}.`);
    assert.ok(
      records.docsCookieHeaders.every(header => !header.includes(`${key}=`)),
      `Registry Docs received ${key} in an HTTP request.`,
    );
  }
}

async function assertNoIdentityInMarketplace(page, records, deviceIds) {
  const storage = await page.evaluate(() => Object.fromEntries(
    Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
      .filter(Boolean)
      .map(key => [key, localStorage.getItem(key)]),
  ));
  for (const key of [
    consentKey,
    identityKey,
    marketplaceEnrollmentKey,
    ...nativeIdentityKeys,
  ]) {
    assert.equal(storage[key], undefined, `Marketplace must not store ${key}.`);
  }
  const serialized = JSON.stringify(storage);
  for (const deviceId of deviceIds) assert.ok(!serialized.includes(deviceId));
  const documentCookies = await page.evaluate(() => document.cookie);
  for (const key of nativeIdentityKeys) {
    assert.ok(!documentCookies.includes(`${key}=`), `Marketplace can read ${key}.`);
    assert.ok(
      records.marketplaceCookieHeaders.every(header => !header.includes(`${key}=`)),
      `Marketplace received ${key} in an HTTP request.`,
    );
  }
}

async function assertCleanUrls(pages, deviceIds) {
  for (const page of pages) {
    const url = page.url();
    assert.ok(!/[?&](?:mtc_id|mautic_device_id)=/i.test(url), `Identity leaked into URL: ${url}`);
    for (const deviceId of deviceIds) assert.ok(!url.includes(deviceId), `Device ID leaked into URL: ${url}`);
  }
}

async function assertMobileConsentPanel(page, panel, engine, surface) {
  await page.setViewportSize(mobileViewport);
  await panel.waitFor({ state: 'visible' });
  const controls = [
    panel.getByRole('button', { name: 'Accept optional cookies' }),
    panel.getByRole('button', { name: 'Reject optional cookies' }),
  ];
  for (const control of controls) assert.equal(await control.isVisible(), true);

  const layout = await panel.evaluate((element, expectedViewport) => {
    const bounds = node => {
      const rect = node.getBoundingClientRect();
      return { bottom: rect.bottom, left: rect.left, right: rect.right, top: rect.top };
    };
    return {
      bodyScrollWidth: document.body.scrollWidth,
      documentScrollWidth: document.documentElement.scrollWidth,
      innerHeight: window.innerHeight,
      innerWidth: window.innerWidth,
      panel: bounds(element),
      controls: [...element.querySelectorAll('button')].map(bounds),
      expectedViewport,
    };
  }, mobileViewport);
  assert.deepEqual(
    { width: layout.innerWidth, height: layout.innerHeight },
    mobileViewport,
    `${engine}: ${surface} mobile viewport was not applied.`,
  );
  assert.ok(
    Math.max(layout.bodyScrollWidth, layout.documentScrollWidth) <= mobileViewport.width,
    `${engine}: ${surface} consent page has horizontal overflow at 390px.`,
  );
  for (const [label, bounds] of [
    ['panel', layout.panel],
    ['accept control', layout.controls[0]],
    ['reject control', layout.controls[1]],
  ]) {
    assert.ok(
      bounds.left >= 0 && bounds.right <= layout.innerWidth &&
        bounds.top >= 0 && bounds.bottom <= layout.innerHeight,
      `${engine}: ${surface} ${label} is outside the mobile viewport.`,
    );
  }
  assert.deepEqual(
    (await new AxeBuilder({ page }).include(
      surface === 'main' ? '[data-tracking-preferences]' : '[data-registry-shared-tracking]',
    ).analyze()).violations,
    [],
    `${engine}: ${surface} mobile tracking preferences must pass axe.`,
  );
  if (screenshotDir) {
    await page.screenshot({
      path: join(screenshotDir, `${engine}-${surface}-tracking-preferences-mobile.png`),
    });
  }
  await page.setViewportSize(desktopViewport);
}

async function runKioskScenario(browser, engine, records, mode) {
  console.log(`${engine}: checking ${mode} kiosk mode.`);
  const context = await browser.newContext({ serviceWorkers: 'block' });
  if (mode === 'dnt' || mode === 'gpc') {
    await context.addInitScript(selected => {
      Object.defineProperty(navigator, selected === 'dnt' ? 'doNotTrack' : 'globalPrivacyControl', {
        configurable: true,
        value: selected === 'dnt' ? '1' : true,
      });
    }, mode);
  }
  if (mode === 'storage') {
    await context.addInitScript(origin => {
      if (location.origin !== origin) return;
      for (const method of ['getItem', 'setItem', 'removeItem']) {
        Object.defineProperty(Storage.prototype, method, {
          configurable: true,
          value() { throw new DOMException('Storage blocked by acceptance fixture.', 'SecurityError'); },
        });
      }
    }, mainOrigin);
  }
  if (mode === 'legacy') {
    await context.addInitScript(({ origin, key }) => {
      if (location.origin === origin) {
        localStorage.setItem(key, JSON.stringify({ choice: 'accepted', expiresAt: Date.now() + 60_000 }));
      }
    }, { origin: mainOrigin, key: legacyConsentKey });
  }
  await configureContext(context, records, {
    blockBridge: mode === 'bridge',
    blockStorage: mode === 'storage',
  });
  const page = await context.newPage();
  if (mode === 'bridge') await page.clock.install();
  const pageviewsBefore = records.pageviews.length;
  const submissionsBefore = records.formSubmissions.length;
  const blockedBefore = records.blocked.length;
  await page.goto(
    `${mainOrigin}${starterContactPath}`,
    mode === 'bridge' ? { waitUntil: 'domcontentloaded' } : undefined,
  );
  const panel = page.locator('[data-tracking-preferences]');

  if (mode === 'dnt' || mode === 'gpc') {
    await page.locator('[data-tracking-preferences-open]').click();
    assert.equal(await panel.getByRole('button', { name: 'Accept optional cookies' }).isDisabled(), true);
  } else if (mode === 'storage') {
    await panel.waitFor({ state: 'visible' });
    await panel.getByRole('button', { name: 'Accept optional cookies' }).click();
    try {
      await panel.locator('[data-tracking-error]').waitFor({ state: 'visible' });
    } catch (error) {
      const state = await page.evaluate(() => {
        let storageProbe = 'succeeded';
        try { localStorage.getItem('acceptance-probe'); } catch (cause) { storageProbe = cause.name; }
        return {
          storageProbe,
          panelHidden: document.querySelector('[data-tracking-preferences]')?.hidden,
          errorHidden: document.querySelector('[data-tracking-error]')?.hidden,
        };
      });
      assert.fail(`${engine}: blocked storage did not report failure: ${JSON.stringify({
        ...state,
        pageviews: records.pageviews.length - pageviewsBefore,
        cause: error.message,
      })}`);
    }
  } else if (mode === 'bridge') {
    await waitFor(
      () => records.blocked.length >= blockedBefore + 1,
      `${engine}: blocked bridge did not start its first read attempt.`,
    );
    await advanceOutageClock(page);
    await waitFor(
      () => records.blocked.length >= blockedBefore + 2,
      `${engine}: blocked bridge did not start its retry.`,
    );
    await advanceOutageClock(page);
    try {
      await panel.locator('[data-tracking-error]').waitFor({ state: 'visible', timeout: 15_000 });
    } catch (error) {
      const state = await page.evaluate(() => ({
        frameCount: document.querySelectorAll('iframe[src="https://registrystack.org/tracking-bridge/"]').length,
        panelHidden: document.querySelector('[data-tracking-preferences]')?.hidden,
        errorHidden: document.querySelector('[data-tracking-error]')?.hidden,
      }));
      assert.fail(`${engine}: blocked bridge did not report failure: ${JSON.stringify({
        ...state,
        blocked: records.blocked,
        cause: error.message,
      })}`);
    }
    assert.equal(
      records.blocked.length,
      blockedBefore + 2,
      `${engine}: blocked bridge exceeded its two read attempts.`,
    );
  } else {
    await panel.waitFor({ state: 'visible' });
  }

  await submitForm(page, { email: `${mode}-${engine}@example.invalid` });
  assert.equal(records.formSubmissions.length, submissionsBefore + 1);
  assertKioskSubmission(latestSubmission(records));
  assert.equal(records.pageviews.length, pageviewsBefore, `${mode} must not create a pageview.`);
  await context.close();
}

async function runBridgeRecoveryScenario(browser, engine) {
  console.log(`${engine}: checking bridge recovery without reload.`);
  const records = createRecords(`${engine}-bridge-recovery`);
  const bridgeControl = { failLoads: 1, instrument: true };
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await configureContext(context, records, { bridgeControl });
    const page = await context.newPage();
    await page.clock.install();
    await page.goto(`${mainOrigin}/examples/review-changes/`, { waitUntil: 'domcontentloaded' });
    const documentToken = await page.evaluate(() => {
      window.__trackingRecoveryDocument = crypto.randomUUID();
      return window.__trackingRecoveryDocument;
    });
    const panel = page.locator('[data-tracking-preferences]');
    await waitFor(
      () => records.bridgeLoads >= 1,
      `${engine}: initial failed bridge load did not start.`,
    );
    await delay(100);
    if (!records.bridgeRequests.includes('read')) await advanceOutageClock(page);
    await waitFor(
      () => records.bridgeRequests.includes('read'),
      `${engine}: initial bridge failure did not recover its consent read.`,
    );
    await panel.waitFor({ state: 'visible' });
    assert.equal(records.bridgeLoads, 2, `${engine}: initial bridge failure did not retry exactly once.`);
    assert.equal(await panel.locator('[data-tracking-error]').isVisible(), false);
    assert.equal(records.pageviews.length, 0, `${engine}: read recovery authorized tracking.`);

    await panel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await waitFor(
      () => records.pageviews.length === 1,
      `${engine}: consent did not recover after the initial bridge load failure.`,
      10_000,
    );
    assert.equal(records.bridgeLoads, 2, `${engine}: acceptance unnecessarily replaced the recovered frame.`);
    assert.equal(
      await page.evaluate(() => window.__trackingRecoveryDocument),
      documentToken,
      `${engine}: bridge recovery reloaded the parent document.`,
    );
    await panel.waitFor({ state: 'hidden' });
    assert.deepEqual(records.errors, [], `${engine}: bridge recovery raised a page error.`);
  } finally {
    await context.close();
  }
}

const expectedBrokerReadyBeforeLoadState = Object.freeze({
  bridgeLoads: 1,
  bridgeFrames: 1,
  readRequests: 1,
  confirmedReadResponses: 1,
  panelHidden: true,
  errorHidden: true,
  loadBlockerPending: true,
  nativeRequests: 0,
  pageviews: 0,
  formSubmissions: 0,
  pageErrors: 0,
  blockedRequests: 0,
});

async function runBrokerReadyBeforeLoadScenario(browser, engine, surface) {
  console.log(`${engine}: checking ${surface} broker readiness before frame load.`);
  const records = createRecords(`${engine}-${surface}-broker-ready-before-load`);
  const loadBlockerGate = deferred();
  const bridgeControl = {
    holdBridgeLoad: true,
    instrument: true,
    loadBlockerGate,
    loadBlockerStarted: false,
    loadBlockerReleased: false,
  };
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const seededAt = Date.now();
  const rejected = {
    version: 2,
    choice: 'rejected',
    generation: '00000000-0000-4000-8000-000000000005',
    expiresAt: seededAt + 300_000,
    revision: seededAt,
  };
  try {
    await context.addInitScript(({ bridgeOrigin, expectedGeneration }) => {
      if (window.top !== window) return;
      window.__acceptanceConfirmedRejectedReads = 0;
      window.addEventListener('message', event => {
        const bridgeFrame = document.querySelector(`iframe[src="${bridgeOrigin}/tracking-bridge/"]`);
        const message = event.data;
        const state = message?.state;
        if (
          event.origin !== bridgeOrigin ||
          event.source !== bridgeFrame?.contentWindow ||
          message?.protocol !== 'registrystack-tracking' ||
          message?.version !== 2 ||
          message?.ok !== true ||
          Object.keys(message).sort().join(',') !== 'id,ok,protocol,state,version' ||
          state?.choice !== 'rejected' ||
          state?.generation !== expectedGeneration ||
          Object.keys(state).sort().join(',') !== 'choice,expiresAt,generation,revision'
        ) return;
        window.__acceptanceConfirmedRejectedReads += 1;
      }, true);
    }, { bridgeOrigin: mainOrigin, expectedGeneration: rejected.generation });
    await configureContext(context, records, { bridgeControl });
    const sharedStorage = await context.newPage();
    await sharedStorage.goto(`${mainOrigin}/__acceptance/storage-seed`);
    await sharedStorage.evaluate(([key, value]) => {
      localStorage.setItem(key, JSON.stringify(value));
    }, [consentKey, rejected]);
    await sharedStorage.close();

    const page = await context.newPage();
    const pageUrl = surface === 'main'
      ? `${mainOrigin}/examples/review-changes/`
      : `${docsOrigin}/start/concepts/`;
    const panel = page.locator(surface === 'main'
      ? '[data-tracking-preferences]'
      : '[data-registry-shared-tracking]');
    const errorMessage = panel.locator('[data-tracking-error]');
    await page.goto(pageUrl, { waitUntil: 'domcontentloaded' });
    await waitFor(
      () => bridgeControl.loadBlockerStarted,
      `${engine}: ${surface} bridge did not request its load blocker.`,
    );
    const readObserved = await observeWithin(
      async () => records.bridgeRequests.includes('read') && await page.evaluate(
        () => window.__acceptanceConfirmedRejectedReads === 1,
      ),
    );
    if (readObserved) await panel.waitFor({ state: 'hidden', timeout: 5_000 });

    return {
      bridgeLoads: records.bridgeLoads,
      bridgeFrames: await page.locator(`iframe[src="${mainOrigin}/tracking-bridge/"]`).count(),
      readRequests: records.bridgeRequests.filter(type => type === 'read').length,
      confirmedReadResponses: await page.evaluate(
        () => window.__acceptanceConfirmedRejectedReads,
      ),
      panelHidden: await panel.evaluate(element => element.hidden),
      errorHidden: await errorMessage.evaluate(element => element.hidden),
      loadBlockerPending: !bridgeControl.loadBlockerReleased,
      nativeRequests: records.nativeRequests.length,
      pageviews: records.pageviews.length,
      formSubmissions: records.formSubmissions.length,
      pageErrors: records.errors.length,
      blockedRequests: records.blocked.length,
    };
  } finally {
    bridgeControl.loadBlockerReleased = true;
    loadBlockerGate.release();
    await context.close();
  }
}

const expectedPendingBridgeModuleState = Object.freeze({
  bridgeLoads: 1,
  bridgeFrames: 1,
  moduleRequests: 1,
  errorHidden: true,
  readRetry: null,
  nativeRequests: 0,
  pageviews: 0,
  formSubmissions: 0,
  pageErrors: 0,
});

async function runPendingBridgeModuleScenario(browser, engine, surface) {
  console.log(`${engine}: checking ${surface} pending bridge module startup budget.`);
  const records = createRecords(`${engine}-${surface}-pending-bridge-module`);
  const moduleDelayGate = deferred();
  const bridgeControl = {
    instrument: true,
    moduleDelayGate,
    moduleDelayStarted: false,
    moduleDelayStartedAt: undefined,
    moduleRequests: 0,
  };
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await configureContext(context, records, { bridgeControl });
    const seededAt = Date.now();
    const rejected = {
      version: 2,
      choice: 'rejected',
      generation: '00000000-0000-4000-8000-000000000004',
      expiresAt: seededAt + 300_000,
      revision: seededAt,
    };
    const sharedStorage = await context.newPage();
    await sharedStorage.goto(`${mainOrigin}/__acceptance/storage-seed`);
    await sharedStorage.evaluate(([key, value]) => {
      localStorage.setItem(key, JSON.stringify(value));
    }, [consentKey, rejected]);
    await sharedStorage.close();

    const page = await context.newPage();
    const pageUrl = surface === 'main'
      ? `${mainOrigin}${starterContactPath}`
      : `${docsOrigin}/start/concepts/`;
    const panel = page.locator(surface === 'main'
      ? '[data-tracking-preferences]'
      : '[data-registry-shared-tracking]');
    const errorMessage = panel.locator('[data-tracking-error]');
    await page.goto(pageUrl, { waitUntil: 'domcontentloaded' });
    await waitFor(
      () => bridgeControl.moduleDelayStarted,
      `${engine}: ${surface} did not request the bridge module.`,
    );

    const preferencesControl = page.locator('[data-tracking-preferences-open]');
    await preferencesControl.waitFor({ state: 'visible' });
    assert.equal(await preferencesControl.isEnabled(), true);
    await preferencesControl.click();
    await panel.waitFor({ state: 'visible' });
    if (surface === 'main') {
      const email = page.locator('[data-starter-request-form]')
        .getByRole('textbox', { name: 'Email address' });
      await email.waitFor({ state: 'visible' });
      await email.fill('pending-bridge@example.invalid');
      assert.equal(await email.inputValue(), 'pending-bridge@example.invalid');
    }

    await delay(Math.max(0, bridgeControl.moduleDelayStartedAt + 14_000 - Date.now()));
    const pendingState = {
      bridgeLoads: records.bridgeLoads,
      bridgeFrames: await page.locator(`iframe[src="${mainOrigin}/tracking-bridge/"]`).count(),
      moduleRequests: bridgeControl.moduleRequests,
      errorHidden: await errorMessage.evaluate(element => element.hidden),
      readRetry: await panel.getAttribute('data-tracking-read-retry'),
      nativeRequests: records.nativeRequests.length,
      pageviews: records.pageviews.length,
      formSubmissions: records.formSubmissions.length,
      pageErrors: records.errors.length,
    };
    moduleDelayGate.release();
    if (JSON.stringify(pendingState) !== JSON.stringify(expectedPendingBridgeModuleState)) {
      return pendingState;
    }

    await waitFor(
      () => records.bridgeRequests.includes('read'),
      `${engine}: ${surface} did not complete its delayed consent read.`,
      10_000,
    );
    await panel.waitFor({ state: 'hidden', timeout: 10_000 });
    assert.equal(await errorMessage.evaluate(element => element.hidden), true);
    assert.equal(records.nativeRequests.length, 0, `${engine}: ${surface} rejection loaded Mautic.`);
    assert.equal(records.pageviews.length, 0, `${engine}: ${surface} rejection sent a pageview.`);
    assert.equal(records.formSubmissions.length, 0, `${engine}: ${surface} submitted the enquiry form.`);
    assert.deepEqual(records.errors, [], `${engine}: ${surface} delayed bridge raised a page error.`);
    assert.deepEqual(records.blocked, [], `${engine}: ${surface} made an unexpected request.`);
    return pendingState;
  } finally {
    moduleDelayGate.release();
    await context.close();
  }
}

async function runValidatedReadRecoveryScenario(browser, engine, surface) {
  console.log(`${engine}: checking ${surface} validated read recovery clears a stale error.`);
  const records = createRecords(`${engine}-${surface}-validated-read-recovery`);
  const bridgeControl = { failLoads: 0, instrument: true };
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await configureContext(context, records, { bridgeControl });
    const seededAt = Date.now();
    const rejected = {
      version: 2,
      choice: 'rejected',
      generation: '00000000-0000-4000-8000-000000000002',
      expiresAt: seededAt + 300_000,
      revision: seededAt,
    };
    const sharedStorage = await context.newPage();
    await sharedStorage.goto(`${mainOrigin}/__acceptance/storage-seed`);
    await sharedStorage.evaluate(([key, value]) => {
      localStorage.setItem(key, JSON.stringify(value));
    }, [consentKey, rejected]);
    await sharedStorage.close();

    bridgeControl.failLoads = 2;
    const page = await context.newPage();
    await page.clock.install();
    const pageUrl = surface === 'main'
      ? `${mainOrigin}/examples/review-changes/`
      : `${docsOrigin}/start/concepts/`;
    const panel = page.locator(surface === 'main'
      ? '[data-tracking-preferences]'
      : '[data-registry-shared-tracking]');
    const errorMessage = panel.locator('[data-tracking-error]');
    await page.goto(pageUrl, { waitUntil: 'domcontentloaded' });
    for (const expectedLoads of [1, 2]) {
      await waitFor(
        () => records.bridgeLoads >= expectedLoads,
        `${engine}: ${surface} did not start failed bridge load ${expectedLoads}.`,
      );
      await advanceOutageClock(page);
    }
    await errorMessage.waitFor({ state: 'visible', timeout: 15_000 });

    assert.equal(bridgeControl.failLoads, 0, `${engine}: ${surface} did not retry the failed read.`);
    await waitFor(
      async () => await page.locator(`iframe[src="${mainOrigin}/tracking-bridge/"]`).count() === 0,
      `${engine}: ${surface} did not discard the second failed bridge frame.`,
    );
    assert.equal(records.bridgeLoads, 2, `${engine}: ${surface} did not fail exactly two bridge loads.`);
    assert.equal(records.blocked.length, 2, `${engine}: ${surface} made an unexpected blocked request.`);
    assert.equal(await errorMessage.isVisible(), true);

    await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await panel.waitFor({ state: 'hidden', timeout: 10_000 });
    await waitFor(
      () => records.bridgeRequests.filter(type => type === 'read').length >= 1,
      `${engine}: ${surface} recovery did not complete a bridge read.`,
    );
    const recovered = await page.frames()
      .find(frame => frame.url() === `${mainOrigin}/tracking-bridge/`)
      ?.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), consentKey);
    assert.deepEqual(recovered, rejected, `${engine}: ${surface} did not recover the saved rejection.`);

    await page.locator('[data-tracking-preferences-open]').click();
    await panel.waitFor({ state: 'visible' });
    assert.equal(
      await errorMessage.evaluate(element => element.hidden),
      true,
      `${engine}: ${surface} showed the stale bridge-read error after validated recovery.`,
    );
    assert.equal(await errorMessage.isVisible(), false);
    assert.equal(records.nativeRequests.length, 0, `${engine}: ${surface} refusal loaded Mautic.`);
    assert.equal(records.pageviews.length, 0, `${engine}: ${surface} refusal sent a pageview.`);
    assert.equal(records.formSubmissions.length, 0, `${engine}: ${surface} refusal submitted a form.`);
    assert.deepEqual(records.errors, [], `${engine}: ${surface} read recovery raised a page error.`);
  } finally {
    await context.close();
  }
}

async function runAmbiguousPageviewRecoveryScenario(browser, engine, surface) {
  console.log(`${engine}: checking ${surface} ambiguous pageview acknowledgement recovery.`);
  const records = createRecords(`${engine}-${surface}-ambiguous-pageview-recovery`);
  const bridgeControl = { instrument: true };
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await context.addInitScript(bridgeOrigin => {
      if (window.top !== window) return;
      window.__acceptanceBridgeOkResponses = 0;
      window.__acceptanceDroppedBridgeResponses = 0;
      window.addEventListener('message', event => {
        const bridgeFrame = document.querySelector(`iframe[src="${bridgeOrigin}/tracking-bridge/"]`);
        const message = event.data;
        if (
          event.origin !== bridgeOrigin ||
          event.source !== bridgeFrame?.contentWindow ||
          message?.protocol !== 'registrystack-tracking' ||
          message?.version !== 2 ||
          message?.ok !== true
        ) return;
        window.__acceptanceBridgeOkResponses += 1;
        if (window.__acceptanceBridgeOkResponses !== 2) return;
        window.__acceptanceDroppedBridgeResponses += 1;
        event.stopImmediatePropagation();
      }, true);
    }, mainOrigin);
    await configureContext(context, records, { bridgeControl });

    const seededAt = Date.now();
    const accepted = {
      version: 3,
      choice: 'accepted',
      generation: '00000000-0000-4000-8000-000000000003',
      expiresAt: seededAt + 300_000,
      revision: seededAt,
    };
    const sharedStorage = await seedTrackingState(context, {
      consent: accepted,
      owner: { version: 1, generation: accepted.generation, origin: surface === 'main' ? mainOrigin : docsOrigin },
    });
    await sharedStorage.close();

    const page = await context.newPage();
    const pageUrl = surface === 'main'
      ? `${mainOrigin}/examples/review-changes/`
      : `${docsOrigin}/start/concepts/`;
    const panel = page.locator(surface === 'main'
      ? '[data-tracking-preferences]'
      : '[data-registry-shared-tracking]');
    const errorMessage = panel.locator('[data-tracking-error]');
    await page.goto(pageUrl);
    await waitFor(
      () => records.pageviews.length === 1,
      `${engine}: ${surface} initial accepted pageview was not delivered.`,
    );
    await errorMessage.waitFor({ state: 'visible', timeout: 10_000 });
    assert.equal(
      await errorMessage.getAttribute('data-tracking-failure'),
      'response-timeout',
      `${engine}: ${surface} did not surface the dropped pageview acknowledgement as a timeout.`,
    );
    assert.equal(records.pageviews.length, 1, `${engine}: ${surface} retried before resume.`);
    assert.deepEqual(
      await page.evaluate(() => ({
        dropped: window.__acceptanceDroppedBridgeResponses,
        okResponses: window.__acceptanceBridgeOkResponses,
      })),
      { dropped: 1, okResponses: 2 },
      `${engine}: ${surface} did not drop exactly the pageview acknowledgement.`,
    );

    await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(
      () => records.bridgeRequests.filter(type => type === 'read').length >= 2,
      `${engine}: ${surface} resume did not complete a fresh consent read.`,
    );
    await panel.waitFor({ state: 'hidden', timeout: 10_000 });
    await waitFor(
      async () => await errorMessage.evaluate(element => element.hidden),
      `${engine}: ${surface} resume did not clear the pageview timeout.`,
    );
    await delay(250);
    assert.equal(records.formSubmissions.length, 0, `${engine}: ${surface} submitted a form.`);
    assert.deepEqual(records.errors, [], `${engine}: ${surface} recovery raised a page error.`);
    assert.deepEqual(records.blocked, [], `${engine}: ${surface} made an unexpected request.`);
    return records.pageviews.length;
  } finally {
    await context.close();
  }
}

async function runSlowReplacementAssociationScenario(browser, engine) {
  console.log(`${engine}: checking slow replacement bridge association budget.`);
  const records = createRecords(`${engine}-slow-association`);
  const delayGate = deferred();
  const bridgeControl = {
    delayGate,
    delayLoadNumber: 3,
    delayStarted: false,
    instrument: true,
  };
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await configureContext(context, records, { bridgeControl });
    const page = await context.newPage();
    await page.goto(`${mainOrigin}${starterContactPath}`);
    const panel = page.locator('[data-tracking-preferences]');
    await panel.waitFor({ state: 'visible' });
    await panel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await waitFor(() => records.pageviews.length === 1, `${engine}: initial consent pageview was not sent.`);

    await page.locator('[data-tracking-preferences-open]').click();
    await panel.getByRole('button', { name: 'Reject optional cookies' }).click();
    await panel.waitFor({ state: 'hidden' });
    await page.locator('[data-tracking-preferences-open]').click();
    await panel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await panel.waitFor({ state: 'hidden' });
    await waitFor(
      () => bridgeControl.delayStarted,
      `${engine}: post-consent replacement bridge did not start loading.`,
    );

    const submissionsBefore = records.formSubmissions.length;
    const associationsBefore = records.bridgeRequests.filter(type => type === 'associate').length;
    const form = page.locator('[data-starter-request-form]');
    await form.getByRole('textbox', { name: 'Email address' })
      .fill(`slow-replacement-${engine}@example.invalid`);
    await form.evaluate(element => {
      element.addEventListener('submit', () => {
        window.__trackingSubmitStartedAt = Date.now();
      }, { capture: true, once: true });
    });
    await form.locator('button[type="submit"]').click();
    await waitFor(
      () => records.formSubmissions.length === submissionsBefore + 1,
      `${engine}: optional association waited beyond its 750ms budget for a replacement bridge.`,
      1_500,
    );
    const submission = latestSubmission(records);
    const submitStartedAt = await page.evaluate(() => window.__trackingSubmitStartedAt);
    assert.equal(typeof submitStartedAt, 'number', `${engine}: submit start was not recorded.`);
    const submissionElapsedMs = submission.receivedAt - submitStartedAt;
    assert.ok(submissionElapsedMs < 1_250, `${engine}: kiosk request took ${submissionElapsedMs}ms.`);
    assertKioskSubmission(submission);
    assert.equal(
      records.bridgeRequests.filter(type => type === 'associate').length,
      associationsBefore,
      `${engine}: association reached the broker while its replacement frame was blocked.`,
    );

    delayGate.release();
    await waitFor(
      () => records.bridgeRequests.filter(type => type === 'pageview').length >= 2,
      `${engine}: delayed replacement bridge did not resume the consented pageview.`,
    );
    await new Promise(resolvePromise => setTimeout(resolvePromise, 250));
    assert.equal(
      records.bridgeRequests.filter(type => type === 'associate').length,
      associationsBefore,
      `${engine}: timed-out association was posted after the replacement bridge loaded.`,
    );
    assert.deepEqual(records.errors, [], `${engine}: slow replacement scenario raised a page error.`);
  } finally {
    delayGate.release();
    await context.close();
  }
}

async function runSplitStartupBudgetScenario(browser, engine) {
  console.log(`${engine}: checking independent bridge and native startup budgets.`);
  const records = createRecords(`${engine}-split-startup-budget`);
  const bridgeControl = {
    delayLoadNumber: 3,
    delayLoadMs: 3_500,
    delayStarted: false,
    delayStartedAt: 0,
    delayNativeEventNumber: 2,
    delayNativeEventMs: 3_500,
    nativeDelayStarted: false,
    nativeDelayStartedAt: 0,
    nativeDelayCompletedAt: 0,
    instrument: true,
  };
  assert.ok(bridgeControl.delayLoadMs < 6_500);
  assert.ok(bridgeControl.delayNativeEventMs < 4_000);
  assert.ok(bridgeControl.delayLoadMs + bridgeControl.delayNativeEventMs > 6_500);
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await configureContext(context, records, { bridgeControl });
    const page = await context.newPage();
    await page.goto(`${mainOrigin}/examples/review-changes/`);
    const panel = page.locator('[data-tracking-preferences]');
    await panel.waitFor({ state: 'visible' });
    await panel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await waitFor(() => records.pageviews.length === 1, `${engine}: initial startup pageview was not sent.`);

    await page.locator('[data-tracking-preferences-open]').click();
    await panel.getByRole('button', { name: 'Reject optional cookies' }).click();
    await panel.waitFor({ state: 'hidden' });
    await page.locator('[data-tracking-preferences-open]').click();
    await panel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await panel.waitFor({ state: 'hidden' });

    await waitFor(
      () => bridgeControl.delayStarted && bridgeControl.nativeDelayStarted,
      `${engine}: split startup delays were not both exercised.`,
      10_000,
    );
    await waitFor(
      () => records.pageviews.length === 2,
      `${engine}: tracking did not survive independent startup delays.`,
      12_000,
    );
    assert.ok(
      bridgeControl.nativeDelayCompletedAt - bridgeControl.delayStartedAt > 6_500,
      `${engine}: split startup did not exceed the original combined client deadline.`,
    );
    assert.equal(await panel.locator('[data-tracking-error]').isVisible(), false);
    assert.equal(await panel.isVisible(), false);
    const state = await page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), consentKey);
    assert.equal(state.choice, 'accepted');
    const resumed = records.pageviews.at(-1);
    await waitFor(async () => await page.evaluate(
      expected => localStorage.getItem('mautic_device_id') === expected,
      resumed.deviceId,
    ), `${engine}: split startup did not retain the recovered native device.`);
    assert.deepEqual(records.errors, [], `${engine}: split startup raised a page error.`);
  } finally {
    await context.close();
  }
}

async function runExplicitBootstrapRecoveryScenario(browser, engine) {
  console.log(`${engine}: checking explicit recovery from a failed first native request.`);
  const records = createRecords(`${engine}-explicit-bootstrap-recovery`);
  const bridgeControl = { failNativeEvents: 1, instrument: true };
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await configureContext(context, records, { bridgeControl });
    const page = await context.newPage();
    await page.goto(`${mainOrigin}${starterContactPath}`);
    const panel = page.locator('[data-tracking-preferences]');
    await panel.waitFor({ state: 'visible' });
    await panel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await panel.locator('[data-tracking-error]').waitFor({ state: 'visible' });
    assert.equal(records.nativeEventRequests, 1);
    assert.equal(records.pageviews.length, 0);
    assert.equal(records.nextDevice, 0);

    const stranded = await page.frames()
      .find(frame => frame.url() === `${mainOrigin}/tracking-bridge/`)
      ?.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), identityKey);
    assert.equal(stranded?.status, 'pending');
    assert.equal(await page.evaluate(() => localStorage.getItem('mautic_device_id')), null);

    await panel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await waitFor(
      () => records.pageviews.length === 1,
      `${engine}: explicit same-choice retry did not recover tracking.`,
      10_000,
    );
    await panel.waitFor({ state: 'hidden' });
    assert.equal(await panel.locator('[data-tracking-error]').isVisible(), false);
    assert.equal(records.nativeEventRequests, 2);
    assert.equal(records.nextDevice, 1);
    assert.equal(new Set(records.pageviews.map(view => view.deviceId)).size, 1);
    const recoveredDevice = records.pageviews[0].deviceId;

    await waitFor(async () => {
      for (const frame of page.frames()) {
        if (frame.url() !== `${mainOrigin}/tracking-bridge/`) continue;
        if (await frame.evaluate(key => {
          const identity = JSON.parse(localStorage.getItem(key) ?? 'null');
          return identity?.status === 'ready';
        }, identityKey)) return true;
      }
      return false;
    }, `${engine}: recovered bridge identity did not become ready.`);
    await submitForm(page, { email: `explicit-recovery-${engine}@example.invalid` });
    const submission = latestSubmission(records);
    assert.equal(new URL(submission.url).searchParams.get('privacy'), 'consented');
    assert.equal(submission.data.mautic_device_id, recoveredDevice);
    assert.deepEqual(records.errors, [], `${engine}: explicit bootstrap recovery raised a page error.`);
  } finally {
    await context.close();
  }
}

async function runExcludedVisitorScenario(browser, engine) {
  console.log(`${engine}: checking delivered tracking excluded by Mautic.`);
  const records = createRecords(`${engine}-excluded-visitor`);
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await configureContext(context, records, { excludeNativeVisitors: true });
    const page = await context.newPage();
    await page.goto(`${mainOrigin}${starterContactPath}`);
    const panel = page.locator('[data-tracking-preferences]');
    await panel.waitFor({ state: 'visible' });
    await panel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await waitFor(() => records.nativeEventRequests === 1, `${engine}: excluded event was not delivered.`);
    await panel.waitFor({ state: 'hidden' });
    await submitForm(page, { email: `excluded-${engine}@example.invalid` });
    assertKioskSubmission(latestSubmission(records));
    assert.equal(await panel.locator('[data-tracking-error]').isVisible(), false);
    assert.equal(await panel.isVisible(), false);
    const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), consentKey);
    assert.equal(saved.choice, 'accepted');
    const identity = await page.evaluate(key => localStorage.getItem(key), identityKey);
    assert.equal(identity, null);
    assert.equal(records.nextDevice, 0);
    assert.equal(records.pageviews.length, 0);
    assert.deepEqual(records.errors, [], `${engine}: excluded visitor raised a page error.`);
  } finally {
    await context.close();
  }
}

// Stands in for the Umami script, which this fixture build does not load, and
// counts play events so the once-per-film check cannot pass vacuously.
const umamiStubScript = `window.umami = {
  track(name, data) { (window.__umamiEvents ||= []).push({ name, data }); },
};
document.addEventListener('play', () => { window.__filmPlayEvents = (window.__filmPlayEvents ?? 0) + 1; }, true);`;

async function startFilm(page) {
  // Headless engines may not decode the MP4. The first play() still fires a
  // play event, but a later one on an unplayable film fires none, so a start
  // with no play event dispatches one the way pause and resume would.
  return page.locator('video').first().evaluate(async video => {
    const before = window.__filmPlayEvents ?? 0;
    video.muted = true;
    video.pause();
    const outcome = await video.play().then(() => 'playing', error => error.name);
    if ((window.__filmPlayEvents ?? 0) === before) video.dispatchEvent(new Event('play'));
    return { outcome, playEvents: window.__filmPlayEvents ?? 0 };
  });
}

async function runFilmStartScenario(browser, engine) {
  console.log(`${engine}: checking film starts in Umami and consented Mautic.`);
  const filmPage = '/products/studio/';
  const filmUrl = `${mainOrigin}/films/registry-stack-studio-film-720.mp4`;
  const filmFailure = 'Film start for registry-stack-studio-film was not recorded in Mautic: broker-unavailable';
  for (const choice of ['accepted', 'rejected', 'failed']) {
    const records = createRecords(`${engine}-film-${choice}`);
    const bridgeControl = { instrument: true };
    const warnings = [];
    const context = await browser.newContext({ serviceWorkers: 'block' });
    try {
      await context.addInitScript(umamiStubScript);
      await configureContext(context, records, { bridgeControl });
      const page = await context.newPage();
      page.on('console', message => {
        if (message.type() === 'warning' || message.type() === 'error') warnings.push(message.text());
      });
      await page.goto(`${mainOrigin}${filmPage}`);
      const panel = page.locator('[data-tracking-preferences]');
      await panel.waitFor({ state: 'visible' });
      const button = choice === 'rejected' ? 'Reject optional cookies' : 'Accept optional cookies';
      await panel.getByRole('button', { name: button }).click();
      await panel.waitFor({ state: 'hidden' });
      if (choice === 'failed') {
        // Fail only the film hit, after the page visit has been recorded.
        await waitFor(() => records.pageviews.length === 1, `${engine}: the consented page visit was not recorded.`);
        bridgeControl.failNativeEvents = 1;
      }
      // An accepted visitor plays straight away, while the page visit may
      // still be on its way to Mautic.
      const first = await startFilm(page);
      const second = await startFilm(page);
      assert.equal(first.playEvents, 1, `${engine}: the first film start fired no play event.`);
      assert.equal(second.playEvents, 2, `${engine}: the second film start fired no play event.`);
      const filmHits = () => records.pageviews.filter(view => view.page_url === filmUrl);
      if (choice === 'accepted') {
        await waitFor(() => filmHits().length === 1, `${engine}: the consented film start was not recorded in Mautic.`);
        await waitFor(() => records.pageviews.length === 2, `${engine}: the consented page visit was not recorded.`);
        assert.equal(filmHits()[0].page_title, 'Film started: registry-stack-studio-film');
        assert.equal(new Set(records.pageviews.map(view => view.contactId)).size, 1,
          `${engine}: the film start was not attached to the visitor's contact.`);
      } else if (choice === 'rejected') {
        assert.equal(records.nativeEventRequests, 0, `${engine}: Mautic was contacted after rejection.`);
      } else {
        await waitFor(() => warnings.includes(filmFailure), `${engine}: the failed film start was not reported.`, 10_000);
        assert.equal(records.nativeEventRequests, 2, `${engine}: the failed film start was retried.`);
        assert.equal(await panel.isVisible(), false, `${engine}: a failed film start reopened the consent panel.`);
        assert.equal(await panel.locator('[data-tracking-error]').isVisible(), false,
          `${engine}: a failed film start showed a tracking error.`);
      }
      assert.equal(
        await observeWithin(() => filmHits().length > (choice === 'accepted' ? 1 : 0), 1_000),
        false,
        `${engine}: a film start reached Mautic twice, without consent, or despite failing.`,
      );
      assert.deepEqual(
        await page.evaluate(() => (window.__umamiEvents ?? []).filter(event => event.name === 'film_play')),
        [{ name: 'film_play', data: { film: 'registry-stack-studio-film', source_path: filmPage } }],
        `${engine}: Umami did not count exactly one film start after ${choice} tracking.`,
      );
      // Some engines also log the deliberately failed request itself.
      const expected = text => text === filmFailure || (choice === 'failed' && text.includes('/mtc/event'));
      assert.deepEqual(warnings.filter(text => !expected(text) && /track|mautic|film/i.test(text)), [],
        `${engine}: film tracking logged an unexpected warning.`);
      assert.deepEqual(records.errors, [], `${engine}: film tracking raised a page error.`);
    } finally {
      await context.close();
    }
  }
}

async function runRetainedLocalRefusalScenario(browser, engine) {
  console.log(`${engine}: checking retained local refusal startup replay.`);
  const records = createRecords(`${engine}-retained-local-refusal`);
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    await configureContext(context, records);
    // Observe the acknowledgement directly. A background fetch probe can be
    // cancelled when successful refusal removes its bridge iframe.
    await context.addInitScript(({ mainOrigin, docsOrigin }) => {
      if (location.origin !== docsOrigin) return;
      window.addEventListener('message', event => {
        const message = event.data;
        if (event.origin !== mainOrigin || message?.protocol !== 'registrystack-tracking' ||
            message?.version !== 2 || message?.ok !== true || message?.state?.choice !== 'rejected') return;
        document.documentElement.dataset.acceptanceRejectedRevision = String(message.state.revision);
      });
    }, { mainOrigin, docsOrigin });
    const seededAt = Date.now();
    const accepted = {
      version: 3,
      choice: 'accepted',
      generation: '00000000-0000-4000-8000-000000000001',
      expiresAt: seededAt + 60_000,
      revision: seededAt,
    };
    const sharedStorage = await seedTrackingState(context, {
      consent: accepted,
      owner: { version: 1, generation: accepted.generation, origin: mainOrigin },
    });

    const docsPage = await context.newPage();
    await docsPage.goto(`${docsOrigin}/__acceptance/storage-seed`);
    await docsPage.evaluate(([key, value]) => localStorage.setItem(key, value), [
      localRefusalKey,
      'rejected',
    ]);
    await docsPage.goto(`${docsOrigin}/start/concepts/`);
    const panel = docsPage.locator('[data-registry-shared-tracking]');
    await panel.waitFor({ state: 'attached' });

    let rejected;
    await waitFor(async () => {
      rejected = await sharedStorage.evaluate(key => {
        try {
          return JSON.parse(localStorage.getItem(key) ?? 'null');
        } catch {
          return null;
        }
      }, consentKey);
      return rejected?.choice === 'rejected' && rejected.revision > accepted.revision;
    }, `${engine}: retained local refusal did not reach the shared bridge.`);
    await waitFor(
      async () => await docsPage.locator('html').getAttribute('data-acceptance-rejected-revision') === String(rejected.revision),
      `${engine}: shared refusal acknowledgement did not arrive.`,
    );
    await waitFor(
      async () => await docsPage.evaluate(key => localStorage.getItem(key), localRefusalKey) === null,
      `${engine}: acknowledged refusal remained local.`,
    );
    assert.equal(records.nativeRequests.length, 0, `${engine}: retained refusal loaded Mautic.`);
    assert.equal(records.pageviews.length, 0, `${engine}: retained refusal sent a pageview.`);
    assert.equal(await panel.locator('[data-tracking-error]').isVisible(), false);
    assert.equal(await panel.isVisible(), false);
    assert.equal(await docsPage.evaluate(key => localStorage.getItem(key), localRefusalKey), null);
    await assertNoIdentityInDocs(docsPage, records, []);
    assert.deepEqual(records.errors, [], `${engine}: retained refusal raised a page error.`);

    await docsPage.reload();
    await panel.waitFor({ state: 'attached' });
    await waitFor(
      async () => await docsPage.locator('html').getAttribute('data-acceptance-rejected-revision') === String(rejected.revision),
      `${engine}: retained shared rejection was not acknowledged after reload.`,
    );
    await delay(250);
    assert.deepEqual(
      await sharedStorage.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), consentKey),
      rejected,
      `${engine}: reload replaced the retained shared rejection.`,
    );
    assert.equal(records.nativeRequests.length, 0, `${engine}: reload loaded Mautic after refusal.`);
    assert.equal(records.pageviews.length, 0, `${engine}: reload sent a pageview after refusal.`);
    assert.equal(await panel.locator('[data-tracking-error]').isVisible(), false);
    assert.equal(await panel.isVisible(), false);
    await assertNoIdentityInDocs(docsPage, records, []);
    assert.deepEqual(records.errors, [], `${engine}: refusal reload raised a page error.`);
  } finally {
    await context.close();
  }
}

async function runDocsConsentPointerScenario(browser, engine) {
  console.log(`${engine}: checking canonical docs consent pointer targets.`);
  for (const width of [1280, 1488, 1536]) {
    const records = createRecords(`${engine}-docs-consent-pointer-${width}`);
    const context = await browser.newContext({
      serviceWorkers: 'block',
      viewport: { width, height: desktopViewport.height },
    });
    try {
      await configureContext(context, records);
      const page = await context.newPage();
      await page.goto(`${docsOrigin}/start/concepts/`);
      const panel = page.locator('[data-registry-shared-tracking]');
      const reject = panel.getByRole('button', { name: 'Reject optional cookies' });
      await panel.waitFor({ state: 'visible' });
      await reject.waitFor({ state: 'visible' });

      const bounds = await reject.boundingBox();
      assert.ok(bounds, `${engine}: ${width}px docs Reject button has no pointer bounds.`);
      const center = {
        x: bounds.x + bounds.width / 2,
        y: bounds.y + bounds.height / 2,
      };
      const hit = await reject.evaluate((button, point) => {
        const target = document.elementFromPoint(point.x, point.y);
        return {
          isReject: target === button || (target instanceof Element && button.contains(target)),
          target: target instanceof Element
            ? `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ''}${
                [...target.classList].map(name => `.${name}`).join('')
              }`
            : String(target),
        };
      }, center);
      assert.equal(
        hit.isReject,
        true,
        `${engine}: ${width}px docs Reject center is covered by ${hit.target}.`,
      );

      await page.mouse.click(center.x, center.y);
      await panel.waitFor({ state: 'hidden' });
      assert.equal(await panel.locator('[data-tracking-error]').isVisible(), false);
      assert.equal(records.nativeRequests.length, 0, `${engine}: ${width}px refusal loaded Mautic.`);
      assert.equal(records.nativeEventRequests, 0, `${engine}: ${width}px refusal sent a native event.`);
      assert.equal(records.pageviews.length, 0, `${engine}: ${width}px refusal sent a pageview.`);
      assert.equal(records.formSubmissions.length, 0, `${engine}: ${width}px refusal submitted a form.`);
      assert.deepEqual(records.errors, [], `${engine}: ${width}px refusal raised a page error.`);
      assert.deepEqual(records.blocked, [], `${engine}: ${width}px refusal made an unexpected request.`);
    } finally {
      await context.close();
    }
  }
}

async function runLegacyConsentMigrationScenario(browser, engine) {
  console.log(`${engine}: checking legacy consent migration on main and docs.`);
  for (const surface of ['main', 'docs']) {
    for (const action of ['accept', 'reject', 'reuse-ready']) {
      const records = createRecords(`${engine}-${surface}-legacy-${action}`);
      const context = await browser.newContext({ serviceWorkers: 'block' });
      try {
        await configureContext(context, records, { bridgeControl: { instrument: true } });
        const seededAt = Date.now();
        const legacy = { version: 2, choice: 'accepted',
          generation: '00000000-0000-4000-8000-000000000003',
          expiresAt: seededAt + 300_000, revision: seededAt };
        const savedDevice = 'z'.repeat(23);
        const seed = await seedTrackingState(context, {
          consent: legacy,
          ...(action === 'reuse-ready' ? {
            identity: { version: 2, generation: legacy.generation, status: 'ready', deviceId: savedDevice },
            rawDevice: savedDevice,
          } : {}),
        });
        await seed.close();
        const origin = surface === 'main' ? mainOrigin : docsOrigin;
        const page = await context.newPage();
        const panel = page.locator(surface === 'main'
          ? '[data-tracking-preferences]' : '[data-registry-shared-tracking]');
        await page.goto(`${origin}${surface === 'main' ? '/examples/review-changes/' : '/start/concepts/'}`);
        if (action === 'reuse-ready') {
          await waitFor(() => records.pageviews.length === 1, `${engine}: ${surface} did not reuse the confirmed legacy device.`);
          assert.equal(await panel.isVisible(), false);
          assert.equal(records.pageviews[0].deviceId, savedDevice);
          assert.equal(records.nextDevice, 0, `${engine}: ${surface} replaced a confirmed legacy device.`);
          assert.deepEqual(await readSharedValue(context, consentKey), legacy, `${engine}: ${surface} renewed legacy expiry/revision.`);
          assert.equal(await readSharedValue(context, ownerKey), null);
          assert.equal(records.bridgeRequests.includes('choose'), false);
          if (surface === 'docs') await assertNoIdentityInDocs(page, records, [savedDevice]);
        } else {
          await panel.waitFor({ state: 'visible' });
          await waitFor(async () => (await readSharedValue(context, consentKey))?.choice === null,
            `${engine}: ${surface} did not renew unidentified legacy consent.`);
          const migrated = await readSharedValue(context, consentKey);
          assert.equal(migrated.version, 2);
          assert.notEqual(migrated.generation, legacy.generation);
          assert.ok(migrated.revision > legacy.revision);
          assert.equal(migrated.expiresAt, null);
          assert.equal(await readSharedValue(context, ownerKey), null);
          assert.equal(await readSharedValue(context, identityKey), null);
          assert.equal(records.nativeRequests.length, 0, `${engine}: ${surface} loaded SDK before a renewed choice.`);
          assert.equal(records.pageviews.length, 0);
          assert.equal(records.bridgeRequests.includes('choose'), false, 'migration must not invent a consent choice');
          assert.equal(await panel.locator('[data-tracking-error]').isVisible(), false);
          await panel.getByRole('button', { name: action === 'accept' ? 'Accept optional cookies' : 'Reject optional cookies' }).click();
          await panel.waitFor({ state: 'hidden' });
          if (action === 'reject') {
            assert.equal(records.nativeRequests.length, 0);
            assert.equal(records.pageviews.length, 0);
            await waitFor(async () => (await readSharedValue(context, consentKey))?.choice === 'rejected',
              `${engine}: ${surface} did not retain the renewed refusal.`);
            assert.equal((await readSharedValue(context, consentKey)).version, 2);
          } else {
            await waitFor(() => records.pageviews.length === 1, `${engine}: ${surface} renewed acceptance did not track.`);
            await waitFor(async () => (await readSharedValue(context, identityKey))?.status === 'ready',
              `${engine}: ${surface} renewed acceptance did not confirm its device.`);
            const accepted = await readSharedValue(context, consentKey);
            assert.equal(accepted.version, 3);
            assert.equal(accepted.choice, 'accepted');
            assert.notEqual(accepted.generation, migrated.generation);
            assert.deepEqual(await readSharedValue(context, ownerKey), { version: 1, generation: accepted.generation, origin });
            assert.equal(records.nativeEventRequests, 1);
            assert.equal(records.nextDevice, 1);
          }
        }
        assert.equal(records.formSubmissions.length, 0);
        assert.deepEqual(records.errors, []);
        assert.deepEqual(records.blocked, []);
      } finally { await context.close(); }
    }
  }
}

async function runMarketplaceEnrollmentScenario(browser, engine) {
  console.log(`${engine}: checking explicit marketplace enrollment on the deployed protocol-v2 scope.`);
  const records = createRecords(`${engine}-marketplace-enrollment`);
  const viewsFrom = origin => records.pageviews.filter(view => new URL(view.page_url).origin === origin);
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: desktopViewport });
  try {
    await configureContext(context, records);
    const mainPage = await context.newPage();
    await mainPage.goto(`${mainOrigin}/examples/review-changes/`);
    const mainPanel = mainPage.locator('[data-tracking-preferences]');
    await mainPanel.waitFor({ state: 'visible' });
    await mainPanel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await waitFor(() => records.pageviews.length === 1, `${engine}: website acceptance did not track.`);
    const firstDevice = records.pageviews[0].deviceId;

    const docsPage = await context.newPage();
    await docsPage.goto(`${docsOrigin}/start/concepts/`);
    await waitFor(() => records.pageviews.length === 2, `${engine}: deployed docs did not retain protocol-v2 tracking.`);
    assert.equal(records.pageviews[1].deviceId, firstDevice);

    const marketplacePage = await context.newPage();
    await marketplacePage.goto(
      `${marketplaceOrigin}/packs/professional-licensing/?email=private%40example.invalid#secret`,
    );
    const marketplacePanel = marketplacePage.locator('[data-marketplace-tracking]');
    await marketplacePanel.waitFor({ state: 'visible' });
    await delay(250);
    assert.equal(records.pageviews.length, 2, `${engine}: old website acceptance authorized marketplace.`);
    await assertNoIdentityInMarketplace(marketplacePage, records, [firstDevice]);

    await marketplacePanel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await marketplacePanel.waitFor({ state: 'hidden' });
    await waitFor(() => records.pageviews.length === 3, `${engine}: marketplace acceptance did not track.`);
    const marketplaceView = records.pageviews.at(-1);
    assert.equal(marketplaceView.page_url, `${marketplaceOrigin}/packs/professional-licensing/`);
    assert.equal(marketplaceView.deviceId, firstDevice);
    assert.ok(!JSON.stringify(marketplaceView).includes('private'));
    const enrolled = await mainPage.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), marketplaceEnrollmentKey);
    const globalConsent = await mainPage.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), consentKey);
    assert.deepEqual(enrolled, { version: 1, generation: globalConsent.generation });

    await marketplacePage.locator('[data-marketplace-tracking-open]').click();
    await marketplacePanel.getByRole('button', { name: 'Reject optional cookies' }).click();
    await marketplacePanel.waitFor({ state: 'hidden' });
    await mainPage.waitForFunction(key => {
      try {
        return JSON.parse(localStorage.getItem(key) ?? 'null')?.choice === 'rejected';
      } catch {
        return false;
      }
    }, consentKey);
    const beforeReacceptance = records.pageviews.length;
    const beforeWebsiteReacceptance = viewsFrom(mainOrigin).length;
    // Capture before global reacceptance, so even an unauthorized marketplace
    // view sent before the later reload violates the negative assertion.
    const beforeMarketplaceReenrollment = viewsFrom(marketplaceOrigin).length;
    await docsPage.reload();
    await delay(250);
    assert.equal(records.pageviews.length, beforeReacceptance, `${engine}: marketplace rejection did not stop docs.`);

    await mainPage.bringToFront();
    await mainPage.locator('[data-tracking-preferences-open]').click();
    await mainPanel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await waitFor(
      () => viewsFrom(mainOrigin).length > beforeWebsiteReacceptance,
      `${engine}: website reacceptance did not resume website tracking.`,
    );
    const secondDevice = viewsFrom(mainOrigin).at(-1).deviceId;
    assert.notEqual(secondDevice, firstDevice, `${engine}: global reacceptance reused withdrawn identity.`);

    await marketplacePage.reload();
    await marketplacePanel.waitFor({ state: 'visible' });
    await delay(250);
    if (viewsFrom(marketplaceOrigin).length !== beforeMarketplaceReenrollment) {
      // Synthetic fixture diagnostics identify which property emitted a late
      // pageview without changing the consent invariant under test.
      console.error(JSON.stringify({
        scenario: 'marketplace-reenrollment',
        engine,
        beforeMarketplaceReenrollment,
        marketplacePageviews: viewsFrom(marketplaceOrigin).length,
        consent: await mainPage.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), consentKey),
        enrollment: await mainPage.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), marketplaceEnrollmentKey),
        pageviews: records.pageviews.map(({ page_url, deviceId }) => ({ page_url, deviceId })),
      }));
    }
    assert.equal(
      viewsFrom(marketplaceOrigin).length,
      beforeMarketplaceReenrollment,
      `${engine}: website reacceptance silently re-enrolled marketplace.`,
    );
    await marketplacePanel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await marketplacePanel.waitFor({ state: 'hidden' });
    await waitFor(
      () => viewsFrom(marketplaceOrigin).length > beforeMarketplaceReenrollment,
      `${engine}: explicit marketplace re-enrollment did not resume tracking.`,
    );
    assert.equal(
      viewsFrom(marketplaceOrigin).length,
      beforeMarketplaceReenrollment + 1,
      `${engine}: marketplace re-enrollment generated more than one pageview.`,
    );
    assert.equal(viewsFrom(marketplaceOrigin).at(-1).deviceId, secondDevice);
    await assertNoIdentityInDocs(docsPage, records, [firstDevice, secondDevice]);
    await assertNoIdentityInMarketplace(marketplacePage, records, [firstDevice, secondDevice]);
    assert.deepEqual(records.errors, [], `${engine}: marketplace enrollment raised a page error.`);
  } finally {
    await context.close();
  }
}

// The consent bar behaves the same on every page. It opens over the foot of the
// window without moving the page, follows the header in reading order, never
// hides the focused element, and hands focus back after a choice.
async function checkConsentBar(browser, engine) {
  const barSelector = '[data-tracking-preferences]';
  for (const path of ['/', '/for-institutions/', '/security/', '/fr/']) {
    for (const viewport of [desktopViewport, mobileViewport, { width: 320, height: 640 }]) {
      const label = `${engine}: consent bar on ${path} at ${viewport.width}px`;
      const records = createRecords(engine);
      // Without smooth scrolling, each focused element is in place when measured.
      const context = await browser.newContext({ serviceWorkers: 'block', viewport, reducedMotion: 'reduce' });
      try {
        await configureContext(context, records);
        // Hold the bridge so that the page is drawn before the bar opens.
        const bridge = Promise.withResolvers();
        await context.route('**/tracking-bridge/**', async route => {
          await bridge.promise;
          await route.fallback();
        });
        const page = await context.newPage();
        await page.goto(mainOrigin + path, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => document.fonts.ready);
        const panel = page.locator(barSelector);
        assert.equal(await panel.isVisible(), false, `${label} opened before the bridge answered.`);
        const positions = () => page.evaluate(() => ['main', 'main h1', 'main p', '.site-footer']
          .map(selector => document.querySelector(selector).getBoundingClientRect().top + scrollY));
        const before = await positions();
        bridge.resolve();
        await panel.waitFor({ state: 'visible' });
        assert.deepEqual(await positions(), before, `${label} moved the page.`);

        const layout = await panel.evaluate(element => {
          const bounds = node => {
            const { top, bottom, width, height } = node.getBoundingClientRect();
            return { top, bottom, width, height };
          };
          const buttons = [...element.querySelectorAll('button')];
          const look = button => {
            const { backgroundColor, color, borderTopColor, fontSize, fontWeight } = getComputedStyle(button);
            return { backgroundColor, color, borderTopColor, fontSize, fontWeight };
          };
          return {
            afterHeader: element.previousElementSibling?.matches('.site-header') ?? false,
            bar: bounds(element),
            headingBottom: document.querySelector('main h1').getBoundingClientRect().bottom,
            buttons: buttons.map(bounds),
            looks: buttons.map(look),
            innerHeight,
          };
        });
        assert.ok(layout.afterHeader, `${label} must follow the header in the document.`);
        assert.ok(Math.abs(layout.bar.bottom - layout.innerHeight) <= 1, `${label} must sit at the foot of the window.`);
        assert.ok(layout.bar.height <= layout.innerHeight * 0.4, `${label} is ${layout.bar.height}px tall.`);
        assert.ok(layout.headingBottom <= layout.bar.top, `${label} covers the page title.`);
        assert.deepEqual(layout.looks[0], layout.looks[1], `${label} must give both choices the same style.`);
        for (const side of ['width', 'height']) {
          assert.ok(Math.abs(layout.buttons[0][side] - layout.buttons[1][side]) <= 1,
            `${label} must give both choices the same ${side}.`);
        }

        // WebKit leaves links out of the default Tab order on macOS.
        if (engine !== 'webkit') {
          await page.locator('.site-header .nav-start').focus();
          let presses = 0;
          do {
            await page.keyboard.press('Tab');
            presses += 1;
          } while (presses < 5 && !await page.evaluate(() => document.activeElement.matches('[data-tracking-reject]')));
          assert.ok(presses <= 3, `${label} needs more than three Tab presses from the header to reach Reject.`);

          // Continue to the end of the page, then go back through it.
          for (const key of ['Tab', 'Shift+Tab']) {
            for (let step = 0; step < 400; step += 1) {
              await page.keyboard.press(key);
              const focus = await page.evaluate(selector => {
                const element = document.activeElement;
                const bar = document.querySelector(selector);
                if (!element || element === document.body || bar.contains(element)) return { end: true };
                const rect = element.getBoundingClientRect();
                const top = bar.getBoundingClientRect().top;
                // An element taller than the space left can only show part of itself.
                const hidden = rect.height < top / 2 ? rect.bottom > top + 1 : rect.top >= top;
                return { hidden, name: (element.textContent || element.tagName).trim().slice(0, 60) };
              }, barSelector);
              if (focus.end) break;
              assert.equal(focus.hidden, false, `${label} hides the focused element "${focus.name}".`);
            }
          }
        }

        // The end of the page can be scrolled clear of the bar.
        const clearance = await page.evaluate(selector => {
          scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
          const foot = document.querySelector('.site-footer').getBoundingClientRect().bottom;
          return document.querySelector(selector).getBoundingClientRect().top - foot;
        }, barSelector);
        assert.ok(clearance >= -1, `${label} covers the end of the page by ${-clearance}px.`);

        await panel.locator('[data-tracking-reject]').focus();
        await page.keyboard.press('Enter');
        await panel.waitFor({ state: 'hidden' });
        assert.equal(await page.evaluate(() => document.activeElement.id), 'main-content',
          `${label} must hand focus to the main content.`);
        assert.deepEqual(await positions(), before, `${label} moved the page when it closed.`);
        // The bridge repeats the confirmed choice. Let it settle before reopening.
        await page.waitForTimeout(300);
        const opener = page.locator('[data-tracking-preferences-open]');
        await opener.focus();
        await page.keyboard.press('Enter');
        await panel.waitFor({ state: 'visible' });
        assert.equal(await page.evaluate(() => document.activeElement.id), 'tracking-preferences-title',
          `${label} must take focus when reopened.`);
        await panel.locator('[data-tracking-reject]').focus();
        await page.keyboard.press('Enter');
        await panel.waitFor({ state: 'hidden' });
        assert.ok(await opener.evaluate(element => element === document.activeElement),
          `${label} must return focus to the control that opened it.`);
        assert.deepEqual(records.errors, [], `${label} raised a page error.`);
      } finally {
        await context.close();
      }
    }
  }
}

// A developer can reach the starting actions before making a tracking choice.
async function checkStarterAccess(browser, engine) {
  const records = createRecords(engine);
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: mobileViewport });
  try {
    await configureContext(context, records);
    const page = await context.newPage();
    await page.goto(mainOrigin + '/');
    const panel = page.locator('[data-tracking-preferences]');
    await panel.waitFor({ state: 'visible' });
    for (const viewport of [mobileViewport, desktopViewport]) {
      await page.setViewportSize(viewport);
      // The bar sits over the foot of the window, so check the actions
      // themselves instead of the space above the main content.
      const unobstructed = await page.evaluate(() => {
        const panel = document.querySelector('[data-tracking-preferences]').getBoundingClientRect();
        return [...document.querySelectorAll('.pitch .actions a')]
          .every(action => action.getBoundingClientRect().bottom <= panel.top);
      });
      assert.ok(unobstructed, engine + ': the consent panel must leave the starting actions uncovered');
    }
    await page.locator('main a[href="#what-is"]').first().click();
    assert.equal(new URL(page.url()).hash, '#what-is');
    assert.equal(records.nativeRequests.length, 0, engine + ': a link must work before consent');
  } finally {
    await context.close();
  }
}

async function runEngine(engine, browserType) {
  console.log(`${engine}: checking shared main/docs journey.`);
  const browser = await browserType.launch();
  const records = createRecords(engine);
  try {
    await checkConsentBar(browser, engine);
    await checkStarterAccess(browser, engine);
    const brokerReadyBeforeLoadResults = {
      main: await runBrokerReadyBeforeLoadScenario(browser, engine, 'main'),
      docs: await runBrokerReadyBeforeLoadScenario(browser, engine, 'docs'),
    };
    assert.deepEqual(
      brokerReadyBeforeLoadResults,
      {
        main: expectedBrokerReadyBeforeLoadState,
        docs: expectedBrokerReadyBeforeLoadState,
      },
      `${engine}: broker readiness waited for the frame load event.`,
    );
    if (engine === 'chromium') {
      const pendingBridgeModuleResults = {
        main: await runPendingBridgeModuleScenario(browser, engine, 'main'),
      };
      if (docsDist) {
        pendingBridgeModuleResults.docs = await runPendingBridgeModuleScenario(browser, engine, 'docs');
      }
      assert.deepEqual(
        pendingBridgeModuleResults,
        Object.fromEntries(
          Object.keys(pendingBridgeModuleResults)
            .map(surface => [surface, expectedPendingBridgeModuleState]),
        ),
        `${engine}: bridge module startup exceeded the single-frame load budget.`,
      );
    }
    const ambiguousPageviewResults = [[
      'main',
      await runAmbiguousPageviewRecoveryScenario(browser, engine, 'main'),
    ]];
    if (docsDist) {
      ambiguousPageviewResults.push([
        'docs',
        await runAmbiguousPageviewRecoveryScenario(browser, engine, 'docs'),
      ]);
    } else {
      console.log(
        `${engine}: skipping canonical docs ambiguous pageview recovery; ` +
        'DOCS_TRACKING_DIST is not configured.',
      );
    }
    assert.deepEqual(
      Object.fromEntries(ambiguousPageviewResults),
      Object.fromEntries(ambiguousPageviewResults.map(([surface]) => [surface, 1])),
      `${engine}: ambiguously delivered pageviews were retried after resume.`,
    );
    await runValidatedReadRecoveryScenario(browser, engine, 'main');
    if (docsDist) {
      await runValidatedReadRecoveryScenario(browser, engine, 'docs');
    } else {
      console.log(
        `${engine}: skipping canonical docs validated read recovery; ` +
        'DOCS_TRACKING_DIST is not configured.',
      );
    }
    if (docsDist) {
      await runDocsConsentPointerScenario(browser, engine);
    } else {
      console.log(
        `${engine}: skipping canonical docs consent pointer checks; ` +
        'DOCS_TRACKING_DIST is not configured and the fallback fixture has no docs layout.',
      );
    }
    const context = await browser.newContext({
      serviceWorkers: 'block',
      viewport: desktopViewport,
    });
    await configureContext(context, records);
    const mainPage = await context.newPage();
    await mainPage.goto(
      `${mainOrigin}/examples/review-changes/?utm_source=conference&utm_medium=referral&utm_campaign=external-review&utm_content=brief&email=private%40example.invalid#secret`,
    );
    const mainPanel = mainPage.locator('[data-tracking-preferences]');
    await mainPanel.waitFor({ state: 'visible' });
    assert.equal(records.nativeRequests.length, 0, 'Mautic must not load before consent.');
    assert.deepEqual(
      await mainPage.evaluate(keys => keys.map(key => localStorage.getItem(key)), nativeIdentityKeys),
      [null, null],
    );
    assert.deepEqual(
      (await new AxeBuilder({ page: mainPage }).include('[data-tracking-preferences]').analyze()).violations,
      [],
      `${engine}: main tracking preferences must pass axe.`,
    );
    await assertMobileConsentPanel(mainPage, mainPanel, engine, 'main');

    await mainPanel.getByRole('button', { name: 'Accept optional cookies' }).click();
    await waitFor(() => records.pageviews.length === 1, `${engine}: main acceptance did not send one pageview.`);
    const acceptedMain = records.pageviews[0];
    assert.equal(acceptedMain.page_url, `${mainOrigin}/examples/review-changes/`);
    assert.equal(acceptedMain.utm_source, 'conference');
    assert.equal(acceptedMain.utm_medium, 'referral');
    assert.equal(acceptedMain.utm_campaign, 'external-review');
    assert.equal(acceptedMain.utm_content, 'brief');
    assert.equal(acceptedMain.page_referrer, '');
    assert.ok(!JSON.stringify(acceptedMain).includes('private'));
    const firstDevice = acceptedMain.deviceId;
    await mainPage.waitForFunction(
      expected => localStorage.getItem('mautic_device_id') === expected,
      firstDevice,
    );
    assert.equal(await mainPage.evaluate(() => localStorage.getItem('mautic_device_id')), firstDevice);

    if (docsDist) {
      const notFoundPage = await context.newPage();
      const pageviewsBeforeNotFound = records.pageviews.length;
      const response = await notFoundPage.goto(`${docsOrigin}/unknown-or-private-path/`);
      assert.equal(response?.status(), 404);
      await new Promise(resolvePromise => setTimeout(resolvePromise, 250));
      assert.equal(records.pageviews.length, pageviewsBeforeNotFound, `${engine}: docs 404 was tracked.`);
      assert.equal(await notFoundPage.locator('[data-registry-shared-tracking]').count(), 0);
      assert.equal(await notFoundPage.locator(`iframe[src="${mainOrigin}/tracking-bridge/"]`).count(), 0);
      await notFoundPage.close();
    }

    const docsLink = mainPage.locator(
      'a[href^="https://docs.registrystack.org/start/concepts/"]',
    ).first();
    await docsLink.evaluate(anchor => {
      const target = new URL(anchor.href);
      target.searchParams.set('utm_source', 'registry_docs');
      target.searchParams.set('utm_medium', 'docs');
      target.searchParams.set('utm_campaign', 'cross_site');
      target.searchParams.set('utm_content', location.pathname);
      anchor.href = target.toString();
      anchor.target = '_blank';
    });
    const docsDisclosure = docsLink.locator('xpath=ancestor::details');
    await docsDisclosure.locator('summary').click();
    await docsLink.waitFor({ state: 'visible' });
    const docsPopup = context.waitForEvent('page');
    await docsLink.click();
    const docsPage = await docsPopup;
    await docsPage.waitForLoadState('domcontentloaded');
    await docsPage.waitForURL(`${docsOrigin}/start/concepts/**`);
    await waitFor(() => records.pageviews.length === 2, `${engine}: docs did not join accepted tracking.`);
    const docsView = records.pageviews[1];
    assert.equal(docsView.page_url, `${docsOrigin}/start/concepts/`);
    assert.equal(docsView.page_referrer, mainOrigin);
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      assert.equal(docsView[key], undefined, `${engine}: internal UTM ${key} reached Mautic.`);
    }
    const docsPanel = docsPage.locator('[data-registry-shared-tracking]');
    assert.equal(await docsPanel.isVisible(), false, `${engine}: docs showed a second consent banner.`);
    await docsPage.locator('[data-tracking-preferences-open]').click();
    await docsPanel.waitFor({ state: 'visible' });
    if (screenshotDir) {
      await docsPage.screenshot({
        path: join(screenshotDir, `${engine}-docs-tracking-preferences.png`),
        fullPage: true,
      });
    }
    assert.deepEqual(
      (await new AxeBuilder({ page: docsPage }).include('[data-registry-shared-tracking]').analyze()).violations,
      [],
      `${engine}: docs tracking preferences must pass axe.`,
    );
    await assertMobileConsentPanel(docsPage, docsPanel, engine, 'docs');
    await docsPage.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    });
    await docsPanel.evaluate(element => { element.hidden = true; });

    await docsPage.locator('footer a[href="/privacy/"]').click();
    await docsPage.waitForLoadState('domcontentloaded');
    await waitFor(() => records.pageviews.length === 3, `${engine}: docs navigation did not send a pageview.`);

    const enquiryPopup = context.waitForEvent('page');
    await docsPage.evaluate(({ origin, path }) => {
      const link = document.createElement('a');
      link.href = `${origin}${path}`;
      link.target = '_blank';
      document.body.append(link);
      link.click();
    }, { origin: mainOrigin, path: starterContactPath });
    const enquiryPage = await enquiryPopup;
    await enquiryPage.waitForLoadState('domcontentloaded');
    await waitFor(() => records.pageviews.length === 4, `${engine}: main contextual enquiry navigation was not tracked.`);
    assert.equal(await enquiryPage.locator('[data-tracking-preferences]').isVisible(), false);
    await submitForm(enquiryPage, { email: `accepted-${engine}@example.invalid` });
    const trackedSubmission = latestSubmission(records);
    const trackedUrl = new URL(trackedSubmission.url);
    assert.equal(trackedUrl.searchParams.get('formId'), '2');
    assert.equal(trackedSubmission.data['mauticform[formId]'], '2');
    assert.equal(trackedSubmission.data.mautic_device_id, firstDevice);
    assert.equal(records.pageviews[3].page_url, `${mainOrigin}/contact/`);
    assert.equal(records.pageviews[3].page_referrer, docsOrigin);
    assert.equal(trackedSubmission.data['mauticform[starter_id]'], '');
    assert.equal(trackedSubmission.data['mauticform[request_type]'], 'starter');
    assert.equal(trackedSubmission.data['mauticform[request_context]'], 'Professional licensing');
    assert.equal(trackedSubmission.data['mauticform[source_page]'], '/contact/');

    await mainPage.goto(`${mainOrigin}/contact/?type=privacy&context=website%20privacy%20question`);
    await waitFor(() => records.pageviews.length === 5, `${engine}: privacy page was not tracked.`);
    await submitForm(mainPage, {
      email: `privacy-${engine}@example.invalid`,
      message: 'Please answer a privacy question.',
    });
    assertKioskSubmission(latestSubmission(records));
    assert.deepEqual(
      [...new Set(records.pageviews.slice(0, 5).map(view => view.deviceId))],
      [firstDevice],
      `${engine}: accepted journey did not retain one server-side device.`,
    );

    const retainedDocsDocumentToken = await docsPage.evaluate(() => {
      window.__retainedTrackingDocument = crypto.randomUUID();
      return window.__retainedTrackingDocument;
    });
    const docsBridge = docsPage.locator(`iframe[src="${mainOrigin}/tracking-bridge/"]`);
    assert.equal(await docsBridge.count(), 1, `${engine}: retained docs page has no consent bridge.`);
    await docsPage.locator('[data-tracking-preferences-open]').click();
    await docsPage.locator('[data-registry-shared-tracking]')
      .getByRole('button', { name: 'Reject optional cookies' }).click();
    await docsPage.locator('[data-registry-shared-tracking]').waitFor({ state: 'hidden' });
    await mainPage.waitForFunction(key => {
      try {
        return JSON.parse(localStorage.getItem(key) ?? 'null')?.choice === 'rejected';
      } catch {
        return false;
      }
    }, consentKey);
    await waitFor(
      async () => await docsBridge.count() === 0,
      `${engine}: retained docs page kept its native bridge after withdrawal.`,
    );
    const pageviewsBeforeRejectionNavigation = records.pageviews.length;
    const rejectedDocsPage = await context.newPage();
    await rejectedDocsPage.goto(`${docsOrigin}/accessibility/`);
    await new Promise(resolvePromise => setTimeout(resolvePromise, 250));
    assert.equal(
      records.pageviews.length,
      pageviewsBeforeRejectionNavigation,
      `${engine}: rejection did not stop Registry Docs.`,
    );
    await rejectedDocsPage.close();
    await mainPage.goto(`${mainOrigin}${starterContactPath}`);
    await new Promise(resolvePromise => setTimeout(resolvePromise, 250));
    assert.equal(
      records.pageviews.length,
      pageviewsBeforeRejectionNavigation,
      `${engine}: rejection did not stop the main website.`,
    );
    await submitForm(mainPage, { email: `rejected-${engine}@example.invalid` });
    assertKioskSubmission(latestSubmission(records));

    await mainPage.locator('[data-tracking-preferences-open]').click();
    await mainPage.locator('[data-tracking-preferences]')
      .getByRole('button', { name: 'Accept optional cookies' }).click();
    await mainPage.locator('[data-tracking-preferences]').waitFor({ state: 'hidden' });
    await waitFor(
      () => records.pageviews.length > pageviewsBeforeRejectionNavigation,
      `${engine}: re-consent did not resume tracking.`,
    );
    await new Promise(resolvePromise => setTimeout(resolvePromise, 250));
    const resumedPageviews = records.pageviews.slice(pageviewsBeforeRejectionNavigation);
    assert.ok(
      resumedPageviews.length <= 3,
      `${engine}: a live document sent more than one pageview for the re-consent generation.`,
    );
    const resumedDevices = [...new Set(resumedPageviews.map(view => view.deviceId))];
    assert.equal(resumedDevices.length, 1, `${engine}: re-consent did not share one fresh device.`);
    const [secondDevice] = resumedDevices;
    assert.notEqual(secondDevice, firstDevice, `${engine}: re-consent reused the withdrawn device.`);

    const pageviewsBeforeDocsResume = records.pageviews.length;
    await docsPage.bringToFront();
    await docsPage.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(
      () => records.pageviews.length === pageviewsBeforeDocsResume + 1,
      `${engine}: retained docs page did not recover after re-consent.`,
    );
    await new Promise(resolvePromise => setTimeout(resolvePromise, 250));
    assert.equal(
      records.pageviews.length,
      pageviewsBeforeDocsResume + 1,
      `${engine}: retained docs page sent more than one pageview after re-consent.`,
    );
    const resumedDocsView = records.pageviews.at(-1);
    assert.equal(resumedDocsView.page_url, `${docsOrigin}/privacy/`);
    assert.equal(
      await docsPage.evaluate(() => window.__retainedTrackingDocument),
      retainedDocsDocumentToken,
      `${engine}: retained docs page reloaded before recovery.`,
    );
    assert.equal(
      resumedDocsView.deviceId,
      secondDevice,
      `${engine}: retained docs page resumed with a stale identity.`,
    );
    assert.equal(await docsBridge.count(), 1, `${engine}: retained docs page did not replace its bridge.`);

    await assertNoIdentityInDocs(docsPage, records, [firstDevice, secondDevice]);
    await assertCleanUrls([mainPage, docsPage, enquiryPage], [firstDevice, secondDevice]);
    assert.deepEqual(records.errors, [], `${engine}: uncaught page errors were observed.`);
    await context.close();

    await runLegacyConsentMigrationScenario(browser, engine);
    await runBridgeRecoveryScenario(browser, engine);
    await runSlowReplacementAssociationScenario(browser, engine);
    await runSplitStartupBudgetScenario(browser, engine);
    await runExplicitBootstrapRecoveryScenario(browser, engine);
    await runExcludedVisitorScenario(browser, engine);
    await runFilmStartScenario(browser, engine);
    await runRetainedLocalRefusalScenario(browser, engine);
    if (marketplaceDist) {
      await runMarketplaceEnrollmentScenario(browser, engine);
    } else {
      console.log(
        `${engine}: skipping marketplace enrollment journey; MARKETPLACE_TRACKING_DIST is not configured.`,
      );
    }

    for (const mode of ['legacy', 'bridge', 'storage', 'dnt', 'gpc']) {
      await runKioskScenario(browser, engine, records, mode);
    }
    assert.deepEqual(records.errors, [], `${engine}: uncaught page errors were observed.`);
    console.log(`${engine}: shared tracking journey passed.`);
  } finally {
    await browser.close();
  }
}

const availableBrowsers = new Map([
  ['chromium', chromium],
  ['firefox', firefox],
  ['webkit', webkit],
]);
const requestedBrowsers = (process.env.TRACKING_BROWSERS ?? 'chromium')
  .split(',')
  .map(value => value.trim())
  .filter(Boolean);
assert.ok(requestedBrowsers.length > 0, 'TRACKING_BROWSERS must select at least one browser.');
assert.equal(
  new Set(requestedBrowsers).size,
  requestedBrowsers.length,
  'TRACKING_BROWSERS must not contain duplicates.',
);
for (const engine of requestedBrowsers) {
  assert.ok(availableBrowsers.has(engine), `Unsupported tracking browser: ${engine}`);
}

// Keep the enrollment regression independently reproducible while the default
// command still runs every shared-tracking scenario.
const selectedScenario = process.env.TRACKING_SCENARIO?.trim() || 'all';
assert.ok(['all', 'consent-bar', 'marketplace-enrollment', 'legacy-migration', 'film-start'].includes(selectedScenario), `Unsupported tracking scenario: ${selectedScenario}`);
if (selectedScenario === 'marketplace-enrollment') {
  assert.ok(marketplaceDist, 'The marketplace enrollment scenario requires MARKETPLACE_TRACKING_DIST.');
}
for (const engine of requestedBrowsers) {
  const browserType = availableBrowsers.get(engine);
  if (selectedScenario === 'all') {
    await runEngine(engine, browserType);
  } else {
    const browser = await browserType.launch();
    try {
      if (selectedScenario === 'legacy-migration') await runLegacyConsentMigrationScenario(browser, engine);
      else if (selectedScenario === 'consent-bar') {
        await checkConsentBar(browser, engine);
        await checkStarterAccess(browser, engine);
      }
      else if (selectedScenario === 'film-start') await runFilmStartScenario(browser, engine);
      else await runMarketplaceEnrollmentScenario(browser, engine);
    }
    finally { await browser.close(); }
  }
}

console.log(
  `${{ all: 'Shared tracking', 'consent-bar': 'Consent bar', 'legacy-migration': 'Legacy consent migration', 'film-start': 'Film start', 'marketplace-enrollment': 'Marketplace enrollment' }[selectedScenario]} browser checks passed in ${requestedBrowsers.join(', ')} (` +
  `${docsDist ? 'canonical Registry Docs build' : 'shared-client docs fixture'}, ` +
  `${marketplaceDist ? 'canonical marketplace build' : 'marketplace journey skipped'}).`,
);
