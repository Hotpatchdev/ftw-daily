import config from '../../config';
import { createResourceLocatorString } from '../../util/routes';
import { createSlug } from '../../util/urlHelpers';
import routeConfiguration from '../../routeConfiguration';

import { validFilterParams } from './searchFilters';
export { validFilterParams, validURLParamForExtendedData, validURLParamsForExtendedData } from './searchFilters';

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
