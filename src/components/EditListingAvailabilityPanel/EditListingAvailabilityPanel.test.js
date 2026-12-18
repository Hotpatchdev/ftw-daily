import React from 'react';
import { shallow } from 'enzyme';
import '../../util/test-helpers';
import EditListingAvailabilityPanel from './EditListingAvailabilityPanel';
import { EditListingAvailabilityForm } from '../../forms';
import { Button } from '..';

const regularHours = { dayOfWeek: 'mon', startTime: '09:00', endTime: '17:00', seats: 2 };
const allDay = { dayOfWeek: 'mon', startTime: '00:00', endTime: '24:00', seats: 2 };
const renderPanel = (entries, state = 'published') => {
  const availabilityPlan = {
    type: 'availability-plan/time',
    timezone: 'America/New_York',
    entries,
  };
  const listing = {
    id: { uuid: 'listing' },
    attributes: { state, publicData: { seats: 2 }, availabilityPlan },
  };
  const onSubmit = jest.fn();
  const view = shallow(
    <EditListingAvailabilityPanel
      listing={listing}
      availability={{
        calendar: {},
        onFetchAvailabilityExceptions: jest.fn(),
        onCreateAvailabilityException: jest.fn(),
        onDeleteAvailabilityException: jest.fn(),
      }}
      errors={{}}
      onSubmit={onSubmit}
      disabled={false}
      ready={false}
      panelUpdated={false}
      updateInProgress={false}
      submitButtonText="Save"
    />
  );
  return { view, onSubmit, availabilityPlan };
};

it('protects custom hours on a published listing from the all-day editor', () => {
  const { view, onSubmit } = renderPanel([regularHours]);
  expect(view.find(EditListingAvailabilityForm)).toHaveLength(0);
  expect(view.find(Button)).toHaveLength(0);
  expect(view.text()).toContain('09:00–17:00');
  expect(onSubmit).not.toHaveBeenCalled();
});

it('lets a draft continue without submitting a replacement plan', () => {
  const { view, onSubmit } = renderPanel([regularHours], 'draft');
  view.find(Button).prop('onClick')();
  expect(onSubmit).toHaveBeenCalledWith({});
});

it('keeps the listing timezone and existing entries when adding an all-day weekday', () => {
  const { view, onSubmit, availabilityPlan } = renderPanel([allDay]);
  view.find(EditListingAvailabilityForm).prop('onSubmit')({ daysAvailability: ['mon', 'tue'] });
  expect(onSubmit).toHaveBeenCalledWith({
    availabilityPlan: {
      ...availabilityPlan,
      entries: [allDay, { dayOfWeek: 'tue', startTime: '00:00', endTime: '00:00', seats: 2 }],
    },
  });
});
