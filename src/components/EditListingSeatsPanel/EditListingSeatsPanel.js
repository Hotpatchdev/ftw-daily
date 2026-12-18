import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { FormattedMessage } from '../../util/reactIntl';
import { ensureOwnListing } from '../../util/data';
import { ListingLink } from '../../components';
import { EditListingSeatsForm } from '../../forms';
import config from '../../config.js';

import css from './EditListingSeatsPanel.module.css';

const EditListingSeatsPanel = props => {
  const {
    className,
    rootClassName,
    listing,
    onSubmit,
    onChange,
    submitButtonText,
    panelUpdated,
    updateInProgress,
    errors,
  } = props;

  const classes = classNames(rootClassName || css.root, className);
  const currentListing = ensureOwnListing(listing);
  const { availabilityPlan, publicData } = currentListing.attributes;

  const panelTitle = currentListing.id ? (
    <FormattedMessage
      id="EditListingSeatsPanel.title"
      values={{ listingTitle: <ListingLink listing={listing} /> }}
    />
  ) : (
    <FormattedMessage id="EditListingSeatsPanel.createListingTitle" />
  );

  const currentSeats = Number(publicData.seats || 1);
  const customCapacity =
    availabilityPlan &&
    (!Array.isArray(availabilityPlan.entries) ||
      availabilityPlan.entries.some(entry => entry.seats !== currentSeats));

  return (
    <div className={classes}>
      <h1 className={css.title}>{panelTitle}</h1>
      <p>
        Do you have more than one of this Patch? For example if you want to list multiple chairs in
        a barbershop, this is the place to add the quantity!
      </p>
      {customCapacity && <p>Capacity varies by time. Contact HotPatch support to change it.</p>}
      <EditListingSeatsForm
        lockCapacity={!!customCapacity}
        className={css.form}
        initialValues={{ seats: customCapacity ? currentSeats : publicData.seats }}
        onSubmit={values => {
          const seats = Number(values.seats);
          if (customCapacity) return onSubmit({});
          if (!Number.isSafeInteger(seats) || seats < 1) return;
          const changePlan = availabilityPlan && currentSeats !== seats;
          return onSubmit({
            ...(changePlan
              ? {
                  availabilityPlan: {
                    ...availabilityPlan,
                    entries: availabilityPlan.entries.map(entry => ({ ...entry, seats })),
                  },
                }
              : {}),
            publicData: { seats },
          });
        }}
        onChange={onChange}
        saveActionMsg={submitButtonText}
        updated={panelUpdated}
        updateError={errors.updateListingError}
        updateInProgress={updateInProgress}
        seatsOptions={config.custom.seatsOptions}
      />
    </div>
  );
};

const { func, object, string, bool } = PropTypes;

EditListingSeatsPanel.defaultProps = {
  className: null,
  rootClassName: null,
  listing: null,
};

EditListingSeatsPanel.propTypes = {
  className: string,
  rootClassName: string,

  // We cannot use propTypes.listing since the listing might be a draft.
  listing: object,

  onSubmit: func.isRequired,
  onChange: func.isRequired,
  submitButtonText: string.isRequired,
  panelUpdated: bool.isRequired,
  updateInProgress: bool.isRequired,
  errors: object.isRequired,
};

export default EditListingSeatsPanel;
