import assert from 'node:assert/strict';
import { homepage, setup, skillHref, districtSkillHref, licensing } from '../src/data/home.ts';
import { standards, standardsCatalogue, integrations } from '../src/data/interoperability.ts';
import { readFileSync } from 'node:fs';
import { assistantGuide, launcher } from '../src/data/launcher.ts';
import { govTechLinks } from '../src/data/govtech.ts';
import { localizedPath } from '../src/i18n.ts';

async function checkStandardsBanner(page, js) {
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
  assert.match(await controls.getAttribute('aria-label'), /Resume/);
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
  assert.match(await controls.getAttribute('aria-label'), /Pause/, 'a vertical swipe is page navigation');
  await moving(await offset());
  await swipe(-40, 2);
  assert.match(await controls.getAttribute('aria-label'), /Resume/);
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
      if (lang === 'en') {
        const watch = main.locator('a[href="#film"]');
        const player = main.locator('#film video');
        assert.equal(await player.count(), 1);
        assert.equal(await player.getAttribute('preload'), 'none');
        assert.equal(await player.locator('track[kind="captions"][srclang="en"]').count(), 1);
        assert.match(await player.locator('track').getAttribute('src'), /-sounds\.vtt$/);
        assert.ok(await main.locator('#film a[download]').count());
        assert.ok(await player.evaluate(v => !v.autoplay && v.paused && v.controls && v.playsInline));
        const release = await main.locator('.release').boundingBox();
        const watchBox = await watch.boundingBox();
        assert.ok(Math.abs(release.y - watchBox.y) < 8, 'watch and release actions share a row');
        await watch.focus();
        await page.keyboard.press('Enter');
        await player.waitFor();
        await main.locator('#film summary').click();
        assert.match(await main.locator('#film details').innerText(), /All seven steps passed/);
        if (js) {
          assert.ok(await main.locator('dialog[open] #film').isVisible());
          await page.keyboard.press('Escape');
          await player.waitFor({ state: 'hidden' });
          await page.waitForFunction(() => document.querySelector('.watch-film') === document.activeElement);
          await watch.click();
          await main.locator('#film-close').click();
          assert.ok(await player.evaluate(v => v.paused), 'Close must stop audio immediately');
        } else {
          await main.locator('#film-close').click();
          await player.waitFor({ state: 'hidden' });
        }
        assert.ok(await player.evaluate(v => v.paused));
        await page.goto(home + '#film');
        await player.waitFor();
        if (await player.evaluate(v => !!v.canPlayType('video/mp4; codecs="avc1.64001f"'))) {
          await player.evaluate(v => v.play());
        }
        await main.locator('#film-close').focus();
        await page.keyboard.press('Enter');
        await player.waitFor({ state: 'hidden' });
        assert.ok(await player.evaluate(v => v.paused), 'direct links must stop audio when closed');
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
            ['skills', skillTarget], ['licence', '/solutions/licensing/'], ['approval', '/products/casework/'],
            ['support', '/pricing/#support'], ['Registry Studio', '/products/studio/'],
            ['GovStack', '/#standards'], ['Dataspace Protocol', '/#standards'], ['Mifos', '/#integrations'],
            ['GovTech Studio', commercial?.services ?? '/pricing/#scope'],
            ['managed hosting', commercial?.operations ?? '/pricing/#hosting']]) {
            await search.fill(query);
            assert.equal(await first.getAttribute('href'), target, query);
          }
        }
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
      await visible('#get-started a[href$="/release/notes/v0.60.0.md"]');
      const aiExample = lang === 'en' ? '/ai/#approval' : local('/ai/');
      if (lang === 'fr') {
        await visible('#get-started a[href="https://marketplace.registrystack.org/"]');
        for (const link of await main.locator('a[href^="https://marketplace.registrystack.org/"]').all()) {
          assert.match(await link.textContent(), /en anglais/, 'label English marketplace handoffs in French');
        }
      }
      if (lang === 'en') {
        const order = await main.locator('.landing > section').evaluateAll(nodes => nodes.map(node => node.id));
        assert.deepEqual(order, ['get-started', 'standards', 'developer-experience', 'why', 'products', 'integrations', 'open-source', 'community']);
        assert.equal(await main.locator('#foundations, #adopt, #midnight, #edit-schema').count(), 0);
        assert.doesNotMatch(await main.innerText(), /One record\. Two districts\.|Read the diff\.|Test contact/);
        await visible('#why a[href="/ai/"]');
        await visible('#get-started a[href="#example"]');
        assert.equal(await main.locator('#get-started .dev-lead').innerText(), homepage('en').description);
        assert.equal(await main.locator('#get-started a[href*="marketplace."]').count(), 0);
        await visible('#why a[href="/get-started/#marketplace"]');
        await visible('#shared-work a[href="/products/#service-example"]');
        assert.match(await main.locator('#example .pitch').innerText(), /surveyor/i);
        assert.match(await main.locator('#example .pitch').innerText(), /YAML/);
        await visible('#example a[href*="run-several-products-together"]');
        assert.equal(await main.locator('#developers h2').textContent(), active ? 'Try Registry Stack' : 'Install Registry Stack');
        assert.equal(await main.locator('#quick-npx').count(), active ? 1 : 0);
        if (active) {
          assert.match(await main.locator('#quick-npx .hint').innerText(), /register.*district/i);
          assert.match(await main.locator('#quick-npx a[href="/get-started/#trials"]').innerText(), /Docker/);
          assert.match(await main.locator('#quick-npx a[href="/get-started/#try-evidence"]').innerText(), /age check/i);
          assert.equal(await main.locator('#quick-npx [data-copy-text]').textContent(), active.breg);
          if (js) await copyCode('#quick-npx');
          assert.equal((await main.locator('#developers').innerText()).includes('Private GitHub access for npx and skills'), active.preview);
          if (js) await main.locator('#developers [data-choice="cli"]').click();
        }
        assert.equal(await main.locator('#tools-heading').textContent(), 'Public services as code.');
        assert.equal(await main.locator('#developers [data-choice="schema"], #example [data-choice="prompt"]').count(), 0);
        assert.equal(await main.locator('#quick-cli [data-copy-text]').textContent(), setup('en')[0].code);
        await visible('#quick-cli a[href="/get-started/#model"]');
        if (js) {
          const initial = page.locator('#why [data-choice="ai"]');
          await initial.focus();
          await page.keyboard.press('ArrowRight');
          await visible('#why [data-pane="code"]');
          await page.keyboard.press('ArrowDown');
          await visible('#why [data-pane="governance"]');
          await page.keyboard.press('ArrowRight');
          await visible('#why [data-pane="sovereignty"]');
          await page.keyboard.press('ArrowRight');
          assert.equal(await initial.getAttribute('aria-pressed'), 'true');
          const tabs = main.locator('#example [data-choice]');
          assert.deepEqual(await tabs.allInnerTexts(), licensing.steps.map(step => step.label));
          await visible('#licensing-approval');
          assert.equal(await main.locator('#example [aria-pressed=true]').innerText(), 'Approval rules');
          await tabs.first().click();
          for (const [i, step] of licensing.steps.entries()) {
            if (i) await page.keyboard.press('ArrowRight');
            assert.equal(await tabs.nth(i).getAttribute('aria-pressed'), 'true');
            const selector = '#licensing-' + step.key;
            const panel = main.locator(selector);
            assert.equal(await main.locator('#example article:visible').count(), 1);
            assert.equal(await panel.locator('pre code').innerText(), step.code);
            assert.equal(await panel.locator('.filename a').getAttribute('href'), step.href);
            const action = panel.locator('summary');
            assert.match(await action.innerText(), /Ask your AI assistant/);
            assert.equal(await panel.locator('[data-copy-text]').isVisible(), false);
            await action.click();
            await copyCode(selector);
            assert.equal(await page.evaluate(() => navigator.clipboard.readText()), step.prompt);
            await action.click();
            await tabs.nth(i).focus();
          }
          await page.keyboard.press('ArrowRight');
          await visible('#licensing-model');
        } else {
          for (const panel of await main.locator('#why article, #example [data-pane]').all()) assert.ok(await panel.isVisible());
          assert.equal(await main.locator('#why article').count(), 4);
          assert.equal(await main.locator('#example [data-pane]').count(), 4);
          for (const { key, prompt } of licensing.steps) {
            const panel = main.locator('#licensing-' + key);
            await panel.locator('summary').click();
            assert.equal(await panel.locator('[data-copy-text]').innerText(), prompt);
          }
        }
        await checkStandardsBanner(page, js);
      } else {
        const order = await main.locator('.landing > section').evaluateAll(nodes => nodes.map(node => node.id));
        assert.deepEqual(order, ['get-started', 'standards', 'how-it-works', 'foundations', 'adopt', 'example',
          'customization', '', 'integrations', 'midnight', 'products', 'open-source', 'community']);
        await visible('#adopt a[href="#example"]');
        assert.equal(await main.locator('#why, #developer-experience, [data-banner]').count(), 0);
        assert.equal(await main.locator('#standards .logos a').count(), standards.length);
      }
      await visible('#quick-cli code');
      await visible('#quick-cli a[href="' + local('/get-started/#install') + '"]');
      if (lang === 'fr') {
        assert.match(await main.locator('#quick-cli').innerText(), /rstack breg init my-register/);
        await visible('#quick-cli a[href="/fr/get-started/#customize"]');
      }
      for (const standard of standards) await visible('#standards .logos a[href$="#' + standard.id + '"]');
      const reference = main.locator('#standards details');
      await reference.locator('summary').click();
      for (const item of standardsCatalogue.flatMap(group => group.items)) {
        if (item[lang]) await visible('#standards details a[href="' + item.href + '"]');
      }
      if (lang === 'en') {
        await visible('#standards-row a[href$="#reads"]');
        await visible('#standards-row a[href$="#add-a-dcat-or-dsp-catalogue"]');
        assert.doesNotMatch(await main.locator('#integrations').innerText(), /earlier pilot|0\.45/i);
      }
      await reference.locator('summary').click();
      for (const item of integrations) {
        const link = main.locator('#integrations li a[href="' + item.href + '"]');
        if (!item[lang]) {
          assert.equal(await link.count(), 0);
          continue;
        }
        assert.ok(await link.isVisible(), item.name);
        assert.ok((await link.innerText()).includes(item.scope[lang]), item.name + ' scope');
        if (lang === 'fr') assert.equal(await link.getAttribute('hreflang'), 'en');
      }
      if (lang === 'fr') {
        await visible('#how-it-works a[href*="configure/breg/"]');
        for (const id of ['foundations', 'adopt']) await visible('#' + id);
      }
      await visible('#community');
      const file = await context.request.get(new URL(skillHref, origin).href);
      assert.equal(file.status(), 200);
      assert.match(await file.text(), /^---\nname: registry-model/);
      await visible('#example');
      if (lang === 'fr') {
        await visible('#adopt a[href="#midnight"]');
        for (const id of ['driver-licensing', 'business-register', 'education-institutions']) {
          if (js) await main.locator('#adopt [data-choice="' + id + '"]').click();
          await visible('#adopt a[href="https://marketplace.registrystack.org/packs/' + id + '/"]');
        }
      }
      await visible('#get-started a[href$="/VERIFY.md"]');
      await visible('#customization a[href="' + aiExample + '"]');
      if (lang === 'fr') {
        await visible('#edit-schema code');
        if (js) {
          await main.locator('#customization [data-choice="brief"]').click();
          await visible('#edit-brief code');
          await copyCode('#edit-brief');
          await main.locator('#customization [data-choice="assertions"]').click();
          await visible('#edit-assertions code');
        }
      }
      await visible('#open-source a[href="' + local('/self-hosting/') + '"]');
      if (lang === 'fr') {
        await visible('#midnight a[href="' + local('/examples/#midnight') + '"]');
      }
      for (const id of ['products', 'registers', 'shared-work', 'how-a-register-runs', 'how-it-works', 'start-testing', 'project-status']) {
        assert.equal(await main.locator('#' + id).count(), 1, 'preserve #' + id);
      }
      if (js) {
        await page.setViewportSize({ width: 320, height: 800 });
        await page.evaluate(() => document.fonts.ready);
        const unbroken = lang === 'fr' ? ['#developers [data-choice="schema"]', '#quick-cli code'] :
          ['#developers [data-choice="claude"]', '#developers [data-choice="codex"]'];
        for (const selector of unbroken) {
          const lines = await main.locator(selector).evaluate(el => {
            const range = document.createRange();
            range.selectNodeContents(el.lastChild);
            return new Set([...range.getClientRects()].map(r => r.top)).size;
          });
          assert.equal(lines, 1, selector + ' should fit without breaking the name or command');
        }
        if (lang === 'en') {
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
        await visible('#quick-ai a[href="' + local(skillTarget) + '"]');
        if (!active) await visible('#quick-ai a[download][href="' + skillHref + '"]');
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
        else assert.match(await prompt.textContent(), lang === 'en' ? /fields/ : /champs/);
        if (lang === 'fr') {
          await page.locator('[data-choice="editor"]').focus();
          await page.keyboard.press('ArrowDown');
          assert.match(await page.locator('#example [data-output]').innerText(), /404 Not Found/);
          assert.doesNotMatch(await page.locator('#example [data-output]').innerText(), /042/);
          await page.locator('[data-choice="editor"]').click();
          assert.match(await page.locator('#example [data-output]').innerText(), /200 OK[\s\S]*042/);
          await page.locator('[data-choice="after"]').click();
          assert.match(await page.locator('#midnight [data-output]').innerText(), /Oui/);
          await page.locator('[data-choice="missing"]').click();
          assert.match(await page.locator('#midnight [data-output]').innerText(), /Indisponible/);
        }
        const all = await page.locator('[data-capability]:visible').count();
        await page.locator('[data-filter="connect"]').click();
        const filtered = await page.locator('[data-capability]:visible').count();
        assert.ok(filtered > 0 && filtered < all);
        await page.locator('[data-filter="all"]').click();
        assert.equal(await page.locator('[data-capability]:visible').count(), all);
      } else {
        for (const item of setup(lang, launcher)) await visible('#quick-' + item.id);
        if (lang === 'fr') {
          assert.match(await page.locator('#example').innerText(), /404 Not Found/);
          assert.match(await page.locator('#midnight').innerText(), /Indisponible/);
        }
      }
      if (lang === 'fr') {
        const compare = main.locator('#compare-reads');
        assert.ok(await compare.count(), 'the home page should show both SDK calls');
        await compare.locator('summary').click();
        assert.match(await compare.innerText(), /client\.list_records/);
        assert.match(await compare.innerText(), /client\.listRecords/);
      }
      for (const program of ['python', 'node']) {
        const target = local('/clients/#' + program + '-example');
        await main.locator('.ribbon li a[href="' + target + '"]').click();
        await page.waitForURL(new URL(target, origin).href);
        await visible('.program.' + program);
        assert.equal(await main.locator('.program:visible').count(), 1);
        await page.goto(new URL(local('/'), origin).href);
      }
      await main.locator('a[href="#example"]').first().click();
      assert.equal(new URL(page.url()).hash, '#example');
      await main.locator('#customization a[href="' + aiExample + '"]').first().click();
      await page.waitForURL(new URL(aiExample, origin).href);
      await checkCard('build');
      if (lang === 'en') {
        const prompt = licensing.steps.find(step => step.key === 'approval').prompt;
        await visible('#approval a[href="#model"]');
        assert.equal(await main.locator('#approval [data-copy-text]').textContent(), prompt);
        if (js) await copyCode('#approval');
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
      await visible('#skill a[href="' + districtSkillHref + '"]');
      await visible('#patch a[href="/examples/district/extension.patch"][download]');
      if (js) await copyCode('#brief figure.brief');
      await visible('#patch');
      for (const path of ['/get-started/', '/clients/', '/examples/', '/self-hosting/', '/community/']) {
        const response = await page.goto(new URL(local(path), origin).href);
        assert.equal(response?.status(), 200, path);
        assert.equal(await main.locator('h1').count(), 1, path);
        assert.equal(await page.locator('html').getAttribute('lang'), lang);
        if (lang === 'en') {
          const fonts = await main.locator('h1, .dev-button').evaluateAll(nodes =>
            nodes.map(node => getComputedStyle(node).fontFamily.split(',')[0]));
          for (const family of fonts) assert.match(family, /Public Sans/, path);
        }
        if (path === '/examples/' && active) {
          const localTrials = main.locator('.trial-links a');
          assert.deepEqual(await localTrials.evaluateAll(links => links.map(link => link.getAttribute('href'))),
            ['/get-started/#try-breg', '/get-started/#try-evidence']);
        }
        if (lang === 'en' && path === '/examples/') await visible('#catalogue a[href="/ai/#worked-example"]');
        if (path === '/get-started/') {
          if (lang === 'en') {
            const choices = main.locator('.guide-hero .dev-button');
            assert.deepEqual(await choices.evaluateAll(links => links.map(link => link.getAttribute('href'))),
              ['#model', active ? '#try-evidence' : 'https://docs.registrystack.org/tutorials/first-evidence-assertion/']);
            await visible('.guide-hero a[href$="/tutorials/connect-an-institution-source/"]');
          }
          assert.equal(await main.locator('#trials').count(), active ? 1 : 0);
          if (active) {
            await visible('a[href="#trials"]');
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
          for (const id of ['model', 'marketplace', 'customize', 'check', 'run']) await visible('#' + id);
          await visible('#marketplace a[href^="https://marketplace.registrystack.org/"]');
          if (lang === 'en') {
            const run = await main.locator('#run').innerText();
            assert.match(run, /rstack dev check my-register[\s\S]*rstack dev start my-register/);
            assert.match(run, /Journey directory-contact passed/);
            for (const id of ['install', 'start', 'compare', 'stop']) {
              assert.equal(await main.locator('#' + id).isVisible(), false, 'keep setup and SDK steps separate');
            }
            // Native fragments must open the relevant instructions without JavaScript.
            await main.locator('#model a[href="#install"]').click();
            await visible('#install');
            await visible('#version');
            await visible('#version a[href="#start"]');
            await main.locator('#version a[href="#model"]').click();
            await visible('#model');
            await main.locator('a[href="#start"]').first().click();
            for (const id of ['start', 'compare', 'stop']) await visible('#' + id);
            await visible('#compare a[href*="change-a-registry-with-an-action"]');
            assert.ok((await main.locator('#start').innerText()).includes('rstack breg init contacts'));
          } else {
            for (const id of ['install', 'start', 'compare', 'stop']) await visible('#' + id);
          }
        }
        if (path === '/get-started/' && js) {
          const installer = main.locator('#install figure pre').filter({ hasText: 'curl -fsSLO' });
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
        if (path === '/clients/' || path === '/self-hosting/') {
          await main.locator('a[href="' + local('/get-started/#start') + '"]').first().click();
          await page.waitForURL(new URL(local('/get-started/#start'), origin).href);
          await visible('#start');
          await visible('#compare');
          if (path === '/clients/' && lang === 'en') {
            await main.locator('#start a[href="#install"]').click();
            await visible('#install');
            await main.locator('#version a[href="#start"]').click();
            await page.waitForURL(new URL('/get-started/#start', origin).href);
            await visible('#start');
          }
        }
        if (path === '/examples/') {
          for (const phase of ['before', 'at', 'missing']) {
            await page.locator('label:has(input[name="observation"][value="' + phase + '"])').click();
            await visible('.reading.' + phase);
            assert.equal(await main.locator('.reading:visible').count(), 1);
          }
        }
      }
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
