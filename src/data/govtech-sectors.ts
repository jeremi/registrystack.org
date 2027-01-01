const guides = [
  ['licensing', 'verification'],
  ['business-and-tax', 'applications'],
  ['agriculture-food-and-environment', 'registration'],
  ['land-property-and-assets', 'services'],
  ['people-and-social-programmes', 'enrolment'],
  ['health-and-safety', 'security'],
  ['reference-registers', 'partners'],
  ['local-government', 'solutions'],
] as const;

type Section = [heading: string, text: string];
type Sector = {
  label: string;
  title: string;
  lead: string;
  description: string;
  example: string;
  steps: Section[];
  fit: Section[];
};

export function defineSectors(copy: Record<typeof guides[number][0], Sector>, action: string) {
  return guides.map(([slug, print]) => ({
    ...copy[slug], slug, print, key: 'sector-' + slug,
    href: '/govtech/sectors/' + slug + '/', jump: 'example', action,
  }));
}

export const sectorPages = defineSectors({
  licensing: {
    label: 'Licensing and professional registers',
    title: 'What can an employer check about a licence?',
    lead: 'Keep a record of each renewal and suspension. Give employers a way to check a professional licence without seeing the documents the holder supplied.',
    description: 'Follow a fictional licence renewal from a request for a clearer certificate to an employer’s check of the new term.',
    example: 'A professional renews a licence.',
    steps: [
      ['Application', 'The holder of licence LIC-2093 submits a renewal form and a certificate. The current licence keeps its original expiry date.'],
      ['A clearer certificate', 'An officer cannot read the certificate and asks for a replacement. The holder resubmits the same application with a clearer copy. The officer reviews it again and approves it.'],
      ['New term', 'An authorised officer records the seventh term, valid until 31 October 2029. Earlier terms remain in the history.'],
      ['Employer’s check', 'An approved employer asks if the licence is in good standing. It receives a digitally signed yes or no answer. The certificate stays with the licensing authority.'],
    ],
    fit: [
      ['Your licensing rules', 'Decide who can renew or suspend a licence. Specify how a suspension affects the answer an employer receives and who may lift it.'],
      ['The renewal service', 'Your developers can adapt an existing portal or build a new form. They connect sign-in and let applicants replace evidence. The register checks permission separately before it accepts a new term.'],
    ],
  },
  'business-and-tax': {
    label: 'Business and tax',
    title: 'Who can change a company’s registered address?',
    lead: 'Link a company to its tax registrations and keep a history of filings. A bank or a procurement office can check registration without receiving the company’s documents.',
    description: 'See how a registrar handles a fictional change of company address and how the filing service requests an email confirmation.',
    example: 'A company moves its registered office.',
    steps: [
      ['Filing', 'The company secretary files the new address for business BR-20417. Anyone consulting the register still sees the previous address.'],
      ['Review', 'A registrar checks the documents supplied with the filing and approves the change.'],
      ['Address update', 'The registrar uses a separate permission to record the new address. Revision 23 shows who changed it. Authorised staff can still read revision 22.'],
      ['Confirmation', 'The filing service asks the email provider to send a confirmation to the company secretary. Staff can see that the provider accepted the request. Delivery is still unconfirmed.'],
    ],
    fit: [
      ['Company and tax identifiers', 'Agree with the tax authority how to match a company across the two registers. Decide which office can correct each address.'],
      ['The filing system', 'Keep the system you use for company filings if it meets your needs. Your delivery team connects it to the register and sets up the permitted checks for banks and procurement staff.'],
    ],
  },
  'agriculture-food-and-environment': {
    label: 'Agriculture, food and environment',
    title: 'How do you set up a farm register?',
    lead: 'Link producers to their holdings and permits to the sites they cover. A subsidy programme can check a farm’s district while the plot coordinates stay private.',
    description: 'A fictional ministry starts a farmer register without an existing form. Follow the first holding from a duplicate check to a district enquiry.',
    example: 'A district registers its first farm.',
    steps: [
      ['New mandate', 'The ministry has no form or register yet. It defines separate records for farmers and holdings. Each holding needs a district and a list of crops.'],
      ['Two local names', 'A farmer applies at the district office. An officer checks whether the same holding already appears under another name and approves the application.'],
      ['First entry', 'The officer has permission to record holding HLD-5582. The farmer grows maize and beans in the Northern district. The register keeps the officer’s name with the entry.'],
      ['Subsidy check', 'An authorised programme asks which district the holding is in. The signed answer is “Northern”. The programme applies its own subsidy rules.'],
    ],
    fit: [
      ['Separate sites', 'A food business may operate two establishments. Decide which permits belong to each site and what happens to one registration if the other is suspended.'],
      ['Field visits', 'Your team builds the registration form or adapts a field application. Agree how it will match sites to existing maps and what a programme can check about each one.'],
    ],
  },
  'land-property-and-assets': {
    label: 'Land, property and assets',
    title: 'How do you record a transfer of property?',
    lead: 'Trace who held a right to a parcel and when it applied. You can keep maps and deeds in your existing systems and link them to the property record.',
    description: 'Follow a fictional property transfer from the notary’s application to the printed extract the new holder receives.',
    example: 'A parcel changes hands.',
    steps: [
      ['Deed lodged', 'A notary submits a transfer of full ownership for parcel P-11-0482 and attaches the deed. The current holder stays on the register.'],
      ['Survey check', 'A registrar compares the deed with the survey information before approving the transfer.'],
      ['Rights recorded', 'The authorised registrar enters the new holder in revision 9. The earlier right remains in the history with the dates it applied.'],
      ['Printed extract', 'The service requests a PDF of revision 9 and keeps the issued file and its digital fingerprint. The new holder receives a printed copy.'],
    ],
    fit: [
      ['Rights and access', 'Decide how to record shares and dates for each right. Specify what a valuation office can see and which details the public can request.'],
      ['Maps and extracts', 'Your developers match parcel references to the mapping system. Your office decides when to issue an extract and where to keep it so staff can supply an exact copy.'],
    ],
  },
  'people-and-social-programmes': {
    label: 'People and social programmes',
    title: 'What does the school meals office need to know?',
    lead: 'Keep household membership separate from enrolment in a programme. A school can check whether a family is enrolled without seeing its income or case notes.',
    description: 'Follow a fictional household’s application for social protection and see which information the school meals programme can check.',
    example: 'A household joins a programme.',
    steps: [
      ['Application', 'A household applies at the district office. Staff add a home visit report to the application and send the complete file for review.'],
      ['Assessment', 'A programme officer reads the assessment and records the decision to admit the household.'],
      ['Enrolment', 'With permission to update the register, the officer records the enrolment against household HH-30944. Staff can trace the change back to that officer.'],
      ['School meals', 'The school meals office has permission to check this household. It receives a signed answer confirming enrolment and applies its own eligibility rules.'],
    ],
    fit: [
      ['Changes to a household', 'Decide how to record a person moving out and which previous relationships staff may see. Each programme decides how that change affects eligibility.'],
      ['Access for other programmes', 'Your delivery team connects the school meals service to a check for one known household. You can allow that check while preventing the school from listing every household.'],
    ],
  },
  'health-and-safety': {
    label: 'Health and safety',
    title: 'Can an insurer check whether a clinic may operate?',
    lead: 'Record the outcome of an inspection against a facility’s authorisation. An insurer can check the current status while the inspection report stays with the regulator.',
    description: 'See how a fictional clinic responds to an inspection report and how the regulator records a suspension before an insurer checks the status.',
    example: 'An inspection leads to a suspension.',
    steps: [
      ['Inspection', 'An inspector reports poorly maintained equipment at clinic HF-0732. The clinic operator responds before the report goes to the regulator.'],
      ['Decision', 'An officer reviews the report and the response. The officer decides to suspend the clinic’s operating authorisation.'],
      ['Suspension', 'An authorised officer records the suspension. If the regulator later lifts it, both changes remain in the history.'],
      ['Insurer’s check', 'The insurance fund asks whether clinic HF-0732 is authorised to operate. It receives a signed “No”. The report and the operator’s response remain confidential.'],
    ],
    fit: [
      ['Facility codes', 'A provider may run several clinics. Agree which code identifies each facility and how staff link the correct operating authorisation to it.'],
      ['Inspection and insurance systems', 'Your developers connect the inspection system to the review process. You decide which insurers may check a status and how recent the answer must be.'],
    ],
  },
  'reference-registers': {
    label: 'Reference registers',
    title: 'What happens to an old district code after a merger?',
    lead: 'Publish current place names and codes for other services to use. Keep the earlier entries so staff can still interpret an old address.',
    description: 'Follow a fictional district merger from a ministry notice to a revised code list that other services can retrieve.',
    example: 'Two districts merge on 1 January.',
    steps: [
      ['Ministry notice', 'The ministry tells the office that district NR-07 will merge into NR-05. The proposal leaves the current list unchanged.'],
      ['Review', 'An officer verifies the notice and confirms the effective date before approving the change.'],
      ['Successor code', 'An authorised editor closes NR-07 from 1 January and records NR-05 as its successor. Older addresses still point to the retained entry for NR-07.'],
      ['Publication', 'The office publishes the new list with its version and retrieval address. The statistics office and the address service can now retrieve that version.'],
    ],
    fit: [
      ['Editorial responsibility', 'Name the office that can add or retire a code. Decide who checks effective dates and how to represent links between districts and regions.'],
      ['Updates for other services', 'Agree how other teams retrieve each version. Their developers decide how to update a form with new codes while preserving the original values in earlier records.'],
    ],
  },
  'local-government': {
    label: 'Local government',
    title: 'How can a council manage permits and registrations?',
    lead: 'Follow a market permit from application to renewal. Compare the checks a council needs for food premises and rented housing.',
    description: 'A fictional council reviews a market trader’s permit application. See how other councils can adapt the process to their own rules.',
    example: 'A trader applies for a market stall.',
    steps: [
      ['Evidence', 'The trader submits a permit application. The council asks for a missing inspection report. The trader adds it to the same application.'],
      ['Decision', 'An officer reviews the revised request and approves it. The supervisor can see who handled the review.'],
      ['Permit issued', 'A member of staff with permission records the permit. The council issues it to the trader. Inspectors can check its status without seeing the application.'],
      ['Renewal', 'The trader applies for another term. Staff check the new report before deciding. Each authorised update keeps the earlier permit history available to staff.'],
    ],
    fit: [
      ['Food premises', 'A business can register each site separately. Your council decides how to handle duplicate entries and which details of an establishment it can publish.'],
      ['Rented housing', 'An owner can report a change using the existing property reference. Your developers can connect the form to council property records and keep the payment and document systems you use.'],
    ],
  },
}, 'Follow the example');
