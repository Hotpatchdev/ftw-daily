import React from 'react';
import { mount } from 'enzyme';
import { act } from 'react-dom/test-utils';
import { TestProvider } from '../../util/test-helpers';
import SectionHero from './SectionHero';
import { types as sdkTypes } from '../../util/sdkLoader';
const { LatLng, LatLngBounds } = sdkTypes;
import WhatSearchInput from '../WhatSearchInput/WhatSearchInput';
import LocationAutocompleteInput from '../LocationAutocompleteInput/LocationAutocompleteInput';
const setup = () => {
  window.google = { maps: {} };
  const push = jest.fn();
  const wrapper = mount(
    <TestProvider>
      <SectionHero history={{ push }} />
    </TestProvider>,
    { attachTo: document.body.appendChild(document.createElement('div')) }
  );
  return { wrapper, push };
};
const change = async (fn, w) => {
  await act(async () => {
    fn();
    await Promise.resolve();
  });
  w.update();
};
afterEach(() => {
  delete window.google;
  document.body.innerHTML = '';
});
it('submits a chosen category with selected location bounds instead of leftover typed keywords', async () => {
  const { wrapper, push } = setup();
  await change(
    () => wrapper.find(WhatSearchInput).prop('onChange')({ categoryKeys: ['nail-technician'] }),
    wrapper
  );
  await change(
    () =>
      wrapper
        .find(LocationAutocompleteInput)
        .prop('input')
        .onChange({
          search: 'London',
          selectedPlace: {
            address: 'London, UK',
            bounds: new LatLngBounds(new LatLng(52, 0), new LatLng(50, -1)),
          },
        }),
    wrapper
  );
  await change(
    () => wrapper.find('form').simulate('submit', { preventDefault: () => {} }),
    wrapper
  );
  expect(push).toHaveBeenCalledTimes(1);
  const url = push.mock.calls[0][0];
  expect(url).toContain('pub_category=has_any%3Anail-technician');
  expect(new URL(url, 'https://staging.hotpatch.com').searchParams.get('bounds')).toBe(
    '52,0,50,-1'
  );
  expect(url).not.toContain('keywords=');
  wrapper.unmount();
});
it('lets the normal search button submit typed words without forcing a category choice', async () => {
  const { wrapper, push } = setup();
  await change(
    () => wrapper.find(WhatSearchInput).prop('onChange')({ query: 'pottery workshop' }),
    wrapper
  );
  await change(
    () => wrapper.find('form').simulate('submit', { preventDefault: () => {} }),
    wrapper
  );
  expect(push).toHaveBeenCalledTimes(1);
  expect(
    new URL(push.mock.calls[0][0], 'https://staging.hotpatch.com').searchParams.get('keywords')
  ).toBe('pottery workshop');
  wrapper.unmount();
});

it('retains both native date input values through rerenders and category submission', async () => {
  const { wrapper, push } = setup();
  await change(
    () => wrapper.find('button[aria-controls="discovery-dates"]').simulate('click'),
    wrapper
  );
  const setNativeDate = async (name, value) => {
    await change(() => {
      const node = wrapper.find(`input[name="${name}"]`).getDOMNode();
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(
        node,
        value
      );
      node.dispatchEvent(new window.Event('input', { bubbles: true }));
    }, wrapper);
  };
  await setNativeDate('startDate', '2026-12-15');
  await setNativeDate('endDate', '2026-12-16');
  await change(
    () => wrapper.find(WhatSearchInput).prop('onChange')({ categoryKeys: ['nail-technician'] }),
    wrapper
  );
  expect(wrapper.find('input[name="startDate"]').prop('value')).toBe('2026-12-15');
  expect(wrapper.find('input[name="endDate"]').prop('value')).toBe('2026-12-16');
  await change(
    () => wrapper.find('form').simulate('submit', { preventDefault: () => {} }),
    wrapper
  );
  expect(push).toHaveBeenCalledTimes(1);
  const params = new URL(push.mock.calls[0][0], 'https://staging.hotpatch.com').searchParams;
  expect(params.get('dates')).toBe('2026-12-15,2026-12-16');
  expect(params.get('pub_category')).toBe('has_any:nail-technician');
  wrapper.unmount();
});

it('runs the explicit Search for action immediately and still validates incomplete dates', async () => {
  const { wrapper, push } = setup();
  await change(
    () =>
      wrapper
        .find(WhatSearchInput)
        .find('input')
        .simulate('change', { target: { value: 'pottery workshop' } }),
    wrapper
  );
  await change(() => wrapper.find('button.keywordButton').simulate('click'), wrapper);
  expect(push).toHaveBeenCalledTimes(1);
  expect(
    new URL(push.mock.calls[0][0], 'https://staging.hotpatch.com').searchParams.get('keywords')
  ).toBe('pottery workshop');
  await change(
    () => wrapper.find('button[aria-controls="discovery-dates"]').simulate('click'),
    wrapper
  );
  await change(
    () =>
      wrapper
        .find('input[name="startDate"]')
        .simulate('input', { target: { value: '2026-12-15' } }),
    wrapper
  );
  await change(
    () =>
      wrapper
        .find(WhatSearchInput)
        .find('input')
        .simulate('change', { target: { value: 'pottery workshop' } }),
    wrapper
  );
  await change(() => wrapper.find('button.keywordButton').simulate('click'), wrapper);
  expect(push).toHaveBeenCalledTimes(1);
  expect(wrapper.find('[role="alert"]').text()).toContain('Choose both a start and end date');
  wrapper.unmount();
});
