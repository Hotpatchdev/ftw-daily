import React from 'react';
import classNames from 'classnames';
import moment from 'moment-timezone';
import {
  DATE_TYPE_DATE,
  DATE_TYPE_DATETIME,
  HOURLY_PRICE,
  DAILY_PRICE,
  WEEKLY_PRICE,
  MONTHLY_PRICE,
} from '../../util/types';
import { ensureListing } from '../../util/data';
import { BookingBreakdown, ListingLink, PrimaryButton } from '../../components';
import css from './TransactionPanel.module.css';

const dateKey = value => {
  if (typeof value !== 'string' || !value) return null;
  const date = moment.utc(
    value.replace(/ \(.*\)$/, ''),
    [moment.ISO_8601, moment.RFC_2822, 'ddd MMM DD YYYY HH:mm:ss [GMT]ZZ'],
    true
  );
  return date.isValid() ? date.format('YYYY-MM-DD') : null;
};

const timestamp = value => {
  if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value))) return null;
  const date = new Date(Number(value));
  return Number.isFinite(date.getTime()) && date.getUTCFullYear() >= 2000 ? date : null;
};

export const enquiryBooking = data => {
  const {
    planType,
    startTime,
    endTime,
    startDate,
    endDate,
    displayStartDate,
    displayEndDate,
  } = data;
  if (planType === HOURLY_PRICE) {
    const start = timestamp(startTime);
    const end = timestamp(endTime);
    if (!start || !end || end <= start) return null;
    return { start, end, hourly: true, planType };
  }

  if (![DAILY_PRICE, WEEKLY_PRICE, MONTHLY_PRICE].includes(planType)) return null;
  const startDay = dateKey(displayStartDate) || dateKey(startDate);
  const endDay = dateKey(displayEndDate) || dateKey(endDate);
  if (!startDay || !endDay || endDay <= startDay) return null;
  return {
    start: moment.utc(startDay, 'YYYY-MM-DD', true).toDate(),
    end: moment.utc(endDay, 'YYYY-MM-DD', true).toDate(),
    hourly: false,
    planType,
  };
};

const BreakdownMaybe = props => {
  const {
    className,
    rootClassName,
    breakdownClassName,
    transaction,
    transactionRole,
    unitType,
    promocode,
    intl,
    onSumbitBookingRequestEnquiry,
  } = props;
  const listing = ensureListing(transaction?.listing);
  const listingTimeZone = listing.attributes.availabilityPlan?.timezone;
  const timeZone = moment.tz.zone(listingTimeZone) ? listingTimeZone : 'Etc/UTC';
  const { protectedData = {}, lastTransition } = transaction?.attributes || {};
  const classes = classNames(rootClassName || css.breakdownMaybe, className);

  if (lastTransition === 'transition/enquire') {
    const selection = enquiryBooking(protectedData || {});
    const canRequest = transactionRole === 'customer' && listing.id && !listing.attributes.deleted;
    if (!selection) {
      return (
        <div className={classes}>
          <p>There are no complete booking dates on this enquiry.</p>
          {canRequest && <ListingLink listing={listing}>Choose dates on the listing</ListingLink>}
        </div>
      );
    }
    const { start, end, hourly, planType } = selection;
    const format = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...(hourly ? { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' } : {}),
      timeZone: hourly ? timeZone : 'UTC',
    };
    const displayEnd = hourly
      ? end
      : moment
          .utc(end)
          .subtract(1, 'day')
          .toDate();
    const bookingValues = hourly
      ? { bookingStartTime: String(start.getTime()), bookingEndTime: String(end.getTime()) }
      : { bookingDates: { startDate: start, endDate: end } };

    return (
      <div className={classes}>
        <dl>
          <dt>Booking start</dt>
          <dd>{intl.formatDate(start, format)}</dd>
          <dt>Booking end</dt>
          <dd>{intl.formatDate(displayEnd, format)}</dd>
        </dl>
        {canRequest && onSumbitBookingRequestEnquiry && (
          <div className={css.submitButtonClasses}>
            <p>Review current availability and pricing before submitting your request.</p>
            <PrimaryButton
              onClick={() =>
                onSumbitBookingRequestEnquiry({
                  ...bookingValues,
                  enquirybookingType: planType,
                  fromWhere: 'enquiry',
                })
              }
            >
              Request to book
            </PrimaryButton>
          </div>
        )}
      </div>
    );
  }

  const loaded = transaction?.id && transaction?.booking?.id;
  const bookingType = protectedData?.type || HOURLY_PRICE;
  return loaded ? (
    <div className={classes}>
      <BookingBreakdown
        promocode={promocode}
        className={classNames(breakdownClassName || css.breakdown)}
        userRole={transactionRole}
        unitType={unitType}
        transaction={transaction}
        booking={transaction.booking}
        dateType={bookingType === HOURLY_PRICE ? DATE_TYPE_DATETIME : DATE_TYPE_DATE}
        timeZone={timeZone}
      />
    </div>
  ) : null;
};

export default BreakdownMaybe;
