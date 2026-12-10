import React, { useState } from 'react';
import { object, string } from 'prop-types';
import classNames from 'classnames';
import { Form as FinalForm, Field } from 'react-final-form';
import { LocationAutocompleteInput, NamedLink } from '../../components';
import { createResourceLocatorString } from '../../util/routes';
import routeConfiguration from '../../routeConfiguration';
import { discoverySearchParams, validateDiscoverySearch } from '../../util/discoverySearch';
import WhatSearchInput from '../WhatSearchInput/WhatSearchInput';
import heroImage from './images/newSlider/Hero 44.jpg';
import css from './SectionHero.module.css';

const SectionHero = ({ rootClassName, className, history }) => {
  const [showDates, setShowDates] = useState(false);
  const submit = values =>
    history.push(
      createResourceLocatorString(
        'SearchPage',
        routeConfiguration(),
        {},
        discoverySearchParams(values)
      )
    );

  return (
    <section
      className={classNames(rootClassName || css.root, className)}
      aria-labelledby="discovery-title"
    >
      <img className={css.background} src={heroImage} alt="" />
      <div className={css.content}>
        <span className={css.eyebrow}>MAKE SPACE WORK FOR YOU</span>
        <h1 id="discovery-title" className={css.title}>
          Find your perfect Patch
        </h1>
        <p className={css.subtitle}>
          Find &amp; book flexible spaces on demand.
          <br />
          From salons to studios, make room for what you do.
        </p>
        <FinalForm
          onSubmit={submit}
          validate={validateDiscoverySearch}
          render={({ handleSubmit, values, errors, submitFailed, form }) => (
            <form className={css.search} onSubmit={handleSubmit} aria-label="Find a Patch">
              <div className={css.field}>
                <Field
                  name="what"
                  format={v => v}
                  render={({ input }) => (
                    <WhatSearchInput
                      id="discovery-what"
                      label="01  What"
                      value={input.value || {}}
                      onChange={input.onChange}
                      onSearch={selection => {
                        form.change('what', selection);
                        form.submit();
                      }}
                      inputClassName={css.whatInput}
                      labelClassName={css.label}
                      error={submitFailed ? errors.what : null}
                    />
                  )}
                />
              </div>
              <div className={css.field}>
                <label className={css.label} htmlFor="discovery-location">
                  02 &nbsp; Where
                </label>
                <Field
                  name="location"
                  format={v => v}
                  render={({ input, meta }) => (
                    <LocationAutocompleteInput
                      id="discovery-location"
                      input={input}
                      meta={meta}
                      className={css.location}
                      iconClassName={css.locationIcon}
                      inputClassName={css.locationInput}
                      predictionsClassName={css.predictions}
                      predictionsAttributionClassName={css.attribution}
                      placeholder="City or postcode"
                      closeOnBlur
                    />
                  )}
                />
                {submitFailed && errors.location ? (
                  <span role="alert" className={css.error}>
                    {errors.location}
                  </span>
                ) : null}
              </div>
              <div className={css.field}>
                <button
                  className={css.dateToggle}
                  type="button"
                  aria-expanded={showDates}
                  aria-controls="discovery-dates"
                  onClick={() => setShowDates(!showDates)}
                >
                  <span className={css.label}>03 &nbsp; When</span>
                  <span>
                    {values.startDate
                      ? `${values.startDate} — ${values.endDate || 'Choose end date'}`
                      : 'Add dates (optional)'}
                  </span>
                </button>
                {showDates ? (
                  <div id="discovery-dates" className={css.dates}>
                    <label>
                      From
                      <Field
                        name="startDate"
                        render={({ input }) => (
                          <input
                            {...input}
                            type="date"
                            max={values.endDate || undefined}
                            onInput={input.onChange}
                          />
                        )}
                      />
                    </label>
                    <label>
                      To
                      <Field
                        name="endDate"
                        render={({ input }) => (
                          <input
                            {...input}
                            type="date"
                            min={values.startDate || undefined}
                            onInput={input.onChange}
                          />
                        )}
                      />
                    </label>
                  </div>
                ) : null}
                {submitFailed && errors.dates ? (
                  <span role="alert" className={css.error}>
                    {errors.dates}
                  </span>
                ) : null}
              </div>
              <button className={css.submit} type="submit">
                Search Patches<span aria-hidden="true">→</span>
              </button>
            </form>
          )}
        />
        <div className={css.links}>
          <NamedLink name="SearchPage">Explore all Patches</NamedLink>
          <span aria-hidden="true">·</span>
          <NamedLink name="NewListingPage">Have a space? List your Patch</NamedLink>
        </div>
      </div>
    </section>
  );
};

SectionHero.propTypes = { rootClassName: string, className: string, history: object.isRequired };
export default SectionHero;
