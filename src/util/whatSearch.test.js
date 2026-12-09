import config from '../config';
import {
  categoryGroups,
  whatSuggestions,
  applyWhatSelection,
  whatSelectionFromParams,
  whatSelectionLabel,
} from './whatSearch';
const groups = categoryGroups(config.custom.filters);
const keys = q => whatSuggestions(q, groups).map(o => o.key);
const params = {
  address: 'Manchester',
  bounds: 'bounds',
  dates: '2026-12-15,2026-12-16',
  pub_amenities: 'has_all:wifi',
  pub_category: 'has_any:barber',
  keywords: 'old text',
};
it('resolves common intent to the supported category, including synonyms and punctuation', () => {
  expect(keys('nails')).toContain('nail-technician');
  expect(keys('photoshoot')).toContain('photography');
  expect(keys('photo shoot')).toContain('photography');
  expect(keys('salon chair')).toContain('hair-stylist');
  expect(keys('co-working')).toContain('desk-space');
});
it('offers distinct studio choices without committing to one', () => {
  expect(keys('studio')).toEqual(
    expect.arrayContaining(['photography', 'music-studio', 'dance-studio', 'art-studio'])
  );
  expect(applyWhatSelection({}, { query: 'studio' })).toEqual({ keywords: 'studio' });
});
it('does not turn unknown phrases into invented categories', () => {
  expect(whatSuggestions('zzzxxyy', groups)).toEqual([]);
});
it('category selection replaces text without dropping other search constraints', () => {
  const next = applyWhatSelection(params, { categoryKeys: ['nail-technician'] });
  expect(next).toEqual({
    address: params.address,
    bounds: 'bounds',
    dates: params.dates,
    pub_amenities: 'has_all:wifi',
    pub_category: 'has_any:nail-technician',
  });
});
it('explicit keyword mode clears old category instead of narrowing both silently', () => {
  const next = applyWhatSelection(params, { keywords: '  unusual activity  ' });
  expect(next.keywords).toBe('unusual activity');
  expect(next.pub_category).toBeUndefined();
  expect(next.address).toBe('Manchester');
  expect(next.dates).toBe(params.dates);
});
it('reads legacy multiple categories and preserves has_all until a deliberate change', () => {
  const choice = whatSelectionFromParams({ pub_category: 'has_all:barber,hair-stylist' });
  expect(applyWhatSelection({}, choice).pub_category).toBe('has_all:barber,hair-stylist');
  expect(whatSelectionLabel(choice, groups)).toContain('Barber chairs');
});
it('offers broad category selections from the actual configured options', () => {
  const g = whatSuggestions('wellness', groups).find(x => x.categoryKeys);
  expect(g.categoryKeys).toEqual(['therapy-room', 'massage-room', 'clinical-room']);
  expect(whatSelectionLabel({ categoryKeys: g.categoryKeys }, groups)).toBe('Wellness');
});

it('lets people search their own words without choosing a category first', () => {
  expect(applyWhatSelection(params, { query: ' pottery workshop ' })).toEqual({
    address: params.address,
    bounds: params.bounds,
    dates: params.dates,
    pub_amenities: params.pub_amenities,
    keywords: 'pottery workshop',
  });
});
