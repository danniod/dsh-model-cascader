/**
 * Persistent sort preferences for the cascading picker.
 *
 * Mirrors the display-mode persistence: one localStorage key holding the
 * last provider and model sorts, so reopening the menu restores them.
 * Every read is validated because storage can be edited or stale.
 */

import {
  SORT_DEFAULT,
  SORT_NAME_ASC,
  SORT_NAME_DESC,
  SORT_RATE_ASC,
  SORT_RATE_DESC,
  SORT_PROVIDER_ASC,
  SORT_PROVIDER_DESC,
} from './catalog.js'

const SORT_KEY = 'model-selector:sort'

const MODEL_SORTS = new Set([
  SORT_DEFAULT, SORT_NAME_ASC, SORT_NAME_DESC, SORT_RATE_ASC, SORT_RATE_DESC,
])
const PROVIDER_SORTS = new Set([SORT_DEFAULT, SORT_PROVIDER_ASC, SORT_PROVIDER_DESC])

export const DEFAULT_SORT_STATE = { models: SORT_DEFAULT, providers: SORT_DEFAULT }

/** Read the stored sort state, falling back field-by-field on bad data. */
export function readSortState() {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_SORT_STATE
    const raw = localStorage.getItem(SORT_KEY)
    if (raw === null || raw === undefined) return DEFAULT_SORT_STATE
    const parsed = JSON.parse(raw)
    return {
      models: MODEL_SORTS.has(parsed?.models) ? parsed.models : SORT_DEFAULT,
      providers: PROVIDER_SORTS.has(parsed?.providers) ? parsed.providers : SORT_DEFAULT,
    }
  } catch {
    return DEFAULT_SORT_STATE
  }
}

/** Persist one sort state; a storage failure keeps the in-memory choice. */
export function writeSortState(state) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(SORT_KEY, JSON.stringify({
      models: MODEL_SORTS.has(state?.models) ? state.models : SORT_DEFAULT,
      providers: PROVIDER_SORTS.has(state?.providers) ? state.providers : SORT_DEFAULT,
    }))
  } catch {
    /* storage unavailable — keep the in-memory choice only */
  }
}