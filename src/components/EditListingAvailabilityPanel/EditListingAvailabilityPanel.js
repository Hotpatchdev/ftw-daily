import React from 'react';
import { bool, func, object, shape, string } from 'prop-types';
import classNames from 'classnames';
import { FormattedMessage } from '../../util/reactIntl';
import {
  ensureOwnListing,
  AVAILABILITY_DEFAULT_START,
  AVAILABILITY_DEFAULT_END,
  createDefaultPlan,
} from '../../util/data';
import {
  LISTING_STATE_DRAFT,
  AVAILABILITY_PLAN_TIME,
  WEEKLY_PRICE,
  MONTHLY_PRICE,
} from '../../util/types';
import { Button, ListingLink } from '..';
import { EditListingAvailabilityForm } from '../../forms';

import css from './EditListingAvailabilityPanel.module.css';

// The day picker can represent one all-day entry per weekday at the listing's capacity.
const canEditDays = (plan, seats) => {
  const { type, entries } = plan;
  return (
    type === AVAILABILITY_PLAN_TIME &&
    Array.isArray(entries) &&
    new Set(entries.map(entry => entry.dayOfWeek)).size === entries.length &&
    entries.every(
      ({ startTime, endTime, seats: entrySeats }) =>
        startTime === AVAILABILITY_DEFAULT_START &&
        [AVAILABILITY_DEFAULT_START, AVAILABILITY_DEFAULT_END].includes(endTime) &&
        entrySeats === seats
    )
  );
};

const EditListingAvailabilityPanel = props => {
  const {
    className,
    rootClassName,
    listing,
    availability,
    disabled,
    ready,
    onSubmit,
    onChange,
    submitButtonText,
    panelUpdated,
    updateInProgress,
    errors,
  } = props;

  const classes = classNames(rootClassName || css.root, className);
  const currentListing = ensureOwnListing(listing);
  const {
    state,
    availabilityPlan: currentAvailabilityPlan,
    publicData,
  } = currentListing.attributes;

  const numSeats = 'seats' in publicData ? publicData.seats : 1;
  const isPublished = currentListing.id && state !== LISTING_STATE_DRAFT;

  const availabilityPlan = currentAvailabilityPlan || createDefaultPlan(numSeats, true);
  const editable = canEditDays(availabilityPlan, numSeats);
  const daysAvailabilityDisabled = !!(publicData[WEEKLY_PRICE] || publicData[MONTHLY_PRICE]);
  const daysAvailability = editable ? availabilityPlan.entries.map(entry => entry.dayOfWeek) : [];

  const saveDays = values => {
    const pickedDays = values.daysAvailability || [];
    const existing = new Map(availabilityPlan.entries.map(entry => [entry.dayOfWeek, entry]));
    const entries = createDefaultPlan(numSeats, true)
      .entries.filter(entry => pickedDays.includes(entry.dayOfWeek))
      .map(entry => existing.get(entry.dayOfWeek) || entry);
    return onSubmit({ availabilityPlan: { ...availabilityPlan, entries } });
  };

  return (
    <div className={classes}>
      <h1 className={css.title}>
        {isPublished ? (
          <FormattedMessage
            id="EditListingAvailabilityPanel.title"
            values={{ listingTitle: <ListingLink listing={listing} /> }}
          />
        ) : (
          <FormattedMessage id="EditListingAvailabilityPanel.createListingTitle" />
        )}
      </h1>
      {editable ? (
        <EditListingAvailabilityForm
          className={css.form}
          listingId={currentListing.id}
          initialValues={{ daysAvailability }}
          availability={availability}
          availabilityPlan={availabilityPlan}
          onSubmit={saveDays}
          onChange={onChange}
          saveActionMsg={submitButtonText}
          disabled={disabled}
          ready={ready}
          updated={panelUpdated}
          updateError={errors.updateListingError}
          updateInProgress={updateInProgress}
          seats={numSeats}
          daysAvailabilityDisabled={daysAvailabilityDisabled}
        />
      ) : (
        <>
          <p>This listing has a custom availability plan. Contact HotPatch support to change it.</p>
          {(Array.isArray(availabilityPlan.entries) ? availabilityPlan.entries : []).map(
            ({ dayOfWeek, startTime, endTime, seats }, index) => (
              <p key={`${dayOfWeek}-${index}`}>
                {dayOfWeek} {startTime}–{endTime} ({seats} available)
              </p>
            )
          )}
          {availabilityPlan.timezone ? <p>{availabilityPlan.timezone}</p> : null}
          {!isPublished && (
            <Button
              type="button"
              disabled={disabled || updateInProgress}
              onClick={() => onSubmit({})}
            >
              Keep existing availability and continue
            </Button>
          )}
        </>
      )}
    </div>
  );
};

EditListingAvailabilityPanel.defaultProps = {
  className: null,
  rootClassName: null,
  listing: null,
};

EditListingAvailabilityPanel.propTypes = {
  className: string,
  rootClassName: string,

  // We cannot use propTypes.listing since the listing might be a draft.
  listing: object,

  availability: shape({
    calendar: object.isRequired,
    onFetchAvailabilityExceptions: func.isRequired,
    onCreateAvailabilityException: func.isRequired,
    onDeleteAvailabilityException: func.isRequired,
  }).isRequired,
  disabled: bool.isRequired,
  ready: bool.isRequired,
  onSubmit: func.isRequired,
  onChange: func.isRequired,
  submitButtonText: string.isRequired,
  panelUpdated: bool.isRequired,
  updateInProgress: bool.isRequired,
  errors: object.isRequired,
};

export default EditListingAvailabilityPanel;
