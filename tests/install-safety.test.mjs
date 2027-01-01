import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { setup } from '../src/data/home.ts';
import { quickstart } from '../src/data/quickstart.ts';
import { localizedPath } from '../src/i18n.ts';

const component = name => readFileSync(new URL('../src/components/' + name + '.astro', import.meta.url), 'utf8');
const install = component('learn/LicenceStart').split('id="install"')[1].split('</section>')[0];

test('the homepage warns both audiences before the native installer and keeps PATH in the copied command', () => {
  const panel = component('home/StartPanel');
  const hint = panel.split("item.id === 'cli' && (")[1].split('Copy installation command')[0];
  assert.match(hint, /quickstart\.release/);
  assert.match(hint, /separate directories.*new databases/i);
  assert.match(hint, /répertoires distincts.*nouvelles bases de données/i);
  assert.match(hint, /upgrades .*unsupported/i);
  assert.match(hint, /mise à niveau .*pas prise en charge/i);
  assert.ok(hint.includes("href={l('/products/#compatibility')}"));
  for (const locale of ['en', 'fr']) {
    assert.equal(localizedPath('/products/#compatibility', locale), (locale === 'fr' ? '/fr' : '') + '/products/#compatibility');
    assert.equal(setup(locale).find(choice => choice.id === 'cli').code, [quickstart.install, quickstart.path, quickstart.checkInstall].join(' &&\n  '));
  }
});

test('both shortcuts make the release and publisher checks visible before starting services', () => {
  const panel = component('home/StartPanel');
  for (const fragment of [panel.split("item.id === 'example' ? (")[1].split('Copy example command')[0],
    panel.split('Copy installation command')[1].split('Build your first register')[0]]) {
    for (const check of ['quickstart.release', 'rstack doctor', 'Publisher: checked']) assert.ok(fragment.includes(check), check);
  }
  assert.equal(quickstart.checkLauncher, 'rstack --version &&\n  rstack doctor');
  assert.equal(quickstart.checkInstall, 'rstack --version &&\n  rstack breg --version &&\n  rstack doctor');
  assert.equal(quickstart.installLauncherVerified, 'bash rstack-v0.63.0-install.sh --asset-dir "$PWD"');
});

test('direct arrivals can return to installation without guessing the previous project', () => {
  const guide = component('learn/LicenceStart');
  for (const marker of ["id={t('model', 'licence')}", "id={t('start', 'licence-start')}", 'id="break-title"', 'id="review"']) {
    const section = guide.split(marker)[1].split('</section>')[0];
    assert.ok(section.includes('href="#install"'), marker);
  }
  for (const version of guide.split('href="#marketplace"').slice(1)) assert.ok(version.split('</p>')[0].includes('v0.59.0'));
  assert.match(guide, /id="marketplace"[^]*v0\.59\.0[^]*quickstart\.release[^]*README\.md/);
});

test('first-time links in both languages reach setup while review links go to the localised step', () => {
  assert.ok(component('home/DeveloperExperience').includes("localizedPath('/get-started/', locale)"));
  assert.ok(component('products/LicenceTrace').includes("l('/get-started/')"));
  assert.ok(component('explore/Examples').includes('<ExploreLink href="/get-started/">'));
  for (const name of ['products/BregExplorer', 'products/casework/ReviewApi']) {
    const line = component(name).split('\n').find(line => line.includes('/get-started/#review'));
    assert.ok(line.includes("localizedPath('/get-started/#review', locale)"), name);
    assert.doesNotMatch(line, /hreflang|en anglais/);
  }
});

test('both installation guides protect earlier installs before either installer is shown', () => {
  const lead = install.split('<CodeBlock')[0];
  assert.match(lead, /separate directories.*new databases/i);
  assert.match(lead, /upgrades .*unsupported/i);
  assert.match(lead, /répertoires distincts.*nouvelles bases de données/i);
  assert.match(lead, /mise à niveau .*pas prise en charge/i);
  assert.ok(lead.includes("href={l('/products/#compatibility')}"));
  assert.ok(lead.includes('quickstart.release'));
  assert.ok(lead.includes('href="#version"'));
  assert.ok(lead.includes('~/.local/bin') && lead.includes('~/.local/lib/registrystack'));
  assert.doesNotMatch(component('learn/GetStarted'), /quickstart\.install/);
});

