import React from 'react';
import { shallow } from 'enzyme';
import { createCurrentUser, createUser, createListing, createOwnListing, fakeIntl } from '../../util/test-data';
import '../../util/test-helpers';
import { LINE_ITEM_NIGHT } from '../../util/types';
import { ListingPageComponent } from './ListingPage';
import SectionHostMaybe from './SectionHostMaybe';
import { BookingPanel } from '../../components';
const noop = () => null;
const filterConfig = [];
it('keeps contact-enquiry defaults independent from the selected booking rate', () => {
    const currentUser = createCurrentUser('user-2');
    const id = 'listing1';
    const slug = 'listing1-title';
    const listing1 = createListing(id, {}, { author: createUser('user-1') });
    const listing1Own = createOwnListing(id, {}, { author: createCurrentUser('user-1') });
    const getListing = () => listing1;
    const getOwnListing = () => listing1Own;

    const props = {
      unitType: LINE_ITEM_NIGHT,
      location: {
        pathname: `/l/${slug}/${id}`,
        search: '',
        hash: '',
      },
      history: {
        push: () => console.log('HistoryPush called'),
      },
      params: { id, slug },
      currentUser,
      getListing,
      getOwnListing,
      intl: fakeIntl,
      authInProgress: false,
      currentUserHasListings: false,
      isAuthenticated: false,
      onLogout: noop,
      onLoadListing: noop,
      onManageDisableScrolling: noop,
      scrollingDisabled: false,
      callSetInitialValues: noop,
      sendVerificationEmailInProgress: false,
      onResendVerificationEmail: noop,
      onInitializeCardPaymentData: noop,
      sendEnquiryInProgress: false,
      onSendEnquiry: noop,
      filterConfig,
      fetchLineItemsInProgress: false,
      onFetchTransactionLineItems: () => null,
    };


    const page = shallow(<ListingPageComponent {...props} />);
    page.find(BookingPanel).prop('toggleBookingType')('pricePerMonth');
    page.find(SectionHostMaybe).prop('toggleBookingType')('pricePerDay');
    expect(page.find(BookingPanel).prop('bookingType')).toBe('pricePerMonth');
    expect(page.find(SectionHostMaybe).prop('bookingType')).toBe('pricePerDay');
    page.find(BookingPanel).prop('toggleBookingType')('pricePerWeek');
    expect(page.find(SectionHostMaybe).prop('bookingType')).toBe('pricePerDay');
});
