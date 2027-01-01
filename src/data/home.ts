import { translator, type Locale } from '../i18n.ts';
import { marketplacePackHref } from '../lib/marketplace-routes.mjs';
import { docs, repository } from './developer.ts';
import { quickstart } from './quickstart.ts';
import type { Launcher } from './launcher.ts';

export const skillHref = '/skills/registry-model/SKILL.md';
export const districtSkillHref = '/skills/registry-district/SKILL.md';
export const notes = repository + '/blob/' + quickstart.release + '/release/notes/' + quickstart.release + '.md';

export const modelStart = {
  init: 'rstack breg init my-register',
  check: 'rstack breg check my-register',
  checkPlan: 'rstack dev check my-register',
  run: 'rstack dev start my-register',
  stop: 'rstack dev stop my-register',
  schema: 'rstack breg init my-register --from publicschema',
} as const;

export function homepage(locale: Locale) {
  const t = translator(locale);
  const headline = t('Build public services and the registers behind them.', 'Créez des services publics et les registres qui les alimentent.');
  const description = t(
    'An open-source platform for public services. Keep official records, review requests and share signed answers with other services.',
    'Une plateforme open source pour tenir vos fiches à jour, examiner les demandes et transmettre des réponses signées à d’autres services publics.',
  );
  const lead = t(
    'An open-source platform for public services. Define records, rules and workflows in configuration files. Build an application or connect one you already run.',
    'Registry Stack est une plateforme open source. Définissez vos fiches, vos règles et vos procédures dans des fichiers de configuration. Créez une application ou connectez celle que vous utilisez déjà.',
  );
  return { headline, description, lead };
}

export function modelBrief(locale: Locale) {
  return translator(locale)(
    'Help me design a register. Ask first what it needs to record and who is responsible for it.\n\nPropose record types, identifiers, fields and relationships. For each role, show what it can read or change. List open policy questions and propose one allowed and one denied test using synthetic data. Wait for my review before editing files.',
    'Aide-moi à concevoir un registre. Demande-moi d’abord ce qu’il doit enregistrer et qui en est responsable.\n\nPropose les types de fiches, les identifiants, les champs et les relations. Indique ce que chaque rôle peut lire ou modifier. Relève les questions à trancher et propose un test d’accès autorisé et un test de refus sur des données fictives. Attends mon accord avant de modifier les fichiers.',
  );
}

export function setup(locale: Locale, active: Launcher | null = null) {
  const t = translator(locale);
  const cli = [quickstart.install, quickstart.path, quickstart.checkInstall].join(' &&\n  ');
  if (locale === 'en' && active) {
    return [
      { id: 'npx', label: 'npx', code: active.breg },
      { id: 'cli', label: 'CLI', code: cli },
      { id: 'claude', label: 'Claude Code', code: active.claude },
      { id: 'codex', label: 'Codex', code: active.codex },
      { id: 'ai', label: 'Skills', code: active.skills },
    ] as const;
  }
  return [
    { id: 'cli', label: 'CLI', code: cli },
    { id: 'example', label: t('Try an example', 'Essayer l’exemple'), code: 'tar -xzf licence.tar.gz &&\n  cd licence/first-step &&\n  rstack dev start .' },
    {
      id: 'ai', label: t('Build with AI', 'Avec l’IA'),
      code: t(
        'Review this licence register. Propose a clerk role with read-only access. Add two tests to journeys.yaml. Reading a licence should return 200 and editing it should return 403. Show the changes before editing any files.',
        'Examinez ce registre des autorisations d’exercer. Proposez un rôle clerk en lecture seule et deux tests dans journeys.yaml. La lecture d’une fiche doit renvoyer 200 et toute tentative de modification doit renvoyer 403. Montrez-moi les changements avant de modifier les fichiers.',
      ),
    },
  ] as const;
}

// Examples describe a few relationships in each model. The listings own
// version compatibility, access, licensing and the complete field lists.
export function starterModels(locale: Locale) {
  const t = translator(locale);
  return [
    {
      id: 'driver-licensing', title: t('Driver licensing', 'Permis de conduire'),
      records: [t('Driver', 'Conducteur'), t('Driving entitlement', 'Droit de conduire')],
      description: t('One driver can hold several entitlements. Each covers a single vehicle category.',
        'Un conducteur peut avoir plusieurs droits de conduire, chacun pour une seule catégorie de véhicule.'),
      question: t('Who can check an entitlement without seeing the driver’s name?',
        'Qui peut vérifier un droit sans voir le nom du conducteur ?'),
    },
    {
      id: 'business-register', title: t('Business registration', 'Immatriculation'),
      records: [t('Organisation', 'Organisation'), t('Registration', 'Immatriculation'), t('Filing', 'Dépôt')],
      description: t('An organisation can hold several registrations. Keep supporting documents in separate filings.',
        'Une organisation peut avoir plusieurs immatriculations. Les justificatifs font l’objet de dépôts distincts.'),
      question: t('Who can correct the name while keeping every registration intact?',
        'Qui peut corriger le nom en conservant toutes les immatriculations ?'),
    },
    {
      id: 'education-institutions', title: t('Education providers', 'Établissements scolaires'),
      records: [t('Provider', 'Prestataire'), t('Teaching site', 'Site'), t('Authorisation', 'Autorisation')],
      description: t('A provider teaches at a site. An authorisation records which activity the provider may offer there.',
        'Un prestataire enseigne sur un site. Une autorisation précise quelle activité il peut y proposer.'),
      question: t('Which authority issues the authorisation for each site?', 'Quelle autorité délivre l’autorisation pour chaque site ?'),
    },
  ].map(model => ({ ...model, href: marketplacePackHref(model.id) }));
}

