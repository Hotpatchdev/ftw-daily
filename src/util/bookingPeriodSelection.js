import moment from 'moment-timezone';
import { dateGroups, validScheduleDate, PERIOD_TYPES } from './bookingSchedule';

export const periodBlocksFromDays = days =>
  dateGroups([...days].sort()).map(group => ({
    start: group[0],
    end: group[group.length - 1],
  }));

export const periodBlockDays = blocks => {
  const selected = new Set();
  blocks.forEach(block => {
    if (!validScheduleDate(block.start) || !validScheduleDate(block.end) || block.end < block.start)
      throw new Error('Choose a start and last booking day for each block.');
    const length = moment.utc(block.end).diff(moment.utc(block.start), 'days') + 1;
    if (length > 365) throw new Error('Keep your booking within a one-year window.');
    for (let i = 0; i < length; i++) {
      const day = moment
        .utc(block.start)
        .add(i, 'days')
        .format('YYYY-MM-DD');
      if (selected.has(day)) throw new Error('Your booking blocks overlap. Choose separate dates.');
      selected.add(day);
    }
  });
  const days = [...selected].sort();
  if (
    days.length > 365 ||
    (days.length && moment.utc(days[days.length - 1]).diff(moment.utc(days[0]), 'days') > 364)
  )
    throw new Error('Keep your booking within a one-year window.');
  return days;
};

export const periodMinimumCount = (minimum, type) =>
  Math.max(1, Math.ceil((minimum ? minimum.hours : 0) / (24 * PERIOD_TYPES[type])));

export const periodFinish = (start, units, type) =>
  moment
    .utc(start)
    .add(units * PERIOD_TYPES[type] - 1, 'days')
    .format('YYYY-MM-DD');
