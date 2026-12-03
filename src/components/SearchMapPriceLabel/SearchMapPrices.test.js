import React from 'react';
import { shallow } from 'enzyme';
import '../../util/test-helpers';
import { createListing, fakeIntl } from '../../util/test-data';
import { SearchMapPriceLabel } from './SearchMapPriceLabel';
import { ListingCard } from '../SearchMapInfoCard/SearchMapInfoCard';

const intl = { ...fakeIntl,
  formatNumber: (amount, options) => new Intl.NumberFormat('en-GB', options).format(amount),
  formatMessage: ({ id }) => ({ pricePerDay: 'd', pricePerWeek: 'w' }[id.split('.').pop()] || id),
};
const listing = createListing('map-price', { price: null, publicData: {
  pricePerDay: { amount: 500, currency: 'EUR' },
  pricePerWeek: { amount: 2500, currency: 'EUR' },
} });

it.each([SearchMapPriceLabel, ListingCard])('shows the EUR amount and selected unit in the map', Component => {
  const card = shallow(<Component listing={listing} intl={intl} activePrice="pricePerDay" />);
  expect(card.text()).toContain('€5.00 / d');
  expect(card.text()).not.toContain('GBP');
  card.setProps({ activePrice: 'pricePerWeek' });
  expect(card.text()).toContain('€25.00 / w');
  expect(card.text()).not.toContain('€5.00');
});

it('updates a map marker when a public daily rate changes', () => {
  const card = shallow(<SearchMapPriceLabel listing={listing} intl={intl} activePrice="pricePerDay" />);
  card.setProps({ listing: { ...listing, attributes: { ...listing.attributes,
    publicData: { pricePerDay: { amount: 750, currency: 'EUR' } },
  } } });
  expect(card.text()).toContain('€7.50 / d');
});
