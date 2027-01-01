import { platformParts } from './platform.ts';
import { docs, repository } from './developer.ts';
import { quickstart } from './quickstart.ts';

export const releaseSource = repository + '/tree/' + quickstart.release;

type Key = typeof platformParts[number]['key'];
type Details = {
  slug?: string;
  earlierName?: string;
  job: string;
  boundary: string;
  operation: string;
  tutorial: string;
  reference: string;
  referenceLabel?: string;
};

// Keep existing guide addresses and use current names in the documentation.
const details: Record<Key, Details> = {
  'base-registry': {
    job: 'Keep official records and their history. Decide which edits need an approved proposal.',
    boundary: 'Your team defines the fields and access rules.',
    operation: 'POST /v1/actions/{action}/proposals',
    tutorial: 'tutorials/first-breg', reference: 'reference/breg-api',
  },
  documents: {
    job: 'Keep a document in custody and release the right version to a named recipient.',
    boundary: 'The owning service decides who may receive it.',
    operation: 'POST /v1/documents',
    tutorial: 'tutorials/first-documents', reference: 'reference/apis/registry-documents',
  },
  flow: {
    job: 'Describe a procedure for one office. Test how it handles an approval or a refusal.',
    boundary: 'Flow is a preview. Each connected service checks its own permissions.',
    operation: 'rstack flow test products/flow/examples/renewal',
    tutorial: 'start/flow', reference: 'reference/flow-configuration', referenceLabel: 'Configuration',
  },
  casework: {
    job: 'Route a request to a reviewer. Set deadlines and prevent officers from approving their own requests.',
    boundary: 'The register checks the decision before it applies a change.',
    operation: 'POST /v1/review-requests',
    tutorial: 'tutorials/first-casework', reference: 'reference/apis/registry-casework',
  },
  booking: {
    job: 'Show available times and hold a place while an applicant confirms.',
    boundary: 'Your service decides who can book and issues the grant.',
    operation: 'POST /v1/holds',
    tutorial: 'tutorials/first-booking', reference: 'reference/apis/registry-booking',
  },
  render: {
    slug: 'document-generation', earlierName: 'Render',
    job: 'Create a PDF from a template and optionally apply your institution’s digital seal.',
    boundary: 'Your application decides when to issue the document and where to store it.',
    operation: 'POST /v1/render/{documentType}',
    tutorial: 'tutorials/first-document-generation', reference: 'reference/apis/document-generation',
  },
  messaging: {
    slug: 'notifications', earlierName: 'Messaging',
    job: 'Queue an email or SMS from an approved template and track its status.',
    boundary: 'Your application checks consent. A provider must confirm delivery.',
    operation: 'POST /v1/messages',
    tutorial: 'tutorials/first-notifications', reference: 'reference/apis/registry-notifications',
  },
  'evidence-gateway': {
    slug: 'evidence',
    job: 'Answer a specific question with a signed result while keeping the rest of the record private.',
    boundary: 'The receiving service decides how to use the answer.',
    operation: 'POST /v1/evidence',
    tutorial: 'tutorials/first-evidence-assertion', reference: 'reference/apis/registry-evidence',
  },
  adapter: {
    job: 'Expose selected operations on an existing system through a standard registry API.',
    boundary: 'You choose the routes, data mappings and permissions.',
    operation: 'rstack adapter check ./adapter',
    tutorial: 'configure/adapter', reference: 'reference/adapter-effective-contract', referenceLabel: 'Operation contract',
  },
  manifest: {
    job: 'Validate a service description and generate a catalogue that your institution can publish.',
    boundary: 'The owner reviews which details become public.',
    operation: 'rstack manifest validate metadata.yaml',
    tutorial: 'products/registry-manifest/validate-and-render', reference: 'products/registry-manifest/reference', referenceLabel: 'File reference',
  },
  discovery: {
    job: 'Index public service descriptions so applications can find a provider.',
    boundary: 'The provider still decides who may call its API.',
    operation: 'GET /v1/services',
    tutorial: 'tutorials/publish-and-consume-discovery-index', reference: 'reference/apis/discovery',
  },
};

export const catalogue = platformParts.map(part => {
  const detail = details[part.key];
  return {
    ...part, ...detail,
    id: detail.slug ?? part.key,
    label: part.name.replace(/^Registry /, ''),
    tutorial: docs + detail.tutorial + '/',
    reference: docs + detail.reference + '/',
  };
});

// Homepage results open the guides directly. The directory uses its cards.
// Both offer tutorials for the same version of each component.
const searchEntry = (part: typeof catalogue[number], href: string) => ({
  href, name: part.name, en: part.en, fr: part.fr,
  intent: part.key === 'base-registry' ? 'BReg' : part.earlierName ?? '',
  tutorialHref: part.tutorial, tutorialLabel: part.job,
});
export const directorySearch = catalogue.map(part => searchEntry(part, '/products/#component-' + part.id));
export const homeGuideSearch = catalogue.map(part => searchEntry(part, part.href));

function task(id: string, label: string, result: string, ...keys: Key[]) {
  return { id, label, result, components: keys.map(key => {
    const part = catalogue.find(item => item.key === key);
    if (!part) throw new Error('Missing component for ' + id + ': ' + key);
    return part;
  }) };
}

export const tasks = [
  task('register', 'Build a new register', 'Create one record and compare what two officers can see.', 'base-registry'),
  task('approval', 'Add staff approval to an application', 'Send a request to a reviewer and read the decision from your application.', 'casework'),
  task('verify', 'Check a fact in an existing register', 'Get a signed answer to an age check without sharing the date of birth.', 'evidence-gateway'),
  task('connect', 'Connect an existing system to a standard API', 'Replay a write offline and inspect what the source system would receive.', 'adapter'),
  task('appointments', 'Manage appointments', 'Test what happens when two people try to reserve the last place.', 'booking'),
  task('procedure', 'Automate a procedure in one office', 'Test an approval and a refusal with the Flow preview.', 'flow'),
  task('issue', 'Generate documents and send notices', 'Create a PDF. Then make a separate request to send an email or SMS.', 'render', 'messaging'),
  task('publish', 'Publish and find services', 'Publish a service description, then index a catalogue to find a provider.', 'manifest', 'discovery'),
];
