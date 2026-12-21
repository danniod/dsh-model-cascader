/**
 * The two-pane cascade: providers on the left, that provider's models on the
 * right, both in a fixed-height box with their own scrollbars.
 *
 * It reads state the plugin does not own — the catalog, the session's current
 * selection and the in-flight selection all come from the shipped per-session
 * model directory — and reports a choice upward; the seat that hosts it submits
 * the selection. Opening it selects nothing: the right pane starts on the
 * provider of the session's current model and scrolls that row into view, so the
 * pane always shows where the session already is.
 *
 * The two column headers carry the sort controls: a plain "Providers" caption
 * on the left, and "Model name" / "Rate" sort buttons on the right. Each sort
 * button cycles ascending → descending → default. The footer below keeps the
 * effort of the model in use and the current pair.
 */

import { useEffect, useMemo, useRef, useState } from 'react'

import { ModelLabel } from './ModelLabel.jsx'

import {
  SORT_DEFAULT,
  SORT_PROVIDER_ASC,
  SORT_PROVIDER_DESC,
  filterGroups,
  resolveProvider,
  sortGroups,
} from './catalog.js'
import { multiplierOf } from './rates.js'
import { readSortState, writeSortState } from './sort-state.js'

/** Name sort glyph: two chevrons, the active direction bright and the other dimmed. */
function SortNameIcon({ direction }) {
  const up = 'M3.5 5.2 L6.5 2.2 L9.5 5.2'
  const down = 'M3.5 6.8 L6.5 9.8 L9.5 6.8'
  const upOn = direction === 'asc'
  const downOn = direction === 'desc'
  return (
    <svg viewBox="0 0 13 12" width="13" height="12" fill="none" stroke="currentColor"
      strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={up} opacity={upOn ? 1 : 0.35} />
      <path d={down} opacity={downOn ? 1 : 0.35} />
    </svg>
  )
}

/** Three horizontal bars showing sort direction: asc short-to-long top-down, desc reversed. */
function SortBarsIcon({ direction }) {
  const dimmed = direction === 'default'
  const widths = direction === 'asc' ? [4, 7, 10]
    : direction === 'desc' ? [10, 7, 4]
    : [7, 7, 7]
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" fill="currentColor" aria-hidden="true"
      style={dimmed ? { opacity: 0.4 } : undefined}>
      {widths.map((w, i) => (
        <rect key={i} x="0.5" y={0.5 + i * 4.5} width={w} height="2" rx="1" />
      ))}
    </svg>
  )
}

/**
 * @param props - panel props from the hosting seat.
 * @param props.groups - provider groups from the shared directory.
 * @param props.current - the session's current selection, if any.
 * @param props.status - directory lifecycle, for the loading and error strips.
 * @param props.locked - the composer refuses changes while true.
 * @param props.effort - caption, pinned level and choices from `effortState`.
 * @param props.t - translator bound to this plugin's namespace.
 * @param props.resolveText - resolves a provider-authored badge caption.
 * @param props.onChoose - submits one provider/model pair.
 * @param props.onEffort - submits one effort level for the current model.
 * @param props.immediate - settle on the first click instead of the seat's
 *   single-click-applies / double-click-closes rhythm (the /model popup closes
 *   on any pick, like the shipped popupSelect shell).
 * @param props.autoFocus - focus the search field on mount (the /model popup
 *   skips this on mobile, matching the shipped shell).
 */
