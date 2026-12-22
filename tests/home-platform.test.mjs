import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { standards } from '../src/data/interoperability.ts';
import { quickstart } from '../src/data/quickstart.ts';
import { homepage, setup, skillHref, districtSkillHref, modelStart, starterModels } from '../src/data/home.ts';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('the English homepage leads with building public services and the registers behind them', () => {
  const { headline, description } = homepage('en');
  assert.equal(headline, 'Build public services and the registers behind them.');
  assert.match(description, /REST API/);
  assert.match(description, /records, access and approvals/i);
  assert.match(description, /history of changes/i);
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

test('model choice and AI stay available after the introduction', () => {
  assert.equal(homepage('fr').headline, 'Infrastructure open source pour les registres publics.');
  for (const lang of ['en', 'fr']) {
    const copy = homepage(lang);
    if (lang === 'fr') {
      assert.match(copy.description, /assistant.*IA/);
      assert.match(copy.description, /modèle.*[Cc]atalogue/);
      assert.deepEqual(setup(lang).map(entry => entry.id), ['cli', 'schema', 'claude', 'codex', 'ai']);
      assert.equal(setup(lang)[0].code, 'rstack breg init my-register');
      assert.equal(setup(lang)[1].code, 'rstack breg init my-register --from publicschema');
    }
    assert.equal(modelStart.check, 'rstack breg check my-register');
    assert.equal(modelStart.run, 'rstack dev start my-register');
    assert.equal(modelStart.stop, 'rstack dev stop my-register');
    for (const entry of setup(lang)) assert.doesNotMatch(entry.code, /dev start|district|042/i, 'let developers define the model before running an example');
  }
  assert.ok(setup('en').some(item => item.id === 'ai'));
  assert.ok(read('src/components/learn/GetStarted.astro').includes('id="marketplace"') ||
    read('src/components/learn/ModelStart.astro').includes('id="marketplace"'));
  assert.equal(new Set(standards.map(row => row.href)).size, standards.length);
  for (const standard of standards) assert.match(standard.href, /^https:\/\/docs\.registrystack\.org\/reference\/standards\/#.+/);
});

test('the English first install works before rstack is on PATH and never creates a project', () => {
  const choices = setup('en');
  assert.deepEqual(choices.map(entry => entry.label), ['CLI', 'Claude Code', 'Codex', 'Skills']);
  const install = choices[0].code;
  assert.equal(install, quickstart.install + ' &&\n  export PATH="$HOME/.local/bin:$PATH"');
  assert.doesNotMatch(install, /--all|breg init|dev start/);
  const run = outcome => spawnSync('bash', ['-c', `
    curl() { return ${outcome}; }
    bash() { printf '%s\\n' "$*"; }
    ${install} && printf '%s' "$PATH"
  `], { encoding: 'utf8', env: { HOME: '/example', PATH: process.env.PATH } });
  const ok = run(0);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.stdout, 'rstack-install.sh breg\n/example/.local/bin:' + process.env.PATH);
  const failed = run(22);
  assert.equal(failed.status, 22);
  assert.equal(failed.stdout, '', 'do not execute an existing installer after a failed download');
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

test('the assistant commands initialise a new model and place only the chosen skill in it', () => {
  for (const [id, folder] of [['codex', '.agents'], ['claude', '.claude']]) {
    const entry = setup('en').find(item => item.id === id);
    assert.doesNotMatch(entry.code, /\bcd\b/, 'repeating the snippet should stay in the original directory');
    assert.equal(entry.code, setup('fr').find(item => item.id === id).code);
    const output = 'my-register/' + folder + '/skills/registry-model/SKILL.md';
    // Stand in for the CLI and fetcher without contacting an agent or the network.
    const cwd = mkdtempSync(join(tmpdir(), 'registry-home-'));
    const run = command => spawnSync('bash', ['-c', `
      rstack() { [[ "$*" == "breg init my-register" ]] && mkdir my-register; }
      curl() {
        [[ "$1" == "-fsSL" && "$2" == "--create-dirs" && "$3" == "-o" && "$5" == "https://registrystack.org${skillHref}" ]] || exit 43
        mkdir -p "$(dirname "$4")" && printf '%s' "download" > "$4"
      }
      ${command}`], { cwd, encoding: 'utf8' });
    try {
      const start = run(entry.code);
      assert.equal(start.status, 0, start.stderr);
      assert.equal(readFileSync(join(cwd, output), 'utf8'), 'download');
      assert.equal(existsSync(join(cwd, folder)), false);
      writeFileSync(join(cwd, output), 'keep me');
      const again = run(entry.code);
      assert.notEqual(again.status, 0);
      assert.match(again.stderr, /exists/);
      assert.equal(readFileSync(join(cwd, output), 'utf8'), 'keep me');
    } finally {
      // Only the directory allocated above belongs to this test.
      rmSync(cwd, { recursive: true });
    }
  }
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
  assert.match(llms, /\[Home\][^\n]*[Ii]nstall[^\n]*suspended[^\n]*licence/);
  assert.doesNotMatch(llms, /\[Home\][^\n]*district/);
  assert.ok(llms.includes(homepage('en').headline));
  assert.doesNotMatch(llms.split('## Choose a starting point')[0], /Marketplace/);
  assert.match(llms, /\/ai\/#approval\).*propos.*test/i);
  assert.ok(llms.includes(skillHref));
  for (const anchor of ['standards', 'integrations']) assert.ok(llms.includes('registrystack.org/#' + anchor));
  assert.ok(llms.includes('/get-started/#marketplace'));
});
