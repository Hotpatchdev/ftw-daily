import React from 'react';
import { shallow, mount } from 'enzyme';
import { TestProvider } from '../../util/test-helpers';
import { createOwnListing } from '../../util/test-data';
import { types } from '../../util/sdkLoader';
import EditListingPricingPanel from './EditListingPricingPanel';
import EditListingSeatsPanel from '../EditListingSeatsPanel/EditListingSeatsPanel';
import { EditListingPricingForm, EditListingSeatsForm } from '../../forms';

const shift = { dayOfWeek: 'mon', startTime: '09:00', endTime: '17:00', seats: 2 };
const plan = { type: 'availability-plan/time', timezone: 'Europe/London', entries: [shift] };
const host = (availabilityPlan = plan) => ({
  listing: createOwnListing('salon', {
    state: 'published',
    price: new types.Money(1500, 'GBP'),
    availabilityPlan,
    publicData: {
      seats: 2,
      minBooking: { minBookingType: 'dailyMinBooking', minBookingCount: 15 },
    },
  }),
  userPublicData: { currency: 'GBP' },
  onSubmit: jest.fn(),
  onChange: jest.fn(),
  errors: {},
  disabled: false,
  ready: false,
  panelUpdated: false,
  updateInProgress: false,
  submitButtonText: 'Save',
});
it.each(['pricePerWeek', 'pricePerMonth'])('adding %s preserves custom hours and minimum', rate => {
  const props = host();
  const form = shallow(<EditListingPricingPanel {...props} />).find(EditListingPricingForm);
  const values = { ...form.prop('initialValues'), [rate]: new types.Money(10000, 'GBP') };
  form.prop('onSubmit')(values);
  const saved = props.onSubmit.mock.calls[0][0];
  expect(saved).not.toHaveProperty('availabilityPlan');
  expect(saved.publicData.minBooking).toEqual(props.listing.attributes.publicData.minBooking);
  expect(saved.publicData[rate].amount).toBe(10000);
});
it('keeps a saved fifteen-day minimum when the pricing form opens', () => {
  const props = host();
  const form = shallow(<EditListingPricingPanel {...props} />).find(EditListingPricingForm);
  const view = mount(
    <TestProvider>
      <EditListingPricingForm {...form.props()} />
    </TestProvider>
  );
  expect(Number(view.find('input#minBookingCount').prop('value'))).toBe(15);
  view.unmount();
});
it('only changes the seat count on existing shifts and writes integer values', () => {
  const props = host();
  const save = shallow(<EditListingSeatsPanel {...props} />)
    .find(EditListingSeatsForm)
    .prop('onSubmit');
  save({ seats: '2' });
  expect(props.onSubmit).toHaveBeenCalledWith({ publicData: { seats: 2 } });
  save({ seats: '3' });
  expect(props.onSubmit).toHaveBeenCalledWith({
    publicData: { seats: 3 },
    availabilityPlan: { ...plan, entries: [{ ...shift, seats: 3 }] },
  });
});
it('does not flatten capacity that differs between shifts', () => {
  const props = host({ ...plan, entries: [shift, { ...shift, dayOfWeek: 'tue', seats: 1 }] });
  const form = shallow(<EditListingSeatsPanel {...props} />).find(EditListingSeatsForm);
  expect(form.prop('lockCapacity')).toBe(true);
  form.prop('onSubmit')({ seats: '4' });
  expect(props.onSubmit).toHaveBeenCalledWith({});
});

it('lets a host save a two-and-a-half-hour minimum without rounding it', () => {
  const props = host();
  const data = props.listing.attributes.publicData;
  data.minBooking = { minBookingType: 'hourlyMinBooking', minBookingCount: 2.5 };
  const form = shallow(<EditListingPricingPanel {...props} />).find(EditListingPricingForm);
  const view = mount(<TestProvider><EditListingPricingForm {...form.props()} /></TestProvider>);
  const input = view.find('input#minBookingCount').getDOMNode();
  expect(input.value).toBe('2.5');
  expect(input.step).toBe('0.5');
  expect(input.validity.stepMismatch).toBe(false);
  view.find('form').simulate('submit');
  expect(props.onSubmit.mock.calls[0][0].publicData.minBooking).toEqual(data.minBooking);
  view.unmount();
});
