import { clerkPrompt } from '../src/data/fr/licence-example.ts';
import { quickstart } from '../src/data/quickstart.ts';
import { checkSamples } from './check-samples.mjs';
import { platformParts } from '../src/data/platform.ts';
import { catalogue } from '../src/data/product-overview.ts';
import { clerk, client, exampleFolders, firstStep, runs } from '../src/data/licence-example.ts';
import assert from 'node:assert/strict';
import { homepage, setup, skillHref, districtSkillHref } from '../src/data/home.ts';
import { standards, standardsCatalogue, integrations } from '../src/data/interoperability.ts';
import { readFileSync } from 'node:fs';
import { assistantGuide, launcher } from '../src/data/launcher.ts';
import { govTechLinks } from '../src/data/govtech.ts';
import { localizedPath } from '../src/i18n.ts';
import { introFilm } from '../src/data/media.ts';
import { registerFamilies, starterOrderForArea } from '../src/data/solutions.ts';
import { registerFamilies as frenchFamilies } from '../src/data/fr/solutions.ts';
import { isArchiveOnlyStarter, marketplaceCollectionHref, marketplacePackHref } from '../src/lib/marketplace-routes.mjs';

async function checkExampleModels(page, lang) {
  const main = page.locator('main');
  const directory = main.locator('#models');
  assert.equal(await main.locator('a[href^="/solutions/"], a[href^="/fr/solutions/"]').count(), 0);
  const ids = await page.locator('[id]').evaluateAll(nodes => nodes.map(node => node.id));
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], 'unique exercise and model bookmarks');
  await main.locator('a[href="#models"]').first().press('Enter');
  assert.equal(new URL(page.url()).hash, '#models');
  assert.ok(await directory.locator('h2').isVisible());
  const families = lang === 'fr' ? frenchFamilies : registerFamilies;
  assert.equal(await directory.locator('nav a:visible').count(), families.length);
  const wrappedCounts = await directory.locator('nav .count').evaluateAll(counts => counts.filter(span => {
    const range = new Range();
    range.selectNodeContents(span.firstChild);
    return range.getClientRects().length > 1;
  }).map(span => span.firstChild.nodeValue));
  assert.deepEqual(wrappedCounts, [], 'each model count fits on one line');
  assert.equal(await directory.locator('a[href*="/packs/"]:visible').count(), 83);
  for (const family of families) {
    const hash = '#models-' + family.key;
    await directory.locator('nav a[href="' + hash + '"]').press('Enter');
    assert.equal(new URL(page.url()).hash, hash);
    const section = directory.locator(hash + ':target');
    const title = section.locator('h3');
    assert.equal(await title.innerText(), family.name);
    assert.ok(await title.evaluate(node => {
      const { top, bottom } = node.getBoundingClientRect();
      const header = document.querySelector('.site-header');
      return top >= Math.max(0, header.getBoundingClientRect().bottom) && bottom <= innerHeight;
    }), hash + ' must open with its title in view');
    const hrefs = await section.locator('a[href^="https://"]:visible').evaluateAll(links => links.map(link => link.href));
    const models = starterOrderForArea(family).filter(id => !isArchiveOnlyStarter(id));
    assert.deepEqual(hrefs, [marketplaceCollectionHref(family.key), ...models.map(marketplacePackHref)], hash);
  }
  const archived = directory.locator('a[href^="/starters/"]');
  assert.equal(await archived.getAttribute('href'), '/starters/firearms-possessors/');
  assert.match(await archived.locator('..').innerText(), lang === 'fr' ? /archivé/ : /Archived/);
  if (lang === 'fr') {
    const unmarked = await directory.locator('a:not([href^="#"])').evaluateAll(links =>
      links.filter(link => link.hreflang !== 'en' || !link.innerText.includes('(en anglais)')).map(link => link.href));
    assert.deepEqual(unmarked, []);
  }
}

