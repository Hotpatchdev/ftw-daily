import React from 'react';
import { shallow } from 'enzyme';
import '../../util/test-helpers';
import { fakeIntl } from '../../util/test-data';
import { PrimaryButton, ListingLink } from '../../components';
import BreakdownMaybe from './BreakdownMaybe';

const start = new Date('2027-01-05T12:30:00Z');
const end = new Date('2027-01-05T13:30:00Z');
const hourly = { planType: 'price', startTime: String(start.getTime()), endTime: end.getTime() };

const renderEnquiry = (transactionRole, protectedData) => {
  const onSubmit = jest.fn();
  const intl = { ...fakeIntl, formatDate: jest.fn(date => date.toISOString()) };
  const transaction = {
    attributes: { lastTransition: 'transition/enquire', protectedData },
    listing: {
      id: { uuid: 'listing' },
      attributes: { availabilityPlan: { timezone: 'Europe/London' } },
    },
  };
  const view = shallow(
    <BreakdownMaybe
      transaction={transaction}
      transactionRole={transactionRole}
      intl={intl}
      onSumbitBookingRequestEnquiry={onSubmit}
    />
  );
  return { view, onSubmit, intl };
};

it('lets a renter carry a half-hour aligned booking from an enquiry to checkout', () => {
  const { view, onSubmit } = renderEnquiry('customer', hourly);
  view.find(PrimaryButton).prop('onClick')();
  expect(onSubmit).toHaveBeenCalledWith({
    enquirybookingType: 'price',
    bookingStartTime: String(start.getTime()),
    bookingEndTime: String(end.getTime()),
    fromWhere: 'enquiry',
  });
});

it('shows the same times to the host without a request button', () => {
  const { view, intl } = renderEnquiry('provider', hourly);
  expect(view.find(PrimaryButton)).toHaveLength(0);
  expect(intl.formatDate.mock.calls.map(([date]) => date)).toEqual([start, end]);
});

it.each([
  ['pricePerDay', '2027-01-06'],
  ['pricePerWeek', '2027-01-12'],
  ['pricePerMonth', '2027-02-04'],
])('preserves the exclusive end date for a %s enquiry', (planType, endDate) => {
  const { view, onSubmit } = renderEnquiry('customer', {
    planType,
    displayStartDate: '2027-01-05',
    displayEndDate: endDate,
  });
  view.find(PrimaryButton).prop('onClick')();
  expect(onSubmit.mock.calls[0][0].bookingDates).toEqual({
    startDate: new Date('2027-01-05T00:00:00Z'),
    endDate: new Date(endDate + 'T00:00:00Z'),
  });
});

it.each(['provider', 'customer'])('opens a legacy enquiry with missing dates for a %s', role => {
  const { view } = renderEnquiry(role, { planType: 'pricePerDay', displayStartDate: '2027-01-05' });
  expect(view.text()).toContain('no complete booking dates');
  expect(view.find(PrimaryButton)).toHaveLength(0);
  expect(view.find(ListingLink)).toHaveLength(role === 'customer' ? 1 : 0);
});
