import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { deliveryTutorials, serviceOptions } from '../src/data/govtech-commercial.ts';
import { serviceOptions as frenchOptions } from '../src/data/fr/govtech-commercial.ts';
import { enquiryTypes } from '../src/lib/govtech-draft.ts';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');

test('the proposal question accepts a new mandate without a system, roles or deadlines', () => {
  assert.match(enquiryTypes.proposal.hint, /what the service must do and who will use it\./i);
  assert.match(enquiryTypes.proposal.hint, /systems[^.]*roles[^.]*dates are optional/i);
  const contact = read('components/govtech/Contact.astro');
  assert.match(contact, /<textarea\b[^>]*id="message"[^>]*\brequired\b/);
  assert.doesNotMatch(contact, /<input\b[^>]*\brequired\b/);
});

test('every service in the comparison has a distinct scope on the page', () => {
  const page = read('components/govtech/Services.astro');
  const ids = serviceOptions.map(option => option.id);
  assert.deepEqual(ids, ['design', 'implementation', 'development', 'support', 'hosting']);
  for (const id of ids) {
    assert.equal(page.split(`id="${id}"`).length - 1, 1, id);
  }
});

test('a buyer can check the release limits before committing to live records', () => {
  const page = read('components/govtech/Services.astro');
  const proposal = page.split('id="implementation"')[1].split('</section>')[0];
  assert.match(proposal, /https:\/\/docs\.registrystack\.org\/explanation\/known-limitations\//);
  assert.match(proposal, /upgrades/i);
});

test('the comparison follows the published starting prices and keeps quotes separate', () => {
  const feesFor = options => Object.fromEntries(options.map(({ id, fee }) => [id, fee]));
  const fees = feesFor(serviceOptions);
  const french = feesFor(frenchOptions);
  assert.equal(fees.implementation, 'From US$20,000 per register');
  assert.equal(fees.support, 'From US$7,500 per year');
  assert.equal(french.implementation, 'À partir de 20 000 $ US par registre');
  assert.equal(french.support, 'À partir de 7 500 $ US par an');
  assert.doesNotMatch(fees.design, /\d/);
  assert.doesNotMatch(fees.hosting, /\d/);
  assert.match(fees.hosting, /separate/i);
});

test('each quoted comparison row keeps the operating responsibilities with the price', () => {
  const needs = Object.fromEntries(serviceOptions.map(({ id, need }) => [id, need]));
  assert.match(needs.implementation, /pilot register/i);
  assert.match(needs.implementation, /operating costs|run.*separately/i);
  assert.match(needs.support, /your (team|operator).*runs/i);
  assert.match(needs.development, /Aubex.*synthetic data only/i);
  assert.match(needs.hosting, /Aubex.*(live|production)/i);
  assert.match(needs.hosting, /your institution|you (control|decide)/i);
});

test('the proposal distinguishes pilot implementation, live operation and support for custom code', () => {
  const services = read('components/govtech/Services.astro');
  const pilot = services.split('id="implementation"')[1].split('</section>')[0];
  assert.match(pilot, /proposal[^.]*test data[^.]*live records/i);
  assert.match(pilot, /starting (price|fee)[^.]*pilot/i);
  assert.match(pilot, /cost[^.]*run|operating costs/i);
  const support = services.split('id="support"')[1].split('</section>')[0];
  assert.match(support, /whether[^.]*custom code/i);
});

test('a partner sees the integration work, licensing responsibility and release limits', () => {
  const page = read('components/govtech/Partners.astro');
  assert.match(page, /connect[^.]*council’s systems/i);
  assert.match(page, /licence[^.]*code you write/i);
  assert.ok(page.includes('https://docs.registrystack.org/explanation/known-limitations/'));
});

test('partners test the gap between a passed inspection and the permit office receiving the report', () => {
  const page = read('components/govtech/Partners.astro');
  const trial = page.split('id="trial-title"')[1].split('</section>')[0];
  assert.match(trial, /Inspection<\/dt><dd>\{t\('Passed', 'Résultat favorable'\)/);
  assert.match(trial, /Report[^<]*<\/dt><dd>\{t\('Not yet received', 'Pas encore reçu'\)/);
  assert.match(trial, /Permit pending', 'Permis en attente/);
  assert.match(page, /code (?:we|Aubex) write[^.]*open source[^.]*by default/i);
});

test('development and test hosting is for synthetic data only, with its own proposal topic', () => {
  const option = serviceOptions.find(item => item.id === 'development');
  assert.ok(option);
  assert.match(option.need, /synthetic data only/i);
  assert.doesNotMatch(option.fee, /\d|free|included/i);
  const services = read('components/govtech/Services.astro');
  const development = services.split('id="development"')[1].split('</section>')[0];
  assert.match(development, /synthetic data only/i);
  assert.ok(development.includes(`link(govtechEnquiry(t('${option.name}', 'Hébergement pour le développement et les tests'), 'proposal'))`));
  for (const name of ['Partners', 'Security']) {
    const page = read('components/govtech/' + name + '.astro');
    assert.match(page, /href=\{link\('\/govtech\/services\/(?:\?for=partners)?#development'\)\}/);
    assert.match(page, /synthetic data only/i);
  }
});

test('production hosting needs its own quote, scope and responsibilities, separate from support', () => {
  const services = read('components/govtech/Services.astro');
  const operations = services.split('id="hosting"')[1].split('</section>')[0];
  assert.match(operations, /quote separately/i);
  assert.match(operations, /production/i);
  assert.match(operations, /backups/i);
  assert.match(operations, /incidents/i);
  assert.doesNotMatch(operations, /24\/7|guaranteed|SaaS|on-premises/i);
  assert.match(operations, /written proposal/i);
  const support = services.split('id="support"')[1].split('</section>')[0];
  assert.match(support, /on its own|independent|separately/i);
  assert.match(support, /your team|your operator/i);
});

test('partners can evaluate both records and staff review using public tutorials', () => {
  assert.deepEqual(deliveryTutorials.map(item => item.key), ['base-registry', 'casework']);
  for (const { tutorialHref } of deliveryTutorials) {
    assert.match(tutorialHref, /^https:\/\/docs\.registrystack\.org\/tutorials\//);
  }
});

test('the studio profile uses the full shared attribution for earlier registry work', () => {
  const about = read('components/govtech/About.astro');
  assert.ok(about.includes('{teamRecordFull}'));
  assert.doesNotMatch(about, /\d+ (countries|million)/);
});

test('the site notice links to the captioned film at its original address', () => {
  const about = read('components/govtech/About.astro');
  assert.doesNotMatch(about, /this preview/i);
  assert.ok(about.includes("href={link('/govtech/registry-studio/#film')}"));
});

test('institutions and partners can choose either hosted tool without buying implementation', () => {
  for (const name of ['Services', 'Partners', 'About', 'Security']) {
    const page = read('components/govtech/' + name + '.astro');
    for (const [slug, label] of [['service-designer', 'Service Designer'], ['service-builder', 'Service Builder']]) {
      assert.ok(page.includes(`href={link('/govtech/${slug}/')}>${label}</a>`), name + ' links to ' + label);
    }
    assert.ok(page.includes('href={link(registryStack.home)}'), name + ' links to the open-source core');
    assert.doesNotMatch(page, /Registry Studio/);
  }
  const pricing = read('components/govtech/Services.astro').split('id="pricing"')[1].split('</section>')[0];
  assert.match(pricing, /optional/i);
  assert.match(pricing, /by invitation/i);
  assert.match(pricing, /no licence fee/i);
});

test('the two tools explain when a private draft becomes visible to the team', () => {
  const about = read('components/govtech/About.astro').split('id="privacy"')[1].split('</section>')[0];
  const security = read('components/govtech/Security.astro').split('id="responsibilities"')[1].split('</section>')[0];
  for (const page of [about, security]) {
    assert.match(page, /Service Designer[^.]*private[^.]*save/i);
    assert.match(page, /Service Builder[^.]*working cop/i);
    assert.match(page, /Service Designer[^.]*privé[^.]*enregistr/i);
    assert.match(page, /Service Builder[^.]*copie de travail/i);
    assert.match(page, /uncommitted|before you commit|without committing|saved but not committed/i);
    assert.match(page, /project members|members of (?:your|the) project/i);
    assert.match(page, /(?:an|one) hour after your last edit/i);
    assert.match(page, /name and email address/i);
    assert.match(page, /sign out/i);
    assert.match(page, /fictional data only|synthetic data only/i);
  }
  assert.match(about, /https:\/\/registrystack\.org\/privacy\//);
  assert.match(about, /access logs/i);
  assert.match(about, /email app/i);
});

test('buyers see hosted terms before fees and can request just the design work', () => {
  const page = read('components/govtech/Services.astro');
  const before = page.split('<ul class="comparison">')[0];
  assert.match(before, /Service Designer[\s\S]*Service Builder[\s\S]*separate terms/i);
  const design = page.split('id="design"')[1].split('</section>')[0];
  assert.ok(design.includes("link(govtechEnquiry(t('Service design', 'Conception du service'), 'proposal'))"));
  assert.match(design, /before choosing a (delivery )?partner/i);
});

test('commercial hosted tools are distinct from the Apache 2.0 core and optional services', () => {
  const pricing = read('components/govtech/Services.astro').split('id="pricing"')[1].split('<ul class="comparison">')[0];
  const about = read('components/govtech/About.astro').split('id="purpose-title"')[1].split('id="site-title"')[0];
  for (const section of [pricing, about]) {
    assert.match(section, /commercial/i);
    assert.match(section, /Apache 2\.0/);
    assert.match(section, /invitation/i);
    assert.match(section, /optional/i);
  }
});

test('institutions choose their infrastructure and explicitly agree any exception to open-source delivery', () => {
  const page = read('components/govtech/Services.astro');
  const implementation = page.split('id="implementation"')[1].split('</section>')[0];
  const operator = page.split('id="operator"')[1].split('</section>')[0];
  assert.match(operator, /on premises/i);
  assert.match(operator, /your own cloud/i);
  assert.match(implementation, /custom code[^.]*open-source licence[^.]*by default/i);
  assert.match(implementation, /explicitly agree[^.]*exception/i);
  assert.doesNotMatch(implementation, /if you want to share|say so in your brief/i);
});
