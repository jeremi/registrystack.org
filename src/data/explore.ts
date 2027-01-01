import { translator, type Locale } from '../i18n.ts';
import { quickstart } from './quickstart.ts';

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
        id: 'directory', href: '/ai/#brief', group: 'register', docker: true,
        title: 'Ajouter un numéro de poste',
        result: 'Modifiez l’annuaire à la main ou avec une IA. Seul l’agent du district concerné peut consulter la fiche.',
        needs: 'rstack · BReg · Docker',
      },
    ] : []),
    {
      id: 'time-zone', href: '#midnight', group: 'source', docker: false,
      title: t('Test a time zone rule', 'Tester le calcul de l’âge à minuit'),
      result: t('An office counts a person as 18 from midnight in Manila. Change the time zone in an age check and watch its test pass.',
        'À Manille, le service retient la date locale pour calculer l’âge. Corrigez le fuseau horaire et vérifiez que le test passe dès minuit.'),
      needs: 'rstack · Registry Evidence',
    },
    {
      id: 'source-api', href: tutorial('connect-an-institution-source'), group: 'source', docker: false,
      title: t('Connect an existing API', 'Interroger une API existante'),
      result: t('Find a FHIR operation in OpenAPI. Verify a coverage status using a public test server with fictional data.',
        'Repérez une opération FHIR dans OpenAPI. Vérifiez la couverture maladie à partir des données fictives d’un serveur de test public.'),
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
      id: 'notice', href: '#review', group: 'review', docker: false,
      title: t('Check a renewal notice', 'Vérifier l’avis de renouvellement'),
      result: t('Simulate a licence renewal. Check what happens if the notice fails after the register has changed.',
        'Simulez le renouvellement d’une licence. Que se passe-t-il si l’envoi de l’avis échoue après la mise à jour du registre ?'),
      needs: t('rstack · Registry Flow (Preview) · source files', 'rstack · Registry Flow (préversion) · fichiers sources'),
    },
    {
      id: 'letter', href: tutorial('first-document-generation'), group: 'output', docker: false,
      title: t('Render the same letter twice', 'Produire deux fois la même lettre'),
      result: t('Compare a PDF made offline with the one returned over HTTP. Every byte should match.',
        'Comparez le PDF produit hors ligne à celui reçu par HTTP. Les deux fichiers doivent être identiques à l’octet près.'),
      needs: 'Registry Document Generation · curl · jq · OpenSSL · TCP 64123',
    },
    {
      id: 'messages', href: tutorial('first-notifications'), group: 'output', docker: true,
      title: t('Test SMS and email', 'Tester les SMS et les courriels'),
      result: t('Inspect the simulated SMS delivery status and open the email in your local Mailpit inbox.',
        'Consultez le statut du SMS simulé et ouvrez le courriel dans votre boîte locale Mailpit.'),
      needs: 'Registry Notifications · Docker · curl · jq',
    },
    {
      id: 'booking', href: '/products/booking/#try-it', group: 'review', docker: false,
      title: t('Close a booking counter', 'Fermer un guichet'),
      result: t('Take one station out of service and see which appointment request runs out of capacity.',
        'Fermez l’un des guichets et vérifiez quelle demande de rendez-vous échoue faute de place.'),
      needs: 'rstack · Registry Booking',
    },
    {
      id: 'erasure', href: '/products/documents/#try-it', group: 'output', docker: false,
      title: t('Test a document retention rule', 'Tester la conservation des documents'),
      result: t('Set the delay before erasure to zero. See why the policy check refuses the change.',
        'Ramenez le délai d’effacement à zéro et vérifiez pourquoi le contrôle refuse la modification.'),
      needs: 'rstack · Registry Document Store',
    },
    {
      id: 'permits', href: '/products/flow/#try-it', group: 'review', docker: false,
      title: t('Stop a permit after a conflicting edit', 'Bloquer la délivrance d’un permis après une modification'),
      result: t('Run five simulations. See why an approval for an earlier revision cannot authorise a changed application.',
        'Lancez les cinq simulations. Vérifiez ce qui se passe si le dossier change après l’accord de l’agent.'),
      needs: t('rstack · Registry Flow (Preview)', 'rstack · Registry Flow (préversion)'),
    },
    {
      id: 'adapter', href: '/products/adapter/#try-it', group: 'source', docker: false,
      title: t('Trace a write across two calls', 'Suivre une écriture en deux appels'),
      result: t('Simulate a record creation. Follow the draft ID from the first response into the second request.',
        'Simulez la création d’une fiche. Retrouvez l’identifiant du brouillon dans la première réponse, puis dans la seconde requête.'),
      needs: 'rstack · Registry Adapter',
    },
    {
      id: 'publish', href: '/products/manifest/#try-it', group: 'publish', docker: false,
      title: t('Publish a service description', 'Publier la description d’un service'),
      result: t('Render a DCAT catalogue, publish it locally and compare the two files. Look for one service and two datasets.',
        'Générez un catalogue DCAT et comparez-le au fichier publié en local. Vous devez y retrouver un service et deux jeux de données.'),
      needs: t('rstack · Registry Manifest · source files · jq', 'rstack · Registry Manifest · fichiers sources · jq'),
    },
    {
      id: 'find-provider', href: '/products/discovery/#try-it', group: 'publish', docker: false,
      title: t('Find a provider after the source goes offline', 'Trouver un fournisseur quand la source est hors ligne'),
      result: t('Index a public description, stop the source and find the service that can verify an age in your jurisdiction.',
        'Indexez la description publique, puis arrêtez le serveur source. Retrouvez le service qui peut vérifier l’âge sur votre territoire.'),
      needs: t('rstack · Registry Discovery · source files · Python 3 · curl', 'rstack · Registry Discovery · fichiers sources · Python 3 · curl'),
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

// The published native packages differ from the source tree. Only the Rust
// facade re-exports Document Generation. Flow has a separate browser entry.
const reference = (path: string) => `${docs}/reference/${path}/`;
export const apiReferences = [
  { name: 'Base Registry Engine', href: reference('breg-api'), native: 'all', typescript: 'generate' },
  { name: 'Registry Evidence', href: reference('apis/registry-evidence'), native: 'all', typescript: 'module' },
  { name: 'Registry Evidence (OpenID4VCI)', href: reference('apis/evidence-oid4vci'), native: 'none', typescript: 'server' },
  { name: 'Registry Evidence (OpenID4VP)', href: reference('apis/evidence-oid4vp'), native: 'none', typescript: 'module' },
  { name: 'Registry Casework', href: reference('apis/registry-casework'), native: 'all', typescript: 'module' },
  { name: 'Registry Flow', href: `https://github.com/registrystack/registry-stack/blob/${quickstart.release}/products/flow/generated/registry-flow.openapi.json`, native: 'none', typescript: 'flow' },
  { name: 'Registry Notifications', href: reference('apis/registry-notifications'), native: 'all', typescript: 'server' },
  { name: 'Registry Booking', href: reference('apis/registry-booking'), native: 'all', typescript: 'module' },
  { name: 'Registry Discovery', href: reference('apis/discovery'), native: 'all', typescript: 'module' },
  { name: 'Registry Document Store', href: reference('apis/registry-documents'), native: 'none', typescript: 'module' },
  { name: 'Registry Document Generation', href: reference('apis/document-generation'), native: 'rust', typescript: 'server' },
  { name: 'Registry Adapter', href: reference('adapter-effective-contract'), native: 'none', typescript: 'sample' },
] as const;
