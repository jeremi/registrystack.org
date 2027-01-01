#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { registerFamilies, startersData } from './marketplace-inputs.mjs';
import { isArchiveOnlyStarter, marketplacePackHref, marketplaceCollectionHref, marketplaceMigrationEnabled, marketplaceRedirects } from '../src/lib/marketplace-routes.mjs';

const args = new Map();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i], process.argv[i + 1]);
const requestedMode = args.get('--mode');
const mode = requestedMode === 'current'
  ? (marketplaceMigrationEnabled(process.env.PUBLIC_MARKETPLACE_MIGRATION_ENABLED, process.env.MARKETPLACE_INDEXING_DECISION) ? 'migration' : 'default')
  : requestedMode;
const dist = args.get('--dist');
if (!['default', 'migration'].includes(mode) || !dist) throw new Error('Usage: node scripts/check-marketplace-redirects.mjs --mode current|default|migration --dist PATH');
const ids = startersData.starters.map((starter) => starter.id);
const redirects = marketplaceRedirects(ids);
const read = (file) => readFile(path.join(dist, file), 'utf8');
const decode = (html) => html.replace(/&amp;/g, '&').replace(/&#(?:39|x27);/gi, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const plain = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const snapshotScopes = new Map([
  ['environmental-enforcement', /enforcement action.*does not publish/i],
  ['planning-register', /planning decision.*does not publish.*obligations.*development plans/i],
  ['immigration-status', /issued visas.*residence.*protection status/i],
  ['industrial-property-rights', /granted industrial property rights.*geographical indications/i],
]);

