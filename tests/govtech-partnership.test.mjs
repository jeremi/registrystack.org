import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = readFileSync(new URL('../src/components/govtech/Partners.astro', import.meta.url), 'utf8');
const opening = page.match(/<section [^>]*id="partnership"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';

test('partners can check prices and try the tools before the fictional delivery example', () => {
  assert.ok(opening && page.indexOf(opening) < page.indexOf('id="delivery"'));
  for (const route of ['pricing', 'evaluation']) {
    assert.ok(opening.includes(`href={link('/govtech/${route}/')}`), route);
  }
  assert.match(opening, /selected organisations and partners/i);
  assert.match(opening, /fictional data only/i);
  assert.match(opening, /organisations et partenaires.*sélectionn/i);
  assert.match(opening, /uniquement des données fictives/i);
  assert.doesNotMatch(page, /[$€£]|\d+\s*%/);
});

test('both editions explain whose country sets the price and which teams are covered', () => {
  assert.match(opening, /quote[^.]*each public institution/i);
  assert.match(opening, /institution’s country[^.]*partner or funder pays/i);
  assert.match(opening, /partner[^.]*team[^.]*no extra charge/i);
  assert.match(opening, /devis[^.]*chaque administration/i);
  assert.match(opening, /pays de l’administration[^.]*partenaire ou un bailleur/i);
  assert.match(opening, /équipe[^.]*partenaire[^.]*sans supplément/i);
});

test('the local implementer, funder and institution can plan support and exit', () => {
  assert.match(opening, /train staff\.[^<]*first-line support/i);
  assert.match(opening, /bill[^.]*separately/i);
  assert.match(opening, /Aubex[^.]*product issues/i);
  assert.match(opening, /multilateral programme/i);
  assert.match(opening, /who will pay[^.]*when funding ends/i);
  assert.match(opening, /approves[^.]*access/i);
  assert.match(opening, /keeps[^.]*project files/i);
  assert.match(page, /institution[^.]*revokes[^.]*access/i);
  assert.match(opening, /formez les agents\.[^<]*assistance de premier niveau/i);
  assert.match(opening, /facturez[^.]*séparément/i);
  assert.match(opening, /Aubex[^.]*problèmes liés aux outils/i);
  assert.match(opening, /programmes multilatéraux/i);
  assert.match(opening, /qui paiera[^.]*fin du financement/i);
  assert.match(opening, /approuve[^.]*accès/i);
  assert.match(opening, /conserve[^.]*fichiers du projet/i);
  assert.match(page, /administration[^.]*retire[^.]*accès/i);
});

test('a partner does not bill twice for support on the hosted tools', () => {
  assert.match(opening, /first-line support for the hosted tools[^.]*included/i);
  assert.match(opening, /bill separately[^.]*live service/i);
  assert.match(opening, /assistance de premier niveau[^.]*comprise/i);
  assert.match(opening, /facturez séparément[^.]*production/i);
});

test('partners can deliver, facilitate and propose a reusable configuration without a promised commission', () => {
  for (const term of [/Service Build Week/, /accreditation/i, /accréditation/i, /Marketplace/, /catalogue/, /referral/i, /apport d’affaires/i]) {
    assert.match(page, term);
  }
  assert.ok(page.includes("link('/govtech/services/#build-week')"));
  assert.ok(page.includes("link('/govtech/solutions/#marketplace')"));
});
