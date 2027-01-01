// The 09:00 requests from the standalone-exact-time counter fixture. The
// tutorial closes station-2 without changing the published booking policy.
export const counterScenarios = [
  { id: 'both', open: 2, allocations: ['station-1', 'station-2', 'capacity.exhausted'] },
  { id: 'one', open: 1, allocations: ['station-1', 'capacity.exhausted', 'capacity.exhausted'] },
] as const;

export const bookingCommands = [
  'rstack booking init ./booking --template standalone-exact-time --format json',
  'rstack booking check ./booking --format json',
  'rstack booking test ./booking --format json',
].join('\n');

// The API reference uses <id> for the holdId received from Booking.
// Receipt lookup needs the exact appointment body and its original key.
const confirmation = '{"hold": "<id>", "admission": null}';
export const bookingCalls = [
  {
    id: 'find', label: 'Find a time', title: 'Read the free places',
    route: 'GET /v1/availability?offering=registry-update-30', permission: 'booking:read',
    body: 'Ask for the 30-minute counter appointment. Your service can show a time while at least one station is free.',
    request: null,
    result: 'A slot shows its start, end and free places. Reading the list reserves nothing.',
  },
  {
    id: 'hold', label: 'Hold', title: 'Reserve a station for five minutes',
    route: 'POST /v1/holds', permission: 'hold.create',
    body: 'Use a current slot and policy revision in place of these test values. The duplicateKey identifies the applicant for this policy. Send a new Idempotency-Key to identify this request.',
    request: JSON.stringify({
      offering: 'registry-update-30', start: '2026-10-05T02:00:00Z',
      party: { recipients: 1, attendees: 1 }, duplicateKey: 'subject:one',
      policyRevision: 1, capabilities: [], prerequisites: [],
    }, null, 2),
    result: 'On success, 201 returns a holdId and expiresAt. If another caller took the last station, ask for a new time.',
  },
  {
    id: 'confirm', label: 'Confirm', title: 'Turn the hold into an appointment',
    route: 'POST /v1/appointments', permission: 'appointment.create',
    body: 'Replace <id> with the holdId. Use a new Idempotency-Key for this request. Keep the key and body together in case you lose the reply.',
    request: confirmation,
    result: 'A 201 response confirms the appointment. Its first revision is 1.',
  },
  {
    id: 'recover', label: 'Lost reply', title: 'Check the original receipt',
    route: 'POST /v1/appointments/receipt', permission: 'booking:read',
    body: 'Use the same issuer and subject. Send the original appointment body and Idempotency-Key. This read creates no new appointment.',
    request: confirmation,
    result: 'A 200 response returns the retained receipt. A 409 receipt.unresolved leaves the outcome unknown. Check existing appointments before booking again.',
  },
] as const;
