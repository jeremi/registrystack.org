import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { counterScenarios, bookingCalls, bookingCommands } from '../src/data/booking-guide.ts';

test('the counter fixture admits one caller per open station at 09:00', () => {
  assert.deepEqual(counterScenarios.map(({ open, allocations }) => [open, allocations]), [
    [2, ['station-1', 'station-2', 'capacity.exhausted']],
    [1, ['station-1', 'capacity.exhausted', 'capacity.exhausted']],
  ]);
});

test('only the hold and appointment create calls require a task grant in the example', () => {
  assert.deepEqual(bookingCalls.map(({ route, permission }) => [route, permission]), [
    ['GET /v1/availability?offering=registry-update-30', 'booking:read'],
    ['POST /v1/holds', 'hold.create'],
    ['POST /v1/appointments', 'appointment.create'],
    ['POST /v1/appointments/receipt', 'booking:read'],
  ]);
  const [, hold, create, recover] = bookingCalls;
  assert.deepEqual(JSON.parse(hold.request), {
    offering: 'registry-update-30', start: '2026-10-05T02:00:00Z',
    party: { recipients: 1, attendees: 1 }, duplicateKey: 'subject:one',
    policyRevision: 1, capabilities: [], prerequisites: [],
  });
  assert.deepEqual(JSON.parse(create.request), { hold: '<id>', admission: null });
  assert.equal(recover.request, create.request);
  assert.match(recover.result, /409 receipt.unresolved/);
});

test('the local exercise checks the exact-time template and fixes the expected refusal', () => {
  assert.deepEqual(bookingCommands.split('\n'), [
    'rstack booking init ./booking --template standalone-exact-time --format json',
    'rstack booking check ./booking --format json',
    'rstack booking test ./booking --format json',
  ]);
  const page = readFileSync(new URL('../src/components/products/booking/Guide.astro', import.meta.url), 'utf8');
  assert.match(page, /<PreviewGuide\s+productKey="booking"/);
  assert.match(page, /booking\/fixtures\/counter-stations\.yaml/);
  assert.match(page, /second-caller-gets-the-other-station/);
  assert.match(page, /code: capacity\.exhausted/);
  assert.match(page, /offline-synthetic/);
  assert.match(page, /rstack install booking/);
  assert.match(page, /href=\{l\('\/products\/casework\/'\)\}/);
});
