import React from 'react';
import { mount } from 'enzyme';
import { act } from 'react-dom/test-utils';
import '../../util/test-helpers';
import { BookingScheduleFormComponent } from './BookingScheduleForm';
import BookingSchedulePicker from '../BookingSchedulePicker/BookingSchedulePicker';
import BookingPeriodPicker from '../BookingPeriodPicker/BookingPeriodPicker';
import { fetchListingScheduleSlots } from '../../util/scheduleSearch';

const schedule = { unit: 'hourly', days: ['2027-02-01'], start: '09:00', end: '15:00', same: true, timeZone: 'Europe/London' };
const listing = { id: { uuid: 'space' }, attributes: { price: { amount: 1000, currency: 'GBP' }, availabilityPlan: { timezone: 'America/New_York' }, publicData: { minBooking: { minBookingType: 'hourlyMinBooking', minBookingCount: 5 } } } };
const quote = { schedule, groups: [{ day: '2027-02-01', start: new Date('2027-02-01T09:00Z'), end: new Date('2027-02-01T15:00Z'), total: 6600, currency: 'GBP', items: [{ code: 'line-item/units', lineTotal: { amount: 6000, currency: 'GBP' } }, { code: 'line-item/customer-commission', lineTotal: { amount: 600, currency: 'GBP' } }] }] };
const props = () => ({ listing, bookingType: 'price', onCheckSchedule: jest.fn().mockResolvedValue(quote), onReview: jest.fn(), history: { replace: jest.fn() }, location: { pathname: '/l/test/space', search: '', state: { returnTo: '/s' } } });
let wrapper;
beforeEach(() => jest.useFakeTimers());
afterEach(() => { if (wrapper) wrapper.unmount(); jest.useRealTimers(); });
const settle = async () => { await act(async () => { jest.advanceTimersByTime(400); await Promise.resolve(); }); wrapper.update(); };
it('loads the minimum hint through the real availability helper with a valid half-hour probe', async () => {
  const p = props();
  p.listing = { ...listing, id: { uuid: 'half-hour-availability-probe' } };
  const slots = [{ id: { uuid: 'probe-slot' }, attributes: { start: '2027-02-01T09:00Z', end: '2027-02-01T17:00Z', seats: 1 } }];
  const sdk = { timeslots: { query: jest.fn().mockResolvedValue({ data: { data: slots, meta: { totalItems: 1, totalPages: 1 } } }) } };
  p.onLoadAvailability = (space, value, active) => fetchListingScheduleSlots(sdk, space, value, active);
  act(() => { wrapper = mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(schedule)} />); });
  await settle();
  expect(sdk.timeslots.query).toHaveBeenCalledWith(expect.objectContaining({
    start: new Date('2027-02-01T00:00Z'), end: new Date('2027-02-01T23:30Z'),
  }));
  expect(wrapper.text()).not.toContain('Availability could not be checked');
  expect(wrapper.text()).toContain('Earliest finish: 14:00');
  expect(wrapper.find(BookingSchedulePicker).prop('availabilitySlots')).toHaveLength(1);
});
it('waits for live slots before updating an automatic minimum finish', async () => {
  const p = props();
  let resolveSlots;
  p.onLoadAvailability = jest.fn(() => new Promise(resolve => { resolveSlots = resolve; }));
  act(() => { wrapper = mount(<BookingScheduleFormComponent {...p} searchDates="2027-02-01,2027-02-01" />); });
  await settle();
  const picker = wrapper.find(BookingSchedulePicker);
  const current = picker.prop('value');
  act(() => { picker.prop('onChange')({...current,start:'10:00'}); });
  wrapper.update();
  expect(wrapper.find(BookingSchedulePicker).prop('value').end).toBe('14:00');
  await act(async () => {
    resolveSlots([{attributes:{start:'2027-02-01T14:00Z',end:'2027-02-01T22:00Z',seats:1}}]);
    await Promise.resolve();
  });
  wrapper.update();
  expect(wrapper.find(BookingSchedulePicker).prop('value').end).toBe('15:00');
});
it('offers a retry after an availability failure', async () => {
  const p = props();
  p.onLoadAvailability = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
  act(() => { wrapper = mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(schedule)} />); });
  await settle();
  expect(wrapper.text()).toContain('Availability could not be checked');
  act(() => { wrapper.find('button').filterWhere(b => b.text() === 'Retry availability').simulate('click'); });
  await settle();
  expect(p.onLoadAvailability).toHaveBeenCalledTimes(2);
  expect(wrapper.text()).toContain('minimum does not fit');
});
it('loads live availability separately from the chosen hours and discards a slow previous date', async () => {
  const p = props();
  let resolveOld;
  p.onLoadAvailability = jest.fn().mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; })).mockResolvedValue([]);
  act(() => { wrapper = mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(schedule)} />); });
  await settle();
  expect(p.onLoadAvailability.mock.calls[0][1]).toMatchObject({start:'00:00',end:'23:30',days:schedule.days,timeZone:schedule.timeZone});
  act(() => { wrapper.find(BookingSchedulePicker).prop('onChange')({...schedule,days:['2027-02-03']}); });
  await settle();
  await act(async () => { resolveOld([{attributes:{start:'2027-02-01T09:00Z',end:'2027-02-01T17:00Z',seats:1}}]); await Promise.resolve(); });
  wrapper.update();
  expect(wrapper.find(BookingSchedulePicker).prop('availabilitySlots')).toEqual([]);
  expect(wrapper.text()).toContain('minimum does not fit');
});
it('appears directly on a listing with the host timezone, minimum and required dates', () => {
  const p = props();
  act(() => { wrapper = mount(<BookingScheduleFormComponent {...p} />); });
  expect(wrapper.text()).toContain('Minimum booking: 5 hours');
  expect(wrapper.find(BookingSchedulePicker).props()).toMatchObject({ showUnits: false, required: true, value: { days: [], end: '14:00', timeZone: 'America/New_York' } });
  expect(wrapper.text()).toContain('Select dates to see availability');
  expect(p.onCheckSchedule).not.toHaveBeenCalled();
});
it('shows the server total and fee before passing exact dates into checkout', async () => {
  const p = props();
  act(() => { wrapper = mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(schedule)} />); });
  await settle();
  expect(wrapper.text()).toContain('£60.00');
  expect(wrapper.text()).toContain('Service fee£6.00');
  expect(wrapper.text()).toContain('Total£66.00');
  wrapper.find('button.continue').simulate('click');
  expect(p.history.replace.mock.calls[0][0].search).toContain('schedule=');
  expect(p.onReview).toHaveBeenCalledWith('hourly', quote.groups[0]);
});
it('removes the old quote immediately when an edit is below the minimum', async () => {
  const p = props();
  act(() => { wrapper = mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(schedule)} />); });
  await settle();
  act(() => { wrapper.find(BookingSchedulePicker).prop('onChange')({ ...schedule, end: '11:00' }); });
  wrapper.update();
  expect(wrapper.find('button.continue')).toHaveLength(0);
  expect(wrapper.find('[role="alert"]').text()).toContain('minimum');
  expect(p.onCheckSchedule).toHaveBeenCalledTimes(1);
});
it('ignores a slow old quote after the user changes dates', async () => {
  const p = props();
  let resolveOld;
  p.onCheckSchedule.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }));
  act(() => { wrapper = mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(schedule)} />); });
  await settle();
  act(() => { wrapper.find(BookingSchedulePicker).prop('onChange')({ ...schedule, days: [] }); });
  await act(async () => { resolveOld(quote); await Promise.resolve(); });
  wrapper.update();
  expect(wrapper.find('button.continue')).toHaveLength(0);
});
it('reviews multiple sessions with one fee-inclusive total and one checkout', async () => {
  const old = process.env.REACT_APP_COMBINED_BOOKINGS;
  process.env.REACT_APP_COMBINED_BOOKINGS = 'true';
  try {
    const p = props();
    p.onCombinedReady = jest.fn().mockResolvedValue(true);
    const second = { ...quote.groups[0], day:'2027-02-03', start:new Date('2027-02-03T09:00Z'), end:new Date('2027-02-03T15:00Z') };
    const full = { schedule:{...schedule,days:['2027-02-01','2027-02-03']}, groups:[quote.groups[0],second] };
    p.onCheckSchedule.mockResolvedValue(full);
    act(() => { wrapper = mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(full.schedule)} />); });
    await settle();
    expect(wrapper.text()).toContain('Total for all sessions£132.00');
    expect(wrapper.text()).toContain('one payment and one host confirmation');
    expect(wrapper.find('button.continue')).toHaveLength(1);
    wrapper.find('button.continue').simulate('click');
    expect(p.onReview).toHaveBeenCalledWith('hourly',second,full.schedule);
  } finally { if(old===undefined) delete process.env.REACT_APP_COMBINED_BOOKINGS; else process.env.REACT_APP_COMBINED_BOOKINGS=old; }
});

