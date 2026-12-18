import config from '../../config';
import { createResourceLocatorString } from '../../util/routes';
import { parseSelectFilterOptions } from '../../util/search';
import { createSlug } from '../../util/urlHelpers';
import routeConfiguration from '../../routeConfiguration';

const flatten = (acc, val) => acc.concat(val);

/**
 * Validates a filter search param agains a filters configuration.
 *
 * All invalid param names and values are dropped
 *
 * @param {String} queryParamName Search parameter name
 * @param {Object} paramValue Search parameter value
 * @param {Object} filters Filters configuration
 */

export const validURLParamForExtendedData = (queryParamName, paramValueRaw, filters) => {
  if (typeof paramValueRaw !== 'string' || !paramValueRaw.trim()) return {};

  const matches = filters.filter(filter => filter.queryParamNames.includes(queryParamName));
  if (!matches.length) return {};

  const selectFilters = matches.filter(filter =>
    ['SelectSingleFilter', 'SelectMultipleFilter'].includes(filter.type)
  );
  if (selectFilters.length) {
    // Categories and amenities each use several grouped controls with one shared URL key.
    const allowed = new Set(selectFilters.flatMap(filter => flattenOptions(filter.config.options)));
    const values = [...new Set(parseSelectFilterOptions(paramValueRaw))].filter(key => allowed.has(key));
    const mode = /^has_(any|all):/.exec(paramValueRaw)?.[0] || '';
    return values.length ? { [queryParamName]: mode + values.join(',') } : {};
  }

  const { type, config } = matches[0];
  if (type === 'PriceFilter') {
    const parts = paramValueRaw.split(',');
    const numbers = parts.map(Number);
    if (parts.length !== 2 || parts.some(part => !part.trim()) || !numbers.every(Number.isFinite) ||
      numbers[0] > numbers[1]) return {};
    const { min, max } = config;
    const range = numbers.map(value => Math.max(min, Math.min(max, value)));
    return { [queryParamName]: range.join(',') };
  }
  return { [queryParamName]: paramValueRaw };
};

/**
 * Checks filter param value validity.
 *
 * Non-filter params are dropped.
 *
 * @param {Object} params Search params
 * @param {Object} filters Filters configuration
 */
export const validFilterParams = (params, filters) => {
  const filterParamNames = filters.map(f => f.queryParamNames).reduce(flatten, []).concat('schedule');
  const paramEntries = Object.entries(params);

  return paramEntries.reduce((validParams, entry) => {
    const [paramName, paramValue] = entry;

    if (paramName === 'schedule') return { ...validParams, schedule: paramValue };
    return filterParamNames.includes(paramName)
      ? {
          ...validParams,
          ...validURLParamForExtendedData(paramName, paramValue, filters),
        }
      : { ...validParams };
  }, {});
};

/**
 * Checks filter param value validity.
 *
 * Non-filter params are returned as they are.
 *
 * @param {Object} params Search params
 * @param {Object} filters Filters configuration
 */
export const validURLParamsForExtendedData = (params, filters) => {
  const filterParamNames = filters.map(f => f.queryParamNames).reduce(flatten, []);
  const paramEntries = Object.entries(params);

  return paramEntries.reduce((validParams, entry) => {
    const [paramName, paramValue] = entry;
    return filterParamNames.includes(paramName)
      ? {
          ...validParams,
          ...validURLParamForExtendedData(paramName, paramValue, filters),
        }
      : { ...validParams, [paramName]: paramValue };
  }, {});
};

// Flatten nested options
const flattenOptions = options => {
  return options.reduce((acc, o) => {
    o.children && o.children.length ? o.children.map(c => acc.push(c.key)) : acc.push(o.key);

    return acc;
  }, []);
};