const sources = ['/starters/', ...ids.map((id) => `/starters/${id}/`)];
const sitemap = await read('sitemap-0.xml');
for (const source of sources) {
  const destination = redirects[source];
  const redirectsToPack = mode === 'migration' && Boolean(destination);
  assert.equal(sitemap.includes(`https://registrystack.org${source}<`), !redirectsToPack, `${source}: sitemap`);
  const html = await read(`${source.slice(1)}index.html`);
  if (redirectsToPack) {
    assert.match(html, /http-equiv="refresh"/i, source);
    assert.ok(html.includes(`content="0;url=${destination}"`), `${source}: exact refresh`);
    assert.ok(html.includes(`href="${destination}"`), `${source}: fallback link`);
  } else {
    assert.doesNotMatch(html, /http-equiv="refresh"/i, source);
    assert.ok(html.includes(`rel="canonical" href="https://registrystack.org${source}"`), `${source}: self canonical`);
    assert.doesNotMatch(html, /name="robots" content="noindex/i, `${source}: retain indexing`);
    if (source === '/starters/') {
      assert.ok(html.includes('id="starters-title"'));
      assert.doesNotMatch(html, /class="starter-card/);
      for (const area of registerFamilies) {
        assert.ok(html.includes(`id="${area.key}"`), `catalogue bookmark ${area.key}`);
        assert.ok(html.includes(`href="${marketplaceCollectionHref(area.key)}"`), `catalogue collection ${area.key}`);
      }
    } else {
      const starter = startersData.starters.find((entry) => source === `/starters/${entry.id}/`);
      const text = plain(html);
      const heading = decode(html.match(/<h1[^>]*id="starter-title"[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
      assert.equal(heading, starter.title, `${source}: unique title`);
      assert.ok(text.includes(starter.summary), `${source}: individual summary`);
      assert.equal((html.match(/class="starter-record"/g) ?? []).length, starter.recordTypes.length, `${source}: rendered record count`);
      assert.equal((html.match(/class="starter-field-name"/g) ?? []).length, starter.recordTypes.reduce((n, type) => n + type.fields.length, 0), `${source}: rendered field count`);
      assert.equal((html.match(/class="starter-role"/g) ?? []).length, starter.accessProfiles.length, `${source}: rendered role count`);
      for (const type of starter.recordTypes) assert.ok(html.includes(`id="record-${type.id}"`), `${source}: record anchor ${type.id}`);
      for (const href of starter.sourceUrls) assert.ok(html.includes(`href="${href.replaceAll('&', '&amp;')}"`), `${source}: source reference ${href}`);
      assert.ok(html.includes(`${startersData.source.breg.version} model snapshot`), `${source}: archive version`);
      if (destination) {
        assert.ok(html.includes('free access available on request'), `${source}: access terms`);
        assert.ok(html.includes(`href="${destination}" data-journey="marketplace-current-configuration"`), `${source}: current marketplace handoff`);
      } else {
        assert.equal(starter.id, 'firearms-possessors', `${source}: unexpected missing destination`);
        assert.ok(text.includes('The Marketplace has no current configuration for this model.'), `${source}: archived-only notice`);
        assert.doesNotMatch(html, /marketplace-current-configuration|\/packs\/firearms-possessors\/|free access available|request free access|View the current configuration|Free of charge/i, `${source}: no current offer`);
        for (const id of ['starter-title', 'records-title', 'actions-title', 'access-title', 'whats-inside']) {
          assert.ok(html.includes(`id="${id}"`), `${source}: retained fragment ${id}`);
        }
      }
      if (starter.actions.length === 0) {
        assert.doesNotMatch(text, /defines records, actions, and access/, `${source}: no named actions included`);
        assert.ok(text.includes('The core configuration defines records and access.'), `${source}: records and access only`);
      }
      assert.doesNotMatch(html, /data-starter-request-form/, `${source}: no requests from archived model`);
      const withoutTechnicalDetails = html.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g, '');
      const scope = snapshotScopes.get(starter.id);
      if (scope) {
        const lead = plain(withoutTechnicalDetails.match(/<p class="hero-lead"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '');
        assert.match(lead, scope, `${source}: lead describes the archived scope`);
        assert.match(html, /Catalogue title<\/span>/, `${source}: distinguish the catalogue title`);
        assert.ok(html.includes(`name="description" content="${lead}`), `${source}: metadata matches snapshot scope`);
        if (starter.summary.startsWith('Publish ')) {
          assert.ok(!plain(withoutTechnicalDetails).includes(starter.summary), `${source}: publishing is not a model capability`);
          assert.ok(html.includes('Original catalogue wording'), `${source}: label the historical summary`);
        }
      }
      const renderedActions = withoutTechnicalDetails.match(/<dl class="starter-actions"[^>]*>([\s\S]*?)<\/dl>/)?.[1] ?? '';
      assert.equal((renderedActions.match(/<dt(?:\s|>)/g) ?? []).length, starter.actions.length, `${source}: rendered action count`);
      for (const action of starter.actions) assert.ok(text.includes(action.label), `${source}: action label ${action.id}`);
      assert.ok(text.includes('does not mean their operators use or endorse'), `${source}: model provenance boundary`);
    }
  }
}

for (const locale of ['', 'fr/']) {
  const examples = await read(locale + 'examples/index.html');
  for (const { key, starters } of registerFamilies) {
    const section = examples.split('id="models-' + key + '"')[1]?.split('</section>')[0];
    assert.ok(section, locale + 'examples: missing family ' + key);
    assert.ok(section.includes('href="' + marketplaceCollectionHref(key) + '"'), key + ': matching collection');
    for (const id of starters) {
      if (isArchiveOnlyStarter(id)) continue;
      assert.ok(section.includes('href="' + marketplacePackHref(id) + '"'), key + ': missing model ' + id);
    }
  }
  assert.ok(examples.includes('href="/starters/firearms-possessors/"'), 'retain the archived reference');
}
console.log(`Verified ${mode}: all 85 legacy routes, seven collections, 83 active packs and one archived-only snapshot${mode === 'default' ? ', all 84 individual titles/summaries/record-field-role counts/source links' : ', exact refresh/fallback destinations and sitemap membership'}.`);
if (mode === 'migration') {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('./check-marketplace-journey.mjs', import.meta.url)), dist], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Marketplace browser journey check exited ${result.status}.`);
}
