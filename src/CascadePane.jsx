/**
 * The two-pane cascade: providers on the left, that provider's models on the
 * right, both in a fixed-height box with their own scrollbars.
 *
 * Opening it selects nothing by itself: the right pane starts on the provider of
 * the session's current model and scrolls that row into view, so the pane always
 * shows where the session already is. Picking a model submits the selection and
 * closes the menu; a failure stays in the pane and reports through the seat's
 * toast instead of closing on an error.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  SORT_NAME,
  SORT_RATE,
  filterGroups,
  resolveProvider,
  sortGroups,
} from './catalog.js'
import { multiplierOf } from './rates.js'
import { CSS } from './styles.js'

/**
 * @param props - slot props from the model menu's pane seat.
 * @param props.useProjection - session projection reader; `modelSelection`
 *   carries the session's current provider/model.
 * @param props.sessionId - session whose model is being chosen.
 * @param props.locked - the composer refuses changes while true.
 * @param props.dismiss - closes the menu.
 * @param props.reportFailure - surfaces a failed selection as the seat's toast.
 * @param props.t - translator bound to this plugin's namespace.
 * @param props.loadCatalog - loads the provider/model catalog.
 * @param props.selectModel - submits one selection, resolving to a failure
 *   message or `null`.
 */
export function CascadePane({
  useProjection,
  locked,
  dismiss,
  reportFailure,
  t,
  loadCatalog,
  selectModel,
}) {
  const projection = useProjection('modelSelection')
  const current = projection?.next ?? projection?.lastUsed ?? null

  const [catalog, setCatalog] = useState(null)
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState(SORT_NAME)
  const [chosen, setChosen] = useState(null)
  const [pending, setPending] = useState(false)
  const modelRefs = useRef(new Map())
  // The translator can be replaced on a locale change; keeping it in a ref lets
  // the loader stay identity-stable so the catalog is fetched exactly once.
  const translate = useRef(t)
  translate.current = t

  const load = useCallback(() => {
    setError(null)
    loadCatalog().then(
      (result) => {
        if (result.ok) setCatalog(result.value)
        else setError(result.error?.message ?? translate.current('error'))
      },
      (failure) => setError(failure?.message ?? String(failure)),
    )
  }, [loadCatalog])

  useEffect(() => {
    load()
  }, [load])

  const groups = useMemo(() => {
    const source = catalog?.groups ?? []
    return sortGroups(filterGroups(source, query), sortBy)
  }, [catalog, query, sortBy])

  const activeProviderId = resolveProvider(groups, chosen, current)
  const activeGroup = groups.find((group) => group.id === activeProviderId)

  // Reveal the current model once the right pane has rows.
  useEffect(() => {
    if (current === null) return
    const row = modelRefs.current.get(current.model)
    row?.scrollIntoView({ block: 'nearest' })
  }, [current, activeProviderId])

  const choose = async (model) => {
    if (activeGroup === undefined || pending || locked) return
    setPending(true)
    const effort = model.reasoning?.defaultEffort
    const failure = await selectModel({
      provider: activeGroup.id,
      model: model.id,
      ...(effort === undefined ? {} : { reasoningEffort: effort }),
    })
    setPending(false)
    if (failure === null) dismiss()
    else reportFailure(failure)
  }

  return (
    <>
      <style>{CSS}</style>
      <div className="ms-root">
        <input
          className="ms-search"
          type="search"
          autoFocus
          aria-label={t('search')}
          placeholder={t('search')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setChosen(null)
          }}
        />
        {error === null ? (
          <div className="ms-cols">
            <div className="ms-col ms-col-providers" role="listbox" aria-label={t('providers')}>
              {groups.length === 0 ? (
                <p className="ms-empty">{t('empty')}</p>
              ) : (
                groups.map((group) => (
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
                      disabled={pending || locked}
                      className="ms-item"
                      title={model.description ?? model.name}
                      ref={(node) => {
                        if (node === null) modelRefs.current.delete(model.id)
                        else modelRefs.current.set(model.id, node)
                      }}
                      onClick={() => {
                        void choose(model)
                      }}
                    >
                      <span className="ms-name">{model.name}</span>
                      <span className="ms-rate">{multiplierOf(model)}×</span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        ) : (
          <p className="ms-empty">
            {error}{' '}
            <button type="button" className="ms-btn" onClick={load}>
              {t('retry')}
            </button>
          </p>
        )}
        <div className="ms-footer">
          <span>{t('sortLabel')}</span>
          <button
            type="button"
            className={sortBy === SORT_NAME ? 'ms-btn ms-on' : 'ms-btn'}
            aria-pressed={sortBy === SORT_NAME}
            onClick={() => setSortBy(SORT_NAME)}
          >
            {t('sortName')}
          </button>
          <button
            type="button"
            className={sortBy === SORT_RATE ? 'ms-btn ms-on' : 'ms-btn'}
            aria-pressed={sortBy === SORT_RATE}
            onClick={() => setSortBy(SORT_RATE)}
          >
            {t('sortRate')}
          </button>
          <span className="ms-current" title={current === null ? undefined : `${current.provider} / ${current.model}`}>
            {current === null ? t('none') : `${current.provider} / ${current.model}`}
          </span>
        </div>
      </div>
    </>
  )
}
