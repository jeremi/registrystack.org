import assert from 'node:assert/strict';
import { govTechLinks } from '../src/data/govtech.ts';
import { designBrief } from '../src/data/studio-guide.ts';
import { designBrief as frenchBrief } from '../src/data/fr/studio-guide.ts';
import { localizedPath } from '../src/i18n.ts';

export async function checkGuide(page, js) {
  const locale = await page.locator('html').getAttribute('lang');
  const fr = locale === 'fr';
  const main = page.locator('main');
  const example = main.locator('#studio-example');
  const controls = example.locator('[data-controls]');
  if (js) await controls.waitFor({ state: 'visible' });
  assert.equal(await controls.isVisible(), js);
  assert.match(await example.locator('figcaption').innerText(), fr ? /Exemple fictif/ : /Fictional illustration/);

  const button = id => controls.locator('[data-choice="' + id + '"]');
  async function checkDesign(id, field, value) {
    const pane = example.locator('[data-pane="' + id + '"]');
    assert.ok(await pane.isVisible(), id);
    assert.equal(await example.locator('[data-pane]:visible').count(), js ? 1 : 2);
    assert.equal(await button(id).getAttribute('aria-controls'), await pane.getAttribute('id'));
    if (js) {
      assert.equal(await button(id).getAttribute('aria-pressed'), 'true');
      assert.equal(await controls.locator('[aria-pressed=true]').count(), 1);
    } else {
      assert.ok(await pane.locator('.fallback').isVisible(), id);
      assert.equal(await pane.locator('.fallback').innerText(), await button(id).textContent());
    }
    assert.deepEqual(await pane.locator('.record dd').allTextContents(), ['Amina Diallo', 'SUR-0042']);
    assert.deepEqual(await pane.locator('.summary dt').allTextContents(), fr ? [field, 'Statut', 'Motif'] : [field, 'Status', 'Reason']);
    assert.deepEqual(await pane.locator('.summary dd').allTextContents(), fr ? [value, 'Suspendue', 'Arriérés réglés'] : [value, 'suspended', 'Outstanding fees paid']);
    assert.ok(await pane.locator('.note').isVisible());
  }

  await checkDesign('current', fr ? 'Titulaire' : 'Holder', 'Amina Diallo');
  if (js) {
    await button('current').press('ArrowRight');
    assert.equal(await controls.locator(':focus').getAttribute('data-choice'), 'proposed');
  }
  await checkDesign('proposed', fr ? 'Nº d’autorisation' : 'Licence number', 'SUR-0042');
  if (js) {
    await button('current').press('Enter');
    await checkDesign('current', fr ? 'Titulaire' : 'Holder', 'Amina Diallo');
  }

  const brief = main.locator('#fit');
  assert.equal(await brief.locator('[data-copy-text]').textContent(), fr ? frenchBrief : designBrief);
  assert.equal(await brief.locator('[data-copy]').isVisible(), js);
  assert.ok(await brief.locator('a[download][href="/examples/licence.tar.gz"]').isVisible());
  const film = main.locator('#workspace video[controls][preload=none]');
  assert.ok(await film.isVisible());
  assert.equal(await film.getAttribute('aria-describedby'), 'registry-stack-studio-film-caption');
  assert.equal(await film.locator('source').getAttribute('src'), '/films/registry-stack-studio-film-720.mp4');

  assert.equal(await film.locator('track[srclang="fr"][default]').count(), fr ? 1 : 0);
  const configured = govTechLinks(locale, process.env.PUBLIC_GOVTECH_STUDIO_URL);
  assert.match(await page.title(), /^Service Builder \| Registry Stack$/);
  assert.doesNotMatch(await page.locator('body').innerText(), /Registry Studio/);
  for (const [selector, destination] of [
    ['.hero-actions .dev-button', configured.builder],
    ['.access .dev-button', configured.builderAccess],
  ]) {
    const link = main.locator(selector);
    assert.ok(await link.isVisible(), selector);
    assert.equal(await link.getAttribute('href'), destination);
  }
  for (const href of ['#workspace', '#fit', configured.design, configured.customization]) {
    assert.ok(await main.locator('a[href="' + localizedPath(href, locale) + '"]').isVisible(), href);
  }
}
