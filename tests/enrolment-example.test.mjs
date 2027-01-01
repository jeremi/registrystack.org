import assert from 'node:assert/strict';
import test from 'node:test';
import { compareCutoff } from '../src/lib/enrolment-example.mjs';

test('the default proposal includes children turning six on 1 September', () => {
  const { cutoff, rows } = compareCutoff();
  assert.equal(cutoff, '1 September');
  assert.deepEqual(rows, [
    { birthday: '31 August', current: 'Meets', proposed: 'Meets', changed: false },
    { birthday: '1 September', current: 'Does not meet', proposed: 'Meets', changed: true },
    { birthday: '2 September', current: 'Does not meet', proposed: 'Does not meet', changed: false },
    { birthday: 'Date unknown', current: 'Staff review', proposed: 'Staff review', changed: false },
  ]);
});

test('the visible summary counts only children who newly meet the age rule', () => {
  assert.equal(compareCutoff().summary, 'One more child meets the age rule.');
  assert.equal(compareCutoff('2').summary, 'Two more children meet the age rule.');
  assert.equal(compareCutoff('31').summary, 'No results change.');
});

test('trying a later cut-off and returning to the current date leaves the current rule intact', () => {
  const later = compareCutoff('2');
  assert.equal(later.cutoff, '2 September');
  assert.deepEqual(later.rows.map(row => row.proposed), ['Meets', 'Meets', 'Meets', 'Staff review']);
  assert.deepEqual(later.rows.filter(row => row.changed).map(row => row.birthday), ['1 September', '2 September']);

  const original = compareCutoff('31');
  assert.equal(original.cutoff, '31 August');
  assert.deepEqual(original.rows.map(row => row.current), later.rows.map(row => row.current));
  assert.deepEqual(original.rows.map(row => row.proposed), ['Meets', 'Does not meet', 'Does not meet', 'Staff review']);
  assert.ok(original.rows.every(row => !row.changed));
});
