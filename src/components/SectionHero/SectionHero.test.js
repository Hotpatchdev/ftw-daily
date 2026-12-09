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
    </TestProvider>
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
it('does not submit an ambiguous What phrase until a category or keyword mode is chosen', async () => {
  const { wrapper, push } = setup();
  await change(() => wrapper.find(WhatSearchInput).prop('onChange')({ query: 'studio' }), wrapper);
  await change(
    () => wrapper.find('form').simulate('submit', { preventDefault: () => {} }),
    wrapper
  );
  expect(push).not.toHaveBeenCalled();
  expect(wrapper.find('[role="alert"]').text()).toContain('Choose a category');
  await change(
    () => wrapper.find(WhatSearchInput).prop('onChange')({ keywords: 'studio' }),
    wrapper
  );
  await change(
    () => wrapper.find('form').simulate('submit', { preventDefault: () => {} }),
    wrapper
  );
  expect(push.mock.calls[0][0]).toContain('keywords=studio');
  wrapper.unmount();
});