it('does not offer separate checkouts when only the total daily schedule meets the minimum',async()=>{
  const p=props();
  p.listing={...listing,attributes:{...listing.attributes,publicData:{minBooking:{minBookingType:'dailyMinBooking',minBookingCount:3}}}};
  p.bookingType='pricePerDay';
  const daily={unit:'daily',days:['2027-02-01','2027-02-02','2027-02-10']};
  const full={schedule:daily,requiresCombinedCheckout:true,groups:[{...quote.groups[0],start:new Date('2027-02-01'),end:new Date('2027-02-03')},{...quote.groups[0],day:'2027-02-10',start:new Date('2027-02-10'),end:new Date('2027-02-11')}]};
  p.onCheckSchedule.mockResolvedValue(full);
  act(()=>{wrapper=mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(daily)} />);});
  await settle();
  expect(wrapper.text()).not.toContain('shorter than');
  expect(wrapper.find('button.continue')).toHaveLength(0);
  expect(wrapper.text()).toContain('need one combined checkout');
  wrapper.unmount();
  p.onCombinedReady=jest.fn().mockResolvedValue(true);
  act(()=>{wrapper=mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(daily)} />);});
  await settle();
  expect(wrapper.find('button.continue')).toHaveLength(1);
  wrapper.find('button.continue').simulate('click');
  expect(p.onReview).toHaveBeenCalledWith('daily',full.groups[1],daily);
});