export function CascadePanel({
  groups,
  current,
  status,
  locked,
  effort,
  t,
  resolveText,
  slots,
  locale,
  sessionId,
  onChoose,
  onEffort,
  immediate = false,
  autoFocus = true,
}) {
  const [query, setQuery] = useState('')
  // Each sort button cycles ascending → descending → default independently.
  // The initial values come from the last session; every change is written back.
  const [sortBy, setSortBy] = useState(() => readSortState().models)
  const [providerSortBy, setProviderSortBy] = useState(() => readSortState().providers)
  const [chosen, setChosen] = useState(null)

  useEffect(() => {
    writeSortState({ models: sortBy, providers: providerSortBy })
  }, [sortBy, providerSortBy])
  const modelRefs = useRef(new Map())

  // A single click commits without closing the menu; a second click on the same
  // control within the double-click window commits once and closes it. The
  // short delay keeps the first click from disabling the button before the
  // second click of a double-click can arrive.
  const pendingClick = useRef(null)
  useEffect(() => () => {
    if (pendingClick.current !== null) clearTimeout(pendingClick.current.timer)
  }, [])
  const activate = (key, single, double) => {
    const pending = pendingClick.current
    if (pending !== null && pending.key === key) {
      clearTimeout(pending.timer)
      pendingClick.current = null
      double()
      return
    }
    if (pending !== null) {
      clearTimeout(pending.timer)
      pendingClick.current = null
      pending.single()
    }
    const timer = setTimeout(() => {
      pendingClick.current = null
      single()
    }, 250)
    pendingClick.current = { key, timer, single }
  }

  const cycleSort = (key) => {
    setSortBy((prev) => {
      if (prev === `${key}-asc`) return `${key}-desc`
      if (prev === `${key}-desc`) return SORT_DEFAULT
      return `${key}-asc`
    })
  }
  const cycleProviderSort = () => {
    setProviderSortBy((prev) => {
      if (prev === SORT_PROVIDER_ASC) return SORT_PROVIDER_DESC
      if (prev === SORT_PROVIDER_DESC) return SORT_DEFAULT
      return SORT_PROVIDER_ASC
    })
  }
  const sortOn = (key) => sortBy === `${key}-asc` || sortBy === `${key}-desc`
  const providerOn = providerSortBy !== SORT_DEFAULT
  const providerDirection = providerSortBy === SORT_PROVIDER_ASC ? 'asc' : providerSortBy === SORT_PROVIDER_DESC ? 'desc' : 'default'
  const nameDirection = sortBy === 'name-asc' ? 'asc' : sortBy === 'name-desc' ? 'desc' : 'default'
  const rateDirection = sortBy === 'rate-asc' ? 'asc' : sortBy === 'rate-desc' ? 'desc' : 'default'

  const shown = useMemo(
    () => sortGroups(filterGroups(groups ?? [], query), sortBy, providerSortBy),
    [groups, query, sortBy, providerSortBy],
  )
  const activeProviderId = resolveProvider(shown, chosen, current)
  const activeGroup = shown.find((group) => group.id === activeProviderId)
  // A selection triggers the host catalog to refresh (status briefly flips to
  // idle/loading while the previous groups are still in hand). Keep painting
  // those groups instead of swapping the list for a loading line, or the
  // columns blink on every click.
  const hasGroups = shown.length > 0
  const loading = !hasGroups && (status === 'loading' || status === 'idle')
  // Load errors and per-provider failures are rendered once, in the seat's
  // fixed strip above this panel. Here we only avoid painting empty columns.
  const failed = !hasGroups && status === 'error'

  // Reveal the current model once the right pane has rows.
  useEffect(() => {
    if (current === null) return
    const row = modelRefs.current.get(current.model)
    row?.scrollIntoView({ block: 'nearest' })
  }, [current, activeProviderId, shown])

  return (
    <div className="ms-root">
      <input
        className="ms-search"
        type="search"
        autoFocus={autoFocus}
        aria-label={t('search')}
        placeholder={t('search')}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setChosen(null)
        }}
      />

      {failed ? (
        <div className="ms-cols" aria-hidden="true" />
      ) : loading ? (
        <p className="ms-empty">{t('loading')}</p>
      ) : (
        <div className="ms-cols">
          <div className="ms-col-wrap ms-col-wrap-providers">
            <div className="ms-col-head">
              <button
                type="button"
                className={providerOn ? 'ms-sort ms-on' : 'ms-sort'}
                aria-pressed={providerOn}
                title={t('sortProviderTitle')}
                onClick={cycleProviderSort}
              >
                {t('providers')} <span className="ms-sort-hint"><SortNameIcon direction={providerDirection} /></span>
              </button>
            </div>
            <div className="ms-col ms-col-providers" role="listbox" aria-label={t('providers')}>
              {shown.length === 0 ? (
                <p className="ms-empty">{t('empty')}</p>
              ) : (
                shown.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    role="option"
                    aria-selected={group.id === activeProviderId}
                    className="ms-item"
                    title={group.name}
                    onClick={() => setChosen(group.id)}
                  >
                    <span className="ms-name">{group.name}</span>
                  </button>
                ))
              )}
            </div>
          </div>
          <div className="ms-col-wrap ms-col-wrap-models">
            <div className="ms-col-head ms-col-head-models">
              <button
                type="button"
                className={sortOn('name') ? 'ms-sort ms-on' : 'ms-sort'}
                aria-pressed={sortOn('name')}
                title={t('sortNameTitle')}
                onClick={() => cycleSort('name')}
              >
                {t('colName')} <span className="ms-sort-hint"><SortNameIcon direction={nameDirection} /></span>
              </button>
              <button
                type="button"
                className={sortOn('rate') ? 'ms-sort ms-sort-rate ms-on' : 'ms-sort ms-sort-rate'}
                aria-pressed={sortOn('rate')}
                title={t('sortRateTitle')}
                onClick={() => cycleSort('rate')}
              >
                {t('colRate')} <span className="ms-sort-hint"><SortBarsIcon direction={rateDirection} /></span>
              </button>
            </div>
            <div className="ms-col ms-col-models" role="listbox" aria-label={t('models')}>
              {activeGroup === undefined || activeGroup.models.length === 0 ? (
                <p className="ms-empty">{t('empty')}</p>
              ) : (
                activeGroup.models.map((model) => {
                  const selected =
                    current !== null &&
                    current.provider === activeGroup.id &&
                    current.model === model.id
                  return (
                    <button
                      key={model.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={locked}
                      className="ms-item"
                      title={model.description ?? model.name}
                      ref={(node) => {
                        if (node === null) modelRefs.current.delete(model.id)
                        else modelRefs.current.set(model.id, node)
                      }}
                      onClick={() => {
                        if (immediate) {
                          onChoose(activeGroup.id, model, true)
                          return
                        }
                        activate(
                          `model:${model.id}`,
                          () => onChoose(activeGroup.id, model, false),
                          () => onChoose(activeGroup.id, model, true),
                        )
                      }}
                    >
                      <span className="ms-label">
                        <ModelLabel
                          slots={slots}
                          locale={locale}
                          sessionId={sessionId}
                          provider={{ id: activeGroup.id, name: activeGroup.name }}
                          model={model}
                          placement="option"
                          selected={selected}
                          resolveText={resolveText}
                        />
                      </span>
                      <span className="ms-rate">{multiplierOf(model)}×</span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* One wrapping row: the effort capsules and the current pair hint share a
          line while there is room and fall onto their own lines when there is not. */}
      <div className="ms-footer">
        {effort.choices.length > 0 && (
          <>
            <span className="ms-setting-label">{t('effortLabel')}</span>
            <div className="ms-segmented" role="group" aria-label={t('effortLabel')}>
              {effort.choices.map((choice) => (
                <button
                  key={choice.key}
                  type="button"
                  className={choice.effort === effort.effective ? 'ms-seg ms-on' : 'ms-seg'}
                  aria-pressed={choice.effort === effort.effective}
                  disabled={locked || current === null}
                  onClick={() => {
                    if (immediate) {
                      onEffort(choice.effort, true)
                      return
                    }
                    activate(
                      `effort:${choice.key}`,
                      () => onEffort(choice.effort, false),
                      () => onEffort(choice.effort, true),
                    )
                  }}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </>
        )}
        <p className="ms-current" title={current === null ? undefined : `${current.provider} / ${current.model}`}>
          {current === null ? t('none') : `${current.provider} / ${current.model}`}
        </p>
      </div>
    </div>
  )
}
