import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { standards } from '../src/data/interoperability.ts';
import { quickstart } from '../src/data/quickstart.ts';
import { homepage, setup, skillHref, districtSkillHref, modelStart, starterModels } from '../src/data/home.ts';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('the English homepage leads with building public services and the registers behind them', () => {
  const { headline, description } = homepage('en');
  assert.equal(headline, 'Build public services and the registers behind them.');
  assert.match(description, /open-source platform/i);
  assert.match(description, /official records.*review requests.*other services/i);
  assert.doesNotMatch(description, /YAML|\bconfig\b|Marketplace/i);
  assert.ok(description.length <= 165, 'keep the description usable in search results');
});

test('a private preview tells readers which tools require GitHub access', () => {
  const panel = read('src/components/home/StartPanel.astro');
  assert.match(panel, /active\?\.preview && <span class="access">[^<]*npx and skills/i);
  assert.match(panel, /data-active="cli"\] \.access \{ visibility: hidden/);
});

test('the English social card uses a self-contained three-layer stack', () => {
  const art = read('scripts/registry-stack.svg');
  assert.match(art, /<svg\b[^>]*viewBox=/);
  assert.equal(art.match(/<use href="#sheet" fill="url\(/g)?.length, 3);
  assert.doesNotMatch(art, /<(?:image|script|foreignObject|animate\w*)\b|href="(?!#)|@keyframes/i);
  for (const [, id] of art.matchAll(/(?:url\(#|href="#)([\w-]+)/g)) {
    assert.ok(art.includes('id="' + id + '"'), 'missing SVG definition ' + id);
  }
});

test('the French opening explains what developers can build and connect', () => {
  const { headline, description, lead } = homepage('fr');
  assert.equal(headline, 'Créez des services publics et les registres qui les alimentent.');
  assert.match(description, /open source/);
  assert.match(description, /fiches.*demandes.*réponses signées/);
  assert.ok(description.length <= 165);
  assert.match(lead, /fichiers de configuration/);
  assert.match(lead, /application.*déjà|application existante/);
  assert.doesNotMatch(lead + description, /catalogue|assistant|licence professionnelle/i);
});

test('the model guide and the standards directory remain accessible', () => {
  assert.equal(modelStart.check, 'rstack breg check my-register');
  assert.equal(modelStart.run, 'rstack dev start my-register');
  assert.equal(modelStart.stop, 'rstack dev stop my-register');
  for (const lang of ['en', 'fr']) {
    assert.ok(setup(lang).some(item => item.id === 'ai'));
    for (const entry of setup(lang).filter(item => item.id !== 'example')) assert.doesNotMatch(entry.code, /dev start|district|042/i);
  }
  assert.ok(read('src/components/learn/GetStarted.astro').includes('id="marketplace"') ||
    read('src/components/learn/ModelStart.astro').includes('id="marketplace"'));
  assert.equal(new Set(standards.map(row => row.href)).size, standards.length);
  for (const standard of standards) assert.match(standard.href, /^https:\/\/docs\.registrystack\.org\/reference\/standards\/#.+/);
});

test('the English first install works before rstack is on PATH and never creates a project', () => {
  const choices = setup('en');
  assert.deepEqual(choices.map(entry => entry.label), ['CLI', 'Try an example', 'Build with AI']);
  const install = choices[0].code;
  assert.equal(install, [quickstart.install, quickstart.path, 'rstack --version', 'rstack breg --version', 'rstack doctor'].join(' &&\n  '));
  assert.doesNotMatch(install, /--all|breg init|dev start/);
  const run = outcome => spawnSync('bash', ['-c', `
    curl() { return ${outcome}; }
    bash() { printf '%s\\n' "$*"; }
    rstack() { printf 'rstack %s\\n' "$*"; }
    ${install} && printf '%s' "$PATH"
  `], { encoding: 'utf8', env: { HOME: '/example', PATH: process.env.PATH } });
  const ok = run(0);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.stdout, 'rstack-install.sh breg\nrstack --version\nrstack breg --version\nrstack doctor\n/example/.local/bin:' + process.env.PATH);
  const failed = run(22);
  assert.equal(failed.status, 22);
  assert.equal(failed.stdout, '', 'do not execute an existing installer after a failed download');
});

test('the trial uses the first project and keeps AI optional', () => {
  const [, trial, ai] = setup('en');
  assert.equal(trial.id, 'example');
  assert.equal(trial.code, 'tar -xzf licence.tar.gz &&\n  cd licence/first-step &&\n  rstack dev start .');
  assert.ok(existsSync(new URL('../examples/first-step/dev.yaml', import.meta.url)));
  assert.match(ai.code, /licence/i);
  assert.match(ai.code, /review/i);
  assert.doesNotMatch(ai.code, /plugin install/);
});

test('all pages offer the same component guides in menus and search', () => {
  for (const name of ['SiteHeader', 'SiteFooter', 'SiteSearch']) {
    const source = read('src/components/' + name + '.astro');
    assert.match(source, /platformParts/);
    assert.doesNotMatch(source, /usesPlatform|productsFr|frenchProducts/);
  }
});

test('the architecture and licence download present 0.63 as the current Beta in both languages', () => {
  const section = read('src/components/home/WhatIs.astro');
  assert.doesNotMatch(section, /0\.63 preview|Préversion 0\.63|earlier names|anciens noms/);
  assert.match(section, /quickstart\.release/);
});

test('the four groups distinguish the five licence components and the separate Flow preview', async () => {
  const { platformParts } = await import('../src/data/platform.ts');
  assert.deepEqual([...new Set(platformParts.map(p => p.group))], ['records', 'services', 'connect', 'publish']);
  assert.equal(new Set(platformParts.map(p => p.key)).size, 11);
  assert.deepEqual(platformParts.filter(p => p.example).map(p => p.key).sort(),
    ['base-registry', 'casework', 'evidence-gateway', 'messaging', 'render']);
  assert.deepEqual(platformParts.filter(p => p.group === 'publish').map(p => p.name), ['Registry Manifest', 'Registry Discovery']);
  assert.equal(platformParts.find(p => p.key === 'flow').href, '/products/flow/');
  for (const p of platformParts) {
    assert.doesNotMatch(p.name, /Coordinator|Scheduling|Messaging|Render|Gateway/);
    assert.ok(p.href && p.name);
  }
  for (const name of ['Registry Booking', 'Registry Document Generation', 'Registry Notifications', 'Registry Evidence']) {
    assert.ok(platformParts.some(p => p.name === name), name);
  }
});

test('the plain project skill stays inside the published artificial district exercise', () => {
  const body = read('public' + districtSkillHref);
  assert.ok(districtSkillHref.endsWith('/registry-district/SKILL.md'));
  assert.ok(body.startsWith('---\nname: registry-district\n'));
  assert.ok(body.includes(quickstart.release));
  for (const check of ['registry.yaml', 'dev-journeys.yaml', 'rowBoundaries', 'foreign-editor', '042', '404', 'resource.not-found']) {
    assert.ok(body.includes(check), check);
  }
});

test('French readers can follow the same licence through the examples, the starter and the AI prompt', () => {
  const page = name => readFileSync(new URL('../src/components/' + name + '.astro', import.meta.url), 'utf8');
  const panel = page('home/StartPanel');
  assert.match(panel, /#licence-start/);
  assert.match(panel, /#licence-brief/);
  assert.match(page('home/Screens'), /localizedPath\('\/examples\/#run', locale\)/);
  assert.match(page('products/BregExercise'), /#licence-brief/);
  assert.doesNotMatch(page('home/Applications'), /Autre exercice sur un annuaire|d’Amina \(en anglais\)/);
});

test('French developers can install and run the same example, then ask for the same read-only role', () => {
  const choices = setup('fr');
  assert.deepEqual(choices.map(entry => entry.id), ['cli', 'example', 'ai']);
  const [install, trial, ai] = choices;
  assert.equal(install.code, setup('en')[0].code);
  assert.equal(trial.code, setup('en')[1].code);
  assert.match(ai.code, /clerk.*lecture seule/);
  assert.match(ai.code, /journeys\.yaml.*200.*403/);
  assert.match(ai.code, /avant de modifier/);
});

test('both homepages use the same licence and applications with stable step names', async () => {
  const { tour } = await import('../src/data/licence-tour.ts');
  const { tourFr, platformGroupsFr, filmTranscriptFr } = await import('../src/data/fr/home.ts');
  const { platformGroups } = await import('../src/data/platform.ts');
  const { introFilm } = await import('../src/data/media.ts');
  assert.deepEqual(Object.keys(tourFr), Object.keys(tour));
  assert.deepEqual(Object.keys(platformGroupsFr), platformGroups.map(group => group.key));
  assert.match(tourFr.request.title, /levée de la suspension/);
  assert.match(tourFr.review.body, /collègue|registre/);
  assert.match(tourFr.record.body, /fiche/);
  assert.match(tourFr.record.body, /lève la suspension/);
  assert.match(read('src/components/home/Screens.astro'), /SUR-0042 est-elle en vigueur/);
  assert.match(tourFr.answer.title, /service de l’urbanisme/);
  assert.match(tourFr.letter.body, /test/);
  assert.doesNotMatch(JSON.stringify(tourFr), /licence professionnelle|[—;]/i);
  assert.equal(filmTranscriptFr.length, introFilm.transcript.length);
  assert.match(filmTranscriptFr.join(' '), /Solmara.*fictif.*Casework.*PDF/);
});

test('the model browser points to the marketplace listings and distinguishes each record from its relationship', () => {
  assert.deepEqual(starterModels('en').map(model => model.id), ['driver-licensing', 'business-register', 'education-institutions']);
  for (const lang of ['en', 'fr']) {
    for (const model of starterModels(lang)) {
      assert.ok(model.title && model.description);
      assert.equal(new Set(model.records).size, model.records.length);
      assert.ok(model.records.length >= 2);
      assert.equal(model.href, 'https://marketplace.registrystack.org/packs/' + model.id + '/');
    }
  }
});

test('the English page leads with the product and keeps guided exercises downstream', async () => {
  const { pillars, licensing } = await import('../src/data/home.ts');
  assert.deepEqual(pillars.map(item => item.label), [
    'Rules in files, tests in Git', 'Access and approval rules', 'Your servers, your PostgreSQL',
    'Works with your coding assistant',
  ]);
  assert.deepEqual(pillars.map(item => item.key), ['code', 'governance', 'sovereignty', 'ai']);
  for (const item of pillars) {
    assert.ok(item.title && item.summary && item.detail, item.key);
    assert.match(item.href, /^\/(?:ai|get-started|products|self-hosting)\//);
  }
  assert.match(pillars[0].detail, /YAML/);
  assert.match(pillars[1].detail, /review/i);
  assert.match(pillars[2].detail, /existing/i);
  assert.match(pillars[3].detail, /without (?:an )?AI/);
  assert.match(licensing.source, new RegExp('/' + quickstart.release + '/products/platform/examples/licensing/'));
  assert.match(licensing.guide, /run-a-project-with-rstack-dev\/#run-several-products-together$/);
});

test('the four licensing excerpts show fields, the auditor boundary, a separate approver and a checked outcome', async () => {
  const { licensing } = await import('../src/data/home.ts');
  assert.deepEqual(licensing.steps.map(item => item.label), ['Data model', 'Access rules', 'Approval rules', 'Tests']);
  const [model, access, approval, tests] = licensing.steps;
  for (const field of ['reference', 'profession']) {
    assert.ok(model.code.includes('- id: ' + field + '\n    type: string\n    required: true'));
  }
  assert.match(model.code, /minimumLength: 1\s+maximumLength: 80/);
  assert.match(access.code, /auditor:[\s\S]*operations: \[get\][\s\S]*readableFields: \[reference\]/);
  assert.match(access.code, /field: reference\s+claim: application_reference\s+operator: equals/);
  assert.match(approval.code, /decidingProfiles: \[reviewer\]\s+requiredApprovals: 1\s+excludeInitiator: true/);
  assert.match(approval.prompt, /dev-journeys\.yaml/);
  assert.match(approval.prompt, /independent reviewer/i);
  assert.match(approval.prompt, /initiator/i);
  assert.match(approval.prompt, /[Pp]ropose.*test/);
  assert.match(approval.prompt, /\n1\. .*reviewer.*\n2\. .*reviewer/);
  assert.match(approval.prompt, /Wait for my review before editing/);
  assert.match(tests.code, /expect:[\s\S]*\/subject\/id: "{{application}}"[\s\S]*\/status: approved/);
  assert.doesNotMatch(tests.code, /issued/);
  assert.equal(new Set(licensing.steps.map(step => step.prompt)).size, 4);
  assert.match(access.prompt, /service\.yaml.*dev\.yaml/);
  assert.match(access.prompt, /auditor.*(?:identity|role)/i);
  for (const step of licensing.steps) {
    assert.ok(step.prompt.includes(licensing.source), step.key + ' identifies the correct project outside the website');
    assert.ok(step.prompt.includes(step.file), step.key);
    assert.match(step.prompt, /ask me to open/i);
    assert.ok(step.note.length > 0);
    assert.ok(step.href.startsWith(licensing.source.replace('/tree/', '/blob/') + step.file + '#L'));
    const [, first, last] = step.href.match(/#L(\d+)-L(\d+)$/);
    assert.equal(Number(last) - Number(first) + 1, step.code.split('\n').length);
  }
});

test('the home and skills entries describe the published developer routes', () => {
  const llms = read('src/data/llms.txt');
  const install = llms.split('\n').find(line => line.includes('/get-started/#install)'));
  assert.match(install, /rstack --version.*rstack breg --version.*rstack doctor.*Publisher: checked/);
  const review = llms.split('\n').find(line => line.includes('#run-several-products-together)'));
  assert.match(review, /products\/platform\/examples\/licensing.*approval.*licence-register.*history/);
  assert.match(llms, /\[Home\][^\n]*what Registry Stack is[^\n]*install/i);
  assert.match(llms, /\[Home\][^\n]*#screens[^\n]*#example/);
  assert.doesNotMatch(llms, /\[Home\][^\n]*district/);
  assert.ok(llms.includes(homepage('en').headline));
  assert.doesNotMatch(llms.split('## Choose a starting point')[0], /Marketplace/);
  assert.match(llms, /\/ai\/\).*clerk.*test/i);
  assert.ok(llms.includes(skillHref));
  for (const anchor of ['standards', 'integrations']) assert.ok(llms.includes('registrystack.org/#' + anchor));
  assert.ok(llms.includes('/get-started/#marketplace'));
});
