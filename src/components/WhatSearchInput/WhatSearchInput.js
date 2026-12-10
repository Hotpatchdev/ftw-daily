import React, { useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import config from '../../config';
import { categoryGroups, whatSelectionLabel, whatSuggestions } from '../../util/whatSearch';
import css from './WhatSearchInput.module.css';

const popular = [
  'hair-stylist',
  'cosmetics',
  'therapy-room',
  'photography',
  'yoga-studio',
  'meeting-room-space',
];

const WhatSearchInput = ({
  id,
  label = 'What',
  value = {},
  onChange,
  onSearch,
  className,
  inputClassName,
  labelClassName,
  inline = false,
  error,
  autoFocus = false,
}) => {
  const groups = useMemo(() => categoryGroups(config.custom.filters), []);
  const options = useMemo(() => groups.reduce((a, g) => a.concat(g.options), []), [groups]);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('popular');
  const [active, setActive] = useState(-1);
  const root = useRef(null);
  const input = useRef(null);
  const suppressFocus = useRef(false);
  const scrollActive = useRef(false);
  const shown = value.query !== undefined ? value.query : whatSelectionLabel(value, groups);
  const typing = !!(value.query && value.query.trim());
  const inputError = error;
  const group = groups.find(g => g.key === view);
  const suggestions = typing ? whatSuggestions(value.query, groups) : [];
  const list = typing
    ? suggestions.slice(0, 8)
    : group
    ? [
        {
          key: `group:${group.key}`,
          label: `All ${group.label}`,
          categoryKeys: group.options.map(o => o.key),
          group: 'Browse the whole category',
        },
      ].concat(group.options)
    : view === 'groups'
    ? groups.map(g => ({
        key: `browse:${g.key}`,
        label: g.label,
        browse: g.key,
        group: g.options
          .slice(0, 2)
          .map(o => o.label)
          .join(', '),
      }))
    : popular.map(key => options.find(o => o.key === key)).filter(Boolean);
  const panelId = `${id}-options`;

  useEffect(() => {
    if (!open) return undefined;
    const outside = event => {
      if (root.current && !root.current.contains(event.target)) {
        setOpen(false);
        setActive(-1);
      }
    };
    document.addEventListener('mousedown', outside);
    document.addEventListener('touchstart', outside);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('touchstart', outside);
    };
  }, [open]);

  useEffect(() => {
    if (!open || active < 0 || !scrollActive.current) return;
    scrollActive.current = false;
    const option = document.getElementById(`${id}-option-${active}`);
    if (option && typeof option.scrollIntoView === 'function') {
      option.scrollIntoView({ block: 'nearest' });
    }
  }, [active, open, id]);

  const close = focus => {
    setOpen(false);
    setActive(-1);
    if (focus && input.current && document.activeElement !== input.current) {
      suppressFocus.current = true;
      input.current.focus();
    }
  };
  const choose = option => {
    if (option.browse) {
      setView(option.browse);
      setActive(-1);
      if (input.current) input.current.focus();
      return;
    }
    onChange({ categoryKeys: option.categoryKeys || [option.key], searchMode: 'has_any' });
    close(true);
  };
  const edit = event => {
    onChange({ query: event.target.value });
    setOpen(true);
    setView('popular');
    setActive(-1);
  };
  const keyDown = event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      close(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      scrollActive.current = true;
      setOpen(true);
      if (list.length)
        setActive(
          active < 0
            ? event.key === 'ArrowDown'
              ? 0
              : list.length - 1
            : (active + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length
        );
    } else if (event.key === 'Enter' && open && active >= 0) {
      event.preventDefault();
      if (active >= 0 && list[active]) choose(list[active]);
    }
  };
  return (
    <div
      ref={root}
      className={classNames(css.root, className, { [css.inline]: inline })}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
          setActive(-1);
        }
      }}
    >
      <label className={classNames(css.label, labelClassName)} htmlFor={id}>
        {label}
      </label>
      <div className={css.inputRow}>
        <input
          id={id}
          ref={input}
          className={classNames(css.input, inputClassName)}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={panelId}
          aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
          aria-describedby={inputError ? `${id}-error` : undefined}
          aria-invalid={!!inputError}
          value={shown}
          placeholder="Category or Patch type"
          autoComplete="off"
          autoFocus={autoFocus}
          onChange={edit}
          onFocus={() => {
            if (suppressFocus.current) suppressFocus.current = false;
            else setOpen(true);
          }}
          onKeyDown={keyDown}
        />
        {shown ? (
          <button
            type="button"
            className={css.clear}
            aria-label="Clear Patch type"
            onClick={() => {
              onChange({});
              setView('popular');
              setOpen(true);
              setActive(-1);
              if (input.current) input.current.focus();
            }}
          >
            ×
          </button>
        ) : null}
      </div>
      {open ? (
        <div className={css.popover}>
          <div className={css.heading}>
            {group || view === 'groups' ? (
              <button
                type="button"
                className={css.back}
                onClick={() => {
                  setView(group ? 'groups' : 'popular');
                  setActive(-1);
                  if (input.current) input.current.focus();
                }}
              >
                ← {group ? 'All categories' : 'Suggested'}
              </button>
            ) : null}
            <span>
              {typing
                ? 'Matching categories'
                : group
                ? group.label
                : view === 'groups'
                ? 'Explore categories'
                : 'Suggested Patch types'}
            </span>
            <button
              type="button"
              className={css.close}
              aria-label="Close Patch type suggestions"
              onClick={() => close(true)}
            >
              ×
            </button>
          </div>
          <div
            id={panelId}
            role="listbox"
            aria-label="Patch categories"
            className={classNames(css.options, { [css.grid]: !typing && view === 'groups' })}
          >
            {list.map((option, index) => (
              <button
                key={option.key}
                id={`${id}-option-${index}`}
                type="button"
                role="option"
                aria-selected={active === index}
                className={classNames(css.option, { [css.active]: active === index })}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(option)}
              >
                <span>
                  <strong>{option.label}</strong>
                  <small>{option.group}</small>
                </span>
                <span aria-hidden="true">{option.browse ? '›' : '↗'}</span>
              </button>
            ))}
          </div>
          {typing ? (
            <div className={css.keyword}>
              {!suggestions.length ? (
                <p>Try a Patch type, or search using your own words.</p>
              ) : suggestions.length > 8 ? (
                <p>Keep typing to narrow the suggestions.</p>
              ) : null}
              <button
                type="button"
                className={css.keywordButton}
                onClick={() => {
                  const selection = { keywords: value.query.trim() };
                  onChange(selection);
                  close(true);
                  if (onSearch) onSearch(selection);
                }}
              >
                Search for “{value.query.trim()}”
              </button>
            </div>
          ) : null}
          {view !== 'groups' || typing ? (
            <button
              type="button"
              className={css.browse}
              onClick={() => {
                onChange({});
                setView('groups');
                setActive(-1);
                if (input.current) input.current.focus();
              }}
            >
              Browse all categories <span aria-hidden="true">→</span>
            </button>
          ) : null}
        </div>
      ) : null}
      {inputError ? (
        <p className={css.error} id={`${id}-error`} role="alert">
          {inputError}
        </p>
      ) : null}
      <span className={css.status} role="status">
        {open
          ? `${list.length} category suggestions`
          : (value.categoryKeys || []).length
          ? `${whatSelectionLabel(value, groups)} selected`
          : value.keywords
          ? `Search: ${value.keywords}`
          : ''}
      </span>
    </div>
  );
};
export default WhatSearchInput;
