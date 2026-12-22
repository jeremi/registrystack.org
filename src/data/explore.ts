import { translator, type Locale } from '../i18n.ts';

export const docs = 'https://docs.registrystack.org';
const tutorial = (slug: string) => `${docs}/tutorials/${slug}/`;

// The starter uses 14 October 2008. Keep the birthday and both expected values
// fixed when moving the observations from Bangkok to Manila.
export const clockCases = [
  { id: 'boundary-before-manila-midnight', observedAt: '2026-10-13T15:59:59Z', expected: false },
  { id: 'boundary-at-manila-midnight', observedAt: '2026-10-13T16:00:00Z', expected: true },
] as const;

export const clockTest = `export REGISTRY_STACK_POSTURE=development
rstack evidence test . --target local-target.yaml --deny-warnings`;

export function examples(locale: Locale) {
  const t = translator(locale);
  return [
    {
      id: 'age-check', href: tutorial('first-evidence-assertion'), group: 'source', docker: false,
      title: t('Check an applicant’s age', 'Vérifier l’âge du demandeur'),
      result: t('Verify a signed yes or no. Try a missing record and check for “unavailable”.',
        'Vérifiez la signature d’une réponse positive ou négative. Sans fiche, la réponse est indisponible.'),
      needs: 'rstack · Registry Evidence',
    },
    ...(locale === 'fr' ? [
      {
        id: 'contacts', href: '/get-started/#start', group: 'register', docker: true,
        title: 'Créer un annuaire',
        result: 'Consultez l’annuaire avec les comptes de deux agents de districts différents. L’un voit la fiche, l’autre obtient une liste vide.',
        needs: 'rstack · BReg · Docker',
      },
      {
        id: 'directory', href: '/ai/', group: 'register', docker: true,
        title: 'Ajouter un numéro de poste',
        result: 'Modifiez l’annuaire à la main ou avec une IA. Seul l’agent du district concerné peut consulter la fiche.',
        needs: 'rstack · BReg · Docker',
      },
    ] : [
      {
        id: 'time-zone', href: '#midnight', group: 'source', docker: false,
        title: 'Test a time zone rule',
        result: 'An office counts a person as 18 from midnight in Manila. Change the time zone in an age check and watch its test pass.',
        needs: 'rstack · Registry Evidence',
      },
    ]),
    {
      id: 'source-api', href: tutorial('connect-an-institution-source'), group: 'source', docker: false,
      title: t('Connect an existing API', 'Interroger une API existante'),
      result: t('Read a FHIR operation from OpenAPI. Verify a coverage status against a simulated health service.',
        'Repérez une opération FHIR dans OpenAPI. Vérifiez la couverture maladie auprès d’un service de santé simulé.'),
      needs: 'Evidence · Python 3 · tar · jq · Internet',
    },
    {
      id: 'review-task', href: tutorial('first-casework'), group: 'review', docker: true,
      title: t('Decide a review request', 'Statuer sur une demande'),
      result: t('Take the task as a reviewer. The application that requested the review can read your decision but cannot claim the task.',
        'Prenez le dossier en charge. L’application à l’origine de la demande peut lire votre décision, mais le dossier ne peut pas lui être attribué.'),
      needs: 'Casework · Docker · jq · curl',
    },
    {
      id: 'notice', href: '#review', group: 'review', docker: true,
      title: t('Send an approval notice', 'Envoyer un avis d’approbation'),
      result: t('Follow a review across four services. See why an approved application can still produce no email.',
        'Suivez le dossier dans quatre services. Dans quels cas l’approbation ne déclenche-t-elle aucun courriel ?'),
      needs: 'Docker 24+ · Python 3.11+ · psql',
    },
    {
      id: 'letter', href: tutorial('first-render-document'), group: 'output', docker: false,
      title: t('Render the same letter twice', 'Produire deux fois la même lettre'),
      result: t('Compare a PDF made offline with the one returned over HTTP. Every byte should match.',
        'Comparez le PDF produit hors ligne à celui reçu par HTTP. Les deux fichiers doivent être identiques à l’octet près.'),
      needs: 'Render · curl · jq · OpenSSL · TCP 64123',
    },
    {
      id: 'messages', href: tutorial('first-messaging'), group: 'output', docker: true,
      title: t('Test SMS and email', 'Tester les SMS et les courriels'),
      result: t('Inspect the simulated SMS delivery status and open the email in your local Mailpit inbox.',
        'Consultez le statut du SMS simulé et ouvrez le courriel dans votre boîte locale Mailpit.'),
      needs: 'Messaging · Docker · curl · jq',
    },
    {
      id: 'booking', href: tutorial('first-scheduling'), group: 'booking', docker: false,
      title: t('Close a booking counter', 'Fermer un guichet'),
      result: t('Take one station out of service and see which appointment request runs out of capacity.',
        'Fermez l’un des guichets et vérifiez quelle demande de rendez-vous échoue faute de place.'),
      needs: 'schedulingctl · curl',
    },
    {
      id: 'erasure', href: tutorial('first-documents'), group: 'output', docker: false,
      title: t('Test a document retention rule', 'Tester la conservation des documents'),
      result: t('Set the delay before erasure to zero. See why the policy check refuses the change.',
        'Ramenez le délai d’effacement à zéro et vérifiez pourquoi le contrôle refuse la modification.'),
      needs: 'documentsctl · curl',
    },
  ];
}