async function checkStandardsBanner(page, js, lang) {
  const pause = lang === 'fr' ? /Suspendre/ : /Pause/;
  const resume = lang === 'fr' ? /Reprendre/ : /Resume/;
  const banner = page.locator('[data-banner]');
  const strip = banner.locator('.logos');
  const controls = banner.locator('[data-motion]');
  const entries = standardsCatalogue.flatMap(group => group.items);
  assert.equal(await strip.locator('a').count(), entries.length);
  assert.equal(await controls.isVisible(), false, 'reduced motion and static HTML need no pause control');
  if (!js) return;

  await banner.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await controls.waitFor();
  assert.equal(await strip.locator('a').count(), entries.length, 'use each standard only once, including while moving');
  const moving = position => page.waitForFunction(
    position => document.querySelector('[data-banner] .logos').scrollLeft > position + 2,
    position,
  );
  const offset = () => strip.evaluate(el => el.scrollLeft);
  const stable = async () => {
    const first = await offset();
    await strip.evaluate(() => new Promise(resolve => {
      let frames = 0;
      function tick() {
        if (++frames === 10) resolve();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }));
    assert.equal(await offset(), first, 'the standards must stay still when paused');
  };
  await moving(await offset());
  await controls.focus();
  await page.keyboard.press('Space');
  assert.match(await controls.getAttribute('aria-label'), resume);
  await stable();
  // Start near the join, so a broken loop cannot hide behind a short visit.
  const edge = await strip.evaluate(el => {
    el.scrollLeft = el.firstElementChild.offsetWidth - 3;
    return el.scrollLeft;
  });
  const nextLink = await strip.evaluate(el => el.children[1].querySelector('a').href);
  await page.keyboard.press('Enter');
  await page.waitForFunction(edge => document.querySelector('#standards-row').scrollLeft < edge / 2, edge);
  await moving(await offset());
  assert.equal(await strip.locator('a').first().evaluate(el => el.href), nextLink);
  assert.equal(await strip.locator('a').count(), entries.length);
  await strip.hover();
  await stable();
  await page.mouse.move(0, 0);
  const swipe = async (x, y) => strip.evaluate((el, [x, y]) => {
    const fire = (type, dx, dy) => {
      const touch = new Touch({ identifier: 1, target: el, clientX: 140 + dx, clientY: 50 + dy });
      el.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [touch], bubbles: true }));
    };
    fire('touchstart', 0, 0);
    el.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'touch' }));
    fire('touchmove', x, y);
    fire('touchend', x, y);
  }, [x, y]);
  await swipe(3, -40);
  assert.match(await controls.getAttribute('aria-label'), pause, 'a vertical swipe is page navigation');
  await moving(await offset());
  await swipe(-40, 2);
  assert.match(await controls.getAttribute('aria-label'), resume);
  await stable();
  await controls.click();
  await moving(await offset());
  await strip.locator('a').first().focus();
  await stable();
  assert.equal(await strip.getByRole('link').count(), entries.length, 'no duplicate interactive standards');
  await controls.focus();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await controls.waitFor({ state: 'hidden' });
  await stable();
}

