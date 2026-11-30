import React, { useState } from 'react';
import moment from 'moment-timezone';
import { PERIOD_TYPES, validScheduleDate } from '../../util/bookingSchedule';
import {
  periodBlocksFromDays,
  periodBlockDays,
  periodMinimumCount,
  periodFinish,
} from '../../util/bookingPeriodSelection';
import css from './BookingPeriodPicker.module.css';

const BookingPeriodPicker = ({ value, onChange, type, minimum, dailyRate, currency }) => {
  const length = PERIOD_TYPES[type],
    word = length === 7 ? 'week' : 'month';
  const minimumCount = periodMinimumCount(minimum, type);
  const [blocks, setBlocks] = useState(() =>
    value.days.length ? periodBlocksFromDays(value.days) : [{ start: '', end: '' }]
  );
  const [active, setActive] = useState(0);
  const [month, setMonth] = useState(() =>
    moment
      .utc(value.days[0] || new Date())
      .startOf('month')
      .format('YYYY-MM-DD')
  );
  const block = blocks[active] || { start: '', end: '' };
  const today = moment.utc().startOf('day');
  const lastDay = today.clone().add(364, 'days');
  const current = moment.utc(month);
  const hasDailyRate =
    dailyRate &&
    Number.isSafeInteger(dailyRate.amount) &&
    dailyRate.amount > 0 &&
    dailyRate.currency === currency;
  const selectedLength =
    validScheduleDate(block.start) && validScheduleDate(block.end)
      ? moment.utc(block.end).diff(moment.utc(block.start), 'days') + 1
      : 0;
  const emit = next => {
    setBlocks(next);
    let days = [],
      selectionError = null;
    try {
      days = periodBlockDays(next.filter(b => b.start && b.end));
    } catch (error) {
      selectionError = error.message;
    }
    const draftPending = next.some(b => !b.start || !b.end);
    onChange({ ...value, unit: 'daily', rateType: type, days, draftPending, selectionError });
  };
  const updateBlock = next => emit(blocks.map((b, index) => (index === active ? next : b)));
  const chooseStart = day => {
    const duration = selectedLength || minimumCount * length;
    updateBlock({
      start: day,
      end: day
        ? moment
            .utc(day)
            .add(duration - 1, 'days')
            .format('YYYY-MM-DD')
        : '',
    });
    if (day)
      setMonth(
        moment
          .utc(day)
          .startOf('month')
          .format('YYYY-MM-DD')
      );
  };
  const quick = units => {
    const start =
      block.start ||
      today
        .clone()
        .add(1, 'day')
        .format('YYYY-MM-DD');
    updateBlock({ start, end: periodFinish(start, units, type) });
    setMonth(
      moment
        .utc(start)
        .startOf('month')
        .format('YYYY-MM-DD')
    );
  };
  const durationChoices = [...new Set([1, 2, 3, 4, minimumCount])].sort((a, b) => a - b);
  return (
    <section
      className={css.root}
      aria-label={`${word === 'week' ? 'Weekly' : 'Monthly'} booking dates`}
    >
      {blocks.length > 1 ? (
        <div className={css.tabs} aria-label="Booking blocks">
          {blocks.map((b, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={active === index}
              onClick={() => {
                setActive(index);
                if (b.start)
                  setMonth(
                    moment
                      .utc(b.start)
                      .startOf('month')
                      .format('YYYY-MM-DD')
                  );
              }}
            >
              Block {index + 1}
            </button>
          ))}
        </div>
      ) : null}
      <label className={css.label}>
        Start date
        <input
          type="date"
          aria-label={`Start date for block ${active + 1}`}
          value={block.start}
          min={today
            .clone()
            .add(1, 'day')
            .format('YYYY-MM-DD')}
          max={lastDay.format('YYYY-MM-DD')}
          onChange={event => chooseStart(event.target.value)}
        />
      </label>
      <span className={css.caption}>How many {word}s?</span>
      <div className={css.quick} aria-label={`Quick select ${word}s`}>
        {durationChoices.map(units => (
          <button
            type="button"
            key={units}
            aria-pressed={selectedLength === units * length}
            onClick={() => quick(units)}
          >
            {units} {word}
            {units === 1 ? '' : 's'}
          </button>
        ))}
      </div>
      <p className={css.hint}>
        {block.start
          ? 'Pick a duration, or choose a highlighted finish date.'
          : 'Choose your start date, or pick a duration to begin.'}
      </p>
      <div className={css.month}>
        <button
          type="button"
          aria-label="Previous month"
          disabled={current.isSameOrBefore(today, 'month')}
          onClick={() =>
            setMonth(
              current
                .clone()
                .subtract(1, 'month')
                .format('YYYY-MM-DD')
            )
          }
        >
          ‹
        </button>
        <h3>{current.format('MMMM YYYY')}</h3>
        <button
          type="button"
          aria-label="Next month"
          disabled={current.isSameOrAfter(lastDay, 'month')}
          onClick={() =>
            setMonth(
              current
                .clone()
                .add(1, 'month')
                .format('YYYY-MM-DD')
            )
          }
        >
          ›
        </button>
      </div>
      <div className={css.week} aria-hidden="true">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className={css.calendar} role="group" aria-label={current.format('MMMM YYYY')}>
        {Array.from({ length: (current.day() + 6) % 7 }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: current.daysInMonth() }, (_, i) => {
          const day = current.clone().date(i + 1),
            iso = day.format('YYYY-MM-DD');
          const count = block.start ? day.diff(moment.utc(block.start), 'days') + 1 : 0;
          const whole = count > 0 && count % length === 0;
          const otherBlock = blocks.some(
            (b, index) => index !== active && b.start && iso >= b.start && iso <= b.end
          );
          const selected = block.start && iso >= block.start && iso <= block.end;
          const disabled =
            day.isSameOrBefore(today, 'day') ||
            day.isAfter(lastDay, 'day') ||
            otherBlock ||
            !!(block.start && (count < 1 || (!hasDailyRate && !whole)));
          const label = `${day.format('dddd D MMMM YYYY')}${
            whole ? `, ${count / length} ${word}${count / length === 1 ? '' : 's'}` : ''
          }`;
          return (
            <button
              type="button"
              key={iso}
              disabled={disabled}
              aria-label={label}
              aria-pressed={!!selected}
              className={[
                css.day,
                selected ? css.selected : '',
                whole ? css.finish : '',
                iso === block.start || iso === block.end ? css.edge : '',
                otherBlock ? css.other : '',
              ].join(' ')}
              onClick={() =>
                !block.start ? chooseStart(iso) : updateBlock({ ...block, end: iso })
              }
            >
              <span>{i + 1}</span>
              {whole ? (
                <small>
                  {count / length} {word === 'week' ? 'wk' : 'mo'}
                </small>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className={css.hint}>
        Outlined dates complete a full {word}.
        {hasDailyRate ? ' Extra days use the host’s daily rate.' : ''}
      </p>
      {length === 30 ? (
        <p className={css.hint}>Each booking month is 30 days. Your last day is included.</p>
      ) : null}
      <div className={css.blocks} aria-label="Your booking blocks">
        {blocks.map((b, index) => (
          <div key={index}>
            <button
              className={css.block}
              type="button"
              onClick={() => {
                setActive(index);
                if (b.start)
                  setMonth(
                    moment
                      .utc(b.start)
                      .startOf('month')
                      .format('YYYY-MM-DD')
                  );
              }}
            >
              <strong>Block {index + 1}</strong>
              <span>
                {b.start
                  ? `${moment.utc(b.start).format('D MMM')} – ${moment.utc(b.end).format('D MMM')}`
                  : 'Choose dates'}
              </span>
            </button>
            {blocks.length > 1 ? (
              <button
                className={css.remove}
                type="button"
                aria-label={`Remove block ${index + 1}`}
                onClick={() => {
                  setActive(Math.max(0, active - (index <= active ? 1 : 0)));
                  emit(blocks.filter((_, i) => i !== index));
                }}
              >
                ×
              </button>
            ) : null}
          </div>
        ))}
      </div>
      <button
        className={css.add}
        type="button"
        disabled={blocks.length >= 31 || blocks.some(b => !b.start || !b.end)}
        onClick={() => {
          setActive(blocks.length);
          emit([...blocks, { start: '', end: '' }]);
        }}
      >
        + Add a separate {word} block
      </button>
      <p className={css.hint}>Gaps between blocks are not booked or charged.</p>
    </section>
  );
};
export default BookingPeriodPicker;
