// Verify the private prototype on a loopback Astro preview. Exercise no external requests.
import assert from 'node:assert/strict';
import { base, capture, engine, localOnly, route } from './govtech-browser.mjs';
import AxeBuilder from '@axe-core/playwright';
import { studioPages } from '../src/data/govtech-site.ts';

// macOS WebKit uses Option+Tab to include links and radio groups in keyboard navigation.
const macWebKit = process.platform === 'darwin' && engine.name() === 'webkit';
const tabKey = macWebKit ? 'Alt+Tab' : 'Tab';
const backTabKey = macWebKit ? 'Shift+Alt+Tab' : 'Shift+Tab';

const types = ['registration', 'licensing', 'applications', 'enrolment', 'verification'];
const paths = studioPages.map(page => page.href.slice('/govtech/'.length));
const pages = paths.flatMap(path => [path, 'fr/' + path].map(item => new URL(item, base).pathname));
if (base.pathname !== '/') {
  const sitemap = await fetch(new URL('/sitemap-0.xml', base));
  assert.equal(sitemap.status, 200);
  assert.ok(!(await sitemap.text()).includes('/govtech/'));
}
for (const path of pages) {
  const response = await fetch(new URL(path, base));
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert.ok(/<meta name="robots" content="noindex"/.test(html), path);
  assert.ok(!/rel="canonical"|data-website-id|data-umami/.test(html), path);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, path);
}

