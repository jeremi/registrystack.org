import { docs, repository } from './developer.ts';
import { quickstart } from './quickstart.ts';

function standard(id: string, name: string, en: string, fr: string, href = docs + 'reference/standards/#' + id) {
  return { id, name, href, en, fr };
}

export const govStackReads = docs + 'configure/adapter-consultation/#reads';
export const mifosPayments = docs + 'configure/adapter/#typed-payment-hosting';
export const dspCatalogue = docs + 'configure/discovery/#add-a-dcat-or-dsp-catalogue';

// The draft GovStack read operations are documented by Registry Adapter.
// Link directly to the implementation guide for that profile.
export const standardsCatalogue = [
  {
    en: 'APIs and models', fr: 'API et modèles',
    items: [
      standard('openapi', 'OpenAPI', 'API contracts in 3.1', 'Contrats d’API en 3.1'),
      standard('json-schema', 'JSON Schema', 'Entity schemas (2020-12)', 'Schémas d’entités (2020-12)'),
      standard('govstack-digital-registries', 'GovStack', 'Digital Registries draft · Retrieve, lookup, list and search records',
        'Digital Registries · Projet d’API pour la consultation, la recherche et la liste des fiches', govStackReads),
      standard('geojson', 'GeoJSON', 'Points, polygons and multipolygons', 'Points, polygones et multipolygones'),
      standard('shacl', 'SHACL', 'RDF shapes for entities', 'Formes RDF des entités'),
      standard('skos', 'SKOS', 'Flat code lists', 'Listes de codes à un seul niveau'),
    ],
  },
  {
    en: 'Catalogues', fr: 'Catalogues',
    items: [
      standard('dcat', 'DCAT', 'Dataset catalogues in DCAT 3', 'Catalogues de données en DCAT 3'),
      standard('bregdcat-ap', 'BRegDCAT-AP', 'Register and data service metadata', 'Métadonnées des registres et services de données'),
      standard('cpsv-ap', 'CPSV-AP', 'Public service descriptions', 'Description des services publics'),
      standard('ogc-api-records', 'OGC API Records', 'Static record collections', 'Collections statiques de fiches'),
      standard('json-ld', 'JSON-LD', 'Linked catalogue data', 'Données liées du catalogue'),
      standard('odrl', 'ODRL', 'Policy descriptions only', 'Description des règles uniquement'),
      standard('eclipse-dsp', 'Dataspace Protocol', 'Eclipse DSP 2025-1 · Read public catalogue metadata (experimental)',
        'Eclipse DSP 2025-1 · Lecture des métadonnées des catalogues publics (expérimental)', dspCatalogue),
    ],
  },
  {
    en: 'Evidence and credentials', fr: 'Preuves et justificatifs',
    items: [
      standard('oid4vci', 'OpenID4VCI', 'Issuance by pre-authorised code', 'Délivrance par code préautorisé'),
      standard('sd-jwt-vc', 'SD-JWT VC', 'Selective disclosure (draft 18)', 'Divulgation sélective (projet 18)'),
      standard('cccev', 'CCCEV', 'Evidence types and requirements', 'Types de preuves et exigences'),
      standard('w3c-did', 'DID Core', 'Local did:jwk proof keys only', 'Clés de preuve locales did:jwk uniquement'),
    ],
  },
  {
    en: 'Documents', fr: 'Documents',
    items: [
      standard('pdf-a', 'PDF/A', 'Archival PDFs', 'PDF pour l’archivage'),
      standard('pdf-ua', 'PDF/UA-1', 'Tagged PDFs for human review', 'PDF balisés à vérifier manuellement'),
      standard('pades', 'PAdES', 'B-B and B-T document seals', 'Cachets B-B et B-T'),
      standard('rfc-3161', 'RFC 3161', 'Timestamp client', 'Client d’horodatage'),
    ],
  },
];

