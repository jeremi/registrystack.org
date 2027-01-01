import { contactEmail } from './contact.ts';
import { sectorPages } from './govtech-sectors.ts';

export { sectorPages };

interface Page {
  key: string;
  label: string;
  href: string;
  title: string;
  lead: string;
  description?: string;
  jump?: string;
  action?: string;
  print?: string;
}

const home: Page = {
  key: 'home',
  label: 'GovTech Studio',
  href: '/govtech/',
  title: 'Design and build public services with AI.',
  lead: 'Use AI to turn policy into a specification and test forms, checks and workflows. Run your public service on premises or in your own cloud.',
};

export const productPages: Page[] = [
  {
    key: 'service-designer',
    label: 'Service Designer',
    href: '/govtech/service-designer/',
    title: 'Turn policy into a clear service specification.',
    lead: 'Use AI to compare your rules with what staff do in practice. Trace each requirement to its source and agree what applicants need to provide.',
    description: 'Use Service Designer to trace requirements to their sources. Export the specification so your team can build the service on any platform.',
  },
  {
    key: 'service-builder',
    label: 'Service Builder',
    href: '/govtech/service-builder/',
    title: 'Build a service your team can test.',
    lead: 'Use AI to draft forms, checks and workflows for Registry Stack. Try difficult cases with staff and keep the configuration and tests.',
    description: 'Use Service Builder to configure and test a service on open-source Registry Stack. Run the service on premises or in your own cloud.',
  },
];

const solutions: Page = {
  key: 'solutions',
  label: 'Examples',
  href: '/govtech/solutions/',
  title: 'What would your service need to do?',
  lead: 'Explore five fictional public services. See who decides a request, who can change a record and what another service can check.',
  jump: 'services',
  action: 'Browse examples',
};

export const solutionPages = [
  {
    key: 'registration',
    label: 'Registration',
    title: 'How do you avoid registering a farm twice?',
    description: 'Design a check for duplicate records. In this fictional example, a district finds two names for the same farm.',
    lead: 'A district is setting up a farm register. Staff check whether two local names refer to the same farm before adding a record.',
    summary: 'Create a register and check for duplicates before adding a record.',
    example: 'Register a farm',
    question: 'What belongs in your register?',
    prompt: 'Tell us what you register, who can add an entry and how staff check whether it already exists.',
  },
  {
    key: 'licensing',
    label: 'Licences and permits',
    title: 'How can an applicant replace an unreadable file?',
    description: 'Plan how to handle missing or unclear evidence. In this fictional example, a taxi operator sends a clearer inspection certificate to renew a licence.',
    lead: 'A taxi operator wants to renew a licence. See how the council can ask for a clearer inspection certificate without making the operator start again.',
    summary: 'Review evidence, request corrections and record a decision.',
    example: 'Renew a taxi licence',
    question: 'Which licence or permit would you start with?',
    prompt: 'Tell us who needs the licence and what your officers must check. If you have a blank form, we can work through it with you.',
  },
  {
    key: 'applications',
    label: 'Applications and casework',
    title: 'Who can correct a business address?',
    description: 'Separate a decision from a change to the register. Follow a fictional shopkeeper’s request to correct a business address.',
    lead: 'A shopkeeper spots an error in the business register. See what the reviewing officer decides and what the registrar needs to change.',
    summary: 'Assign each request to an officer and keep its history.',
    example: 'Correct a shop address',
    question: 'Where do requests get stuck?',
    prompt: 'When one officer passes a request to another, what information does the next officer need?',
  },
  {
    key: 'enrolment',
    label: 'Programme enrolment',
    title: 'How can a school check enrolment?',
    description: 'In this fictional example, the school meals office checks enrolment in a support programme without seeing the family’s assessment.',
    lead: 'A family joins a support programme. See how the school meals office can check enrolment and apply its own rules for school meals.',
    summary: 'Record who joins a programme and let providers check enrolment.',
    example: 'Check programme enrolment',
    question: 'Who needs to know that someone is enrolled?',
    prompt: 'Tell us who approves an application and what a provider needs to know to deliver the service.',
  },
  {
    key: 'verification',
    label: 'Verification',
    title: 'When should a hospital check a nurse’s licence again?',
    description: 'See how a hospital checks a nursing licence in a fictional hiring example. The nurse can share proof without disclosing a full professional history.',
    lead: 'A nurse shares dated proof of licence status with a hospital. See when the hospital might need a more recent check.',
    summary: 'Let a person share proof of a fact that another organisation needs.',
    example: 'Check a nursing licence',
    question: 'What does the other service need to check?',
    prompt: 'Describe the fact to confirm, who holds the record and how recent the answer needs to be.',
  },
].map(page => ({
  ...page,
  href: solutions.href + page.key + '/',
  jump: 'example',
  action: 'Try the example',
}));

