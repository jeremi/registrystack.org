import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { transform } from '@astrojs/compiler';
import { specification } from '../src/data/govtech-specification.ts';
import { outcomes } from '../src/lib/govtech-pharmacy.ts';

const component = name => readFile(new URL('../src/components/govtech/' + name + '.astro', import.meta.url), 'utf8');

test('the French specification has the same six documents, evidence and unresolved questions', async () => {
  const { specification: french } = await import('../src/data/fr/govtech-specification.ts');
  const shape = docs => docs.map(({ id, rows, columns }) => [id, rows.length, columns?.length]);
  assert.deepEqual(shape(french), shape(specification));
  assert.deepEqual(french.map(doc => doc.label), ['Déroulement de la démarche', 'Tableau de décision',
    'Justificatifs', 'Cas de test', 'Questions en suspens', 'Synthèse']);
  const rows = id => french.find(doc => doc.id === id).rows;
  assert.equal(rows('evidence')[0][1], '« Joignez une copie de votre lettre de nomination. »');
  assert.match(rows('evidence')[1][1], /identité.*Registre des sociétés.*immatricul.*mandat/);
  assert.match(rows('questions')[0][0], /^Qui .* \?$/);
  assert.match(rows('questions')[1][0], /^Quand .* \?$/);
  for (const id of ['questions', 'summary']) {
    const text = rows(id).flat().join(' ');
    assert.match(text, /4\.2/);
    assert.match(text, /autre usage|autre chose|aussi à/);
  }
});

test('French case labels and expected results match the Builder outcome order', async () => {
  const { specification: french } = await import('../src/data/fr/govtech-specification.ts');
  const cases = french.find(doc => doc.id === 'scenarios').rows;
  const byOutcome = Object.fromEntries(outcomes.map((id, i) => [id, cases[i].join(' ')]));
  assert.match(byOutcome.confirmed, /pas de lettre.*déposer.*identité.*Registre des sociétés/);
  assert.match(byOutcome.disputed, /conteste.*lettre plus récente.*nouvelle confirmation/);
  assert.match(byOutcome.missing, /ne répond pas.*en attente.*relanc/);
});

test('the French demo includes localised controls, source excerpts and a readable fallback', async () => {
  for (const [name, terms] of Object.entries({
    Demo: ['Demander un accès', 'Une pharmacie de quartier', 'données fictives'],
    PharmacyDemo: ['Recommencer', 'Loi sur les sociétés', 'Documents de référence', 'Aucune demande'],
    PharmacyService: ['Examen du dossier', 'Aucune réponse du Registre des sociétés', 'Les deux vérifications sont en attente', 'Résultat attendu'],
    ProductSample: ['Suggestion de l’IA', 'Exemple fictif', 'Registre des sociétés'],
    SpecificationExplorer: ['cahier des charges', 'Choisissez', 'Exemple fictif'],
  })) {
    const source = await component(name);
    assert.deepEqual((await transform(source, { filename: name + '.astro' })).diagnostics, []);
    assert.match(source, /studioLocale\(Astro.url.pathname\)/);
    assert.doesNotMatch(source, /href="\/govtech\//);
    for (const term of terms) assert.ok(source.includes(term), name + ' ' + term);
    if (name === 'PharmacyService') {
      const transcript = source.split('<div class="transcript">')[1].split('</div>')[0];
      assert.match(transcript, /Mirela.*identité.*Registre des sociétés/);
      assert.match(transcript, /registre public/);
    }
  }
});
