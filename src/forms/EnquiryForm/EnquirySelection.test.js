import '../../util/test-helpers';
import { enquirySelection } from './EnquiryForm';
import { ListingPageComponent } from '../../containers/ListingPage/ListingPage';
import { enquiryBooking } from '../../components/TransactionPanel/BreakdownMaybe';

const day = new Date('2027-01-12T00:00:00Z');
const start = new Date('2027-01-12T12:30:00Z');
const end = new Date('2027-01-12T13:30:00Z');
const hourly = {
  bookingStartDate: { date: day },
  bookingEndDate: { date: day },
  bookingStartTime: String(start.getTime()),
  bookingEndTime: String(end.getTime()),
};
const submit = selection => {
  const send = jest.fn().mockResolvedValue({ uuid: 'test-enquiry' });
  const page = new ListingPageComponent({
    params: { id: 'test' },
    onSendEnquiry: send,
    history: { push: jest.fn() },
  });
  page.setState = change => {
    const patch = typeof change === 'function' ? change(page.state) : change;
    page.state = { ...page.state, ...patch };
  };
  page.updateEnquiryDateTime(selection);
  page.onSubmitEnquiry({ message: 'Is this space available?' }, 'line-item/units');
  return send.mock.calls.length ? enquiryBooking(send.mock.calls[0][3]) : null;
};
it('carries hourly form values through the listing submission into the inbox', () => {
  expect(submit(enquirySelection('price', hourly))).toEqual({
    planType: 'price',
    hourly: true,
    start,
    end,
  });
});
it('clears stale times after switching to daily and retains the exclusive end', () => {
  const later = new Date('2027-01-14T00:00:00Z');
  const selection = enquirySelection('pricePerDay', {
    ...hourly,
    bookingDates: { startDate: day, endDate: later },
  });
  expect(selection.StartTime).toBe('');
  expect(submit(selection)).toEqual({
    planType: 'pricePerDay',
    hourly: false,
    start: day,
    end: later,
  });
});
it('prevents incomplete and backwards enquiries from reaching the inbox', () => {
  expect(submit(enquirySelection('price', { ...hourly, bookingEndTime: '' }))).toBeNull();
  expect(
    submit(enquirySelection('price', { ...hourly, bookingEndTime: String(day.getTime()) }))
  ).toBeNull();
  expect(submit(enquirySelection('pricePerDay', { bookingDates: { startDate: day } }))).toBeNull();
});