export const challenges = [
  {
    label: 'Launch a new service',
    description: 'Start with the rule or a short brief. Test a few typical cases with staff and applicants before deciding what to build.',
    href: '/govtech/service-designer/#specification',
    action: 'See what the specification covers',
  },
  {
    label: 'Modernise a paper process',
    description: 'Follow a single request from one desk to the next. Agree where a person needs to make a decision.',
    href: '/govtech/solutions/applications/#example',
    action: 'Follow a request',
  },
  {
    label: 'Connect existing systems',
    description: 'Keep your existing portal or staff sign-in. Work out what the new service needs to connect to it.',
    href: '/govtech/how-it-works/#integrations',
    action: 'See what you can reuse',
  },
  {
    label: 'Run a service with a small team',
    description: 'Decide which tasks your staff can take on and where they would need technical help.',
    href: '/govtech/services/#running',
    action: 'Compare operating options',
  },
  {
    label: 'Keep control of data and technology',
    description: 'Agree who can see a record, who can change the software and how to move to a different provider.',
    href: '/govtech/security/#responsibilities',
    action: 'Review responsibilities',
  },
];

export const studioPages: Page[] = [
  home, ...productPages, solutions, ...solutionPages,
  {
    key: 'sectors',
    label: 'Services by sector',
    href: '/govtech/sectors/',
    title: 'Which services use records like yours?',
    lead: 'Explore how public bodies can set up a new register or adapt a service they already run. Each example shows what staff decide and what your delivery team needs to build.',
    jump: 'directory',
    action: 'Browse sectors',
    print: 'solutions',
  },
  ...sectorPages,
  {
    key: 'customization',
    label: 'Implementation with AI',
    href: '/govtech/customization/',
    title: 'How does Aubex adapt a service to your rules?',
    lead: 'As part of a paid pilot register implementation, we use AI to draft configuration and tests. Your institution decides which tools and data we may use. You review the results and approve each release.',
    description: 'See how Aubex uses AI to draft and test a change to school enrolment rules. Your institution approves what goes live.',
    jump: 'change-example',
    action: 'Follow a rule change',
    print: 'service-builder',
  },
  {
    key: 'demo',
    label: 'Interactive AI demo',
    href: '/govtech/demo/',
    title: 'Design a pharmacy licence service.',
    lead: 'Compare a fictional pharmacy licence form with the law. Follow a scripted AI discussion and decide whether applicants should upload a letter.',
  },
  {
    key: 'how-it-works',
    label: 'How it works',
    href: '/govtech/how-it-works/',
    title: 'How do you turn a rule into a working service?',
    lead: 'Start with one request from a resident. Agree how staff should handle it, then test the rules with your developers before the service goes live.',
    jump: 'process',
    action: 'Follow a change',
  },
  {
    key: 'registry-studio',
    label: 'Stall 12 | Service Builder',
    href: '/govtech/registry-studio/',
    title: 'Who should send the inspection report?',
    description: 'Watch Stall 12, a film about a fictional market permit. Explore Service Builder and request access.',
    lead: 'In the film Stall 12, a trader asks whether the inspector could send a report directly to the permit office. See how the council and its local partner change the service.',
  },
  {
    key: 'security',
    label: 'Security and sovereignty',
    href: '/govtech/security/',
    title: 'Who controls your service and its data?',
    lead: 'Decide who can see a record and who can approve a change. Check what stays with your institution if you switch providers.',
    jump: 'responsibilities',
    action: 'Review responsibilities',
  },
  {
    key: 'pricing',
    label: 'Pricing',
    href: '/govtech/pricing/',
    title: 'Simple pricing for your whole team.',
    lead: 'One annual subscription covers one service at a time. Invite as many colleagues and delivery partners as you need.',
    description: 'Compare annual Starter and Pro prices for Service Designer and Service Builder by country. Explore a guided start or get a quote for a programme.',
  },
  {
    key: 'evaluation',
    label: 'Access by invitation',
    href: '/govtech/evaluation/',
    title: 'Try GovTech Studio with your team.',
    lead: 'We invite selected organisations and partners to try Service Designer and Service Builder. Tell us about a service you want to create or improve.',
  },
  {
    key: 'services',
    label: 'Implementation and support',
    href: '/govtech/services/',
    title: 'What does implementation cost?',
    lead: 'Compare Aubex fees for design, implementation and support. Your team or a provider you choose can run the service. Aubex quotes separately for hosting and operations.',
    jump: 'pricing',
    action: 'Compare prices',
  },
  {
    key: 'partners',
    label: 'Partners',
    href: '/govtech/partners/',
    title: 'Build a business delivering public services.',
    lead: 'Help public institutions design, build and run services. Start with their specification on any platform or use Service Builder to develop a service on Registry Stack.',
    jump: 'partnership',
    action: 'Explore ways to work together',
  },
  {
    key: 'about',
    label: 'About',
    href: '/govtech/about/',
    title: 'Who makes GovTech Studio?',
    lead: 'Aubex hosts Service Designer and Service Builder for public service teams and local partners. We also develop and support the open-source Registry Stack core.',
    jump: 'experience',
    action: 'Meet Jeremi Joslin',
  },
  {
    key: 'contact',
    label: 'Contact',
    href: '/govtech/contact/',
    title: 'How can we help?',
    lead: 'Request access to Service Designer or Service Builder. You can also ask Aubex for a quote or discuss a partnership.',
    description: `Email Aubex Consulting LLC at ${contactEmail} about access to GovTech Studio, implementation support or a local partnership.`,
  },
];

export type StudioPage = Page;
