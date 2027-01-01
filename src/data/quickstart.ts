import type { Locale } from '../i18n';

// The published installer embeds its release. Keep it and the example files
// on the same tag, even when GitHub's latest release changes.
const release = 'v0.63.0';
// Keep archived examples honest when the current release changes.
export const captureRelease = 'v0.63.0-dev';
const source = 'https://github.com/registrystack/registry-stack';
const docs = 'https://docs.registrystack.org';

const installLauncher = `curl -fsSLO ${source}/releases/download/${release}/rstack-install.sh &&
  bash rstack-install.sh`;

const installLauncherVerified = `bash rstack-${release}-install.sh --asset-dir "$PWD"`;
const version = 'rstack breg --version';

export const quickstart = {
  release,
  installLauncherVerified,
  installVerified: installLauncherVerified + ' breg',
  installLauncher,
  install: installLauncher + ' breg',
  // The installer leaves shell profiles alone. Update only the current session.
  path: 'export PATH="$HOME/.local/bin:$PATH"',
  version,
  checkLauncher: 'rstack --version &&\n  rstack doctor',
  checkInstall: `rstack --version &&\n  ${version} &&\n  rstack doctor`,
  init: 'rstack breg init contacts',
  enter: 'cd contacts',
  start: 'rstack dev start',
  initExtension: 'rstack breg init district',
  enterExtension: 'cd district',
  apply: 'git apply --check ../extension.patch &&\n  git apply ../extension.patch',
  check: 'rstack --format json breg check . &&\n  rstack breg explain access . &&\n  rstack dev check .',
  startExtension: 'rstack --format json dev start',
  list: 'rstack breg list contacts --as editor\nrstack breg list contacts --as foreign-editor',
  status: 'rstack dev status .',
  stop: 'rstack dev stop',
} as const;

// Unversioned pages redirect to renamed components as new releases ship.
export const exampleDocs = (href: string) => href.replace(docs + '/', docs + '/v/' + release.slice(1) + '/');

export const guides = {
  assets: `${source}/releases/tag/${release}`,
  limitations: `${docs}/explanation/known-limitations/`,
  verify: exampleDocs(docs + '/operate/advanced/check-a-release/'),
  starter: `${source}/tree/${release}/products/breg/examples/minimal`,
  tutorial: `${docs}/tutorials/first-breg/`,
  changeEmail: `${docs}/tutorials/change-a-registry-with-an-action/`,
  access: `${docs}/configure/breg-access/`,
  schemaTest: `${docs}/configure/breg-journeys/#run-a-schema-test`,
  recovery: `${docs}/configure/run-a-project-with-rstack-dev/#when-a-run-fails`,
} as const;

export const districtPatchHref = '/examples/district/extension.patch';

export const districtBrief = (locale: Locale) => locale === 'fr'
  ? `Travaille sur cet annuaire BReg ${release} encore jamais démarré. Propose un diff unifié pour ces deux fichiers uniquement. Ne démarre aucun service.

Dans registry.yaml, ajoute au contact un champ extension facultatif de type string, de 1 à 8 caractères, classé internal. Ajoute-le aux listes readableFields et writableFields de directory-editor. Conserve la règle rowBoundaries et tous les autres droits.

Dans dev-journeys.yaml, fais créer le contact avec le poste "042" par editor (201). Vérifie que ce même agent lit "042" (200). Ajoute une lecture du même identifiant par foreign-editor et attends 404 avec le code resource.not-found.`
  : `Use this fresh, unstarted BReg ${release} directory. Propose a unified diff for these two files only. Do not start any services.

In registry.yaml, add an optional extension field to contact. Use type string, 1 to 8 characters, classification internal. Add it to readableFields and writableFields for directory-editor. Keep rowBoundaries and all other permissions unchanged.

In dev-journeys.yaml, have editor create the contact with extension "042" (201). Check that editor reads back "042" (200). Add a read of the same ID as foreign-editor and expect 404 with code resource.not-found.`;
