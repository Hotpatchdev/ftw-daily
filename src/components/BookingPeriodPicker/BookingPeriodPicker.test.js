import React from 'react';
import { mount } from 'enzyme';
import { act } from 'react-dom/test-utils';
import '../../util/test-helpers';
import BookingPeriodPicker from './BookingPeriodPicker';
const days = Array.from({ length: 7 }, (_, i) => `2027-02-0${i + 1}`);
const initial = { unit: 'daily', rateType: 'pricePerWeek', days };
it('quick-selects exact weeks and labels finish intervals from the selected start', () => {
  const onChange = jest.fn();
  const wrapper = mount(
    <BookingPeriodPicker value={initial} onChange={onChange} type="pricePerWeek" />
  );
  act(() => {
    wrapper
      .find('button')
      .filterWhere(b => b.text() === '3 weeks')
      .simulate('click');
  });
  wrapper.update();
  expect(onChange.mock.calls[0][0].days).toHaveLength(21);
  expect(
    wrapper
      .find('button')
      .filterWhere(b => b.prop('aria-label') === 'Sunday 21 February 2027, 3 weeks').length
  ).toBe(1);
  wrapper.unmount();
});
it('adds a separate block and keeps its gaps out of the booking', () => {
  const onChange = jest.fn();
  const wrapper = mount(
    <BookingPeriodPicker value={initial} onChange={onChange} type="pricePerWeek" />
  );
  act(() => {
    wrapper
      .find('button')
      .filterWhere(b => b.text().includes('Add a separate'))
      .simulate('click');
  });
  wrapper.update();
  expect(onChange.mock.calls[0][0].draftPending).toBe(true);
  act(() => {
    wrapper.find('input').simulate('change', { target: { value: '2027-02-15' } });
  });
  wrapper.update();
  const selection = onChange.mock.calls[1][0];
  expect(selection.days).toHaveLength(14);
  expect(selection.days).not.toContain('2027-02-08');
  expect(selection.days[13]).toBe('2027-02-21');
  expect(selection.draftPending).toBe(false);
  wrapper.unmount();
});
