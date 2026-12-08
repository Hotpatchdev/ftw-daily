import React, { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import moment from 'moment-timezone';
import BookingSchedulePicker, {
  emptySchedule,
  scheduleDraft,
} from '../BookingSchedulePicker/BookingSchedulePicker';
import BookingPeriodPicker from '../BookingPeriodPicker/BookingPeriodPicker';
import { bookingPeriod } from '../../util/bookingPeriod';
import {
  normaliseSchedule,
  minimumBookingLabel,
  meetsListingMinimum,
  listingMinimum,
  PERIOD_TYPES,
  scheduleBookingGroups,
} from '../../util/bookingSchedule';
import { minimumFinishTime } from '../../util/bookingMinimumSuggestion';
import { bookingTimes } from '../../util/bookingTime';
import { quoteListingSchedule } from '../../util/bookingScheduleQuote';
import { fetchListingScheduleSlots } from '../../util/scheduleSearch';
import { parse, stringify } from '../../util/urlHelpers';
import css from './BookingScheduleForm.module.css';
import { combinedBookingEnabled } from '../../util/api';

const money = (amount, currency) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(amount / 100);
const itemLabel = code =>
  /commission|fee/.test(code)
    ? 'Service fee'
    : /discount/.test(code)
    ? 'Discount'
    : /units|day|hour|week|month/.test(code)
    ? 'Space hire'
    : 'Adjustment';
const periodDurationLabel = (days, length, word) => {
  const units = Math.floor(days / length), extra = days % length;
  return [units ? `${units} ${units === 1 ? word.slice(0, -1) : word}` : '',
    extra ? `${extra} extra ${extra === 1 ? 'day' : 'days'}` : ''].filter(Boolean).join(' + ');
};

export const BookingScheduleFormComponent = ({
  listing,
  bookingType,
  initialSchedule,
  searchDates,
  disabled,
  promocode,
  onCheckSchedule,
  onLoadAvailability,
  onCombinedReady,
  onReview,
  history,
  location,
}) => {
  const periodLength = PERIOD_TYPES[bookingType];
  const periodType = !!periodLength;
  const word = bookingType === 'price' ? 'hours' : bookingType === 'pricePerDay' ? 'days' : bookingType === 'pricePerWeek' ? 'weeks' : 'months';
  const tagline = `Pick your ${word}. ${periodType ? 'We’ll count the days.' : 'Make them yours.'}`;
  let minimum = null;
  try {
    minimum = listingMinimum(listing);
  } catch (e) {
    /* Invalid host rules remain blocked by validation. */
  }
  const [value, setValue] = useState(() => {
    const draft = scheduleDraft({ schedule: initialSchedule, dates: searchDates });
    const zone = (listing.attributes.availabilityPlan || {}).timezone;
    const initial = {
      ...draft,
      ...(periodType && draft.rateType !== bookingType ? { days: [] } : {}),
      timeZone: initialSchedule && draft.unit === 'hourly' ? draft.timeZone : zone || emptySchedule().timeZone,
    };
    const finish = minimumFinishTime(initial.start, minimum, initial.days, initial.timeZone);
    return !initialSchedule && finish ? { ...initial, end: finish } : initial;
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [checking, setChecking] = useState(false);
  const [retry, setRetry] = useState(0);
  const [combinedEnabled, setCombinedEnabled] = useState(false);
  const [availability, setAvailability] = useState(null);
  const availabilityKey = JSON.stringify({ listing: listing.id.uuid, days: value.days, zone: value.timeZone });
  useEffect(() => {
    let active = true;
    if (!onLoadAvailability || bookingType !== 'price' || !value.days.length) return;
    setAvailability(null);
    const timer = setTimeout(() => {
      onLoadAvailability(listing, {
        unit: 'hourly', days: value.days, timeZone: value.timeZone,
        // Cover every selectable finish without submitting an off-grid sentinel.
        same: true, start: '00:00', end: bookingTimes[bookingTimes.length - 1],
      }, () => active)
        .then(slots => { if (active) setAvailability({ key: availabilityKey, slots }); })
        .catch(() => { if (active) setAvailability({ key: availabilityKey, error: true }); });
    }, 150);
    return () => { active = false; clearTimeout(timer); };
  }, [availabilityKey, bookingType, onLoadAvailability, retry]);
  const currentAvailability = availability && availability.key === availabilityKey ? availability : null;
  useEffect(() => {
    let active = true;
    if (onCombinedReady) onCombinedReady().then(ready => { if (active) setCombinedEnabled(ready); }).catch(() => {});
    return () => { active = false; };
  }, [onCombinedReady]);
  const unit = bookingType === 'price' ? 'hourly' : 'daily';
  const schedule = { ...value, unit, ...(periodType ? { rateType: bookingType } : {}) };
  if (!periodType) delete schedule.rateType;
  let normalised = null,
    validation = value.selectionError || (value.draftPending ? 'Choose dates for each booking block.' : null);
  if (schedule.days.length) {
    try {
      normalised = normaliseSchedule(schedule);
      if (!meetsListingMinimum(listing, normalised))
        validation =
          'Your selection is shorter than the host’s minimum. Adjust your dates or hours.';
      if (periodType) scheduleBookingGroups(normalised).forEach(group => bookingPeriod(group.start, group.end,
        bookingType, (listing.attributes.publicData || {}).pricePerDay,
        ((listing.attributes.publicData || {})[bookingType] || {}).currency, { allowDailyOnly: true }));
    } catch (e) {
      validation = e.message;
    }
  }
  const key = normalised
    ? JSON.stringify({
        schedule: normalised,
        listingId: listing.id.uuid,
        pricing: {
          price: listing.attributes.price,
          daily: (listing.attributes.publicData || {}).pricePerDay,
          rate: (listing.attributes.publicData || {})[bookingType],
          minimum: (listing.attributes.publicData || {}).minBooking,
        },
        promocode,
      })
    : '';
  useEffect(() => {
    let active = true;
    setError(null);
    setResult(null);
    setChecking(false);
    if (!key || validation || disabled)
      return () => {
        active = false;
      };
    setChecking(true);
    const timer = setTimeout(() => {
      onCheckSchedule(listing, normalised, promocode, () => active)
        .then(quote => {
          if (active) setResult({ key, quote });
        })
        .catch(e => {
          if (active) setError(e.message || 'We could not check this booking. Please retry.');
        })
        .finally(() => {
          if (active) setChecking(false);
        });
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // The key contains the complete normalised selection; other dependencies are stable props.
  }, [key, validation, disabled, retry]);
  const quote = result && result.key === key ? result.quote : null;
  const combined = combinedEnabled && quote && quote.groups.length > 1;
  const needsCombined = quote && (quote.requiresCombinedCheckout || (periodType && quote.groups.length > 1)) && !combined;
  const review = (group, all = false) => {
    if (!quote || checking || validation || disabled || needsCombined) return;
    history.replace({
      ...location,
      search: `?${stringify({
        ...parse(location.search),
        schedule: JSON.stringify(quote.schedule),
      })}`,
    });
    if (periodType) onReview(unit, group, all ? quote.schedule : undefined, bookingType);
    else if (all) onReview(unit, group, quote.schedule);
    else onReview(unit, group);
  };
  return (
    <section className={css.root} aria-label="Choose your booking schedule">
      <p className={css.eyebrow}>Your Patch. Your schedule.</p>
      <h2 className={css.tagline}>{tagline}</h2>
      <p className={css.minimum}>
        {periodType && (!minimum || minimum.hours <= periodLength * 24)
          ? `Minimum booking: 1 ${word.slice(0, -1)}`
          : minimumBookingLabel(listing) || 'Choose the dates and hours you need.'}
      </p>
      <div className={css.layout}><div>
      {periodType ? <BookingPeriodPicker key={bookingType} value={schedule} onChange={setValue}
        type={bookingType} minimum={minimum} dailyRate={(listing.attributes.publicData || {}).pricePerDay}
        currency={((listing.attributes.publicData || {})[bookingType] || {}).currency} /> : <BookingSchedulePicker
        value={schedule}
        onChange={setValue}
        compact
        showUnits={false}
        required
        minimum={minimum}
        initiallySuggested={!initialSchedule}
        availabilitySlots={onLoadAvailability ? (currentAvailability && currentAvailability.slots) || null : undefined}
        availabilityError={!!(currentAvailability && currentAvailability.error)}
      />}
      {currentAvailability && currentAvailability.error ? (
        <button type="button" onClick={() => setRetry(retry + 1)}>Retry availability</button>
      ) : null}
      {disabled ? <p className={css.error}>Bookings are unavailable for this space.</p> : null}
      {validation ? (
        <p className={css.error} role="alert">
          {validation}
        </p>
      ) : null}
      {checking ? <p role="status">Checking availability and price…</p> : null}
      {error ? (
        <div role="alert" className={css.error}>
          <p>{error}</p>
          <button type="button" onClick={() => setRetry(retry + 1)}>
            Retry availability and price
          </button>
        </div>
      ) : null}
      </div><div className={css.summary}>
      {quote ? (
        <section className={css.review} aria-label="Booking price review">
          <h3>Review your booking</h3>
          {periodType ? <p className={css.hint}>{quote.schedule.days.length} booked days · {quote.groups.length} {quote.groups.length === 1 ? 'block' : 'blocks'}</p> : null}
          {needsCombined ? <p role="alert" className={css.error}>
            These dates meet the minimum together and need one combined checkout. Combined checkout
            is currently unavailable; please try again later.
          </p> : null}
          {quote.groups.length > 1 && !needsCombined ? (
            <p className={css.hint}>
              {combined
                ? 'All selected sessions will be included in one payment and one host confirmation.'
                : 'Each session or group of consecutive days has a separate checkout, payment and host confirmation.'}
            </p>
          ) : null}
          {quote.groups.map((group, index) => (
            <div key={group.day} className={css.group}>
              <h4>
                {moment.utc(group.day).format('ddd D MMM')}
                {group.lastDay && group.lastDay !== group.day
                  ? ` – ${moment.utc(group.lastDay).format('ddd D MMM')}`
                  : ''}
              </h4>
              {unit === 'hourly' ? (
                <p className={css.hint}>
                  {moment(group.start)
                    .tz(quote.schedule.timeZone)
                    .format('HH:mm')}
                  –
                  {moment(group.end)
                    .tz(quote.schedule.timeZone)
                    .format('HH:mm')}{' '}
                  · {quote.schedule.timeZone.replace(/_/g, ' ')}
                </p>
              ) : (
                <p className={css.hint}>
                  {(group.end - group.start) / 86400000} day
                  {group.end - group.start === 86400000 ? '' : 's'}
                  {periodType ? ` · ${periodDurationLabel((group.end - group.start) / 86400000, periodLength, word)}` : ''}
                </p>
              )}
              <dl>
                {group.items.map((item, itemIndex) => (
                  <div className={css.priceRow} key={`${item.code}-${itemIndex}`}>
                    <dt>{itemLabel(item.code)}</dt>
                    <dd>{money(item.lineTotal.amount, group.currency)}</dd>
                  </div>
                ))}
                <div className={css.total}>
                  <dt>Total</dt>
                  <dd>{money(group.total, group.currency)}</dd>
                </div>
              </dl>
              {!combined && !needsCombined ? <button
                className={css.continue}
                type="button"
                disabled={checking || !!validation || disabled}
                onClick={() => review(group)}
              >
                {quote.groups.length > 1
                  ? `Continue to checkout ${index + 1}`
                  : 'Continue to checkout'}
              </button> : null}
            </div>
          ))}
          {combined ? <div className={css.group}>
            <dl><div className={css.total}><dt>{periodType ? 'Total for all dates' : 'Total for all sessions'}</dt>
              <dd>{money(quote.groups.reduce((sum, g) => sum + g.total, 0), quote.groups[0].currency)}</dd>
            </div></dl>
            <button className={css.continue} type="button"
              disabled={checking || !!validation || disabled}
              onClick={() => review(quote.groups[quote.groups.length - 1], true)}>
              Continue to checkout
            </button>
          </div> : null}
          <p className={css.hint}>Availability and price are confirmed again at checkout.</p>
        </section>
      ) : <><h3>Your booking</h3><p className={css.hint}>{schedule.days.length
        ? `${schedule.days.length} selected ${unit === 'hourly' ? 'sessions' : 'days'}. Confirm your selection to see the price.`
        : 'Select dates to see availability and the price before checkout.'}</p></>}
      </div></div>
    </section>
  );
};

export default connect(null, dispatch => ({
  onCombinedReady: combinedBookingEnabled,
  onLoadAvailability: (listing, schedule, active) =>
    dispatch((dispatch, getState, sdk) => fetchListingScheduleSlots(sdk, listing, schedule, active)),
  onCheckSchedule: (listing, schedule, promocode, active) =>
    dispatch((dispatch, getState, sdk) =>
      quoteListingSchedule(sdk, listing, schedule, promocode, active)
    ),
}))(BookingScheduleFormComponent);
