import React from 'react';
import { mount } from 'enzyme';
import { act } from 'react-dom/test-utils';
import '../../util/test-helpers';
import WhatSearchInput from './WhatSearchInput';
const setup = (initial = {}) => {
  const change = jest.fn();
  const Host = () => {
    const [value, setValue] = React.useState(initial);
    return (
      <WhatSearchInput
        id="what-test"
        value={value}
        onChange={v => {
          change(v);
          setValue(v);
        }}
      />
    );
  };
  const wrapper = mount(<Host />);
  return { wrapper, change };
};
const type = (w, text) => {
  act(() => {
    w.find('input').simulate('change', { target: { value: text } });
  });
  w.update();
};
const clickText = (w, text) => {
  act(() => {
    w.find('button')
      .filterWhere(b => b.text().includes(text))
      .first()
      .simulate('click');
  });
  w.update();
};
it('allows browsing categories and choosing a specific supported Patch type', () => {
  const { wrapper, change } = setup();
  act(() => {
    wrapper.find('input').simulate('focus');
  });
  wrapper.update();
  clickText(wrapper, 'Browse all categories');
  clickText(wrapper, 'Wellness');
  clickText(wrapper, 'Massage rooms');
  expect(change).toHaveBeenLastCalledWith({
    categoryKeys: ['massage-room'],
    searchMode: 'has_any',
  });
  expect(wrapper.find('input').prop('value')).toBe('Massage rooms');
  expect(wrapper.find('[role="listbox"]')).toHaveLength(0);
  wrapper.unmount();
});
it('keeps ambiguous typed text uncommitted and supports deliberate keyboard selection', () => {
  const { wrapper, change } = setup();
  type(wrapper, 'studio');
  expect(change).toHaveBeenLastCalledWith({ query: 'studio' });
  expect(wrapper.find('[role="option"]').length).toBeGreaterThan(1);
  act(() => {
    wrapper.find('input').simulate('keydown', { key: 'ArrowDown', preventDefault: () => {} });
  });
  wrapper.update();
  act(() => {
    wrapper.find('input').simulate('keydown', { key: 'Enter', preventDefault: () => {} });
  });
  wrapper.update();
  expect(change.mock.calls[change.mock.calls.length - 1][0].categoryKeys).toHaveLength(1);
  wrapper.unmount();
});
it('offers an explicit keyword fallback with no invented match', () => {
  const { wrapper, change } = setup();
  type(wrapper, 'zzzxxyy');
  expect(wrapper.find('[role="option"]')).toHaveLength(0);
  clickText(wrapper, 'Search for');
  expect(change).toHaveBeenLastCalledWith({ keywords: 'zzzxxyy' });
  wrapper.unmount();
});
it('clears a selection and does not open by itself on initial render', () => {
  const { wrapper, change } = setup({ categoryKeys: ['hair-stylist'] });
  expect(wrapper.find('[role="listbox"]')).toHaveLength(0);
  clickText(wrapper, '×');
  expect(change).toHaveBeenLastCalledWith({});
  expect(wrapper.find('input').prop('value')).toBe('');
  wrapper.unmount();
});
it('ArrowUp begins at the last suggestion and Escape closes without submitting', () => {
  const { wrapper, change } = setup();
  type(wrapper, 'nails');
  act(() => {
    wrapper.find('input').simulate('keydown', { key: 'ArrowUp', preventDefault: () => {} });
  });
  wrapper.update();
  expect(
    wrapper
      .find('[role="option"]')
      .last()
      .prop('aria-selected')
  ).toBe(true);
  const stopPropagation = jest.fn();
  act(() => {
    wrapper
      .find('input')
      .simulate('keydown', { key: 'Escape', preventDefault: () => {}, stopPropagation });
  });
  wrapper.update();
  expect(stopPropagation).toHaveBeenCalled();
  expect(wrapper.find('[role="listbox"]')).toHaveLength(0);
  expect(change).toHaveBeenLastCalledWith({ query: 'nails' });
  wrapper.unmount();
});

it('keeps explicit text search reachable when leaving the input with Tab', () => {
  const { wrapper, change } = setup();
  type(wrapper, 'zzzxxyy');
  act(() => {
    wrapper.find('input').simulate('keydown', { key: 'Tab' });
  });
  wrapper.update();
  expect(wrapper.find('button.keywordButton')).toHaveLength(1);
  clickText(wrapper, 'Search for');
  expect(change).toHaveBeenLastCalledWith({ keywords: 'zzzxxyy' });
  wrapper.unmount();
});

it('does not block Enter when someone wants to search their own words', () => {
  const { wrapper } = setup();
  type(wrapper, 'pottery workshop');
  const preventDefault = jest.fn();
  act(() => {
    wrapper.find('input').simulate('keydown', { key: 'Enter', preventDefault });
  });
  expect(preventDefault).not.toHaveBeenCalled();
  wrapper.unmount();
});
