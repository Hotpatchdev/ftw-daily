import React, { useState } from 'react';
import WhatSearchInput from '../../components/WhatSearchInput/WhatSearchInput';
import { applyWhatSelection } from '../../util/whatSearch';
import css from './SearchEmptyState.module.css';

const SearchEmptyState = ({ params = {}, onSearch, onChangeSearch }) => {
  const [browse, setBrowse] = useState(false);
  const [what, setWhat] = useState({});
  const phrase = String(params.keywords || '').trim();
  const art = /\b(pottery|ceramics?|ceramic|clay)\b/i.test(phrase);
  const search = choice => {
    const next = applyWhatSelection(params, choice);
    delete next.page;
    if (!next.keywords && next.sort === 'relevance') delete next.sort;
    onSearch(next);
  };
  return (
    <section className={css.root} aria-labelledby="search-empty-title">
      <h2 id="search-empty-title">
        {phrase
          ? `We couldn’t find a match for “${phrase}”.`
          : 'No Patches match your search just yet.'}
      </h2>
      <p>Try another Patch type, or adjust your search.</p>
      <div className={css.actions}>
        <button type="button" className={css.primary} onClick={() => setBrowse(true)}>
          Browse Patch types
        </button>
        <button type="button" className={css.secondary} onClick={onChangeSearch}>
          {params.address || params.bounds || params.dates || params.schedule
            ? 'Change location or dates'
            : 'Change search'}
        </button>
        <a href="/static/support/">Ask HotPatch for help</a>
      </div>
      {art ? (
        <div className={css.alternative}>
          <p>Another place to look</p>
          <button type="button" onClick={() => search({ categoryKeys: ['art-studio'] })}>
            Explore Art studios →
          </button>
          <small>Check each Patch’s facilities to see if it suits your activity.</small>
        </div>
      ) : null}
      {browse ? (
        <form
          className={css.picker}
          onSubmit={event => {
            event.preventDefault();
            search(what);
          }}
        >
          <WhatSearchInput
            id="empty-search-what"
            label="What kind of Patch do you need?"
            inline
            autoFocus
            value={what}
            onChange={setWhat}
            onSearch={search}
          />
          <button className={css.primary} type="submit">
            Search Patches
          </button>
        </form>
      ) : null}
    </section>
  );
};
export default SearchEmptyState;