export const pillars = [
  {
    key: 'code', label: 'Rules in files, tests in Git',
    summary: 'Version the rules alongside your application.',
    title: 'See what changes before you deploy.',
    detail: 'Define record types, relationships and access rules in YAML configuration files. Review changes in Git and run the same tests on a colleague’s machine.',
    href: '/get-started/#customize', link: 'Explore a registry model',
  },
  {
    key: 'governance', label: 'Access and approval rules',
    summary: 'Decide who can read, change and approve.',
    title: 'Give staff the final say on corrections.',
    detail: 'Choose which changes need review. Casework records the officer’s decision. The register checks its own rules before applying a correction and keeps the change history.',
    href: '/products/casework/', link: 'See how review works',
  },
  {
    key: 'sovereignty', label: 'Your servers, your PostgreSQL',
    summary: 'Keep control of your data and infrastructure.',
    title: 'Run it where you choose.',
    detail: 'Run only the components you need. Connect an existing register through an API or host a new one on PostgreSQL. You choose where the data lives and who operates the service.',
    href: '/self-hosting/', link: 'Plan your deployment',
  },
  {
    key: 'ai', label: 'Works with your coding assistant',
    summary: 'Draft a register with your coding assistant.',
    title: 'Put a policy change to the test.',
    detail: 'Ask your coding assistant to propose a case that should pass and one that should fail. Check both with the register owner. The service runs without an AI model.',
    href: '/ai/', link: 'Try it with your assistant',
  },
] as const;

// Each excerpt is a contiguous block from the pinned licensing project.
// Change the starting line with the excerpt when updating the release.
const projectPath = quickstart.release + '/products/platform/examples/licensing/';
const licensingSource = repository + '/tree/' + projectPath;

function licensingExcerpt(file: string, first: number, code: string, question: string) {
  const last = first + code.split('\n').length - 1;
  return {
    file, code,
    href: repository + '/blob/' + projectPath + file + '#L' + first + '-L' + last,
    prompt: `Use the licensing example at ${licensingSource}. If you cannot find it in this workspace, ask me to open it first.\n\nRead ${file}. ${question}\n\nUse synthetic data. Wait for my review before editing files.`,
  };
}

export const licensing = {
  source: licensingSource,
  guide: docs + 'configure/run-a-project-with-rstack-dev/#run-several-products-together',
  steps: [
    {
      key: 'model', label: 'Data model',
      ...licensingExcerpt('registry/registry.yaml', 23, `fields:
  - id: reference
    type: string
    required: true
    minimumLength: 1
    maximumLength: 80
    classification: internal
  - id: profession
    type: string
    required: true
    minimumLength: 1
    maximumLength: 80
    classification: internal`,
        'Propose a test for a missing profession and one for a reference over 80 characters. Explain which constraints each test covers.'),
      note: 'Each licence application needs a reference and a profession. Both are strings of up to 80 characters.',
    },
    {
      key: 'access', label: 'Access rules',
      ...licensingExcerpt('registry/registry.yaml', 51, `auditor:
  principalClaim: registry_principal
  actorKind: human
  requesterClients: [licensing-auditor]
  requiredScopes: ["licensing:audit"]
  permissions:
    records:
      - recordType: application
        operations: [get]
        readableFields: [reference]
        rowBoundaries:
          - field: reference
            claim: application_reference
            operator: equals`,
        'Check service.yaml and dev.yaml for an auditor role and test identity. Identify any missing setup, then propose tests for a hidden profession and a mismatched application reference.'),
      note: 'An auditor can read the reference only if it matches the one in their token. The profession stays hidden.',
    },
    {
      key: 'approval', label: 'Approval rules',
      ...licensingExcerpt('casework/casework.yaml', 26, `reviewPolicies:
  licensing-approval:
    version: "1"
    purpose: approval
    context:
      mode: submitted
    stages:
      - id: review
        queue: applications
        decidingProfiles: [reviewer]
        requiredApprovals: 1
        excludeInitiator: true`,
        'In dev-journeys.yaml, who sends the review request and who is named as its initiator? Propose two tests.\n1. An independent reviewer approves the application.\n2. The same reviewer tries to approve a request they initiated.\nExplain what each test should check.'),
      note: 'The rule requires one reviewer. With excludeInitiator set to true, the applicant cannot approve their own request, even if they have the reviewer role.',
    },
    {
      key: 'tests', label: 'Tests',
      ...licensingExcerpt('dev-journeys.yaml', 118, `- id: read-approval
  product: casework
  as: intake
  method: GET
  path: "/v1/review-requests/{{request}}/result"
  expect:
    status: 200
    json:
      /subject/id: "{{application}}"
      /status: approved
      /outcome: approved`,
        'Trace how the test connects the approval to the original application ID. Propose a negative test for a decision that refers to a different application.'),
      note: 'The test checks that the approval refers to the application the register stored. The example stops before a licence is issued.',
    },
  ],
} as const;