const weeklyDays = first => Array.from({length:7},(_,i)=>new Date(Date.parse(first)+i*86400000).toISOString().slice(0,10));
it('preserves the weekly rate on an ordinary one-block checkout', async () => {
  const p=props(); p.bookingType='pricePerWeek';
  p.listing={...listing,attributes:{...listing.attributes,publicData:{pricePerWeek:{amount:7000,currency:'GBP'}}}};
  const value={unit:'daily',rateType:'pricePerWeek',days:weeklyDays('2027-02-01')};
  const group={...quote.groups[0],day:'2027-02-01',lastDay:'2027-02-07',start:new Date('2027-02-01'),end:new Date('2027-02-08')};
  p.onCheckSchedule.mockResolvedValue({schedule:value,groups:[group]});
  act(()=>{wrapper=mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(value)} />);});
  await settle();
  expect(wrapper.text()).toContain('Pick your weeks. We’ll count the days.');
  wrapper.find('button.continue').simulate('click');
  expect(p.onReview).toHaveBeenCalledWith('daily',group,undefined,'pricePerWeek');
});
it('sends separated weeks to one combined checkout with their weekly rate retained', async () => {
  const p=props(); p.bookingType='pricePerWeek';p.onCombinedReady=jest.fn().mockResolvedValue(true);
  p.listing={...listing,attributes:{...listing.attributes,publicData:{pricePerWeek:{amount:7000,currency:'GBP'}}}};
  const value={unit:'daily',rateType:'pricePerWeek',days:[...weeklyDays('2027-02-01'),...weeklyDays('2027-02-15')]};
  const groups=[{...quote.groups[0],day:'2027-02-01',lastDay:'2027-02-07',start:new Date('2027-02-01'),end:new Date('2027-02-08')},
    {...quote.groups[0],day:'2027-02-15',lastDay:'2027-02-21',start:new Date('2027-02-15'),end:new Date('2027-02-22')}];
  p.onCheckSchedule.mockResolvedValue({schedule:value,groups});
  act(()=>{wrapper=mount(<BookingScheduleFormComponent {...p} initialSchedule={JSON.stringify(value)} />);});
  await settle();
  expect(wrapper.find('button.continue')).toHaveLength(1);
  wrapper.find('button.continue').simulate('click');
  expect(p.onReview).toHaveBeenCalledWith('daily',groups[1],value,'pricePerWeek');
  act(()=>{wrapper.find(BookingPeriodPicker).prop('onChange')({...value,draftPending:true});});
  wrapper.update();
  expect(wrapper.find('button.continue')).toHaveLength(0);
  expect(wrapper.text()).toContain('Choose dates for each booking block');
});
