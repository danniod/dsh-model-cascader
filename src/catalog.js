/**
 * Catalog shaping for the cascading picker: search filtering and sorting.
 *
 * Kept free of React so it can be unit-tested and reused; the pane component
 * only renders what these return.
 */

import { multiplierOf } from './rates.js'

/**
 * Sort states for the column headers. Each header cycles ascending → descending
 * → default, so the two keys are tracked separately. `SORT_DEFAULT` keeps the
 * catalog's original order.
 */
export const SORT_DEFAULT = 'default'
export const SORT_NAME_ASC = 'name-asc'
export const SORT_NAME_DESC = 'name-desc'
export const SORT_RATE_ASC = 'rate-asc'
export const SORT_RATE_DESC = 'rate-desc'
export const SORT_PROVIDER_ASC = 'provider-asc'
export const SORT_PROVIDER_DESC = 'provider-desc'

/** Backwards-compatible aliases retained for other consumers. */
export const SORT_NAME = SORT_NAME_ASC
export const SORT_RATE = SORT_RATE_DESC

/**
 * Filter provider groups and their models by a free-text query.
 *
 * A group survives when its own name matches (all its models then stay) or when
 * any of its models match. Matching is case-insensitive over name and id.
 *
 * @param groups - catalog groups.
 * @param query - raw search text; blank keeps everything.
 * @returns the surviving groups with filtered model lists.
 */
export function filterGroups(groups, query) {
  const needle = query.trim().toLowerCase()
  if (needle === '') return groups
  const result = []
  for (const group of groups) {
    const providerHit = group.name.toLowerCase().includes(needle)
    const models = providerHit
      ? group.models
      : group.models.filter(
          (model) =>
            model.name.toLowerCase().includes(needle) ||
            model.id.toLowerCase().includes(needle),
        )
    if (providerHit || models.length > 0) result.push({ ...group, models })
  }
  return result
}

/**
 * Order each group's models by the chosen key.
 *
 * Provider groups keep the catalog's original order — the left column is a
 * stable navigation list and only the right column re-sorts. `name` compares
 * display names; `rate` puts the most expensive model first and falls back to
 * the name so the order stays stable for equal values.
 *
 * @param groups - already filtered groups.
 * @param sortBy - model sort key (name/rate); `SORT_DEFAULT` keeps model order.
 * @param providerSortBy - independent provider sort key; reorders the groups.
 * @returns new arrays; the input is not mutated.
 */
export function sortGroups(groups, sortBy, providerSortBy = SORT_DEFAULT) {
  const byName = (a, b) => a.name.localeCompare(b.name)
  // Provider sort reorders the groups themselves; it is independent of the
  // model sort, so the two compose instead of replacing each other.
  let result = groups
  if (providerSortBy === SORT_PROVIDER_ASC) result = result.slice().sort(byName)
  else if (providerSortBy === SORT_PROVIDER_DESC) result = result.slice().sort((a, b) => -byName(a, b))
  // Model sort keeps group order and only reorders each group's models.
  const compare =
    sortBy === SORT_NAME_ASC
      ? byName
      : sortBy === SORT_NAME_DESC
        ? (a, b) => -byName(a, b)
        : sortBy === SORT_RATE_ASC
          ? (a, b) => multiplierOf(a) - multiplierOf(b) || byName(a, b)
          : sortBy === SORT_RATE_DESC
            ? (a, b) => multiplierOf(b) - multiplierOf(a) || byName(a, b)
            : null
  if (compare === null) return result
  return result.map((group) => ({
    ...group,
    models: group.models.slice().sort(compare),
  }))
}

/**
 * Advance a header sort state one step: ascending → descending → default.
 * Used by both the name and rate headers, which cycle independently.
 */
export function nextSortState(current) {
  switch (current) {
    case SORT_NAME_ASC:
      return SORT_NAME_DESC
    case SORT_NAME_DESC:
      return SORT_DEFAULT
    case SORT_RATE_ASC:
      return SORT_RATE_DESC
    case SORT_RATE_DESC:
      return SORT_DEFAULT
    case SORT_PROVIDER_ASC:
      return SORT_PROVIDER_DESC
    case SORT_PROVIDER_DESC:
      return SORT_DEFAULT
    default:
      if (current.startsWith('provider')) return SORT_PROVIDER_ASC
      return current.startsWith('rate') ? SORT_RATE_ASC : SORT_NAME_ASC
  }
}

/**
 * The provider to show on the right pane.
 *
 * Precedence: an explicit click, then the provider of the current selection
 * (so the pane opens on the model in use), then the first provider.
 *
 * @param groups - filtered, sorted groups.
 * @param chosen - provider id the user clicked, if any.
 * @param current - the session's current selection, if any.
 * @returns the provider id to render, or `undefined` when there is nothing.
 */
export function resolveProvider(groups, chosen, current) {
  const has = (id) => groups.some((group) => group.id === id)
  if (chosen !== null && chosen !== undefined && has(chosen)) return chosen
  if (current && has(current.provider)) return current.provider
  return groups.length > 0 ? groups[0].id : undefined
}