// extract search parameters, including a custom URL params
// which are validated by mapping the values to marketplace custom config.
export const pickSearchParamsOnly = (params, filters, sortConfig) => {
  const { address, origin, bounds, ...rest } = params || {};

  const boundsMaybe = bounds ? { bounds } : {};
  const originMaybe = config.sortSearchByDistance && origin ? { origin } : {};
  const filterParams = validFilterParams(rest, filters);
  const sort = rest[sortConfig.queryParamName];
  const sortMaybe = sort ? { sort } : {};

  return {
    ...boundsMaybe,
    ...originMaybe,
    ...filterParams,
    ...sortMaybe,
  };
};

export const createSearchResultSchema = (listings, address, intl, pub_category, filterConfig) => {
  // Schema for search engines (helps them to understand what this page is about)
  // http://schema.org
  // We are using JSON-LD format
  const siteTitle = config.siteTitle;
  const newAddress = address && address.substring(0, address.indexOf(','));
  const searchAddress =
    newAddress ||
    (address === 'World Wide'
      ? intl.formatMessage({ id: 'SearchPage.schemaMapSearchWW' })
      : intl.formatMessage({ id: 'SearchPage.schemaMapSearch' }));
  const schemaDescription = intl.formatMessage({ id: 'SearchPage.schemaDescription' });
  // const nail = [
  //   'nail-technician',
  //   'hair-stylist',
  //   'cosmetics',
  //   'makeup-artist',
  //   'beauty-treatment-room',
  //   'barber',
  // ];
  // const fitness = ['fitness', 'therapy-room', 'wellness-treatment-room'];
  // const art = ['photography', 'art', 'music'];
  // const event = ['event-space', 'outdoor-site', 'shoot-location'];
  // const space = ['desk-space', 'office-space', 'meeting-room-space'];
  const filt = pub_category ? pub_category.replace('has_any:', '').split(',') : '';
  let schemaTitle;
  if (address === 'World Wide') {
    schemaTitle = intl.formatMessage({ id: 'SearchPage.schemaTitleWW' }, { address, siteTitle });
    // console.log('helpers1: ', searchAddress, address);
  } else if (searchAddress == 'United Kingdom' && address !== 'World Wide') {
    schemaTitle = intl.formatMessage(
      { id: 'SearchPage.schemaTitleUK' },
      { searchAddress, siteTitle }
    );
  } else {
    schemaTitle = intl.formatMessage(
      { id: 'SearchPage.schemaTitle' },
      { searchAddress, siteTitle }
    );
  }
  let firstThreeCategoryTitle;

  const arrayCategory = filterConfig.filter(e => e.queryParamNames[0] === 'pub_category');
  arrayCategory.forEach(e => {
    // let article = 'to rent';
    const arrForHire = [
      'tattoo-and-piercing',
      'dance-studio',
      'sports-hall',
      'outdoor-site',
      'meeting-room-space',
      'conference-room',
      'classroom',
      'recording-studio',
      'gallery-space',
      'rehearsal-space',
      'music-venue',
      'private-event-space',
      'sports-venue',
      'conference-exhibition',
      'outdoor-events',
      'private-dining',
    ];

    const arrToHire = [
      'activity-room',
      'classroom',
      'recording-studio',
      'drama-studio',
      'theatre-space',
    ];
    const arrForHireSpace = [
      'hair-stylist',
      'barber',
      'makeup-artist',
      'nail-technician',
      'cosmetics',
      'beauty-treatment-room',
    ];

    const cat = e.config.catKeys.split(',');
    // console.log('helpers3: ', cat, arrayCategory);

    if (!!filt && filt.sort().join(',') === cat.sort().join(',') && filt.includes('hair-stylist')) {
      firstThreeCategoryTitle = intl.formatMessage(
        { id: 'SearchPage.schemaTitleNairBeauty' },
        { searchAddress, siteTitle }
      );
    } else if (
      !!filt &&
      filt.sort().join(',') === cat.sort().join(',') &&
      filt.includes('therapy-room')
    ) {
      firstThreeCategoryTitle = intl.formatMessage(
        { id: 'SearchPage.schemaTitleWellness' },
        { searchAddress, siteTitle }
      );
    } else if (
      !!filt &&
      filt.sort().join(',') === cat.sort().join(',') &&
      filt.includes('fitness')
    ) {
      firstThreeCategoryTitle = intl.formatMessage(
        { id: 'SearchPage.schemaTitleFitness' },
        { searchAddress, siteTitle }
      );
    }

    if (!!filt && filt.every(e => cat.includes(e))) {
      const article = filt.some(e => arrToHire.includes(e))
        ? 'to hire'
        : // filt.some(e => arrForHire.includes(e)) ? 'for hire' : filt.some(e => arrForHireSpace.includes(e)) ? 'space to rent' : 'to rent';
        filt.some(e => arrForHire.includes(e))
        ? 'for hire'
        : 'to rent';

      const aaa = e.config.options.filter(el => filt.indexOf(el.key) != -1).map(e => e.metaLabel);
      const ddd =
        aaa.includes('Kitchen Space') && aaa.length >= 2
          ? aaa.filter(item => item !== 'Kitchen Space')
          : aaa;
      const uniqueCategory = ddd.join(', ');
      const eventsCat = cat.filter(e => e !== 'kitchen-space');

      // console.log(cat, "!!!!!!!cat");
      // console.log(uniqueCategory, "!!!!!!!!uniqueCategory");

      !uniqueCategory
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitle' },
            { searchAddress, siteTitle }
          ))
        : filt.sort().join(',') === cat.sort().join(',') && filt.includes('hair-stylist')
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitleNairBeauty' },
            { searchAddress, siteTitle }
          ))
        : filt.sort().join(',') === cat.sort().join(',') && filt.includes('therapy-room')
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitleWellness' },
            { searchAddress, siteTitle }
          ))
        : filt.sort().join(',') === cat.sort().join(',') && filt.includes('fitness')
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitleFitness' },
            { searchAddress, siteTitle }
          ))
        : filt.sort().join(',') === cat.sort().join(',') && filt.includes('photography')
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitlePhotographyFilm' },
            { searchAddress, siteTitle }
          ))
        : filt.sort().join(',') === cat.sort().join(',') && filt.includes('desk-space')
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitleCoworking' },
            { searchAddress, siteTitle }
          ))
        : filt.sort().join(',') === cat.sort().join(',') && filt.includes('music-studio')
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitleMusicArts' },
            { searchAddress, siteTitle }
          ))
        : filt.sort().join(',') === cat.sort().join(',') && filt.includes('music-venue')
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitleEventsVenues' },
            { searchAddress, siteTitle }
          ))
        : filt.sort().join(',') === cat.sort().join(',') && filt.includes('kitchen-space')
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitleKitchensandPopUps' },
            { searchAddress, siteTitle }
          ))
        : address !== 'World Wide'
        ? (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitleNew' },
            { uniqueCategory, article, searchAddress, siteTitle }
          ))
        : (schemaTitle = intl.formatMessage(
            { id: 'SearchPage.schemaTitleNewWW' },
            { uniqueCategory, article, searchAddress, siteTitle }
          ));
    }
  });

  // SearchPage.schemaTitleStudios
  const schemaListings = listings.map((l, i) => {
    const title = l.attributes.title;
    const pathToItem = createResourceLocatorString('ListingPage', routeConfiguration(), {
      id: l.id.uuid,
      slug: createSlug(title),
    });
    return {
      '@type': 'ListItem',
      position: i,
      url: `${config.canonicalRootURL}${pathToItem}`,
      name: title,
    };
  });

  const schemaMainEntity = JSON.stringify({
    '@type': 'ItemList',
    name: searchAddress,
    itemListOrder: 'http://schema.org/ItemListOrderAscending',
    itemListElement: schemaListings,
  });
  return {
    title: firstThreeCategoryTitle || schemaTitle,
    description: schemaDescription,
    schema: {
      '@context': 'http://schema.org',
      '@type': 'SearchResultsPage',
      description: schemaDescription,
      name: schemaTitle,
      mainEntity: [schemaMainEntity],
    },
  };
};
