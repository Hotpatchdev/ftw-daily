// Keep this module independent of routing. The server loads search before it builds the routes.
import { parseSelectFilterOptions } from '../../util/search';

const flatten = (acc, val) => acc.concat(val);

/**
 * Validates a filter search param agains a filters configuration.
 *
 * All invalid param names and values are dropped
 *
 * @param {String} queryParamName Search parameter name
 * @param {Object} paramValue Search parameter value
 * @param {Object} filters Filters configuration
 */

export const validURLParamForExtendedData = (queryParamName, paramValueRaw, filters) => {
  if (typeof paramValueRaw !== 'string' || !paramValueRaw.trim()) return {};

  const matches = filters.filter(filter => filter.queryParamNames.includes(queryParamName));
  if (!matches.length) return {};

  const selectFilters = matches.filter(filter =>
    ['SelectSingleFilter', 'SelectMultipleFilter'].includes(filter.type)
  );
  if (selectFilters.length) {
    // Categories and amenities each use several grouped controls with one shared URL key.
    const allowed = new Set(selectFilters.flatMap(filter => flattenOptions(filter.config.options)));
    const values = [...new Set(parseSelectFilterOptions(paramValueRaw))].filter(key =>
      allowed.has(key)
    );
    const mode = /^has_(any|all):/.exec(paramValueRaw)?.[0] || '';
    return values.length ? { [queryParamName]: mode + values.join(',') } : {};
  }

  const { type, config } = matches[0];
  if (type === 'PriceFilter') {
    const parts = paramValueRaw.split(',');
    const numbers = parts.map(Number);
    if (
      parts.length !== 2 ||
      parts.some(part => !part.trim()) ||
      !numbers.every(Number.isFinite) ||
      numbers[0] > numbers[1]
    )
      return {};
    const { min, max } = config;
    const range = numbers.map(value => Math.max(min, Math.min(max, value)));
    return { [queryParamName]: range.join(',') };
  }
  return { [queryParamName]: paramValueRaw };
};

/**
 * Checks filter param value validity.
 *
 * Non-filter params are dropped.
 *
 * @param {Object} params Search params
 * @param {Object} filters Filters configuration
 */
export const validFilterParams = (params, filters) => {
  const filterParamNames = filters
    .map(f => f.queryParamNames)
    .reduce(flatten, [])
    .concat('schedule');
  const paramEntries = Object.entries(params);

  return paramEntries.reduce((validParams, entry) => {
    const [paramName, paramValue] = entry;

    if (paramName === 'schedule') return { ...validParams, schedule: paramValue };
    return filterParamNames.includes(paramName)
      ? {
          ...validParams,
          ...validURLParamForExtendedData(paramName, paramValue, filters),
        }
      : { ...validParams };
  }, {});
};

/**
 * Checks filter param value validity.
 *
 * Non-filter params are returned as they are.
 *
 * @param {Object} params Search params
 * @param {Object} filters Filters configuration
 */
export const validURLParamsForExtendedData = (params, filters) => {
  const filterParamNames = filters.map(f => f.queryParamNames).reduce(flatten, []);
  const paramEntries = Object.entries(params);

  return paramEntries.reduce((validParams, entry) => {
    const [paramName, paramValue] = entry;
    return filterParamNames.includes(paramName)
      ? {
          ...validParams,
          ...validURLParamForExtendedData(paramName, paramValue, filters),
        }
      : { ...validParams, [paramName]: paramValue };
  }, {});
};

// Flatten nested options
const flattenOptions = options => {
  return options.reduce((acc, o) => {
    o.children && o.children.length ? o.children.map(c => acc.push(c.key)) : acc.push(o.key);

    return acc;
  }, []);
};
