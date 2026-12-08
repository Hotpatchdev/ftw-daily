// Match the production booking selector: clock times on the hour or half-hour.
const BOOKING_TIME_STEP_MINUTES = 30;
const bookingTimes = Array.from({ length: 48 }, (_, index) => {
  const minutes = index * BOOKING_TIME_STEP_MINUTES;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});
const validBookingTime = value =>
  typeof value === 'string' && /^([01]\d|2[0-3]):(00|30)$/.test(value);
const bookingTimeError = 'Choose start and end times in 30-minute steps (:00 or :30).';

module.exports = { BOOKING_TIME_STEP_MINUTES, bookingTimes, validBookingTime, bookingTimeError };
