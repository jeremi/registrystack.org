import packs from './govtech-packs.json' with { type: 'json' };
import { marketplacePackHref } from '../lib/marketplace-routes.mjs';

function configuration(slug: string) {
  const pack = packs.find(item => item.slug === slug);
  if (!pack) throw new Error(`Missing marketplace configuration: ${slug}`);
  return { title: pack.title, href: marketplacePackHref(pack.slug) };
}

type Field = [label: string, value: string];

interface Stage {
  label: string;
  title: string;
  action: string;
  source: string;
  fields: [Field, Field, Field];
}

export interface SolutionDetail {
  slug: string;
  heading: string;
  caption: string;
  stages: [Stage, Stage, Stage, Stage];
  office: string;
  changes: [problem: string, response: string][];
  design: string;
  configurations: ReturnType<typeof configuration>[];
  scope: string;
  connections: string;
  questions: [question: string, answer: string][];
}

export const solutionDetails: SolutionDetail[] = [
  {
    slug: 'registration',
    heading: 'One farm has two names.',
    caption: 'In this fictional example, a farmer in North District wants to register a holding called Hill Farm.',
    stages: [
      {
        label: 'Set the rules',
        title: 'The ministry defines a farm record',
        action: 'The ministry decides what officers must ask about each farm and who can add an entry. The district has already registered 86 farms.',
        source: 'Agriculture ministry',
        fields: [['Required details', 'District and crop'], ['Who can add farms', 'Registrars'], ['Farm register', '86 entries']],
      },
      {
        label: 'Apply',
        title: 'The farmer names the holding',
        action: 'The farmer tells the district clerk where Hill Farm is and what grows there. The clerk submits the application for review.',
        source: 'District office',
        fields: [['District', 'North'], ['Crop', 'Beans'], ['Farm register', '86 entries']],
      },
      {
        label: 'Review',
        title: 'An officer checks both names',
        action: 'Local maps call the plot Hill Field. The officer checks both names for an earlier registration and finds none. She approves the application.',
        source: 'Registration officer',
        fields: [['Names checked', 'Hill Farm, Hill Field'], ['Application', 'Approved'], ['Farm register', '86 entries']],
      },
      {
        label: 'Register',
        title: 'The registrar records Hill Farm',
        action: 'An authorised registrar adds the holding and links the farmer to it. The district can now use one reference for future changes.',
        source: 'District farm register',
        fields: [['Reference', 'HLD-5582'], ['Holding', 'Hill Farm'], ['Farm register', '87 entries']],
      },
    ],
    office: 'Keep each holding distinct.',
    changes: [
      ['One farmer runs several farms', 'Give each holding its own reference. Link the farmer to each one so that a change of crop affects the right entry.'],
      ['Two districts use different spellings', 'Let staff choose from the same list of official place names. Keep local names available to the officers who check applications.'],
    ],
    design: 'Use AI to draft a check for duplicate entries. Ask staff to try both names for the same farm and check whether they find the same record.',
    configurations: [configuration('farmer-registry'), configuration('geographic-reference')],
    scope: 'Start with a model for farms and farmer registrations. You can also adapt a list of official areas.',
    connections: 'Your developers build or adapt the application form. They connect staff sign-in and the source of district codes.',
    questions: [
      ['Can we start without an existing form?', 'Yes. Begin with one registration decision. Agree what the applicant must provide and who can approve the entry. Try the form with a fictional holding.'],
      ['Does farm registration prove land ownership?', 'No. This entry identifies a holding and the farmer who works it. The authority responsible for land rights keeps the ownership record.'],
      ['Can a subsidy programme check just the district?', 'Yes. You can allow that programme to ask for the registered district without receiving plot coordinates or household details. The programme applies its own eligibility rules.'],
    ],
  },
  {
    slug: 'licensing',
    heading: 'A taxi operator renews a licence.',
    caption: 'In this fictional renewal, the operator’s licence expires on 31 October. The inspection date is hard to read.',
    stages: [
      {
        label: 'Apply',
        title: 'The operator sends a certificate',
        action: 'The operator submits the inspection certificate through the council’s portal. Staff can look up the renewal request alongside the current licence.',
        source: 'Council licensing desk',
        fields: [['Licence', 'TX-2093'], ['Renewal', 'Received'], ['Valid until', '31 October 2028']],
      },
      {
        label: 'Replace a file',
        title: 'The officer asks for a clearer copy',
        action: 'The officer closes the first review with a request for changes. The operator uploads a legible copy and submits it for a new review.',
        source: 'Council licensing desk',
        fields: [['First review', 'Changes requested'], ['Certificate', 'Resubmitted'], ['Valid until', '31 October 2028']],
      },
      {
        label: 'Decide',
        title: 'The officer approves the renewal',
        action: 'The date is now clear. The officer confirms that the inspection meets the council’s rules and approves the renewal for another year.',
        source: 'Council licensing desk',
        fields: [['Second review', 'Approved'], ['New term', 'Awaiting entry'], ['Valid until', '31 October 2028']],
      },
      {
        label: 'Renew',
        title: 'The council records the new term',
        action: 'A clerk with permission to update the licence records the new term. Staff can still look up the previous expiry date.',
        source: 'Council licence register',
        fields: [['Licence', 'TX-2093'], ['Previous expiry', '31 October 2028'], ['Valid until', '31 October 2029']],
      },
    ],
    office: 'Know which licence is in force.',
    changes: [
      ['A renewal is still under review', 'Show the expiry date from the register beside the application status. Staff can answer calls about the current term while the next one is pending.'],
      ['An applicant sends new evidence', 'Keep the decision from the first review. Send the revised application for a separate decision so staff can explain why a second review was needed.'],
    ],
    design: 'If the council changes how recent an inspection must be, use AI to draft tests for certificates either side of the cut-off date. Licensing staff check the results before approving the change.',
    configurations: [configuration('road-transport-licensing'), configuration('premises-licences')],
    scope: 'Choose a model for licences your authority issues to transport operators or for activities at a particular address.',
    connections: 'Your developers connect the application portal and staff sign-in. They set up the certificate upload and the step that records an approved term.',
    questions: [
      ['What if a licence expires during review?', 'Your authority sets the rule. If you allow an extension, specify who can grant it and how to record it. Filing a renewal leaves the recorded expiry date unchanged in this example.'],
      ['Can we keep our payment service?', 'Yes. Your developers can connect it to the renewal form. You choose when a fee is due and what staff should do if payment fails.'],
    ],
  },
  {
    slug: 'applications',
    heading: 'A shopkeeper spots an error in the register.',
    caption: 'In this fictional case, the shop is at 12 Mill Road. The business register says 21.',
    stages: [
      {
        label: 'Report',
        title: 'The shopkeeper asks for a correction',
        action: 'The shopkeeper sends a copy of the lease through the business portal. The portal keeps the evidence with the request.',
        source: 'Business portal',
        fields: [['Request', 'COR-8821'], ['Proposed address', '12 Mill Road'], ['Registered address', '21 Mill Road']],
      },
      {
        label: 'Assign',
        title: 'A supervisor assigns the request',
        action: 'The supervisor assigns the case to L. Mensah. The officer can see the deadline and compare the proposed address with the current entry.',
        source: 'Corrections desk',
        fields: [['Assigned to', 'L. Mensah'], ['Decision due', '16 June'], ['Registered address', '21 Mill Road']],
      },
      {
        label: 'Decide',
        title: 'The officer finds a typing error',
        action: 'The original filing and the lease both say 12 Mill Road. The officer approves the correction and records the reason.',
        source: 'Corrections desk',
        fields: [['Decision', 'Approved'], ['Reason', 'Typing error'], ['Registered address', '21 Mill Road']],
      },
      {
        label: 'Correct',
        title: 'The registrar corrects the entry',
        action: 'An authorised registrar records 12 Mill Road. Staff can see the previous address and who made the correction.',
        source: 'Business register',
        fields: [['Business', 'BR-20417'], ['Previous address', '21 Mill Road'], ['Registered address', '12 Mill Road']],
      },
    ],
    office: 'See who will decide each request.',
    changes: [
      ['A request has no clear owner', 'Give each type of request a review team and a deadline. Supervisors can see overdue cases and follow up with the assigned officer.'],
      ['A correction looks like a move', 'Ask whether the shop moved or the entry was wrong. Send each request to the right team with the evidence it needs.'],
    ],
    design: 'Use AI to draft a question that distinguishes a move from a typing error. Ask officers to try both answers and check where each request goes before you approve the form.',
    configurations: [configuration('business-register')],
    scope: 'Use this model for the business record. Your institution defines the review process and decides who can apply corrections.',
    connections: 'Your developers can keep the existing portal for sign-in and documents. They connect it to the staff review queue and the register.',
    questions: [
      ['What if the lease is missing?', 'The officer can close the review with a request for changes. The applicant adds the lease through your portal and submits the revised application for a new review.'],
      ['Can the same officer approve and apply a change?', 'Yes, if you give that officer both permissions. You can also reserve the register update for a separate role.'],
      ['How does the applicant learn the outcome?', 'Your portal can display the recorded decision. If your service also shows the official address, read it from the register so the applicant can see when it changes.'],
    ],
  },
  {
    slug: 'enrolment',
    heading: 'A household applies for support.',
    caption: 'In this fictional example, the school meals office needs to know whether a household has enrolled in a family support programme.',
    stages: [
      {
        label: 'Apply',
        title: 'The family visits the district office',
        action: 'A clerk takes the application and adds the home visit report to the assessment file. The completed application goes to a programme officer.',
        source: 'District office',
        fields: [['Household', 'HH-30944'], ['Assessment file', 'Complete'], ['Programme status', 'Not enrolled']],
      },
      {
        label: 'Decide',
        title: 'A programme officer reviews the file',
        action: 'The officer checks the assessment against the programme rules and approves the application. The decision goes to the enrolment desk.',
        source: 'Programme office',
        fields: [['Household', 'HH-30944'], ['Application', 'Approved'], ['Programme status', 'Not enrolled']],
      },
      {
        label: 'Enrol',
        title: 'The enrolment desk updates the register',
        action: 'An authorised clerk records the household’s enrolment. The programme keeps the home visit report in its assessment file.',
        source: 'Programme register',
        fields: [['Household', 'HH-30944'], ['Start date', '1 September'], ['Programme status', 'Enrolled']],
      },
      {
        label: 'Check',
        title: 'The school meals office checks enrolment',
        action: 'The office has permission to ask one question. It receives a signed answer without the home visit report or income details. It applies its own rules for school meals.',
        source: 'School meals office',
        fields: [['Answer from', 'Programme register'], ['Checked on', '3 September'], ['Household enrolled?', 'Yes']],
      },
    ],
    office: 'Keep the assessment with the programme.',
    changes: [
      ['Families have to bring the same evidence twice', 'Agree which services can ask about enrolment. Give them a way to check the recorded status so families can leave the assessment file at home.'],
      ['A family leaves the programme', 'Record when participation ends. Staff can look back at the previous period when a family asks about a past decision.'],
    ],
    design: 'Use AI to draft a test with a fictional household. Before approving the connection, programme staff check that the school receives only the agreed answer.',
    configurations: [configuration('programme-enrollment'), configuration('odk-central')],
    scope: 'Start with the enrolment record. If field staff use ODK Central to collect forms, you can also explore that connection.',
    connections: 'Your developers connect the intake form and staff sign-in to the review process. Agree how the school meals service will identify the right household.',
    questions: [
      ['Can we keep our assessment system?', 'Yes. Your staff can continue assessing applications there. Agree how an authorised person or service will record the resulting enrolment.'],
      ['Does an enrolment check decide who gets school meals?', 'No. The answer gives the recorded enrolment status. The school meals programme decides how to use it and what other evidence it needs.'],
      ['What if the school cannot get an answer?', 'Agree how staff should follow up with the programme office. An unavailable answer tells you nothing about whether the household is enrolled.'],
    ],
  },
  {
    slug: 'verification',
    heading: 'A nurse shares proof of licence status.',
    caption: 'In this fictional example, a hospital needs to check a licence without seeing the nurse’s full professional history.',
    stages: [
      {
        label: 'Request',
        title: 'The nurse requests proof',
        action: 'The nurse signs in to the nursing council’s service. The council checks the licence in its register and prepares the answer it permits the nurse to share.',
        source: 'Nursing council',
        fields: [['Requested by', 'Licence holder'], ['Source', 'Licence register'], ['Answer shared', 'None yet']],
      },
      {
        label: 'Issue',
        title: 'The council signs a digital credential',
        action: 'The credential is a signed statement of licence status at the time of the check. The council leaves out the licence number and earlier decisions.',
        source: 'Nursing council',
        fields: [['Checked on', '2 June'], ['Credential expires', '9 June'], ['Licence current?', 'Yes']],
      },
      {
        label: 'Present',
        title: 'The nurse shares the credential',
        action: 'The nurse receives the credential in a compatible digital wallet. When the hospital requests proof, the nurse presents it from the wallet.',
        source: 'Nurse’s wallet',
        fields: [['Issued by', 'Nursing council'], ['Presented to', 'Hospital'], ['Licence current on 2 June?', 'Yes']],
      },
      {
        label: 'Verify',
        title: 'The hospital checks the proof',
        action: 'Staff check the nurse’s identity. The service checks the signature and expiry date. It verifies that the nurse controls the linked wallet and that the proof is for this request. The hospital decides if the check is recent enough.',
        source: 'Hospital recruitment desk',
        fields: [['Signature', 'Verified'], ['Presented on', '4 June'], ['Licence current on 2 June?', 'Yes']],
      },
    ],
    office: 'Choose how a service gets its answer.',
    changes: [
      ['A service needs a current answer', 'Authorise that service to ask a specific question directly. Agree how recent the source information must be, especially if you use a copy of the register.'],
      ['A person needs proof to show later', 'Issue a credential with a validity period. Agree how the receiving service will check who presents it and when to ask for fresh proof.'],
    ],
    design: 'Use AI to draft tests for a credential presented just before and just after it expires. The council and hospital review the results and approve the rules each will use.',
    configurations: [configuration('professional-licensing')],
    scope: 'This model covers the licence record. You can also use an existing register as the source for a check.',
    connections: 'Your developers connect the register to the service that signs the answer. They also connect and test a compatible wallet. The receiving service must prevent reuse of the same presentation.',
    questions: [
      ['Do we need a wallet for every check?', 'No. An authorised service can request a signed answer directly. To let people present credentials themselves, you need to select and test a separate wallet.'],
      ['What if the licence is suspended tomorrow?', 'Suspending the licence on 3 June does not revoke the credential. It still describes the licence on 2 June. If the hospital needs the current licence status, it must request a fresh check against the council’s register.'],
      ['What does the digital signature prove?', 'It confirms who issued the answer and whether anyone changed it. The council remains responsible for the accuracy of the licence record.'],
    ],
  },
];
