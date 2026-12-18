import config from '../../config';
import { categoryGroups, whatSuggestions, applyWhatSelection } from '../../util/whatSearch';
import { validURLParamsForExtendedData } from './SearchPage.helpers';

const filters = config.custom.filters;
it.each([
  ['hairdressers', 'hair-stylist'],
  ['hairdressing chair', 'hair-stylist'],
  ['barbers', 'barber'],
  ['nails', 'nail-technician'],
  ['beauty room', 'cosmetics'],
  ['personal training', 'fitness'],
  ['photoshoot', 'photography'],
  ['recording studio', 'recording-studio'],
  ['massage', 'massage-room'],
  ['hot desk', 'desk-space'],
])('keeps the category and location for a search for %s without dates', (query, key) => {
  const options = whatSuggestions(query, categoryGroups(filters));
  expect(options.map(option => option.key)).toContain(key);
  const params = applyWhatSelection({ address: 'Manchester' }, { categoryKeys: [key] });
  expect(validURLParamsForExtendedData(params, filters)).toEqual({
    address: 'Manchester',
    pub_category: 'has_any:' + key,
  });
});
it('retains selections across different activity groups and discards unknown keys', () => {
  const pub_category = 'has_any:cosmetics,photography,unknown,nail-technician';
  expect(validURLParamsForExtendedData({ pub_category }, filters)).toEqual({
    pub_category: 'has_any:cosmetics,photography,nail-technician',
  });
});
