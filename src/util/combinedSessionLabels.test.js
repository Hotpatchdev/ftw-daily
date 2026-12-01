const { combinedSessionLabels } = require('./combinedSessionLabels');
const session = { start: '2026-12-11T00:00:00.000Z', end: '2026-12-26T00:00:00.000Z' };

it.each(['pricePerDay', 'pricePerWeek', 'pricePerMonth'])('shows the inclusive last booked date for %s', type => {
  expect(combinedSessionLabels({ type, sessions: [session] })).toEqual([
    { label: 'Fri 11 Dec 2026 – Fri 25 Dec 2026' },
  ]);
});
it('formats older raw labels without changing stored transaction data', () => {
  const data = { type: 'pricePerDay', sessionLabels: [{ label: `${session.start} – ${session.end}` }] };
  const before = JSON.stringify(data);
  expect(combinedSessionLabels(data)[0].label).toBe('Fri 11 Dec 2026 – Fri 25 Dec 2026');
  expect(JSON.stringify(data)).toBe(before);
});
it('uses actual intervals instead of a stale label and preserves gaps', () => {
  expect(combinedSessionLabels({ schedule: { unit: 'daily', timeZone: 'America/Los_Angeles' },
    sessions: [session, { start: '2026-12-30T00:00:00Z', end: '2027-01-01T00:00:00Z' }],
    sessionLabels: [{ label: 'stale' }] })).toEqual([
      { label: 'Fri 11 Dec 2026 – Fri 25 Dec 2026' },
      { label: 'Wed 30 Dec 2026 – Thu 31 Dec 2026' },
    ]);
});
it('shows a single booked day without duplicating it', () => {
  expect(combinedSessionLabels({ isDaily: true, sessions: [{ start: '2027-01-01T00:00Z', end: '2027-01-02T00:00Z' }] })[0].label)
    .toBe('Fri 1 Jan 2027');
});
it('uses the booking timezone for hourly sessions', () => {
  expect(combinedSessionLabels({ schedule: { unit: 'hourly', timeZone: 'Europe/Kiev' },
    sessions: [{ start: '2027-02-01T07:00Z', end: '2027-02-01T10:00Z' }] })[0].label)
    .toBe('Mon 1 Feb 2027, 09:00–12:00 (Europe/Kiev)');
});
it('preserves readable legacy labels and handles missing or invalid intervals', () => {
  expect(combinedSessionLabels({ sessions: [{}], sessionLabels: [{ label: 'Fri 6 Nov – Fri 20 Nov' }, null, { label: '' }] }))
    .toEqual([{ label: 'Fri 6 Nov – Fri 20 Nov' }]);
  expect(combinedSessionLabels()).toEqual([]);
});
