/**
 * Selection helpers for option entries contributed to the shipped model menu
 * by other plugins. The cascade panel mirrors those entries into its own
 * "Other" section so no plugin option is lost when our seat shadows the
 * shipped one.
 */

/**
 * Ids rendered elsewhere by this plugin or already covered by its own controls:
 * `agent-team` is the host's toggle (this panel renders TeamRow instead), and
 * `dsh-model-selector.native` is our return row in the shipped native menu.
 */
export const EXCLUDED_OPTION_IDS = ['agent-team', 'dsh-model-selector.native']

/** Pane keys that belong exclusively to excluded options. */
export const EXCLUDED_PANE_KEYS = ['agent-team']

/** Child slots declared by our seat to host mirrored foreign entries. */
export const MIRROR_OPTIONS = 'dsh-model-selector.options'
export const MIRROR_PANE = 'dsh-model-selector.pane'

/** Geometry shared by the side popup placement. */
export const PANE_MARGIN = 12
export const PANE_GAP = 6
export const PANE_MAX_WIDTH = 420

/**
 * Decide where a foreign option pane can open as a side card next to the
 * menu. Prefers the right side, falls back to the left, and reports
 * `side: false` when neither side has room (the caller then shows the pane
 * in place).
 *
 * @param rect - the open menu card's client rectangle, or undefined.
 * @param viewportWidth - window.innerWidth.
 * @param viewportHeight - window.innerHeight.
 * @returns placement for the popup, or `{ side: false }`.
 */
export function sidePaneLayout(rect, viewportWidth, viewportHeight) {
  if (rect === null || rect === undefined) return { side: false }
  const width = Math.min(PANE_MAX_WIDTH, Math.max(0, viewportWidth - PANE_MARGIN * 2))
  let left = null
  if (rect.right + PANE_GAP + width <= viewportWidth - PANE_MARGIN) {
    left = rect.right + PANE_GAP
  } else if (rect.left - PANE_GAP - width >= PANE_MARGIN) {
    left = rect.left - PANE_GAP - width
  }
  if (left === null) return { side: false }
  // Match the menu card height, capped only by the viewport.
  const available = Math.max(0, viewportHeight - PANE_MARGIN * 2)
  const height = Math.min(Math.max(0, rect.height ?? 0), available)
  const top = Math.max(PANE_MARGIN, Math.min(rect.top, viewportHeight - PANE_MARGIN - height))
  return { side: true, top, left, width, height, maxHeight: height }
}

/**
 * Pick the foreign option entries to mirror into the cascade panel.
 *
 * @param entries - live entries from `slots.entriesOfSlot`.
 * @param excludedIds - ids this panel does not mirror.
 * @returns entries with usable ids, in slot order.
 */
export function otherOptionEntries(entries, excludedIds = EXCLUDED_OPTION_IDS) {
  const excluded = new Set(excludedIds)
  return (entries ?? []).filter((entry) => {
    const id = entry?.options?.id
    return typeof id === 'string' && id !== '' && !excluded.has(id)
  })
}

/**
 * Stable snapshot key for the mirrored option ids, for `useSyncExternalStore`.
 */
export function otherOptionKey(entries, excludedIds = EXCLUDED_OPTION_IDS) {
  return otherOptionEntries(entries, excludedIds).map((entry) => entry.options.id).join(String.fromCharCode(0))
}
