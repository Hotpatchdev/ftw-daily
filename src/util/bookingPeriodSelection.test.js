import { periodBlocksFromDays, periodBlockDays, periodFinish } from './bookingPeriodSelection';
import { normaliseSchedule, meetsListingMinimum } from './bookingSchedule';

it('counts inclusive weeks and 30-day months across calendar boundaries', () => {
  expect(periodFinish('2027-02-01', 3, 'pricePerWeek')).toBe('2027-02-21');
  expect(periodFinish('2027-02-01', 2, 'pricePerMonth')).toBe('2027-04-01');
});
it('retains two separate weeks without adding or charging the gap', () => {
  const blocks = [
    { start: '2027-02-01', end: '2027-02-07' },
    { start: '2027-02-15', end: '2027-02-21' },
  ];
  const days = periodBlockDays(blocks);
  expect(days).toHaveLength(14);
  expect(days).not.toContain('2027-02-08');
  expect(periodBlocksFromDays(days)).toEqual(blocks);
  const schedule = normaliseSchedule({ unit: 'daily', rateType: 'pricePerWeek', days });
  expect(schedule.rateType).toBe('pricePerWeek');
  expect(
    meetsListingMinimum(
      {
        attributes: {
          publicData: { minBooking: { minBookingType: 'weeklyMinBooking', minBookingCount: 2 } },
        },
      },
      schedule
    )
  ).toBe(true);
});
it('supports monthly selections beyond 31 dates and rejects overlaps and untrusted rate names', () => {
  const days = periodBlockDays([{ start: '2027-02-01', end: '2027-04-01' }]);
  expect(normaliseSchedule({ unit: 'daily', rateType: 'pricePerMonth', days }).days).toHaveLength(
    60
  );
  expect(() => normaliseSchedule({ unit: 'daily', days })).toThrow('31');
  expect(() => normaliseSchedule({ unit: 'daily', rateType: 'toString', days })).toThrow(
    'booking rate'
  );
  expect(() =>
    periodBlockDays([
      { start: '2027-02-01', end: '2027-02-07' },
      { start: '2027-02-07', end: '2027-02-14' },
    ])
  ).toThrow('overlap');
});
