// Shared names and evaluation destinations. The tutorials own install details.
// `name` is the product and the label the Products menu, footer, and page
// title use. `solution` is a shorter outcome label for the developer tutorial
// headings. Service areas live in solutions.ts.
// `description` is the product page's search snippet, under 155 characters.
// `featured` selects the two tutorials in the institutional overview.
// The Products menu lists all five guides and ignores the legacy `menu` flag.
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
    description: 'Registry Evidence returns a signed answer to an authorised question. Verify an age check without receiving the applicant’s date of birth.',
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
    key: 'render', name: 'Registry Render', solution: 'Licence documents', shortName: 'Render', featured: false, menu: true,
    intent: 'Generate and digitally seal a PDF',
    description: 'Registry Render makes PDF licences and certificates from data you send and templates you approve. It can add your digital seal and an optional timestamp.',
    href: '/products/render/',
    tutorialHref: 'https://docs.registrystack.org/tutorials/first-render-document/',
    tutorialLabel: 'Compare the two PDFs',
    firstResult: 'Generate a sample letter offline and over HTTP. Compare the two unsigned files byte for byte.',
  },
  {
    key: 'messaging', name: 'Registry Messaging', solution: 'Service notices', shortName: 'Messaging', featured: false, menu: true,
    intent: 'Send an email or SMS from a template',
    description: 'Registry Messaging sends approved email or SMS notices through the provider you configure. It records each request. Staff can follow the dispatch status.',
    href: '/products/messaging/',
    tutorialHref: 'https://docs.registrystack.org/tutorials/first-messaging/',
    tutorialLabel: 'Send two test reminders',
    firstResult: 'Send an appointment reminder by SMS and email using the local test providers. Compare the two message statuses.',
  },
] as const;

// Additional parts used in service examples. They keep a documentation
// destination rather than requiring a marketing page for each component.
export const companionServices = [
  {
    key: 'scheduling', name: 'Registry Scheduling',
    job: 'Offer time slots, hold a place and book an appointment.',
    href: 'https://docs.registrystack.org/start/scheduling/',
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
    key: 'coordinator', name: 'Registry Coordinator',
    job: 'Resume a sequence of API calls when a review finishes.',
    href: 'https://docs.registrystack.org/start/coordinator/',
    status: 'released',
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
