import { discoverySearchParams, validateDiscoverySearch } from './discoverySearch';

describe('discovery search', () => {
  it('supports an unrestricted browse without inventing a location', () => {
    expect(discoverySearchParams({})).toEqual({});
  });
  it('combines keyword, selected Google bounds and the existing inclusive date filter', () => {
    expect(
      discoverySearchParams({
        keywords: '  salon chair ',
        location: { search: 'London', selectedPlace: { bounds: 'bounds', address: 'London, UK' } },
        startDate: '2026-11-01',
        endDate: '2026-11-02',
      })
    ).toEqual({
      keywords: 'salon chair',
      address: 'London, UK',
      bounds: 'bounds',
      dates: '2026-11-01,2026-11-02',
    });
  });
  it('rejects unselected location text instead of silently ignoring it', () => {
    expect(validateDiscoverySearch({ location: { search: 'London' } }).location).toBeTruthy();
  });
  it('requires both dates and rejects a reversed date range', () => {
    expect(validateDiscoverySearch({ startDate: '2026-11-02' }).dates).toBeTruthy();
    expect(
      validateDiscoverySearch({ startDate: '2026-11-02', endDate: '2026-11-01' }).dates
    ).toBeTruthy();
    expect(validateDiscoverySearch({ startDate: '2026-11-02', endDate: '2026-11-02' })).toEqual({});
  });
});

it('routes What selections to category filters while retaining current-location bounds and dates', () => {
  expect(
    discoverySearchParams({
      what: { categoryKeys: ['nail-technician'] },
      keywords: 'nails',
      location: {
        search: 'Current location',
        selectedPlace: { address: 'Current location', bounds: 'nearby-bounds' },
      },
      startDate: '2026-12-15',
      endDate: '2026-12-16',
    })
  ).toEqual({
    pub_category: 'has_any:nail-technician',
    address: 'Current location',
    bounds: 'nearby-bounds',
    dates: '2026-12-15,2026-12-16',
  });
});
it('accepts a normal search with typed words as well as a category choice', () => {
  expect(validateDiscoverySearch({ what: { query: 'studio' } })).toEqual({});
  expect(discoverySearchParams({ what: { query: 'pottery workshop' } })).toEqual({
    keywords: 'pottery workshop',
  });
  expect(discoverySearchParams({ what: { keywords: 'studio' } })).toEqual({ keywords: 'studio' });
});
