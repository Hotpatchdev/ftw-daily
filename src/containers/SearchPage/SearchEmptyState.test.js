import React from 'react';
import { shallow } from 'enzyme';
import '../../util/test-helpers';
import SearchEmptyState from './SearchEmptyState';
import WhatSearchInput from '../../components/WhatSearchInput/WhatSearchInput';
const params = {
  keywords: 'pottery workshop',
  address: 'London',
  bounds: 'bounds',
  dates: '2026-12-15,2026-12-16',
  page: 2,
};
it('honestly names an unmatched search and only changes category after a deliberate action', () => {
  const onSearch = jest.fn();
  const w = shallow(
    <SearchEmptyState params={params} onSearch={onSearch} onChangeSearch={() => {}} />
  );
  expect(w.find('h2').text()).toContain('pottery workshop');
  expect(onSearch).not.toHaveBeenCalled();
  w.find('button')
    .filterWhere(b => b.text().includes('Explore Art studios'))
    .simulate('click');
  expect(onSearch).toHaveBeenCalledWith({
    address: 'London',
    bounds: 'bounds',
    dates: params.dates,
    pub_category: 'has_any:art-studio',
  });
});
it('lets people change their own words and keeps the chosen location and dates', () => {
  const onSearch = jest.fn();
  const w = shallow(
    <SearchEmptyState params={params} onSearch={onSearch} onChangeSearch={() => {}} />
  );
  w.find('button')
    .filterWhere(b => b.text() === 'Browse Patch types')
    .simulate('click');
  w.find(WhatSearchInput).prop('onChange')({ query: 'a different activity' });
  w.update();
  w.find('form').simulate('submit', { preventDefault: () => {} });
  expect(onSearch).toHaveBeenCalledWith({
    ...params,
    keywords: 'a different activity',
    page: undefined,
  });
});
it('keeps a direct help route and changes constraints only on request', () => {
  const edit = jest.fn();
  const w = shallow(<SearchEmptyState params={params} onSearch={() => {}} onChangeSearch={edit} />);
  expect(w.find('a').prop('href')).toBe('/static/support/');
  w.find('button')
    .filterWhere(b => b.text() === 'Change location or dates')
    .simulate('click');
  expect(edit).toHaveBeenCalledTimes(1);
});
