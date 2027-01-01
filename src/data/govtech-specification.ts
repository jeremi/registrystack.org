export const specification = [
  {
    id: 'flow',
    label: 'Service flow',
    title: 'How the office checks an appointment',
    rows: [
      ['Submit the application', 'The applicant applies for a pharmacy licence without uploading an appointment letter.'],
      ['Check identity', 'The deciding office checks the applicant’s identity.'],
      ['Check registration and appointment', 'Staff ask the Companies Office to confirm the company’s current registration and the applicant’s current appointment.'],
      ['If the applicant disputes the reply', 'The applicant can respond with a newer letter. Staff ask the Companies Office to confirm the appointment again.'],
    ],
  },
  {
    id: 'decisions',
    label: 'Decision table',
    title: 'What staff do after asking for confirmation',
    columns: ['Situation', 'Next step'],
    rows: [
      ['Registration and appointment confirmed', 'Complete this check once staff have verified the applicant’s identity.'],
      ['Applicant disputes the reply', 'Give the applicant a chance to respond with a newer letter. Ask the Companies Office for fresh confirmation.'],
      ['No reply', 'Keep the check pending and ask again. Never assume the appointment has expired.'],
    ],
  },
  {
    id: 'evidence',
    label: 'Evidence',
    title: 'Where the upload requirement comes from',
    rows: [
      ['Form PH-01, p. 2, field 4.2', '“Upload a copy of your appointment letter.”'],
      ['Companies Act CO-3', '“The deciding office shall check the applicant’s identity and obtain confirmation from the Companies Office of the company’s current registration and that person’s current appointment.”'],
      ['Team proposal', 'Remove the routine upload from the form. Keep the identity check and the request for confirmation.'],
    ],
  },
  {
    id: 'scenarios',
    label: 'Test scenarios',
    title: 'Cases to try before changing the form',
    columns: ['Test case', 'Expected result'],
    rows: [
      ['An applicant has no letter to upload', 'The applicant can submit the form. Staff still check identity and request confirmation from the Companies Office.'],
      ['An applicant disputes the reply and has a newer letter', 'The applicant can provide the letter. Staff ask the Companies Office to confirm again.'],
      ['The Companies Office sends no reply', 'The check stays pending. Staff ask again. The appointment is never marked as expired because of a missing reply.'],
    ],
  },
  {
    id: 'questions',
    label: 'Open questions',
    title: 'What still needs a decision?',
    rows: [
      ['Who updates the applicant?', 'Should the deciding office or the Companies Office tell the applicant that the check is still pending?'],
      ['When should the applicant hear from us?', 'Should the applicant get an update when staff ask again or at another point in the process?'],
      ['Does the letter serve another purpose?', 'Before removing field 4.2, the licensing office needs to check whether anyone else relies on the letter.'],
    ],
  },
  {
    id: 'summary',
    label: 'Design summary',
    title: 'A simpler pharmacy licence application',
    rows: [
      ['Proposed change', 'Stop asking every applicant to upload an appointment letter in field 4.2 of form PH-01.'],
      ['Before approval', 'The licensing office must check whether the letter serves another purpose.'],
      ['Checks to keep', 'Check the applicant’s identity. Obtain confirmation of current registration and appointment from the Companies Office.'],
      ['If the applicant disagrees', 'Allow a response with a newer letter and seek fresh confirmation.'],
      ['If there is no reply', 'Keep the check pending and ask again. The team still needs to decide who updates the applicant and when.'],
    ],
  },
] as const;
