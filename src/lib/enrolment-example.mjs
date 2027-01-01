// The three example birthdays are in calendar order across the month boundary.
export const cutoffs = [
  { day: '31', date: '31 August' },
  { day: '1', date: '1 September' },
  { day: '2', date: '2 September' },
];

export function compareCutoff(day = '1') {
  const index = cutoffs.findIndex(choice => choice.day === day);
  if (index < 0) throw new RangeError('Choose one of the example cut-off dates.');

  const rows = cutoffs.map(({ date }, birthdayIndex) => {
    const current = birthdayIndex === 0 ? 'Meets' : 'Does not meet';
    const proposed = birthdayIndex <= index ? 'Meets' : 'Does not meet';
    return { birthday: date, current, proposed, changed: current !== proposed };
  });
  rows.push({ birthday: 'Date unknown', current: 'Staff review', proposed: 'Staff review', changed: false });
  const changes = rows.filter(row => row.changed).length;
  const summary = [
    'No results change.',
    'One more child meets the age rule.',
    'Two more children meet the age rule.',
  ][changes];
  return { cutoff: cutoffs[index].date, rows, summary };
}