// Visit the built site. These steps also run against the French HTML and
// against a browser which never downloads the enhancement scripts.
export async function checkDeveloperJourney(browser, origin) {
  for (const lang of ['en', 'fr']) {
    const local = (path) => localizedPath(path, lang);
    const active = lang === 'en' && launcher;
    const skillTarget = active ? '/ai/#skills' : '/ai/#model';
    for (const js of [true, false]) {
      const context = await browser.newContext({
        viewport: js ? { width: 390, height: 900 } : { width: 1280, height: 900 },
        javaScriptEnabled: js,
        reducedMotion: 'reduce',
      });
      if (lang === 'en' && js) {
        const response = await context.request.get(new URL('/llms.txt', origin).href);
        assert.equal(response.status(), 200);
        const template = readFileSync(new URL('../src/data/llms.txt', import.meta.url), 'utf8');
        assert.ok(await response.text() === assistantGuide(template, launcher), 'the built assistant guide follows setup availability');
      }
      const page = await context.newPage();
      page.setDefaultTimeout(7_000);
      const errors = [];
      if (js) {
        await context.grantPermissions(['clipboard-write', 'clipboard-read'], { origin: new URL(origin).origin });
      }
      const checkCard = async (name) => {
        const suffix = lang === 'fr' ? '-fr' : '';
        assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'),
          'https://registrystack.org/og-' + name + suffix + '.png');
        const alt = await page.locator('meta[property="og:image:alt"]').getAttribute('content');
        const heading = await page.locator('main h1').innerText();
        assert.equal(alt, 'Registry Stack. ' + heading.replace(/\s+/g, ' '));
      };
      const copyCode = async selector => {
        const example = page.locator(selector);
        const button = example.locator('[data-copy]');
        await button.click();
        await button.locator('[role="status"]').filter({ hasText: lang === 'en' ? 'Copied' : 'Copié' }).waitFor();
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()),
          await example.locator('[data-copy-text]').textContent());
      };
      page.on('pageerror', error => errors.push(error.message));
      const home = new URL(local('/'), origin).href;
      if (js) {
        // Pause the module downloads to measure the first paint before enhancement.
        const modules = Promise.withResolvers();
        await page.route('**/*.js', async route => {
          await modules.promise;
          await route.continue();
        });
        await page.goto(home, { waitUntil: 'commit' });
        const terminal = page.locator(active ? '#quick-npx' : '#quick-cli');
        await terminal.waitFor();
        await page.evaluate(() => document.fonts.ready);
        const before = await terminal.boundingBox();
        const height = await page.locator('#developers').evaluate(el => el.offsetHeight);
        modules.resolve();
        await page.waitForLoadState('load');
        await page.unroute('**/*.js');
        const after = await terminal.boundingBox();
        assert.ok(Math.abs(before.y - after.y) < 2, 'terminal commands must stay in place during startup');
        assert.equal(await page.locator('#developers').evaluate(el => el.offsetHeight), height,
          'loading the terminal tabs must keep the install panel height stable');
      } else {
        await page.goto(home);
      }
      const main = page.locator('main');
      await checkCard('image');
      {
        const watch = main.locator('.watch-film');
        if (lang === 'fr') {
          assert.equal(await watch.getAttribute('hreflang'), 'en');
          assert.match(await watch.innerText(), /en anglais/);
        }
        const film = main.locator('#film');
        const contacted = [];
        page.on('request', request => {
          if (/youtube|ytimg|googlevideo/.test(new URL(request.url()).hostname)) contacted.push(request.url());
        });
        await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ contentType: 'text/html', body: 'film' }));
        assert.equal(await watch.getAttribute('href'), introFilm.watch, 'the link works without JavaScript');
        const release = await main.locator('.release').boundingBox();
        const watchBox = await watch.boundingBox();
        assert.ok(Math.abs(release.y - watchBox.y) < 8, 'watch and release actions share a row');
        assert.equal(await film.isVisible(), false);
        if (js) {
          const player = film.locator('iframe');
          assert.equal(await player.count(), 0);
          assert.deepEqual(contacted, [], 'YouTube is not contacted before the click');
          await watch.focus();
          await page.keyboard.press('Enter');
          await film.waitFor();
          assert.equal(await player.getAttribute('src'), introFilm.player);
          await film.locator('summary').click();
          assert.match(await film.locator('details').innerText(), lang === 'en' ? /Is this company registered\?/ : /Cette entreprise est-elle immatriculée\s*\?/);
          await page.keyboard.press('Escape');
          await film.waitFor({ state: 'hidden' });
          // The dialog closes before its close event removes the player.
          await player.waitFor({ state: 'detached' });
          await page.waitForFunction(() => document.querySelector('.watch-film') === document.activeElement);
          await watch.click();
          await film.locator('#film-close').click();
          await film.waitFor({ state: 'hidden' });
          await player.waitFor({ state: 'detached' });
          assert.deepEqual([...new Set(contacted)], [introFilm.player]);
        }
        await page.unroute('https://www.youtube-nocookie.com/**');
      }
      const title = await main.locator('h1').textContent();
      assert.equal(title.replace(/\s+/g, ' ').trim(), homepage(lang).headline);
      assert.equal(await page.locator('meta[name="description"]').getAttribute('content'), homepage(lang).description);
      const header = page.locator('.site-header');
      const dialog = header.locator('#site-search');
      const trigger = header.locator('[data-search-open]');
      assert.equal(await trigger.isVisible(), js);
      if (js) {
        await trigger.click();
        const search = dialog.locator('input');
        assert.ok(await search.evaluate(input => input === document.activeElement));
        await search.fill(lang === 'en' ? 'evidence' : 'hebergement');
        const first = dialog.locator('[data-search-results] a').first();
        assert.equal(await first.getAttribute('href'), local(lang === 'en' ? '/products/evidence-gateway/' : '/self-hosting/'));
        await page.keyboard.press('ArrowDown');
        assert.ok(await first.evaluate(a => a === document.activeElement));
        await page.keyboard.press('ArrowUp');
        assert.ok(await search.evaluate(input => input === document.activeElement));
        await page.keyboard.press('ArrowUp');
        assert.ok(await dialog.locator('[data-search-results] a').last().evaluate(a => a === document.activeElement));
        await page.keyboard.press('Escape');
        assert.ok(await trigger.evaluate(el => el === document.activeElement));
        await page.keyboard.press('Control+k');
        await search.fill('zzznotfound123');
        await dialog.locator('[data-search-clear]').click();
        assert.equal(await search.inputValue(), '');
        if (lang === 'en') {
          const commercial = govTechLinks(lang, process.env.PUBLIC_GOVTECH_STUDIO_URL);
          for (const [query, target] of [['Claude Code', skillTarget], ['Codex', skillTarget],
            ['skills', skillTarget], ['licence', '/examples/#models-licensing'], ['approval', '/products/casework/'],
            ['support', commercial.support],
            ...platformParts.map(part => [part.name, part.href]),
            ...catalogue.map(part => ['tutorial ' + part.name, part.tutorial]),
            ['GovStack', '/#standards'], ['Dataspace Protocol', '/#standards'], ['Mifos', '/#integrations'],
            ['GovTech Studio', commercial.services],
            ['managed hosting', commercial.operations]]) {
            await search.fill(query);
            assert.equal(await first.getAttribute('href'), target, query);
          }
        }
        await search.fill('Service Builder');
        assert.equal(await first.getAttribute('href'), local('/products/studio/'));
        await search.fill('SDK');
        await page.keyboard.press('Enter');
        await page.waitForURL(new URL(local('/clients/'), origin).href);
        await page.goto(home);
      } else {
        const community = header.locator('.community-menu');
        await community.locator('summary').click();
        assert.ok(await community.locator('a[href="' + local('/community/') + '"]').isVisible());
        await community.locator('summary').click();
      }
      const visible = async (selector) => {
        assert.ok(await main.locator(selector).first().isVisible(), lang + ' ' + selector + ' must be visible');
      };
      await visible('#get-started a[href="' + local('/get-started/') + '"]');
      await visible('#get-started a[href="https://github.com/registrystack/registry-stack"]');
      await visible('#get-started a[href$="/release/notes/v0.63.0.md"]');
      const aiExample = local(lang === 'fr' ? '/ai/#licence-brief' : '/ai/#brief');
      const exercise = local('/get-started/');
      {
        const order = await main.locator('.landing > section').evaluateAll(nodes => nodes.map(node => node.id));
        assert.deepEqual(order, ['get-started', 'screens', 'what-is', 'developer-experience', 'applications', 'integrations', 'standards', 'open-source', 'services', 'community']);
        assert.equal(await main.locator('#foundations, #adopt, #midnight, #edit-schema, [data-filters]').count(), 0);
        assert.equal(await main.locator('#get-started .dev-lead').innerText(), homepage(lang).lead);
        await visible('#get-started a[href="#screens"]');
        await visible('#get-started a[href="#what-is"]');
        await visible('#shared-work a[href="#example"]');
        await visible('#example .results a[href="' + exercise + '"]');
        assert.match(await main.locator('#what-is').innerText(), /0\.63/);
        assert.equal(await main.locator('#example .rule a[download][href="/examples/licence.tar.gz"]').count(), 4);
        await visible('#screens a[href="' + local('/get-started/') + '"]');
        await visible('#applications a[href="' + local('/products/studio/') + '"]');
        await visible('#applications a[href="' + aiExample + '"]');
        await visible('#applications a[href="https://ui.registrystack.org/gallery/"]');
        await visible('#services a[href="' + local('/for-institutions/') + '"]');
        for (const key of ['licensing', 'business-and-tax', 'agriculture-food-and-environment']) {
          await visible('#services a[href="' + local('/examples/#models-' + key) + '"]');
        }
        assert.doesNotMatch(await main.innerText(), /Coordinator|Registry Scheduling|Registry Messaging|Registry Render|One record\. Two districts\./);
        assert.equal(await main.locator('#what-is .groups > li').count(), 4);
        for (const part of platformParts) {
          const link = main.locator('#what-is .groups a[href="' + local(part.href) + '"]');
          if (lang === 'fr') {
            assert.equal(await link.getAttribute('hreflang'), null);
            assert.doesNotMatch(await link.innerText(), /en anglais/);
          }
          assert.ok(await link.isVisible(), part.name);
          assert.ok((await link.innerText()).includes(part.name.replace(/^Registry /, '')));
        }
        assert.match(await main.locator('#what-is').innerText(), lang === 'en' ? /Flow\s*Preview/ : /Flow\s*Préversion/);
        if (lang === 'fr') {
          assert.match(await main.locator('#screens .intro').innerText(), /Amina Diallo.*géomètre.*autorisation d’exercer/);
          assert.equal(await main.locator('#screens .source[href^="/fr/products/"][href$="#rule-title"]').count(), 6);
          assert.doesNotMatch(await main.innerText(), /licence professionnelle|One licence|Start with our screens|Expected results|Build with AI/i);
          await visible('#screens a[href="/fr/examples/#run"]');
          await visible('#integrations .paths a[href="/fr/products/evidence-gateway/"]');
          await visible('#integrations .paths a[href="/fr/products/casework/"]');
        }
        if (js) {
          const focus = main.locator('#what-is [data-highlight]');
          await focus.click();
          assert.equal(await focus.getAttribute('aria-pressed'), 'true');
          assert.equal(await main.locator('#what-is [data-example]').count(), 5);
          await focus.click();
          assert.equal(await focus.getAttribute('aria-pressed'), 'false');
        }
        for (const [section, labels, first] of [
          ['#screens', lang === 'en' ? ['Request', 'Review', 'Register', 'Verify', 'Notify'] : ['Demande', 'Examen', 'Registre', 'Contrôle', 'Courrier'], 0],
          ['#customization', lang === 'en' ? ['Records', 'Permissions', 'Reviews', 'Workflows', 'Tests'] : ['Fiches', 'Accès', 'Examen', 'Procédures', 'Tests'], 2],
        ]) {
          const controls = main.locator(section + ' [data-choice]');
          const panes = main.locator(section + ' [data-pane]');
          assert.equal(await panes.count(), labels.length);
          if (!js) {
            assert.equal(await controls.first().isVisible(), false);
            for (const [index, pane] of (await panes.all()).entries()) {
              assert.ok((await pane.textContent()).includes(labels[index]));
            }
            for (const pane of await panes.all()) assert.ok(await pane.isVisible());
            continue;
          }
          await controls.nth(first).focus();
          for (let i = 0; i <= labels.length; i++) {
            const index = (i + first) % labels.length;
            const button = controls.nth(index);
            assert.ok((await button.innerText()).includes(labels[index]));
            assert.equal(await button.getAttribute('aria-pressed'), 'true');
            assert.equal(await main.locator(section + ' [data-pane]:visible').count(), 1);
            await visible('#' + await button.getAttribute('aria-controls'));
            const pane = panes.nth(index);
            assert.ok(await pane.isVisible());
            if (section === '#screens' && index === 3) assert.match(await pane.innerText(), lang === 'en' ? /signed/i : /réponse signée/i);
            if (section === '#customization' && index === 2) assert.match(await pane.innerText(), /excludeInitiator: true/);
            if (section === '#customization') {
              const workflow = index === 3;
              assert.equal(await main.locator('#customization .results a').isVisible(), !workflow);
              assert.equal(await main.locator('#customization .renewal a').isVisible(), workflow);
              if (workflow) assert.match(await pane.innerText(), lang === 'en' ? /Flow.*experimental/is : /Flow.*préversion.*renouvellement/is);
            }
            if (i < labels.length) await page.keyboard.press('ArrowRight');
          }
        }
        await checkSamples(page, 'homepage');
        assert.equal(await main.locator('#developers h2').textContent(), active ? 'Try Registry Stack' : lang === 'en' ? 'Install Registry Stack' : 'Installer Registry Stack');
        assert.equal(await main.locator('#quick-npx').count(), active ? 1 : 0);
        if (active) {
          assert.match(await main.locator('#quick-npx .hint').innerText(), /sample register/i);
          assert.match(await main.locator('#quick-npx a[href="/get-started/#trials"]').innerText(), /Docker/);
          assert.match(await main.locator('#quick-npx a[href="/get-started/#try-evidence"]').innerText(), /age check/i);
          assert.equal(await main.locator('#quick-npx [data-copy-text]').textContent(), active.breg);
          if (js) await copyCode('#quick-npx');
          assert.equal((await main.locator('#developers').innerText()).includes('Private GitHub access for npx and skills'), active.preview);
          if (js) await main.locator('#developers [data-choice="cli"]').click();
        }
        assert.equal(await main.locator('#tools-heading').textContent(), lang === 'en' ? 'Define the rules. Test them. Run them.' : 'Définissez vos règles et testez-les en local.');
        assert.equal(await main.locator('#developers [data-choice="schema"], #example [data-choice="prompt"]').count(), 0);
        assert.equal(await main.locator('#quick-cli [data-copy-text]').textContent(), setup(lang)[0].code);
        for (const id of active ? ['cli'] : ['cli', 'example']) {
          const text = await main.locator('#quick-' + id).textContent();
          for (const mark of [quickstart.release.slice(1), 'rstack doctor', 'Publisher: checked']) assert.ok(text.includes(mark), mark);
        }
        await visible('#quick-cli a[href="' + local(lang === 'fr' ? '/get-started/#licence' : '/get-started/#model') + '"]');
        if (!active) {
          assert.deepEqual(await main.locator('#developers [data-choice]').allTextContents().then(labels => labels.map(label => label.trim())), lang === 'en' ? ['CLI', 'Try an example', 'Build with AI'] : ['CLI', 'Essayer l’exemple', 'Avec l’IA']);
          assert.equal(await main.locator('#quick-example a[download]').getAttribute('href'), '/examples/licence.tar.gz');
        }
        await checkStandardsBanner(page, js, lang);
      }
      await visible('#quick-cli code');
      await visible('#quick-cli a[href="' + local('/get-started/#install') + '"]');
      for (const standard of standards) await visible('#standards .logos a[href$="#' + standard.id + '"]');
      const reference = main.locator('#standards details');
      await reference.locator('summary').click();
      for (const item of standardsCatalogue.flatMap(group => group.items)) {
        await visible('#standards details a[href="' + item.href + '"]');
      }
      await visible('#standards-row a[href$="#reads"]');
      await visible('#standards-row a[href$="#add-a-dcat-or-dsp-catalogue"]');
      assert.doesNotMatch(await main.locator('#integrations').innerText(), /earlier pilot|pilote antérieur|0\.45/i);
      await reference.locator('summary').click();
      for (const item of integrations) {
        const link = main.locator('#integrations li a[href="' + item.href + '"]');
        assert.ok(await link.isVisible(), item.name);
        assert.ok((await link.innerText()).includes(item.scope[lang]), item.name + ' scope');
        if (lang === 'fr') assert.equal(await link.getAttribute('hreflang'), 'en');
      }
      await visible('#community');
      const file = await context.request.get(new URL(skillHref, origin).href);
      assert.equal(file.status(), 200);
      assert.match(await file.text(), /^---\nname: registry-model/);
      await visible('#example');
      await visible('#get-started a[href$="/operate/advanced/check-a-release/"]');
      await visible('#open-source a[href="' + local('/self-hosting/') + '"]');
      for (const id of ['products', 'registers', 'shared-work', 'how-a-register-runs', 'how-it-works', 'start-testing', 'project-status']) {
        assert.equal(await main.locator('#' + id).count(), 1, 'preserve #' + id);
      }
      if (js) {
        await page.setViewportSize({ width: 320, height: 800 });
        await page.evaluate(() => document.fonts.ready);
        const unbroken = active ? ['#developers [data-choice="claude"]', '#developers [data-choice="codex"]'] : ['#developers [data-choice="example"]', '#developers [data-choice="ai"]'];
        for (const selector of unbroken) {
          const lines = await main.locator(selector).evaluate(el => {
            const range = document.createRange();
            range.selectNodeContents(el.lastChild);
            return new Set([...range.getClientRects()].map(r => r.top)).size;
          });
          assert.equal(lines, 1, selector + ' should fit without breaking the name or command');
        }
        {
          const code = main.locator('#quick-cli code');
          assert.ok(await code.evaluate(el => el.scrollWidth <= el.clientWidth), 'the full installer is readable on mobile');
          const wrapped = await code.evaluate(el => {
            const nodes = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            const broken = [];
            while (nodes.nextNode()) {
              const text = nodes.currentNode;
              for (const [part] of text.data.matchAll(/registry-stack|registrystack|rstack-install\.sh/g)) {
                const start = text.data.indexOf(part);
                const range = document.createRange();
                range.setStart(text, start);
                range.setEnd(text, start + part.length);
                if (range.getClientRects().length > 1) broken.push(part);
              }
            }
            return broken;
          });
          assert.deepEqual(wrapped, [], 'wrap the installer URL between path segments');
          await copyCode('#quick-cli');
        }
        await page.setViewportSize({ width: 390, height: 900 });
        for (const {id, code} of setup(lang, launcher).filter(item => item.id !== 'ai')) {
          await page.locator('#developers [data-choice="' + id + '"]').click();
          const expected = code.replace('https://registrystack.org' + skillHref, new URL(skillHref, origin).href);
          assert.equal(await main.locator('#quick-' + id + ' [data-copy-text]').textContent(), expected);
          await copyCode('#quick-' + id);
        }
        await page.locator('#developers [data-choice="ai"]').click();
        await visible('#quick-ai a[href="' + (!active ? aiExample : local(skillTarget)) + '"]');
        await copyCode('#quick-ai');
        // A refused clipboard write should leave the entire prompt visible
        // and selected for the browser's own Copy command.
        await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
          configurable: true, value: { writeText: () => Promise.reject(new Error('copy denied')) },
        }));
        await page.locator('#quick-ai [data-copy]').click();
        const prompt = page.locator('#quick-ai [data-copy-text]');
        assert.ok(await prompt.isVisible(), 'manual copy must reveal the prompt');
        assert.equal(await page.evaluate(() => getSelection().toString()), await prompt.textContent());
        await page.evaluate(() => Reflect.deleteProperty(navigator, 'clipboard'));
        if (active) assert.equal(await prompt.textContent(), active.skills);
        else assert.match(await prompt.textContent(), lang === 'en' ? /licence/ : /clerk.*lecture seule.*journeys\.yaml/);
      } else {
        for (const item of setup(lang, launcher)) await visible('#quick-' + item.id);
        await visible('#customization .results');
        await visible('#customization .renewal');
      }
      for (const program of ['python', 'node']) {
        const target = local('/clients/#' + program + '-example');
        await main.locator('#applications a[href="' + target + '"]').click();
        await page.waitForURL(new URL(target, origin).href);
        await visible('.program.' + program);
        assert.equal(await main.locator('.program:visible').count(), 1);
        await page.goto(new URL(local('/'), origin).href);
      }
      const first = lang === 'en' ? '#what-is' : '#example';
      await main.locator('a[href="' + first + '"]').first().click();
      assert.equal(new URL(page.url()).hash, first);
      if (lang === 'fr') await main.locator('#applications a[href="' + aiExample + '"]').click();
      else await page.goto(new URL(aiExample, origin).href);
      await page.waitForURL(new URL(aiExample, origin).href);
      await checkCard('build');
      {
        const brief = lang === 'fr' ? '#licence-brief' : '#brief';
        assert.equal(await main.locator(brief + ' [data-copy-text]').textContent(), lang === 'fr' ? clerkPrompt : clerk.prompt);
        if (js && lang === 'fr') await copyCode(brief + ' figure.brief');
        assert.equal(await main.locator('ins').count(), [...clerk.change, ...clerk.mistake]
          .flatMap(({ text }) => text.split('\n')).filter(line => line.startsWith('+')).length);
        assert.deepEqual(await main.locator('.printed').allTextContents(), [clerk.passed, clerk.failed]);
      }
      if (lang === 'en' && js) {
        // A hash destination on this page does not reload the document.
        for (const action of ['keyboard', 'pointer']) {
          await trigger.click();
          await dialog.locator('input').fill('Codex');
          const result = dialog.locator('[data-search-results] a').first();
          if (action === 'keyboard') await page.keyboard.press('Enter');
          else await result.click();
          await page.waitForURL(new URL(skillTarget, origin).href);
          assert.equal(await dialog.isVisible(), false, 'same-page search must reveal the destination');
          await visible(active ? '#skills' : '#model');
        }
      }
      assert.equal(await main.locator('#skills').count(), active ? 1 : 0);
      if (active) {
        assert.deepEqual(await main.locator('#skills [data-copy-text]').allTextContents(), [active.claude, active.codex, active.skills]);
        assert.deepEqual(await main.locator('#skills dt code').allTextContents(), active.tools.map(tool => tool.id));
        assert.deepEqual(await main.locator('#skills dd').allTextContents(), active.tools.map(tool => tool.prompt));
        await visible('#skills a[href="/get-started/#trials"]');
        assert.equal((await main.locator('#skills').innerText()).includes('ssh://git@github.com/registrystack/skills.git'), active.preview);
        assert.ok(await main.locator('#skills pre').evaluateAll(blocks => blocks.every(block => block.scrollWidth <= block.clientWidth + 1)),
          'plugin commands should wrap on small screens');
      }
      await visible('#brief');
      await visible('#model a[href="' + skillHref + '"]');
      if (js) await copyCode('#brief figure.brief');
      if (lang === 'fr') {
        await visible('#skill a[href="' + districtSkillHref + '"]');
        await visible('#patch a[href="/examples/district/extension.patch"][download]');
      }
      for (const path of ['/get-started/', '/clients/', '/examples/', '/self-hosting/', '/community/']) {
        const response = await page.goto(new URL(local(path), origin).href);
        assert.equal(response?.status(), 200, path);
        assert.equal(await main.locator('h1').count(), 1, path);
        assert.equal(await page.locator('html').getAttribute('lang'), lang);
        {
          const fonts = await main.locator('h1, .dev-button').evaluateAll(nodes =>
            nodes.map(node => getComputedStyle(node).fontFamily.split(',')[0]));
          for (const family of fonts) assert.match(family, /Public Sans/, path);
        }
        if (path === '/examples/') {
          assert.deepEqual(await main.locator('.folders code').allTextContents(), [...exampleFolders]);
          await visible('#catalogue a[href="#midnight"]');
          await visible('#midnight a[href="#clock-test"]');
          await visible('#run a[href="' + local('/get-started/') + '"]');
          const launcherLink = main.locator('#clock-test a[href="' + local('/get-started/#launcher') + '"]');
          assert.ok(await launcherLink.isVisible());
          assert.equal(await launcherLink.innerText(), (lang === 'en' ? 'Install the rstack launcher ' : 'Installez le lanceur rstack ') + quickstart.release);
          for (const value of ['source', 'review', 'output', 'publish', 'light', 'all']) {
            await main.locator('#catalogue label:has(input[value="' + value + '"])').click();
            const shown = main.locator('#catalogue li[data-group]:visible');
            const groups = await shown.evaluateAll(items => items.map(item => item.dataset.group));
            assert.ok(groups.length, value);
            if (value === 'light') {
              assert.equal(await main.locator('#catalogue li[data-docker="true"]:visible').count(), 0);
              for (const part of catalogue.filter(part => !part.example)) {
                await visible('#catalogue a[href="' + local(part.href + '#try-it') + '"]');
              }
            } else if (value !== 'all') assert.ok(groups.every(group => group === value), value);
          }
          if (lang === 'fr') await visible('#catalogue a[href="/fr/ai/#brief"]');
          await checkExampleModels(page, lang);
          for (const key of ['check-a-fact', 'review-changes', 'verifiable-credentials']) {
            const route = local('/examples/' + key + '/');
            await main.locator('#walkthroughs a[href="' + route + '"]').click();
            await page.waitForURL(new URL(route, origin).href);
            assert.equal(await page.locator('html').getAttribute('lang'), lang);
            await visible('h1');
            for (const id of ['example', 'fit']) {
              await main.locator('.hero-actions a[href="#' + id + '"]').click();
              await visible('#' + id + ':target');
            }
            const product = key === 'review-changes' ? 'casework' : 'evidence-gateway';
            await visible('#fit a[href="' + local('/products/' + product + '/') + '"]');
            await main.locator('.hero a[href="' + local('/examples/') + '"]').click();
            await page.waitForURL(new URL(local('/examples/'), origin).href);
          }
        }
        if (path === '/community/') {
          assert.ok((await main.locator('#release-title').innerText()).includes(quickstart.release));
          await visible('.release-links a[href="' + local('/products/#compatibility') + '"]');
        }
        if (path === '/get-started/') {
          assert.equal(await main.locator('#trials').count(), active ? 1 : 0);
          if (active) {
            await visible('#try-breg a[href="#trials"]');
            await visible('#try-evidence a[href="#trials"]');
            assert.equal(await main.locator('#trials a[href="https://docs.registrystack.org/tutorials/first-evidence-assertion/"]').count(), active.preview ? 1 : 0);
            assert.equal((await main.locator('#try-breg').innerText()).includes('private GitHub'), active.preview);
            assert.deepEqual(await main.locator('#trials [data-copy-text]').allTextContents(), [active.breg, active.evidence]);
            if (js) {
              await copyCode('#try-evidence');
              await copyCode('#try-breg');
            }
          }
          for (const id of ['install', 'model', 'start', 'marketplace', 'customize']) await visible('#' + id);
          await visible('#marketplace a[href^="https://marketplace.registrystack.org/"]');
          await checkSamples(page, 'get started ' + lang);
          for (const section of [lang === 'fr' ? '#licence' : '#model', lang === 'fr' ? '#licence-start' : '#start', '#review']) {
            await visible(section + ' a[href="#install"]');
          }
          assert.ok((await main.locator('#install [data-copy-text]').allTextContents()).includes(quickstart.checkInstall));
          assert.deepEqual(await main.locator('.printed').allTextContents(),
            [firstStep.passed, firstStep.list, firstStep.failed, firstStep.passed, runs.casework.result, client.list]);
          assert.equal(await main.locator('del').count(), 2);
          if (js) await copyCode(lang === 'fr' ? '#licence' : '#model');
          if (lang === 'fr') {
            for (const id of ['licence', 'licence-start', 'break-title', 'review']) await visible('#' + id);
            for (const id of ['check', 'run', 'compare', 'stop']) await visible('#' + id);
          }
        }
        if (path === '/get-started/' && js) {
          const installer = main.locator('#install figure pre').filter({ hasText: 'bash rstack-install.sh breg' });
          assert.ok(await installer.evaluate(el => getComputedStyle(el).whiteSpace === 'pre' &&
            el.scrollWidth > el.clientWidth && el.tabIndex === 0), 'mobile commands must scroll without breaking words');
        }
        if (path === '/clients/') {
          for (const program of ['node', 'python', 'output']) {
            await page.locator('.sample a[href="#' + program + '-example"]').click();
            await visible('.program.' + program);
            assert.equal(await main.locator('.program:visible').count(), 1);
            if (js && program !== 'output') await copyCode('.program.' + program);
          }
        }
        if (path === '/clients/') {
          await visible('.actions a[href="#run"]');
          const installOptions = main.locator('#run .commands details summary');
          const commands = main.locator('#run [data-copy-text]:visible');
          const stop = main.locator('#run .default-stop:visible, #run .separate-stop:visible');
          const checkDefault = async () => {
            assert.deepEqual(await commands.allTextContents(),
              [client.start, client.connect, client.runNode, client.runPython]);
            assert.deepEqual(await stop.allTextContents(), ['rstack dev stop']);
          };
          await checkDefault();
          await installOptions.press('Enter');
          assert.deepEqual(await commands.allTextContents(),
            [client.startSeparate, client.connectSeparate, client.runNode, client.runPython]);
          assert.deepEqual(await stop.allTextContents(), [client.stopSeparate]);
          await installOptions.press('Enter');
          await checkDefault();
          assert.deepEqual(await main.locator('.program code').allTextContents(), [client.node, client.python, client.output]);
          await visible('#run a[href="' + local('/get-started/#install') + '"]');
          if (lang === 'fr') {
            await visible('#directory a[href="/fr/get-started/#start"]');
            await main.locator('#directory-node-example summary').press('Enter');
            await visible('#directory-node-example [data-copy-text]');
          }
        }
        if (path === '/self-hosting/') {
          const start = local(lang === 'fr' ? '/get-started/#licence-start' : '/get-started/#start');
          await main.locator('a[href="' + start + '"]').first().click();
          await page.waitForURL(new URL(start, origin).href);
          await visible(new URL(page.url()).hash);
          if (lang === 'fr') await visible('#compare');
        }
        if (path === '/examples/') {
          for (const phase of ['before', 'at', 'missing']) {
            await page.locator('label:has(input[name="observation"][value="' + phase + '"])').click();
            await visible('.reading.' + phase);
            assert.equal(await main.locator('.reading:visible').count(), 1);
          }
          await main.locator('#catalogue a[href="' + local('/products/booking/#try-it') + '"]').click();
          await main.locator('#try-it a[href="' + local('/get-started/#launcher') + '"]').click();
          await page.waitForURL(new URL(local('/get-started/#launcher'), origin).href);
          await visible('#launcher');
          assert.deepEqual(await main.locator('#launcher [data-copy-text]').allTextContents(),
            [quickstart.installLauncherVerified, quickstart.installLauncher, quickstart.path, quickstart.checkLauncher]);
          await main.locator('#launcher a[href="#version"]').press('Enter');
          await page.waitForURL(new URL(local('/get-started/#version'), origin).href);
          await visible('#version');
        }
      }
      await page.goto(new URL(local('/faq/'), origin).href);
      const questions = await main.locator('.faq-item summary').allTextContents();
      const structured = JSON.parse(await main.locator('script[type="application/ld+json"]').textContent());
      assert.deepEqual(structured.mainEntity.map(item => item.name), questions);
      await main.locator('.faq-topics a').last().click();
      const answer = main.locator('section:has(h2:target) .faq-item').first();
      await answer.locator('summary').press('Enter');
      assert.ok((await answer.innerText()).includes(quickstart.release));
      await answer.locator('a').click();
      await page.waitForURL(new URL(local('/products/#compatibility'), origin).href);
      await visible('#compatibility');
      if (lang === 'en') {
        await page.goto(new URL('/404.html', origin).href);
        await visible('a[href="/get-started/"]');
        await visible('a[href="/examples/"]');
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  }
}
