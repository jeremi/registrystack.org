// Shared names and evaluation destinations. The tutorials own install details.
// `name` is the product and the label the Products menu, footer, and page
// title use. `solution` is a shorter outcome label for the developer tutorial
// headings. Service areas live in solutions.ts.
// `description` is the product page's search snippet, under 155 characters.
// `featured` selects the two tutorials in the institutional overview.
// These five guides share the licence example. The full menu uses platformParts.
export const products = [
  {
    key: 'base-registry', name: 'Base Registry Engine', solution: 'Base registry', shortName: 'Base Registry Engine', featured: true, menu: true,
    intent: 'Define records and control access',
    description: 'Base Registry Engine keeps your register and its history of changes. It applies your access rules. It is open source and connects to your public services.',
    href: '/products/base-registry/',
    tutorialHref: 'https://docs.registrystack.org/tutorials/first-breg/',
    tutorialLabel: 'Try the district directory',
    firstResult: 'Start a directory with one contact. Search as two officers from different districts and see which one finds it.',
  },
  {
    key: 'evidence-gateway', name: 'Registry Evidence', solution: 'Signed answers', shortName: 'Evidence', featured: true, menu: true,
    intent: 'Answer a question from an existing register',
    description: 'Answer a question from an official register without sharing the record. Registry Evidence returns a signed yes or no that expires.',
    href: '/products/evidence-gateway/',
    tutorialHref: 'https://docs.registrystack.org/tutorials/first-evidence-assertion/',
    tutorialLabel: 'Try the age check',
    firstResult: 'Ask whether a test applicant is at least 18. Verify the signed answer, then try a record the source cannot find.',
  },
  {
    key: 'casework', name: 'Registry Casework', solution: 'Casework', shortName: 'Casework', featured: false, menu: true,
    intent: 'Route a request to a reviewer',
    description: 'Registry Casework assigns requests to staff for review, tracks due dates and records decisions. It is open source and connects to your public services.',
    href: '/products/casework/',
    tutorialHref: 'https://docs.registrystack.org/tutorials/first-casework/',
    tutorialLabel: 'Run a standalone review',
    firstResult: 'Submit a licence batch for review. Confirm it as a staff member, then read the decision as the requesting application.',
  },
  {
    key: 'render', name: 'Registry Document Generation', solution: 'Licence documents', shortName: 'Document Generation', featured: false, menu: true,
    intent: 'Generate and digitally seal a PDF',
    description: 'Registry Document Generation creates PDFs from your data and templates. Add an institutional seal and a timestamp when needed.',
    href: '/products/render/',
    tutorialHref: 'https://docs.registrystack.org/tutorials/first-document-generation/',
    tutorialLabel: 'Render your first document',
    firstResult: 'Generate a sample letter offline and over HTTP. Compare the two unsigned files byte for byte.',
  },
  {
    key: 'messaging', name: 'Registry Notifications', solution: 'Service notices', shortName: 'Notifications', featured: false, menu: true,
    intent: 'Send an email or SMS from a template',
    description: 'Registry Notifications queues email and SMS messages from approved templates. Track each attempt through your chosen provider.',
    href: '/products/messaging/',
    tutorialHref: 'https://docs.registrystack.org/tutorials/first-notifications/',
    tutorialLabel: 'Send two test reminders',
    firstResult: 'Send an appointment reminder by SMS and email using the local test providers. Compare the two message statuses.',
  },
] as const;

// Additional parts used in service examples. Keep the docs destinations for those examples.
export const companionServices = [
  {
    key: 'booking', name: 'Registry Booking',
    job: 'Offer time slots, hold a place and book an appointment.',
    href: 'https://docs.registrystack.org/start/booking/',
    status: 'released',
  },
  {
    key: 'manifest', name: 'Registry Manifest',
    job: 'Publish a machine-readable description of your register.',
    href: 'https://docs.registrystack.org/products/registry-manifest/',
    status: 'released',
  },
  {
    key: 'documents', name: 'Registry Document Store',
    job: 'Give a named recipient access to one verified version of a file.',
    href: 'https://docs.registrystack.org/start/documents/',
    status: 'released',
  },
  {
    key: 'flow', name: 'Registry Flow',
    job: 'Run a procedure for one office and test each decision.',
    href: 'https://docs.registrystack.org/start/flow/',
    status: 'preview',
  },
  {
    key: 'adapter', name: 'Registry Adapter',
    job: 'Expose selected operations over an existing system through an HTTP API.',
    href: 'https://docs.registrystack.org/configure/adapter/',
    status: 'released',
  },
  {
    key: 'discovery', name: 'Registry Discovery',
    job: 'Find providers in an index of public service descriptions.',
    href: 'https://docs.registrystack.org/start/discovery/',
    status: 'released',
  },
] as const;

export const caseworkIntegrationHref = 'https://docs.registrystack.org/tutorials/review-breg-changes-in-casework/';
