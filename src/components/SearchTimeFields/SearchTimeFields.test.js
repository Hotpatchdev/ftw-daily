import React from 'react';
import { shallow, configure } from 'enzyme';
import Adapter from 'enzyme-adapter-react-16';
import SearchTimeFields, { quickTimes } from './SearchTimeFields';
import BookingTimeSelect from './BookingTimeSelect';

configure({ adapter: new Adapter() });

it('uses the annotated quick choices and keeps the selected time zone', () => {
  const value = { startTime: '', endTime: '', timeZone: 'America/New_York' };
  const onChange = jest.fn();
  const wrapper = shallow(<SearchTimeFields value={value} onChange={onChange} idPrefix="test" />);
  quickTimes.forEach((option, index) => {
    wrapper.find('.choices button').at(index).simulate('click');
    expect(onChange).toHaveBeenLastCalledWith({
      ...value, startTime: option.start, endTime: option.end,
    });
  });
});

it('keeps a chosen half-hour time and clears both times together', () => {
  const value = { startTime: '09:00', endTime: '17:00', timeZone: 'Europe/London' };
  const onChange = jest.fn();
  const wrapper = shallow(<SearchTimeFields value={value} onChange={onChange} idPrefix="test" />);
  wrapper.find(BookingTimeSelect).first().simulate('change', { target: { value: '10:30' } });
  expect(onChange).toHaveBeenLastCalledWith({ ...value, startTime: '10:30' });
  wrapper.find('button.reset').simulate('click');
  expect(onChange).toHaveBeenLastCalledWith({ ...value, startTime: '', endTime: '' });
});

it('offers half-hour choices and prevents choosing an end before the minimum', () => {
  const wrapper = shallow(<BookingTimeSelect value="14:00" min="14:00" onChange={() => {}} />);
  const option = time => wrapper.find('option').filterWhere(o => o.prop('value') === time);
  expect(option('13:30').prop('disabled')).toBe(true);
  expect(option('14:00').prop('disabled')).toBe(false);
  expect(option('14:30').prop('disabled')).toBe(false);
  expect(option('14:02').exists()).toBe(false);
  expect(option('14:15').exists()).toBe(false);
});

it('shows an invalid restored time as disabled instead of silently rounding it', () => {
  const wrapper = shallow(<BookingTimeSelect value="14:02" onChange={() => {}} />);
  const invalid = wrapper.find('option').filterWhere(o => o.prop('value') === '14:02');
  expect(invalid.prop('disabled')).toBe(true);
  expect(invalid.text()).toContain('choose :00 or :30');
});
