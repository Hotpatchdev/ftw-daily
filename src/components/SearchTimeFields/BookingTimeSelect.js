import React from 'react';
import { bookingTimes, validBookingTime } from '../../util/bookingTime';

// A closed list prevents native time controls from accepting arbitrary minutes.
const BookingTimeSelect = ({ value = '', min, ...props }) => (
  <select {...props} value={value}>
    <option value="">Choose time</option>
    {value && !validBookingTime(value) ? (
      <option value={value} disabled>{value} — choose :00 or :30</option>
    ) : null}
    {bookingTimes.map(time => (
      <option key={time} value={time} disabled={!!min && time < min}>{time}</option>
    ))}
  </select>
);

export default BookingTimeSelect;