test('both guides check the launcher before adding BReg and expose PATH before using rstack', () => {
  assert.doesNotMatch(install, /rstack update/);
  const path = install.indexOf('text={quickstart.path}');
  assert.ok(path > -1 && path < install.indexOf('{quickstart.checkInstall}') && path < install.indexOf('rstack --version'));
  assert.doesNotMatch(install, /locale === 'en' && <>[^]*?text=\{quickstart\.path\}/);
  assert.match(install, /rstack --version[\s\S]*?quickstart\.release\.slice\(1\)[\s\S]*?rstack components list[\s\S]*?rstack install breg/);
  assert.equal(install.match(/rstack install breg/g)?.length, 1);
});

test('a direct link reaches the advice inside a collapsed panel', () => {
  const product = component('products/ProductChooser');
  assert.match(product, /<details[^>]*>\s*<summary>[^]*?<\/summary>\s*<p id="compatibility">/);
  assert.match(install, /<details>\s*<summary>.*Already have rstack\?.*<\/summary>\s*<div id="version"/);
});

test('the first licence project explains the refusal before introducing review', () => {
  const step = component('learn/LicenceStart').split("id={t('start', 'licence-start')}")[1].split('</section>')[0];
  const journey = readFileSync(new URL('../examples/first-step/journeys.yaml', import.meta.url), 'utf8');
  assert.match(journey, /edit-the-record-directly[\s\S]*expect: \{status: 409, code: mutation\.proposal-required\}/);
  assert.match(step, /samples\.refusedEdit[\s\S]*409 mutation\.proposal-required/);
  assert.match(step, /no action.*proposal/i);
  assert.match(step, /step 5.*review/i);
  assert.doesNotMatch(step, /general one/);
});

test('a different installed version sends the reader to a clean machine', () => {
  const hint = component('home/StartPanel').split("item.id === 'cli' && (")[1].split('Copy installation command')[0];
  const version = install.split('id="version"')[1].split('</details>')[0];
  for (const copy of [hint, version]) {
    assert.match(copy, /clean machine/i);
    assert.match(copy, /machine sans Registry Stack/i);
  }
  assert.match(version, /href=\{guides\.verify\}/);
  for (const flag of ['--install-root', '--bin-dir']) assert.ok(version.includes(flag));
  assert.match(install, /rstack doctor[\s\S]*Publisher: checked/);
});
test('standalone guides go straight to launcher setup without BReg or Docker', () => {
  assert.equal(quickstart.installLauncher, quickstart.install.slice(0, -' breg'.length));
  const launcher = install.split('id="launcher"')[1].split('</details>')[0];
  for (const fragment of ['quickstart.installLauncher','quickstart.installLauncherVerified','quickstart.path','quickstart.checkLauncher','Publisher: checked','guides.verify','your component guide','guide du composant']) assert.ok(launcher.includes(fragment),fragment);
  for (const name of ['flow', 'documents', 'adapter', 'booking', 'manifest', 'discovery']) {
    assert.ok(component('products/' + name + '/Guide').includes("l('/get-started/#launcher')"),name);
  }
});
test('copied commands are for default paths and the separate installation keeps its own paths', () => {
  const hint = component('home/StartPanel').split("item.id === 'cli' && (")[1].split('Copy installation command')[0];
  const version = install.split('id="version"')[1].split('</details>')[0];
  assert.match(hint, /This command.*clean machine/);
  assert.match(hint, /Cette commande.*machine sans Registry Stack/);
  assert.match(version, /first.*PATH/);
  assert.match(version, /chaque commande/);
  assert.match(version, /every rstack command/);
  assert.doesNotMatch(version, /Run the command above/);
  assert.match(version, /licence example.*Base Registry Engine/);
  assert.match(install, /If the check fails, leave the services stopped/);
});

test('exercises that need only one component link to the launcher setup', () => {
  const guide = component('products/GuideExercise');
  assert.match(guide, /run\.products\.includes\('breg'\) \? '\/get-started\/#install' : '\/get-started\/#launcher'/);
  const clock = component('explore/Examples').split('id="clock-test"')[1].split('</section>')[0];
  assert.ok(clock.includes('/get-started/#launcher'));
  assert.ok(clock.indexOf('/get-started/#launcher') < clock.indexOf('rstack install evidence'));
});
