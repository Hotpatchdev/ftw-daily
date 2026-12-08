const { validateBookingMinimum, validateBookingRequest } = require('../../src/util/bookingMinimum');
const { transactionLineItems } = require('./lineItems');
const { types } = require('sharetribe-flex-sdk');

const listing = count => ({ attributes: { price: new types.Money(2000, 'GBP'), publicData: { minBooking: { minBookingType: 'hourlyMinBooking', minBookingCount: count } } } });
const booking = { startDate: new Date('2027-02-01T09:00Z'), endDate: new Date('2027-02-01T15:00Z'), type: 'price' };

it('rejects off-grid hourly pricing requests even when submitted directly', () => {
  ['2027-02-01T14:02Z', '2027-02-01T14:15Z', '2027-02-01T14:30:01Z', '2027-02-01T14:30:00.001Z'].forEach(endDate => {
    expect(() => transactionLineItems(listing(1), { ...booking, endDate })).toThrow('30-minute steps');
  });
  expect(() => transactionLineItems(listing(1), { ...booking, startDate: '2027-02-01T09:02Z' })).toThrow('30-minute steps');
  expect(transactionLineItems(listing(1), { ...booking, startDate: '2027-02-01T12:30Z', endDate: '2027-02-01T13:30Z' })[0].quantity).toBe(1);
  expect(transactionLineItems(listing(1), { ...booking, startDate: '2027-02-01T13:00Z', endDate: '2027-02-01T14:30Z' })[0].quantity).toBe(1.5);
});

it('checks the listing local clock rather than assuming UTC half-hours', () => {
  const space = listing(1);
  space.attributes.availabilityPlan = { timezone: 'Asia/Kathmandu' };
  const local = { ...booking, startDate: '2027-02-01T07:15Z', endDate: '2027-02-01T08:45Z' };
  expect(transactionLineItems(space, local)[0].quantity).toBe(1.5);
  expect(() => transactionLineItems(space, { ...local, startDate: '2027-02-01T07:00Z' })).toThrow('30-minute steps');
});

it('prices a valid individual session using the actual listing rate', () => {
  const items = transactionLineItems(listing(5), booking);
  expect(items[0].quantity).toBe(6);
  expect(items[0].unitPrice.amount).toBe(2000);
});
it('rechecks the current minimum on the server, even if it changed after search', () => {
  expect(() => transactionLineItems(listing(8), booking)).toThrow('Minimum booking: 8 hours');
});
it('checks real daily minimums against the submitted consecutive date group', () => {
  const space = { attributes: { publicData: { minBooking: { minBookingType: 'dailyMinBooking', minBookingCount: '5' } } } };
  expect(() => validateBookingMinimum(space, { type: 'pricePerDay', startDate: '2027-02-01', endDate: '2027-02-06' })).not.toThrow();
  expect(() => validateBookingMinimum(space, { type: 'pricePerDay', startDate: '2027-02-01', endDate: '2027-02-05' })).toThrow('Minimum booking');
});
it('rejects invalid dates, units and malformed minimum rules', () => {
  expect(() => validateBookingMinimum(listing(5), { ...booking, startDate: null })).toThrow();
  expect(() => validateBookingMinimum(listing(5), { ...booking, endDate: booking.startDate })).toThrow();
  expect(() => validateBookingMinimum(listing(5), { ...booking, type: 'fake' })).toThrow();
  expect(() => validateBookingMinimum(listing('bad'), booking)).toThrow();
});
it('requires the reservation dates and unit to match the priced booking', () => {
  const body = { params: { bookingStart: booking.startDate, bookingEnd: booking.endDate, type: 'price', protectedData: { type: 'price' } } };
  expect(() => validateBookingRequest(booking, body)).not.toThrow();
  expect(() => validateBookingRequest(booking, { params: { ...body.params, bookingEnd: new Date('2027-02-01T10:00Z') } })).toThrow('must match');
  expect(() => validateBookingRequest(booking, { params: { ...body.params, type: 'pricePerDay' } })).toThrow('must match');
});

it('checks a complete daily schedule before pricing one of its shorter groups', () => {
  const space={attributes:{publicData:{pricePerDay:{amount:500,currency:'EUR'},minBooking:{minBookingType:'dailyMinBooking',minBookingCount:3}}}};
  const schedule={unit:'daily',days:['2027-02-01','2027-02-02','2027-02-10']};
  const group={type:'pricePerDay',startDate:'2027-02-10',endDate:'2027-02-11'};
  expect(transactionLineItems(space,group,{minimumSchedule:schedule})[0].quantity).toBe(1);
  expect(()=>transactionLineItems(space,group,{minimumSchedule:{...schedule,days:['2027-02-01','2027-02-10']}})).toThrow('Minimum booking');
  expect(()=>transactionLineItems(space,{...group,endDate:'2027-02-12'},{minimumSchedule:schedule})).toThrow('must match');
  // Browser fields cannot exempt a standalone checkout from its interval minimum.
  expect(()=>transactionLineItems(space,{...group,schedule,minimumSchedule:schedule})).toThrow('Minimum booking');
});