const featured = ['openapi', 'json-schema', 'geojson', 'dcat', 'oid4vci', 'pdf-a'];
export const standards = standardsCatalogue.flatMap(group => group.items).filter(item => featured.includes(item.id));

// The banner leads with the API, model and interoperability profiles.
// Keep each link in the moving row exactly once, including for keyboard users.
const bannerOrder = ['openapi', 'json-schema', 'govstack-digital-registries', 'eclipse-dsp', 'dcat', 'oid4vci'];
const entries = standardsCatalogue.flatMap(group => group.items);
export const bannerStandards = [
  ...bannerOrder.map(id => entries.find(item => item.id === id)!),
  ...entries.filter(item => !bannerOrder.includes(item.id)),
];

const examples = repository + '/tree/' + quickstart.release + '/products/adapter/examples/';

export const integrations = [
  {
    name: 'OpenSPP', group: 'read', href: examples + 'openspp-consultation',
    en: 'Check whether a person’s registration is active using their external ID.',
    fr: 'Vérifiez si l’inscription d’une personne est active à partir de son identifiant externe.',
    scope: { en: 'API v2 · Synthetic data', fr: 'API v2 · Données fictives' },
  },
  {
    name: 'OpenCRVS', group: 'read', href: examples + 'opencrvs-consultation',
    en: 'Look up a registered birth by tracking ID.',
    fr: 'Retrouvez le résumé d’une naissance enregistrée avec son numéro de suivi.',
    scope: { en: 'Summary only · Exact match', fr: 'Résumé uniquement · Identifiant exact' },
  },
  {
    name: 'DHIS2', group: 'read', href: examples + 'dhis2-consultation',
    en: 'Search Tracker records by organisation unit.',
    fr: 'Recherchez des fiches Tracker par unité d’organisation.',
    scope: { en: 'Read example · DHIS2 2.43.2.1', fr: 'Exemple de lecture · DHIS2 2.43.2.1' },
  },
  {
    name: 'GovStack', group: 'read', href: govStackReads,
    en: 'Look up a record by identifier or search a collection through Registry Adapter.',
    fr: 'Consultez une fiche par identifiant ou lancez une recherche dans une collection avec Registry Adapter.',
    scope: { en: 'Digital Registries · Draft API', fr: 'Digital Registries · Projet d’API' },
  },
  {
    name: 'MOSIP eSignet', group: 'connect', href: docs + 'explanation/esignet-authentication-over-breg/',
    en: 'Sign in through eSignet and share identity fields with consent.',
    fr: 'Connectez-vous via eSignet et partagez des données d’identité avec consentement.',
    scope: { en: 'Separate BReg provider', fr: 'Module BReg à installer séparément' },
  },
  {
    name: 'Inji Wallet', group: 'connect', href: docs + 'configure/evidence-oid4vci/#check-wallet-interoperability',
    en: 'Test credential issuance against sample requests from Inji Wallet.',
    fr: 'Testez la délivrance d’un justificatif avec des exemples de requêtes d’Inji Wallet.',
    scope: { en: 'OpenID4VCI · Pre-authorised code', fr: 'OpenID4VCI · Code préautorisé' },
  },
  {
    name: 'OpenFn', group: 'connect', href: 'https://github.com/registrystack/openfn-language-registry-stack',
    en: 'Send a farm name correction to Casework for review. Apply it separately after approval.',
    fr: 'Soumettez à Casework une correction du nom d’une exploitation. Après approbation, appliquez la correction au registre.',
    scope: { en: 'Lightning workflow · Pilot', fr: 'Procédure Lightning · Projet pilote' },
  },
  {
    name: 'Mifos Payment Hub EE', group: 'connect', href: mifosPayments,
    en: 'Submit an approved benefit payment and check the status Mifos reports.',
    fr: 'Transmettez un ordre de paiement de prestation déjà approuvé et vérifiez le statut renvoyé par Mifos.',
    scope: { en: 'Your operator supplies the provider pack', fr: 'Votre opérateur fournit le module du prestataire de paiement' },
  },
] as const;
