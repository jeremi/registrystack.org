// Walk through the public demo, specification, permit comparison and catalogue without contacting any external service.
import assert from 'node:assert/strict';
import AxeBuilder from '@axe-core/playwright';
import { base as site, capture as file, engine, localOnly } from './govtech-browser.mjs';

const browser = await engine.launch();
const errors = [];
const checkWidth = async (page, width) => {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'overflow on ' + page.url());
};
// Use offsets in the positioned grid. Subtracting fractional viewport coordinates
// can round a half-pixel differently after Firefox scrolls the focused radio.
const controlLayout = explorer => explorer.evaluate(grid => ({
  height: grid.offsetHeight,
  labels: Array.from(grid.querySelectorAll('label'), el => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]),
}));
const specificationLayout = page => controlLayout(page.locator('#outputs .explorer'));
const menu = async page => {
  const button = page.getByRole('button', { name: 'Menu', exact: true });
  if (await button.isVisible()) await button.click();
};
const validatePermit = async (page, state, fr) => {
  const result = page.locator('#outcome-' + state);
  assert.ok(await page.locator('#permit-' + state).isChecked());
  assert.ok(await result.isVisible());
  assert.equal(await page.locator('#how article:visible').count(), 1);
  const pending = fr ? /permis en attente/i : /permit pending/i;
  const ready = fr ? /dossier prêt à examiner/i : /ready for review/i;
  assert.match(await result.innerText(), state === 'booked' ? pending : ready);
  assert.doesNotMatch(await result.innerText(), fr ? /permis délivré/i : /permit issued/i);
};
async function checkEdition(fr) {
  const base = fr ? new URL('fr/', site) : site;
  const route = path => base.pathname + path;
  const capture = name => file((fr ? 'fr-' : '') + name);
  const open = async (width, javaScriptEnabled = true) => {
    const context = await browser.newContext({ viewport: { width, height: 920 }, reducedMotion: 'reduce', javaScriptEnabled });
    await localOnly(context, errors);
    const page = await context.newPage();
    await page.goto(base.href);
    return page;
  };
  for (const width of [1440, 960, 901, 768, 390, 320]) {
    const page = await open(width);
    const photograph = width === 1440 || width === 390;
    assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ' '), fr ? 'Concevez et développez vos services publics avec l’IA.' : 'Design and build public services with AI.');
    assert.match(await page.locator('header .brand').innerText(), fr ? /par Aubex/i : /by Aubex/i);
    assert.equal(await page.locator('main #opening + #products').count(), 1);
    assert.equal(await page.locator('#pack-search, section#marketplace, section#demo, section#outputs, section#how, video').count(), 0);
    const primary = page.locator('#opening a[href="' + route('demo/') + '"]');
    const contact = new URL(await page.locator('#opening a[href*="/contact/"]').getAttribute('href'), base);
    assert.equal(contact.pathname, route('contact/'));
    assert.equal(contact.searchParams.get('type'), 'preview');
    assert.equal(contact.searchParams.get('context'), 'GovTech Studio');
    assert.ok(await primary.evaluate(el => el.getBoundingClientRect().bottom < 750));
    assert.match(await page.locator('#products').innerText(), /Service Designer[\s\S]*Service Builder/);
    assert.match(await page.locator('#technology').innerText(), /Apache/);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, image => {
        image.loading = 'eager';
        return image.decode();
      }));
    });
    await checkWidth(page, width);
    assert.ok(await page.locator('header').evaluate(header => header.offsetHeight < 90));
    await page.screenshot({ path: capture('govtech-' + width), fullPage: true });
    if (photograph) await page.screenshot({ path: capture('govtech-cover-' + width) });

    if (photograph) {
      const { violations } = await new AxeBuilder({ page }).analyze();
      assert.deepEqual(violations.map(v => [v.id, v.nodes.map(n => n.target)]), []);
      for (const id of ['designer', 'builder', 'technology']) {
        await page.locator('#' + id).screenshot({ path: capture('govtech-' + id + '-' + width) });
      }
    }
    for (const name of ['designer', 'builder']) {
      await page.goto(base.href);
      const path = 'service-' + name + '/';
      await page.locator('#' + name + ' a[href="' + route(path) + '"]').click();
      await page.waitForURL(new URL(path, base).href);
      const sample = page.locator('#sample');
      const controls = sample.locator('input[type="radio"]');
      assert.equal(await controls.count(), 3);
      await page.evaluate(() => document.fonts.ready);
      const measure = () => controlLayout(sample.locator('.explorer'));
      const initial = await measure();
      if (width <= 390) assert.ok(initial.labels.every(([, , , h]) => h <= 78), 'Keep example choices short on phones');
      await controls.first().focus();
      for (let i = 0; i < 3; i++) {
        if (i) await page.keyboard.press('ArrowRight');
        const control = controls.nth(i);
        assert.ok(await control.isChecked());
        assert.ok(await page.locator('#' + await control.getAttribute('aria-controls')).isVisible());
        assert.equal(await sample.locator('article:visible').count(), 1);
        assert.deepEqual(await measure(), initial, name + ' labels moved');
        await checkWidth(page, width);
      }
      await page.emulateMedia({ media: 'print' });
      assert.equal(await sample.locator('article:visible').count(), 3);
      await page.emulateMedia({ media: 'screen' });
    }
    const buildLink = page.locator('main a[href="' + route('demo/#builder') + '"]').first();
    assert.equal(await buildLink.count(), 1, 'The Builder demonstration has its own entry point');
    await buildLink.click();
    await page.waitForURL(new URL('demo/#builder', base).href);
    assert.ok(await page.locator('#pharmacy-service [data-step="configuration"]').isVisible());
    assert.match(await page.locator('#demo-title').innerText(), /service/i);
    assert.match(await page.locator('[data-builder-title]').innerText(), fr ? /démo/i : /demo/i);
    assert.ok(await page.locator('#builder .transcript').isHidden());
    await page.locator('#pharmacy-service [data-action="draft"]').click();
    assert.ok(await page.locator('#draft-added').isVisible());
    assert.match(await page.locator('#demo-title').innerText(), fr ? /Pourquoi demander cette pièce/i : /document/i);
    await page.locator('#demo [data-reset]').click();
    assert.ok(await page.locator('#answer-basic').isVisible());
    await page.goto(base.href);
    await primary.click();
    await page.waitForURL(new URL('demo/', base).href);
    assert.ok(await page.locator('h1').isVisible());
    const demo = page.locator('#demo');
    assert.ok(await page.locator('#answer-basic').isVisible());
    assert.equal(await demo.locator('[data-answer]:visible').count(), 1);
    await demo.locator('[data-reset]').focus();
    await page.keyboard.press(process.platform === 'darwin' && engine.name() === 'webkit' ? 'Alt+Tab' : 'Tab');
    assert.ok(await demo.locator('.discussion').evaluate(el => el.contains(document.activeElement)),
      'The first group after Start over should be the discussion, on phones and desktops');
    for (const [source, passage] of [['law', fr ? /obtient du Registre des sociétés la confirmation/ : /obtain confirmation/], ['form', fr ? /Joignez une copie/ : /Upload a copy/]]) {
      await page.locator('#answer-basic [data-source="' + source + '"]').click();
      const doc = demo.locator('#source-' + source);
      assert.ok(await doc.isVisible());
      assert.match(await doc.innerText(), passage);
      assert.equal(await demo.locator('[data-document]:visible').count(), 1);
    }
    for (const [question, expected] of [['delay', fr ? /en attente/i : /pending/i], ['dispute', fr ? /lettre plus récente/i : /newer letter/i], ['notify', fr ? /qui.*à quel moment/i : /who.*when/i]]) {
      await demo.locator('[data-question="' + question + '"]').press('Enter');
      const answer = demo.locator('#answer-' + question);
      assert.ok(await answer.isVisible());
      assert.match(await answer.innerText(), expected);
      assert.ok(await answer.evaluate(el => el.contains(document.activeElement)));
      await checkWidth(page, width);
    }
    await demo.locator('[data-review]').click();
    assert.match(await page.locator('#review').innerText(), fr ? /Ne plus exiger systématiquement la lettre/i : /routine upload/i);
    assert.equal(await page.locator('#draft-added').isVisible(), false);
    await demo.locator('[data-apply]').click();
    assert.ok(await page.locator('#draft-added').isVisible());
    const cases = demo.locator('[data-case]');
    assert.equal(await cases.count(), 3);
    for (const [index, expected] of [fr ? /déposer/i : /submit/i, fr ? /nouvelle confirmation/i : /confirm again/i, fr ? /en attente/i : /pending/i].entries()) {
      await cases.nth(index).click();
      assert.equal(await cases.nth(index).getAttribute('aria-pressed'), 'true');
      assert.match(await demo.locator('#case-result').innerText(), expected);
      await checkWidth(page, width);
      const builder = demo.locator('#pharmacy-service');
      const action = async name => builder.locator('[data-action="' + name + '"]').click();
      const screen = name => builder.locator('[data-step="' + name + '"]');
      await demo.locator('[data-builder]').click();
      assert.equal(await builder.getAttribute('data-outcome'), ['confirmed', 'disputed', 'missing'][index]);
      assert.ok(await screen('configuration').isVisible());
      await action('try');
      assert.match(await screen('applicant').innerText(), fr ? /sans lettre de nomination/ : /without an appointment letter/);
      await action('submit');
      assert.ok(await screen('officer').isVisible());
      const stage = builder.locator('[aria-current="step"]');
      assert.match(await stage.innerText(), fr ? /Examen du dossier/ : /Officer review/);
      assert.equal(await stage.getAttribute('value'), '3', 'Keep the step number when the phone layout hides the preceding steps');
      assert.equal(await builder.locator('[data-action="approve"]').isVisible(), index === 0);
      const checks = await screen('officer').innerText();
      if (index === 2) {
        assert.match(checks, fr ? /Immatriculation en attente de confirmation/ : /Awaiting confirmation of registration/);
        assert.match(checks, fr ? /Les deux vérifications sont en attente/ : /Both checks are pending/);
        assert.doesNotMatch(checks, fr ? /immatriculation confirmée/i : /registration confirmed/i);
      } else {
        assert.match(checks, fr ? /Immatriculation confirmée/ : /Registration confirmed/);
      }
      await checkWidth(page, width);
      if (index === 0) {
        if (photograph) {
          await demo.screenshot({ path: capture('govtech-officer-' + width) });
          const { violations } = await new AxeBuilder({ page }).analyze();
          assert.deepEqual(violations.map(v => [v.id, v.nodes.map(n => n.target)]), []);
        }
        await action('approve');
        await action('licence');
        assert.match(await screen('licence').innerText(), /2027/);
        await action('back');
        await action('public');
        const record = await screen('public').innerText();
        assert.match(record, /Lydessa Hill Pharmacy[\s\S]*5 Hill Street[\s\S]*2027/);
        assert.doesNotMatch(record, fr ? /Mirela|Ivo|identité|mandat/i : /Mirela|Ivo|identity|appointment/i);
        await action('back');
        assert.ok(await screen('issued').isVisible());
      } else {
        assert.match(await screen('officer').innerText(), index === 1 ? (fr ? /lettre plus récente/ : /newer letter/) : (fr ? /Aucune réponse du Registre des sociétés/ : /No reply/));
        await action('ask');
        assert.ok(await screen('pending').isVisible());
        assert.equal(await screen('issued').isVisible(), false);
      }
      assert.match(await builder.locator('[data-comparison]').innerText(), fr ? /Résultat attendu[\s\S]*Résultat/i : /Expected[\s\S]*Result/i);
      await checkWidth(page, width);
      await action('draft');
      assert.equal(await cases.nth(index).getAttribute('aria-pressed'), 'true');
    }
    if (photograph) {
      await demo.screenshot({ path: capture('govtech-draft-' + width) });
      const { violations } = await new AxeBuilder({ page }).analyze();
      assert.deepEqual(violations.map(v => [v.id, v.nodes.map(n => n.target)]), []);
    }
    await demo.locator('[data-undo]').click();
    assert.ok(await demo.locator('[data-apply]').isVisible());
    await demo.locator('[data-back]').click();
    assert.ok(await page.locator('#answer-notify').isVisible());
    await demo.locator('[data-reset]').click();
    assert.ok(await page.locator('#answer-basic').isVisible());
    assert.ok(await page.locator('#source-form').isVisible());
    if (photograph) await demo.screenshot({ path: capture('govtech-demo-' + width) });

    const outputs = page.locator('#outputs input[type=radio]');
    assert.equal(await outputs.count(), 6);
    await outputs.first().focus();
    const initialLayout = await specificationLayout(page);
    assert.equal(initialLayout.labels.length, 6);
    for (const [index, option] of (await outputs.all()).entries()) {
      if (index) await page.keyboard.press('ArrowRight');
      assert.ok(await option.isChecked());
      assert.equal(await page.locator('#outputs article:visible').count(), 1);
      const panel = page.locator('#' + await option.getAttribute('aria-controls'));
      assert.ok(await panel.isVisible());
      assert.ok(await panel.evaluate(el => el.scrollHeight <= el.clientHeight + 1), 'Show the full specification without clipping');
      const id = await option.getAttribute('id');
      assert.deepEqual(await specificationLayout(page), initialLayout, 'Specification menu moved at ' + width + 'px for ' + id);
      await checkWidth(page, width);
    }
    // Keep screenshot scrolling out of the keyboard sequence. It can blur the radio in WebKit.
    for (const id of ['scenarios', 'questions']) {
      await page.locator('#outputs label[for="output-' + id + '"]').click();
      assert.ok(await page.locator('#preview-' + id).isVisible());
      assert.deepEqual(await specificationLayout(page), initialLayout, 'Specification menu moved after clicking ' + id);
      if (photograph) await page.locator('#outputs .explorer').screenshot({ path: capture('govtech-output-' + id + '-' + width) });
    }

    if (photograph) {
      await page.emulateMedia({ media: 'print' });
      assert.equal(await page.locator('#outputs article:visible').count(), 6);
      await page.emulateMedia({ media: 'screen' });
    }
    await page.locator('main a[href="' + route('solutions/') + '"]').click();
    await page.waitForURL(new URL('solutions/', base).href);
    assert.equal(await page.locator('#services a[href*="/solutions/"]').count(), 5);
    const film = page.locator('#film video[poster$="govtech-stall-12-poster.webp"]');
    const play = page.getByRole('button', { name: fr ? /Voir .*L’étal 12.*avec le son/i : /Play Stall 12 with sound/i });
    assert.ok(await film.isVisible() && await play.isVisible());
    assert.ok(await film.evaluate(v => v.paused && !v.muted && !v.autoplay));
    assert.equal(await film.locator('track[kind=captions][srclang=en]').count(), 1);
    assert.equal(await film.locator('track[kind=subtitles][srclang=fr][default]').count(), fr ? 1 : 0);
    await page.locator('main a[href="#how"]').click();
    assert.equal(new URL(page.url()).hash, '#how');
    await validatePermit(page, 'booked', fr);
    const options = page.locator('#how input[type=radio]');
    assert.equal(await options.count(), 3);
    await page.locator('#permit-booked').focus();
    // Exercise both directions without relying on radio groups wrapping at either end.
    for (const [key, state] of [
      ['ArrowRight', 'passed'],
      ['ArrowLeft', 'booked'],
      ['ArrowLeft', 'original'],
      ['ArrowRight', 'booked'],
    ]) {
      await page.keyboard.press(key);
      await validatePermit(page, state, fr);
      const label = page.locator('label[for="permit-' + state + '"]');
      assert.notEqual(await label.evaluate(el => getComputedStyle(el).outlineStyle), 'none');
      await checkWidth(page, width);
    }
    if (photograph) {
      await page.locator('#how').screenshot({ path: capture('govtech-change-' + width) });
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
      assert.deepEqual(violations.map(v => [v.id, v.nodes.map(n => n.target)]), []);
      await page.emulateMedia({ media: 'print' });
      assert.equal(await page.locator('#how article:visible').count(), 3);
      await page.emulateMedia({ media: 'screen' });
    }

    if (photograph) {
      if (await film.evaluate(v => !!v.canPlayType('video/mp4; codecs="avc1.42E01E"'))) {
        // This is a real user gesture, never an autoplay request.
        await play.click();
        await page.waitForFunction(() => document.querySelector('#film video').currentTime > 0, null, { timeout: 7000 });
        const state = await film.evaluate(v => {
          if (!(v instanceof HTMLVideoElement)) throw new Error('Expected the Stall 12 video');
          v.pause();
          const captions = [...v.textTracks].find(track => track.language === document.documentElement.lang);
          captions.mode = 'showing';
          return [v.controls, v.muted, v.duration, v.videoWidth, v.videoHeight];
        });
        assert.deepEqual(state.slice(0, 2), [true, false]);
        assert.ok(Math.abs(state[2] - 50) < 0.1);
        assert.deepEqual(state.slice(3), [1280, 720]);
        await page.waitForFunction(() => [...document.querySelector('#film video').textTracks].find(track => track.language === document.documentElement.lang).cues?.length === 18);
      }
      await page.locator('#film summary').click();
      assert.match(await page.locator('#film details').innerText(), fr ? /Rapport reçu\.\s+Permis en attente\./ : /Report received\.\s+Permit pending\./);
      await checkWidth(page, width);
    }
    await page.goto(new URL('registry-studio/', base).href);
    assert.match(await page.locator('main').innerText(), fr ? /données fictives/i : /fictional data/i);
    assert.equal(await page.locator('video[autoplay], a[href*="app.govtech.studio"]').count(), 0);
    assert.ok(await page.locator('#film video').evaluate(v => v.paused));
    assert.equal(await page.locator('#film track[srclang=en]').count(), 1);
    await checkWidth(page, width);
    await menu(page);
    await page.locator('header summary').filter({ hasText: fr ? 'Ressources' : 'Resources' }).click();
    await page.locator('header a[href="' + route('solutions/#marketplace') + '"]').click();
    await page.waitForURL(new URL('solutions/#marketplace', base).href);
    assert.equal(await page.locator('#marketplace a[href*="/collections/"]').count(), 6);
    assert.match(await page.locator('#marketplace .section-heading').innerText(), fr ? /86 configurations accessibles gratuitement sur demande/i : /86 configurations available free on request/i);
    assert.match(await page.locator('#marketplace a[href="https://marketplace.registrystack.org/"]').innerText(), fr ? /Parcourir le catalogue/i : /Browse the Marketplace/i);
    const art = page.locator('#collections a .engraving');
    const positions = await art.evaluateAll(items => items.map(item => {
      const style = getComputedStyle(item);
      return { hidden: item.getAttribute('aria-hidden'), image: style.backgroundImage, position: style.backgroundPosition, size: item.getBoundingClientRect().width };
    }));
    assert.equal(positions.length, 6);
    assert.ok(positions.every(({ hidden, image, size }) => hidden === 'true' && image.includes('service-areas.webp') && size >= 52));
    assert.equal(new Set(positions.map(item => item.position)).size, 6);
    const search = page.getByRole('searchbox');
    const results = page.locator('#matches a');
    await search.fill(fr ? 'étal' : 'market stall permit');
    assert.match(await page.locator('#marketplace [role="status"]').innerText(), fr ? /exemple de l’étal est fictif/i : /related/i);
    assert.equal(await results.first().getAttribute('href'), 'https://marketplace.registrystack.org/packs/premises-licences/');
    if (width === 1440 || width === 390) {
      await page.locator('#marketplace').screenshot({ path: capture('govtech-search-' + width) });
    }
    await search.fill(fr ? 'éleveur exploitation' : 'farmer');
    assert.equal(await results.count(), 1);
    assert.equal(await results.first().getAttribute('href'), 'https://marketplace.registrystack.org/packs/farmer-registry/');
    await search.fill(fr ? 'infirmière' : 'nursing');
    assert.equal(await results.first().innerText(), fr ? 'Autorisations d’exercice des professions réglementées (en anglais)' : 'Professional licensing');
    await search.fill(fr ? 'registre' : 'registry');
    assert.ok(await results.count() >= 6);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await search.fill('zzyyxx');
    assert.equal(await results.count(), 0);
    assert.match(await page.locator('#marketplace [role="status"]').innerText(), fr ? /Aucun résultat/ : /No matches/);
    await search.press('Escape');
    assert.equal(await search.inputValue(), '');
    assert.ok(await page.locator('#marketplace a[href*="/collections/"]').first().isVisible());
    await checkWidth(page, width);
    assert.deepEqual(errors, []);
    console.log((fr ? 'FR' : 'EN') + ' Pharmacy demo, specification, permit, Studio and catalogue passed at ' + width + 'px');
    await page.context().close();
  }
  // Simulate a failed film request without changing any server files.
  const broken = await open(390);
  await broken.route('**/govtech-stall-12-720.mp4', req => req.abort('failed'));
  await broken.goto(new URL('solutions/', base).href);
  await broken.locator('#play-stall').click();
  await broken.locator('#film [role=status]').waitFor({ timeout: 6000 });
  await broken.locator('#film summary').click();
  assert.match(await broken.locator('#film details').innerText(), fr ? /L’étal 12 est ouvert/ : /Stall 12 is open/);
  await broken.context().close();

  const bookmark = await open(390);
  await bookmark.goto(base.href + '#how');
  await bookmark.waitForURL(new URL('solutions/#how', base).href);
  await validatePermit(bookmark, 'booked', fr);
  await bookmark.goto(base.href + '#outputs');
  await bookmark.waitForURL(new URL('demo/#outputs', base).href);
  assert.ok(await bookmark.locator('#outputs').isVisible());
  await bookmark.context().close();

  const page = await open(375, false);
  assert.equal(await page.locator('.top-nav').isVisible(), true);
  await page.locator('#opening a[href="' + route('demo/') + '"]').click();
  await page.waitForURL(new URL('demo/', base).href);
  assert.equal(await page.locator('#demo [data-answer]:visible').count(), 4);
  assert.equal(await page.locator('#demo [data-document]:visible').count(), 2);
  assert.ok(await page.locator('#review').isVisible());
  assert.equal(await page.locator('#demo button:visible').count(), 0);
  await page.locator('#outputs label[for="output-scenarios"]').click();
  assert.ok(await page.locator('#preview-scenarios').isVisible());
  const noScriptLayout = await specificationLayout(page);
  await page.locator('#outputs label[for="output-questions"]').click();
  assert.ok(await page.locator('#preview-questions').isVisible());
  assert.deepEqual(await specificationLayout(page), noScriptLayout, 'Specification menu moved without scripts');
  await page.goto(new URL('demo/#builder', base).href);
  assert.ok(await page.locator('#builder .transcript').isVisible());
  await page.goto(base.href + '#how');
  await page.locator('a#how').click();
  await page.waitForURL(new URL('solutions/#how', base).href);
  await validatePermit(page, 'booked', fr);
  await page.locator('#how label[for="permit-passed"]').click();
  await validatePermit(page, 'passed', fr);
  assert.ok(await page.locator('#marketplace a[href*="/collections/"]').first().isVisible());
  assert.equal(await page.locator('input[type=search]').isVisible(), false);
  await page.goto(new URL('registry-studio/', base).href);
  assert.ok(await page.locator('main video[controls]').isVisible());
  await page.goto(new URL('contact/', base).href);
  assert.ok(await page.locator('main a[href="mailto:contact@registrystack.org"]').isVisible());
  if (fr) assert.match(await page.locator('#brief-questions').innerText(), /Écrire à Aubex/);
  assert.deepEqual(errors, []);
  console.log('No-script navigation, permit, catalogue, illustration and email fallback passed');
  await page.context().close();
}
try {
  for (const fr of [false, true]) await checkEdition(fr);
} finally {
  await browser.close();
}