// Use the same request in the home comparison and the complete programs.
export const directoryReads = {
  node: `const page = await client.listRecords('contacts', {
  accessProfile: PROFILE,
});`,
  python: `page = client.list_records("contacts", access_profile=PROFILE)`,
} as const;

// These compact read programs use the connection modules from the client tutorial.
// Keep its sample output alongside the programs when the tutorial changes.
export const contactPrograms = {
  node: `import { PROFILE, client, contract } from './registry.mjs';

console.log(
  contract.registryIdentifier,
  'version', contract.registryVersion,
);
${directoryReads.node}
const contacts = page.value.items.map(r => r.domainData);
const byName = (a, b) => a.name.localeCompare(b.name);
for (const { name, email } of contacts.toSorted(byName)) {
  console.log(name, email);
}`,
  python: `from registry import PROFILE, client, contract

print(
    contract.registry_identifier,
    "version", contract.registry_version
)
${directoryReads.python}
contacts = [r["domainData"] for r in page["value"]["items"]]
for row in sorted(contacts, key=lambda r: r["name"]):
    print(row["name"], row["email"])`,
} as const;

export const contactOutput = `local-directory version 0.1.0
Example contact contact@example.test
Moving contact new@example.test
Registered contact registered@example.test`;

export const sdkChoices = [
  { id: 'python', name: 'Python', version: '3.11+', pkg: 'registry-stack-client' },
  { id: 'node', name: 'Node.js', version: '24.11+', pkg: '@registrystack/client-node' },
  { id: 'rust', name: 'Rust', version: '1.95+', pkg: 'registry-breg-client' },
  { id: 'typescript', name: 'TypeScript', version: 'Fetch + WebCrypto', pkg: '@registrystack/client' },
] as const;

// `native` covers the unified packages. The Rust one includes Registry Render.
// The Python and Node.js ones leave it out.
export const apiReferences = [
  { name: 'Base Registry Engine', path: 'breg-api', native: 'all', typescript: 'generate' },
  { name: 'Registry Evidence', path: 'apis/registry-evidence', native: 'all', typescript: 'module' },
  { name: 'Registry Casework', path: 'apis/registry-casework', native: 'all', typescript: 'module' },
  { name: 'Registry Coordinator', path: 'apis/registry-coordinator', native: 'all', typescript: 'server' },
  { name: 'Registry Messaging', path: 'apis/registry-messaging', native: 'all', typescript: 'server' },
  { name: 'Registry Scheduling', path: 'apis/registry-scheduling', native: 'all', typescript: 'module' },
  { name: 'Registry Discovery', path: 'apis/discovery', native: 'all', typescript: 'module' },
  { name: 'Registry Document Store', path: 'apis/registry-documents', native: 'none', typescript: 'module' },
  { name: 'Registry Render', path: 'apis/render', native: 'rust', typescript: 'server' },
  { name: 'Registry Adapter', path: 'adapter-effective-contract', native: 'none', typescript: 'sample' },
] as const;