const browser = await engine.launch();
const issues = [];
const testContext = async (width, js = true) => {
  const ctx = await browser.newContext({ viewport: { width, height: 920 }, javaScriptEnabled: js, reducedMotion: 'reduce' });
  ctx.setDefaultTimeout(5500);
  await localOnly(ctx, issues);
  return ctx;
};
const load = async (page, path) => {
  const url = new URL(path, base);
  await page.goto(url.href);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => { img.loading = 'eager'; return img.decode(); }));
  });
};
const loadWithoutScripts = async (page, path) => {
  const { setTimeout: wait } = await import('node:timers/promises');
  const url = new URL(path, base);
  await page.goto(url.href);
  // With scripts disabled, DOM promises and in-page polling can stall. Poll from Node.
  const ready = () =>
    document.fonts.status === 'loaded' &&
    [...document.images].every(img => img.complete && img.naturalWidth > 0);
  const deadline = wait(5500, 'timeout', { ref: false });
  while (true) {
    const result = await Promise.race([deadline, page.evaluate(ready)]);
    assert.notEqual(result, 'timeout', 'Fonts or images not ready after 5500 ms without scripts on ' + url.pathname);
    if (result) return;
    await wait(40);
  }
};
const checkWidth = async (page, width, context) => {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'overflow ' + context);
};
const audit = async (page, name) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  for (const v of violations) issues.push([name, v.id, v.nodes.map(n => n.target.join(' '))]);
};
try {
  for (const enabled of [true, false]) {
    const filmContext = await testContext(enabled ? 390 : 1024, enabled);
    const page = await filmContext.newPage();
    for (const lang of ['en', 'fr']) {
      for (const product of ['designer', 'builder']) {
        const path = (lang === 'fr' ? 'fr/' : '') + 'service-' + product + '/';
        const requests = [];
        const watch = request => { if (request.url().endsWith('.mp4')) requests.push(request.url()); };
        page.on('request', watch);
        await (enabled ? load : loadWithoutScripts)(page, path);
        const video = page.locator('#film video');
        assert.equal(await video.count(), 1, path);
        assert.equal(requests.length, 0, 'No film downloaded before play');
        if (enabled) {
          await page.locator('#film button[aria-controls="product-video"]').click();
          await page.waitForFunction(() => document.querySelector('#product-video').currentTime > 0);
          await video.evaluate(el => {
            if (!(el instanceof HTMLVideoElement)) throw new Error('Expected the product film');
            el.pause();
            el.textTracks[0].mode = 'showing';
          });
          await page.waitForFunction(() => document.querySelector('#product-video').textTracks[0].cues?.length > 0);
          assert.ok(requests.every(url => url.endsWith('/govtech-' + product + '-' + lang + '-720.mp4')));
          assert.ok(requests.length > 0);
        }
        assert.ok(await video.isVisible());
        assert.ok(await video.evaluate(el => el.controls && !el.autoplay));
        await page.locator('#film summary').click();
        assert.match(await page.locator('#film details').innerText(), lang === 'fr' ? /exemple fictif/i : /fictional/i);
        await checkWidth(page, enabled ? 390 : 1024, path + ' transcript');
        page.off('request', watch);
      }
    }
    await filmContext.close();
  }
  for (const enabled of [true, false]) {
    const narrow = await testContext(1001, enabled);
    const page = await narrow.newPage();
    for (const path of ['pricing/', 'fr/pricing/']) {
      await (enabled ? load : loadWithoutScripts)(page, path);
      const positions = await page.locator('.top-nav > a, .top-nav > details > summary').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().top));
      assert.equal(positions.length, 6);
      assert.ok(Math.max(...positions) - Math.min(...positions) < 12,
        'Desktop navigation should fit on one row for ' + path + ' with scripts ' + enabled);
      await checkWidth(page, 1001, path);
      if (!enabled) {
        assert.ok(await page.locator('#country').isHidden());
        await page.locator('#all-rates summary').press('Enter');
        assert.ok(await page.locator('#all-rates table').isVisible());
        assert.equal(await page.locator('#all-rates tbody tr').count(), 8);
        assert.match(await page.locator('#all-rates tbody').innerText(), /14[,\s]400/);
      }
    }
    await narrow.close();
  }
  for (const [prefix, currency] of [['', /^US\$\d+,\d{3}$/], ['fr/', /^\d+\$US$/]]) {
    const phone = await testContext(320);
    const small = await phone.newPage();
    await load(small, prefix + 'pricing/');
    for (const code of ['', 'SN', 'FR']) {
      await small.locator('#country').selectOption(code);
      const amounts = await small.locator('.rate strong').evaluateAll(elements => elements.map(el => ({
        text: el.textContent.replace(/\s/g, ''),
        fits: el.scrollWidth <= el.closest('td').clientWidth && el.getBoundingClientRect().height < 32,
      })));
      assert.equal(amounts.length, 4);
      for (const {text, fits} of amounts) {
        assert.match(text, currency);
        assert.ok(fits, 'Keep ' + text + ' on one line at 320px');
      }
      await checkWidth(small, 320, prefix + 'pricing ' + code);
    }
    const split = await small.locator('.features td, .features th').evaluateAll(cells => {
      const words = [];
      for (const cell of cells) {
        const text = cell.firstChild;
        for (const word of text.textContent.matchAll(/\S+/gu)) {
          const range = document.createRange();
          range.setStart(text, word.index);
          range.setEnd(text, word.index + word[0].length);
          if (range.getClientRects().length > 1) words.push(word[0]);
        }
      }
      return words;
    });
    assert.deepEqual(split, [], 'Avoid splitting words in the mobile comparison');
    await phone.close();
  }
  const switchContext = await testContext(390);
  const bilingual = await switchContext.newPage();
  const changeLanguage = () => bilingual.locator('header a[hreflang]').click();
  async function switchWithEdits(accept, warning) {
    let message;
    bilingual.once('dialog', async dialog => {
      message = dialog.message();
      if (accept) await dialog.accept();
      else await dialog.dismiss();
    });
    await changeLanguage();
    assert.match(message, warning);
  }
  await load(bilingual, 'solutions/');
  await bilingual.locator('main a[href="' + route('sectors/') + '"]').click();
  await bilingual.locator('#sector-search').fill('clinic');
  assert.equal(await bilingual.locator('#directory li:visible').count(), 1);
  await changeLanguage();
  await bilingual.locator('#sector-search').fill('sante');
  await bilingual.locator('#directory li:visible a').click();
  await bilingual.waitForURL(new URL('fr/sectors/health-and-safety/', base).href);
  await bilingual.locator('main a[href="#fit"]').click();
  await changeLanguage();
  await bilingual.waitForURL(new URL('sectors/health-and-safety/#fit', base).href);
  await bilingual.locator('main a[href="' + route('customization/') + '"]').click();
  await bilingual.locator('main a[href="' + route('services/#implementation') + '"]').first().click();
  await bilingual.waitForURL(new URL('services/#implementation', base).href);
  await load(bilingual, 'services/?for=licensing#implementation');
  await changeLanguage();
  await bilingual.waitForURL(new URL('fr/services/?for=licensing#implementation', base).href);
  await bilingual.locator('#implementation a[href*="type=proposal"]').click();
  await bilingual.locator('#context').waitFor();
  assert.equal(await bilingual.locator('#context').inputValue(), 'Licences et permis / Mise en œuvre d’un registre pilote');
  await changeLanguage();
  await bilingual.waitForURL('**/contact/?type=proposal*');
  assert.equal(await bilingual.locator('#context').inputValue(), 'Licences and permits / Pilot register implementation');
  await load(bilingual, 'contact/?type=partner&context=unrecognised&message=private#brief');
  assert.equal(await bilingual.locator('header a[hreflang]').getAttribute('href'), route('fr/contact/?type=partner#brief'));
  await load(bilingual, 'fr/services/');
  await bilingual.locator('#pricing a[href*="type=preview"]').click();
  await bilingual.waitForURL(url => url.pathname === route('fr/contact/'));
  await bilingual.locator('#enquiry').waitFor();
  assert.equal(await bilingual.locator('h1').innerText(), 'Demander un accès à GovTech Studio.');
  const reviewDraft = bilingual.getByRole('button', { name: 'Relire le brouillon' });
  await reviewDraft.click();
  const error = id => bilingual.locator(id).evaluate(el => el.validationMessage);
  assert.match(await error('#message'), /Décrivez/);
  const frenchMessage = 'Comment essayer les deux outils dans notre région ?';
  await bilingual.locator('#message').fill(frenchMessage);
  await bilingual.locator('#email').fill('adresse-invalide');
  await reviewDraft.click();
  assert.match(await error('#email'), /adresse électronique valide/);
  await bilingual.locator('#email').fill('projet@example.org');
  await reviewDraft.click();
  const draft = await bilingual.locator('#draft-text').textContent();
  const email = new URL(await bilingual.locator('#draft-email').getAttribute('href'));
  assert.equal(email.searchParams.get('subject'), 'GovTech Studio | Demander un accès');
  assert.equal(email.searchParams.get('body').replaceAll('\r\n', '\n'), draft);
  assert.ok(draft.includes(frenchMessage));
  assert.match(await bilingual.locator('#review').innerText(), /Rien n’a été envoyé/);
  await checkWidth(bilingual, 390, 'French email review');
  const [file] = await Promise.all([
    bilingual.waitForEvent('download'), bilingual.getByRole('button', { name: 'Télécharger le brouillon' }).click(),
  ]);
  assert.equal(file.suggestedFilename(), 'govtech-brouillon.txt');
  const chunks = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  assert.equal(Buffer.concat(chunks).toString(), draft);
  await switchWithEdits(false, /perdrez/);
  assert.equal(await bilingual.locator('#draft-text').textContent(), draft);
  await bilingual.locator('#edit').click();
  assert.equal(await bilingual.locator('#message').inputValue(), frenchMessage);
  await bilingual.locator('#message').fill('é'.repeat(4000));
  await reviewDraft.click();
  assert.ok(await bilingual.locator('#draft-email').isHidden());
  assert.match(await bilingual.locator('#long-draft').innerText(), /trop long/);
  await load(bilingual, 'pricing/');
  assert.equal(await bilingual.locator('#estimate, #service-count, [id$="-quarters"]').count(), 0);
  assert.match(await bilingual.locator('#builder-pro').innerText(), /From/i);
  await bilingual.locator('#country').selectOption('SN');
  for (const [id, rate] of [['designer-starter', '1,200'], ['designer-pro', '2,400'], ['builder-starter', '3,600'], ['builder-pro', '14,400']]) {
    const cell = bilingual.locator('#' + id);
    assert.ok((await cell.innerText()).includes(rate));
    assert.doesNotMatch(await cell.innerText(), /From/);
    const link = new URL(await cell.getAttribute('href'), base);
    assert.deepEqual([...link.searchParams.keys()].sort(), ['context', 'country', 'plan', 'type']);
    assert.equal(link.searchParams.get('country'), 'SN');
  }
  await changeLanguage();
  await bilingual.waitForURL(url => url.pathname === route('fr/pricing/'));
  assert.equal(await bilingual.locator('#country').inputValue(), 'SN');
  assert.match(await bilingual.locator('#builder-pro').innerText(), /14\s400/);
  await bilingual.locator('#builder-pro').click();
  await bilingual.waitForURL(url => url.pathname === route('fr/contact/'));
  await bilingual.locator('#enquiry').waitFor();
  assert.equal(await bilingual.locator('input[name=type]:checked').inputValue(), 'proposal');
  assert.match(await bilingual.locator('#message').inputValue(), /Service Builder Pro.*Sénégal[\s\S]*14\s400\s\$\sUS/);
  await reviewDraft.click();
  assert.match(await bilingual.locator('#draft-text').innerText(), /14\s400\s\$\sUS/);
  await bilingual.locator('#edit').click();
  await bilingual.locator('#message').fill('Private draft');
  await switchWithEdits(false, /perdrez/);
  assert.equal(await bilingual.locator('#message').inputValue(), 'Private draft');
  await switchWithEdits(true, /perdrez/);
  await bilingual.waitForURL(url => url.pathname === route('contact/'));
  await bilingual.locator('#enquiry').waitFor();
  assert.match(await bilingual.locator('#message').inputValue(), /Service Builder Pro.*Senegal[\s\S]*US\$14,400/);
  assert.doesNotMatch(bilingual.url(), /Private|draft/);
  const message = bilingual.locator('#message');
  const suggestion = await message.inputValue();
  await bilingual.check('input[value="preview"]');
  assert.equal(await message.inputValue(), '');
  const alternate = () => bilingual.locator('header a[hreflang]').getAttribute('href');
  assert.doesNotMatch(await alternate(), /country=|plan=|proposal/);
  await bilingual.check('input[value="proposal"]');
  assert.equal(await message.inputValue(), suggestion);
  await bilingual.fill('#context', 'Private custom topic');
  assert.equal(await message.inputValue(), '');
  assert.doesNotMatch(await alternate(), /Private|context=|country=|plan=/);
  await bilingual.fill('#context', 'Service Builder');
  assert.equal(await message.inputValue(), suggestion);
  await message.fill('We want to design a new service.');
  await bilingual.check('input[value="partner"]');
  assert.equal(await message.inputValue(), 'We want to design a new service.');
  await switchWithEdits(false, /lose the details/);
  assert.equal(await message.inputValue(), 'We want to design a new service.');
  await load(bilingual, 'pricing/?country=SN');
  await bilingual.locator('#country').selectOption('FR');
  assert.match(await bilingual.locator('#designer-pro').innerText(), /4,000/);
  await bilingual.locator('#country').selectOption('');
  assert.match(await bilingual.locator('#designer-pro').innerText(), /From/i);
  assert.doesNotMatch(await bilingual.locator('#designer-pro').getAttribute('href'), /country=/);
  await bilingual.locator('main a[href$="services/#build-week"]').click();
  await bilingual.locator('#build-week a[href*="type=proposal"]').click();
  await bilingual.locator('#enquiry').waitFor();
  assert.equal(await bilingual.locator('#context').inputValue(), 'Service Build Week');
  await load(bilingual, 'fr/evaluation/');
  await bilingual.locator('main a[href*="type=preview"]').click();
  await bilingual.locator('#enquiry').waitFor();
  assert.equal(await bilingual.locator('input[name=type]:checked').inputValue(), 'preview');
  assert.match(await bilingual.locator('#hint').innerText(), /sur invitation/i);
  await switchContext.close();
  const anchors = new Map();
  const targets = [];
  const titles = new Set();
  const headings = new Set();
  for (const width of [1440, 390, 320, 768, 1024]) {
    const ctx = await testContext(width);
    const page = await ctx.newPage();
    for (const path of pages) {
      const fr = path.startsWith(route('fr/'));
      const label = (path.includes('/sectors/') && !path.endsWith('/sectors/') ? 'sector-' : '') +
        (path === route('fr/') ? 'govtech' : path.split('/').at(-2) || 'govtech');
      await load(page, path);
      assert.equal(await page.locator('main#main-content h1').count(), 1, path);
      await checkWidth(page, width, path);
      assert.ok(await page.locator('header.site-header').evaluate(el => el.getBoundingClientRect().height < 90), 'wrapped header ' + width);
      if (width === 1440) {
        titles.add(await page.title());
        headings.add(await page.locator('h1').innerText());
        const incomplete = await page.locator('main h1, main h2').evaluateAll(list =>
          list.map(el => el.textContent.trim()).filter(label => !/[.?]$/.test(label)));
        assert.deepEqual(incomplete, [], 'Use sentence headings on ' + path);
        const ids = await page.locator('[id]').evaluateAll(list => list.map(el => el.id));
        assert.equal(new Set(ids).size, ids.length, 'duplicate ids ' + path);
        anchors.set(path, new Set(ids));
        const links = await page.locator('a[href]').evaluateAll(list => list.map(el => el.href));
        for (const href of links) {
          const url = new URL(href);
          if (url.origin === base.origin && /^\/films\/[a-z0-9-]+\.mp4$/.test(url.pathname)) {
            const media = await fetch(url, { method: 'HEAD' });
            assert.ok(media.ok && media.headers.get('content-type')?.includes('video/mp4'));
            continue;
          }
          if (url.origin === base.origin) targets.push({ from: path, to: url.pathname, hash: url.hash.slice(1) });
        }
      }
      if (label === 'solutions' && width === 390) {
        const row = page.locator('#services a').first();
        assert.ok(await row.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight),
          'Show the first service with its link on a typical phone');
      }
      if (label === 'contact' && width === 390) {
        assert.ok(await page.locator('#message').evaluate(el => el.getBoundingClientRect().top < 800),
          'Keep the message prompt within reach');
      }
      if (width === 1440 || width === 390) {
        await page.mouse.move(0, 0);
        await page.screenshot({ path: capture('studio-' + (fr ? 'fr-' : '') + label + '-' + width), fullPage: true });
        await audit(page, path + ' ' + width);
      }
      if (types.includes(label)) {
        const choices = page.locator('#example input[type=radio]');
        assert.equal(await choices.count(), 4);
        const before = await page.locator('#example').innerText();
        for (const option of await choices.all()) {
          const id = await option.getAttribute('id');
          await page.locator('#example label[for="' + id + '"]').click();
          assert.ok(await option.isChecked());
          const panel = page.locator('#' + await option.getAttribute('aria-controls'));
          assert.ok(await panel.isVisible(), 'stage panel ' + id);
          assert.equal(await page.locator('.stage-panel:visible').count(), 1);
          if (label === 'licensing' && id === 'stage-3') {
            assert.match(await panel.innerText(), fr ? /Approuvé/ : /Approved/);
            assert.match(await panel.innerText(), fr ? /À enregistrer/ : /Awaiting entry/);
            assert.equal(await panel.locator('dd').last().innerText(), fr ? '31 octobre 2028' : '31 October 2028');
          }
          if (label === 'licensing' && id === 'stage-4') {
            assert.equal(await panel.locator('dd').last().innerText(), fr ? '31 octobre 2029' : '31 October 2029');
          }
          await checkWidth(page, width, path + ' ' + id);
        }
        assert.notEqual(await page.locator('#example').innerText(), before);
        const enquiry = new URL(await page.locator('main a[href*="/contact/"]').first().getAttribute('href'), base);
        assert.ok(enquiry.searchParams.get('context'), 'Missing contextual contact ' + path);
      }
      if (!fr && label === 'service-builder') {
        const guide = page.locator('#project').getByRole('link', { name: 'Operator guide' });
        assert.equal(await guide.evaluate(el => el.getClientRects().length), 1, 'Keep the operator guide link together at ' + width);
      }
      if (label === 'how-it-works') {
        const controls = page.locator('#process input[type=radio]');
        assert.equal(await controls.count(), 4);
        for (const step of await controls.all()) {
          const id = await step.getAttribute('id');
          await page.locator('#process label[for="' + id + '"]').click();
          assert.ok(await step.isChecked());
          assert.ok(await page.locator('#' + await step.getAttribute('aria-controls')).isVisible());
          await checkWidth(page, width, 'process ' + id);
        }
      }
      if (label === 'services') {
        for (const key of ['design', 'implementation', 'development', 'support', 'hosting']) {
          await page.locator('#pricing a[href="#' + key + '"]').click();
          assert.equal(new URL(page.url()).hash, '#' + key);
          await checkWidth(page, width, 'service ' + key);
        }
      }
      for (const faq of await page.locator('main details summary').all()) {
        await faq.click();
        await checkWidth(page, width, path + ' detail');
      }
    }
    await ctx.close();
    console.log(width + 'px, ' + pages.length + ' pages');
  }
  assert.equal(titles.size, pages.length);
  assert.equal(headings.size, pages.length);
  for (const { from, to, hash } of targets) {
    assert.ok(anchors.has(to), 'Handoff outside studio ' + from + ' to ' + to);
    if (hash) assert.ok(anchors.get(to).has(hash), 'Missing target ' + from + ' to ' + to + '#' + hash);
  }
  assert.deepEqual(new Set(targets.map(link => link.to)), new Set(pages));
  for (const width of [1440, 1080, 960, 901, 390, 320]) {
    const ctx = await testContext(width);
    const page = await ctx.newPage();
    await load(page, '');
    const menu = page.locator('.menu-button');
    if (await menu.isVisible()) await menu.click();
    for (const name of ['Products', 'Resources']) {
      const summary = page.locator('header summary').filter({ hasText: name });
      await summary.focus();
      await page.keyboard.press('Enter');
      const panel = page.locator('.nav-group[open] .nav-group-panel');
      const rect = await panel.boundingBox();
      assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= width, name + ' fits at ' + width);
      assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      if (width === 1440 || width === 390) {
        await page.screenshot({ path: capture('studio-menu-' + name.split(' ')[0] + '-' + width) });
        await audit(page, name + ' menu ' + width);
      }
      await page.keyboard.press(tabKey);
      assert.ok(await panel.evaluate(el => el.contains(document.activeElement)));
      await page.keyboard.press('Escape');
      assert.ok(await summary.evaluate(el => document.activeElement === el));
      assert.equal(await panel.count(), 0);
    }
    if (await menu.isVisible()) {
      await page.keyboard.press('Escape');
      assert.ok(await menu.evaluate(el => el === document.activeElement));
      assert.equal(await page.locator('#navigation').isVisible(), false);
    }
    await ctx.close();
  }
  for (const width of [1440, 390]) {
    const ctx = await testContext(width);
    const page = await ctx.newPage();
    const header = page.locator('header.site-header');
    const openMenu = async () => {
      const menu = header.locator('.menu-button');
      if (await menu.isVisible()) await menu.click();
    };
    await load(page, '');
    await page.locator('#technology a[href="' + route('services/#running') + '"]').click();
    await page.waitForURL(new URL('services/#running', base).href);
    assert.ok(await page.locator('#operator').getByRole('link', { name: /operator guide/i }).isVisible());
    await load(page, '');
    await page.locator('#technology a[href="' + route('how-it-works/#integrations') + '"]').click();
    await page.waitForURL(new URL('how-it-works/#integrations', base).href);
    assert.match(await page.locator('#integrations').innerText(), /OpenID Connect[\s\S]*OpenAPI/);
    await load(page, 'service-builder/');
    await page.locator('#project a[href="' + route('security/#operations') + '"]').click();
    await page.waitForURL(new URL('security/#operations', base).href);
    await page.locator('#operations a[href="' + route('services/#implementation') + '"]').click();
    await page.waitForURL(new URL('services/#implementation', base).href);
    assert.match(await page.locator('#implementation').innerText(), /open-source licence by default[\s\S]*explicitly agree/i);
    await load(page, 'security/#operations');
    await page.locator('#operations a[href="' + route('services/#running') + '"]').click();
    await page.waitForURL(new URL('services/#running', base).href);
    assert.match(await page.locator('#operator').innerText(), /on premises[\s\S]*your own cloud/i);
    await load(page, '');
    await openMenu();
    await header.getByText('Resources', { exact: true }).click();
    await header.getByRole('link', { name: 'Interactive AI demo' }).click();
    await page.waitForURL(new URL('demo/', base).href);
    await openMenu();
    await header.locator('.nav-emphasis').click();
    await page.waitForURL(url => url.pathname === route('contact/'));
    assert.equal(await page.locator('input[name="type"]:checked').inputValue(), 'preview');
    await openMenu();
    await header.getByText('Resources', { exact: true }).click();
    await header.getByRole('link', { name: 'Sample specification' }).click();
    await page.waitForURL(new URL('demo/#outputs', base).href);
    await openMenu();
    await header.getByText('Products', { exact: true }).click();
    await header.getByRole('link', { name: /Service Builder/ }).click();
    await page.waitForURL(new URL('service-builder/', base).href);
    await page.locator('main a[href="' + route('service-designer/') + '"]').first().click();
    await page.waitForURL(new URL('service-designer/', base).href);
    const spec = page.locator('#specification');
    assert.match(await spec.innerText(), /export[^.]*PDF[\s\S]*any platform/i);
    const standards = spec.locator('summary');
    const vocabulary = spec.getByRole('link', { name: 'CPSV-AP', exact: true });
    assert.ok(await vocabulary.isHidden());
    await standards.press('Enter');
    assert.ok(await vocabulary.isVisible());
    const profile = spec.getByText('PSD-AP', { exact: true });
    assert.equal(await profile.count(), 1);
    assert.equal(await profile.evaluate(el => el.getClientRects().length), 1, 'Keep the PSD-AP abbreviation together');
    await audit(page, 'Service Designer standards ' + width);
    await page.emulateMedia({ media: 'print' });
    assert.notEqual(await standards.evaluate(el => getComputedStyle(el).color),
      await spec.evaluate(el => getComputedStyle(el).backgroundColor), 'Keep the printed standards heading legible');
    await page.emulateMedia({ media: 'screen' });
    await standards.press('Space');
    assert.ok(await vocabulary.isHidden());
    await openMenu();
    await header.getByRole('link', { name: 'How it works' }).click();
    await page.waitForURL(new URL('how-it-works/', base).href);
    await page.locator('main a[href="' + route('service-designer/') + '"]').first().click();
    await page.waitForURL(new URL('service-designer/', base).href);
    await page.locator('main a[href="' + route('demo/#outputs') + '"]').first().click();
    await page.waitForURL(new URL('demo/#outputs', base).href);
    for (const locale of ['', 'fr/']) {
      await load(page, locale + 'registry-studio/');
      const access = page.locator('header .nav-emphasis');
      if (!await access.isVisible()) await openMenu();
      await access.click();
      await page.waitForURL(url => url.pathname === route(locale + 'contact/'));
      assert.equal(await page.locator('#context').inputValue(), 'Service Builder');
      await load(page, locale + 'contact/?type=preview&context=Registry+Studio');
      assert.equal(await page.locator('#context').inputValue(), 'Service Builder');
      assert.match(await page.locator('#brief-heading').innerText(), /Service Builder/);
      const alternate = new URL(await page.locator('header .language').getAttribute('href'), base);
      assert.equal(alternate.searchParams.get('context'), 'Service Builder');
    }
    for (const [via, intent] of [['solutions/licensing/', 'service'], ['partners/', 'partner'], ['services/', 'proposal'], ['registry-studio/', 'preview'], ['service-designer/', 'preview'], ['service-builder/', 'preview'], ['', 'preview']]) {
      await load(page, via);
      await page.locator('main a[href*="/contact/?type=' + intent + '"]').first().click();
      await page.waitForURL(url => url.pathname === route('contact/'));
      assert.equal(await page.locator('input[name="type"]:checked').inputValue(), intent);
      const topic = new URL(page.url()).searchParams.get('context');
      assert.ok(topic);
      assert.ok(await page.locator('#context').isVisible());
      assert.equal(await page.locator('#context').inputValue(), topic);
      if (intent === 'proposal') {
        const help = await page.locator('#hint').innerText();
        assert.match(help, /what the service must do and who will use it\./i);
        assert.match(help, /systems[^.]*roles[^.]*dates are optional/i);
        assert.equal(await page.locator('#enquiry [required]').count(), 1);
        assert.ok(await page.locator('#message').evaluate(el => el.hasAttribute('required')));
      }
      if (intent === 'preview') {
        assert.equal(topic, via === 'service-designer/' ? 'Service Designer' : via ? 'Service Builder' : 'GovTech Studio');
        assert.match(await page.locator('#hint').innerText(), /fictional data/i);
        assert.match(await page.locator('#hint').innerText(), /invitation/i);
        assert.equal(await page.locator('#brief-heading').innerText(), 'Request access to ' + topic + '.');
        await page.locator('input[value="service"]').check();
        assert.doesNotMatch(await page.locator('#brief-heading').innerText(), /Request access/);
        await page.locator('input[value="preview"]').check();
        assert.equal(await page.locator('#brief-heading').innerText(), 'Request access to ' + topic + '.');
      }
      await page.fill('#message', 'Farmers in our test district need to register their farms.');
      await page.getByRole('button', { name: 'Review draft' }).click();
      const output = page.locator('#draft-text');
      assert.match(await output.innerText(), /test district/);
      assert.ok(await page.locator('#draft-heading').evaluate(el => document.activeElement === el));
      assert.ok((await output.innerText()).includes(topic));
      assert.equal(new URL(page.url()).searchParams.has('message'), false);
      const mail = new URL(await page.locator('#draft-email').getAttribute('href'));
      assert.equal(mail.protocol, 'mailto:');
      assert.equal(mail.pathname, 'contact@registrystack.org');
      assert.equal(mail.searchParams.get('body').replaceAll('\r\n', '\n'), await output.textContent());
      if (intent === 'preview') assert.match(mail.searchParams.get('subject'), /Request access/);
      assert.ok(!page.url().includes('district'));
      await checkWidth(page, width, 'enquiry');
      if (via.startsWith('solutions')) {
        await audit(page, 'draft ' + width);
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          page.getByRole('button', { name: 'Download draft' }).click(),
        ]);
        assert.match(download.suggestedFilename(), /\.txt$/);
        const chunks = [];
        for await (const chunk of await download.createReadStream()) chunks.push(chunk);
        assert.equal(Buffer.concat(chunks).toString(), await output.textContent());
      }
      await page.getByRole('button', { name: 'Edit draft' }).click();
      assert.match(await page.locator('#message').inputValue(), /test district/);
      assert.ok(await page.locator('#message').evaluate(el => document.activeElement === el));
      assert.equal(await page.locator('#draft-email').getAttribute('href'), null);
      if (intent === 'preview') {
        await page.fill('#message', '試'.repeat(4000));
        await page.getByRole('button', { name: 'Review draft' }).click();
        assert.ok(await page.locator('#draft-email').isHidden());
        assert.ok(await page.locator('#long-draft').isVisible());
        assert.ok((await output.textContent()).includes('試'.repeat(4000)));
        await checkWidth(page, width, 'long enquiry');
      }
    }
    for (const [id, topic] of [['design', 'Service design'], ['development', 'Development and test hosting'], ['hosting', 'Hosting and operations'], ['support', 'Annual technical support']]) {
      await load(page, 'services/#running');
      await page.locator('#' + id + ' a[href*="/contact/"]').click();
      await page.waitForURL(url => url.pathname === route('contact/'));
      assert.equal(await page.locator('#context').inputValue(), topic);
    }
    await ctx.close();
  }
  for (const width of [1440, 390]) {
    const ctx = await testContext(width);
    const page = await ctx.newPage();
    for (const via of ['solutions/licensing/', 'partners/']) {
      await load(page, via);
      const compare = page.locator('main .final-cta a[href*="/services/"]');
      assert.ok(await compare.isVisible());
      await compare.click();
      await page.waitForURL(url => url.pathname === route('services/'));
      const access = new URL(await page.locator('header .nav-emphasis').getAttribute('href'), base);
      assert.equal(access.searchParams.get('context'), 'GovTech Studio', 'A pricing topic should only affect service enquiries');
      const implementation = page.locator('#implementation a[href*="/contact/?type=proposal"]');
      const request = new URL(await implementation.getAttribute('href'), base);
      const originalTopic = via === 'partners/' ? 'Partners' : 'Licences and permits';
      assert.equal(request.searchParams.get('context'), originalTopic + ' / Pilot register implementation');
      assert.equal(request.pathname, route('contact/'));
      const operations = new URL(await page.locator('#hosting a[href*="/contact/"]').getAttribute('href'), base);
      assert.equal(operations.pathname, route('contact/'));
      assert.equal(operations.searchParams.get('context'), originalTopic + ' / Hosting and operations');
      await page.locator('main a[href*="/contact/?type=proposal"]').first().click();
      await page.waitForURL(url => url.pathname === route('contact/'));
      assert.equal(await page.locator('input[name="type"]:checked').inputValue(), 'proposal');
      assert.equal(await page.locator('#context').inputValue(), via === 'partners/' ? 'Partners' : 'Licences and permits');
      await page.locator('#context').fill('Town market renewal');
      await page.locator('#message').fill('  ');
      const review = page.getByRole('button', { name: 'Review draft' });
      await review.click();
      assert.ok(await page.locator('#message').evaluate(el => !el.validity.valid));
      await page.locator('#message').fill('We would like a quote.');
      await page.locator('#email').fill('missing-domain');
      await review.click();
      assert.equal(await page.locator('#review').isVisible(), false);
      await page.locator('#email').fill('project@example.org');
      await review.click();
      assert.match(await page.locator('#draft-text').innerText(), /Town market renewal/);
      assert.ok(!decodeURIComponent(page.url()).includes('Town market'));
    }
    await ctx.close();
  }
  for (const width of [1440, 390]) {
    const context = await testContext(width);
    const page = await context.newPage();
    for (const name of [...types, 'how-it-works']) {
      const detail = name !== 'how-it-works';
      await load(page, detail ? 'solutions/' + name + '/' : name + '/');
      const choices = page.locator('main fieldset input[type=radio]');
      const panels = page.locator(detail ? '#example .stage-panel' : '#process article');
      assert.equal(await choices.count(), 4);
      assert.ok(await page.locator('main fieldset').evaluate(field => {
        const last = [...field.querySelectorAll('label')].at(-1);
        return !!(last.compareDocumentPosition(field.querySelector('article')) & Node.DOCUMENT_POSITION_FOLLOWING);
      }), 'Read the complete set of choices before any example panel');
      await page.locator('main .actions a').last().focus();
      await page.keyboard.press(tabKey);
      for (let index = 0; index < 4; index++) {
        if (index) await page.keyboard.press('ArrowRight');
        const input = choices.nth(index);
        assert.ok(await input.isChecked());
        assert.ok(await input.evaluate(el => el === document.activeElement));
        const label = page.locator('label[for="' + await input.getAttribute('id') + '"]');
        assert.notEqual(await label.evaluate(el => getComputedStyle(el).outlineStyle), 'none');
        assert.equal(await panels.evaluateAll(nodes => nodes.filter(n => n.getClientRects().length > 0).length), 1);
        assert.ok(await page.locator('#' + await input.getAttribute('aria-controls')).isVisible());
      }
      await page.keyboard.press(backTabKey);
      assert.ok(await page.locator('main .actions a').last().evaluate(el => el === document.activeElement));
      await page.emulateMedia({ media: 'print' });
      assert.ok(await panels.evaluateAll(nodes => nodes.length === 4 && nodes.every(n => n.getClientRects().length)));
      await page.emulateMedia({ media: 'screen' });
    }
    await context.close();
  }
  const blocked = await testContext(390);
  const fallback = await blocked.newPage();
  // A small Astro module may be inlined. Block both inline and external scripts.
  await fallback.route(new URL('contact/', base).href, async request => {
    const response = await request.fetch();
    await request.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': "script-src 'none'" } });
  });
  await load(fallback, 'contact/');
  assert.ok(await fallback.locator('#brief-questions').isVisible(), 'Give readers the questions if the form fails to load');
  assert.ok(await fallback.locator('#enquiry').isHidden());
  assert.ok(await fallback.locator('main a[href="mailto:contact@registrystack.org"]').isVisible());
  assert.match(await fallback.locator('#brief-questions').innerText(), /proposal/i);
  await fallback.route(new URL('demo/', base).href, async request => {
    const response = await request.fetch();
    await request.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': "script-src 'none'" } });
  });
  await load(fallback, 'demo/#builder');
  assert.ok(await fallback.locator('#builder .transcript').isVisible(), 'A blocked module still leaves a readable Builder example');
  await blocked.close();
  const desktopOffline = await testContext(1440, false);
  const desk = await desktopOffline.newPage();
  await loadWithoutScripts(desk, 'how-it-works/');
  await desk.locator('header summary').filter({ hasText: 'Products' }).click();
  await desk.locator('header a[href$="/service-designer/"]').click();
  await desk.waitForURL('**/service-designer/');
  await desk.locator('header a[href$="/how-it-works/"]').click();
  await desk.waitForURL('**/how-it-works/');
  await desk.locator('main a[href="#ai"]').click();
  await desk.waitForURL('**/#ai');
  assert.ok(await desk.locator('#ai-title').evaluate(el => {
    const rect = el.getBoundingClientRect();
    const panel = document.querySelector('header details[open] .nav-group-panel');
    return rect.top >= 0 && rect.top < innerHeight && (!panel || panel.getBoundingClientRect().bottom < rect.top);
  }), 'The same-page navigation must not cover the heading without scripts');
  await desktopOffline.close();
  const offline = await testContext(375, false);
  const page = await offline.newPage();
  for (const path of pages) {
    await loadWithoutScripts(page, path);
    assert.ok(await page.locator('.top-nav').isVisible());
    assert.ok(await page.locator('main h1').isVisible());
    await checkWidth(page, 375, 'no Javascript ' + path);
    if (path.endsWith('/service-designer/')) {
      await page.locator('#specification summary').click();
      assert.match(await page.locator('#specification').innerText(), /CPSV-AP[\s\S]*CCCEV/);
      await checkWidth(page, 375, 'standards without scripts');
    }
    if (path.includes('/service-')) {
      const sample = page.locator('#sample');
      await sample.locator('label').last().click();
      assert.ok(await sample.locator('input').last().isChecked());
      assert.ok(await sample.locator('article').last().isVisible());
    }
    if (path.endsWith('/sectors/')) assert.equal(await page.locator('#directory li:visible').count(), 8);
    if (path.includes('/solutions/') && types.includes(path.split('/').at(-2))) {
      const item = page.locator('#example input[type=radio]').last();
      await page.locator('#example label[for="' + await item.getAttribute('id') + '"]').click();
      assert.ok(await item.isChecked());
    }
  }
  await offline.close();
  assert.deepEqual(issues, []);
  console.log('All local routes, fragments, menus, example controls, drafts, downloads and accessibility checks passed.');
} finally {
  await browser.close();
}
