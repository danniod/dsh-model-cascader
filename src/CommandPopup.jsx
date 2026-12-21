/**
 * Shadow of the shipped command popup shell (`conversation.input.overlay`
 * cell `command-popup`).
 *
 * The shipped shell is the one place every `popupSelect` command renders —
 * including `/model` — so this plugin shadows that cell (same id, priority -1)
 * and routes by command:
 *
 * | command                    | render                                   |
 * | -------------------------- | ---------------------------------------- |
 * | `model` in cascade mode    | our two-pane cascade panel               |
 * | `model` in native mode     | shipped flat list (generic shell port)   |
 * | any other popupSelect name | shipped flat list (generic shell port)   |
 *
 * The `/model` contribution still owns the popup controller (`commandUi`,
 * options, settlement, token consumption) and the shared ModelDirectory owns
 * the catalog and selection state. This shell only renders that state in the
 * same two-pane layout the composer seat uses, and settles a pick through
 * `popup.select(index)` so the `/model` token is consumed, the popup closes
 * and focus returns to the composer exactly like the shipped shell.
 */

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  IconCheckOutlineRegular,
  MenuGroup,
  MenuSurface,
  RiskConfirmation,
  isMobileDevice,
  observeStickyMenuGroups,
  useAnchoredMaxHeight,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
// `filterOptions` is the controller's own filtering function, exported from
// ui-commands/client; reusing it keeps the rendered rows and `state.active`
// index aligned with what `popup.select(index)` will settle.
import { filterOptions } from '@deepseek-ai/dsh-client-ui-commands/client'

import { currentEntry, effortState } from './effort.js'
import { CascadePanel } from './panel.jsx'
import { COMMAND_POPUP_CSS } from './popup-css.js'
import { CSS } from './styles.js'

const POPUP_MAX_HEIGHT = 320
const MODEL_MAX_HEIGHT = 600

/** Stable grouping by caller-owned group name, matching ui-commands' own helper. */
function groupOptions(options) {
  const groups = new Map()
  for (const option of options) {
    const name = option.group?.name
    const existing = groups.get(name)
    if (existing !== undefined) existing.rows.push(option)
    else groups.set(name, { group: option.group, rows: [option] })
  }
  return [...groups.values()]
}

/** Whether a directory snapshot's current selection matches a complete selection. */
function sameSelection(current, selection) {
  return current !== null
    && current.provider === selection.provider
    && current.model === selection.model
    && (current.reasoningEffort ?? undefined) === (selection.reasoningEffort ?? undefined)
}

/** Wait briefly until the shared directory reflects the selection just saved. */
function waitForSelection(directory, selection, timeoutMs = 1500) {
  const matches = () => sameSelection(directory.getSnapshot().current, selection)
  if (matches()) return Promise.resolve(true)
  return new Promise((resolve) => {
    let done = false
    let off = () => {}
    const finish = (ok) => {
      if (done) return
      done = true
      clearTimeout(timer)
      off()
      resolve(ok)
    }
    const timer = setTimeout(() => finish(matches()), timeoutMs)
    off = directory.subscribe(() => { if (matches()) finish(true) })
    if (matches()) finish(true)
  })
}

/** Standard popupSelect shell (ported from ui-commands' PopupSelectView). */
function GenericPopup({ popup, t }) {
  const state = useSyncExternalStore(
    (fn) => popup.state.subscribe(fn),
    () => popup.state.getSnapshot(),
    () => popup.state.getSnapshot(),
  )
  const cardRef = useRef(null)
  const searchRef = useRef(null)
  const viewportRef = useRef(null)
  const rows = useMemo(
    () => (state.open ? filterOptions(state.options, state.search) : []),
    [state.open, state.options, state.search],
  )
  const groups = useMemo(() => groupOptions(rows), [rows])
  useEffect(() => {
    const viewport = viewportRef.current
    if (viewport === null) return undefined
    return observeStickyMenuGroups(viewport)
  }, [state.open, state.status, state.confirming, groups])
  const maxHeight = useAnchoredMaxHeight(cardRef, POPUP_MAX_HEIGHT, state)
  const active = state.open ? state.active : null

  useEffect(() => {
    if (active === null) return
    cardRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, rows, state.confirming])

  useEffect(() => {
    if (!state.open || state.confirming !== null) return undefined
    const onPointerDown = (event) => {
      if (cardRef.current !== null && cardRef.current.contains(event.target)) return
      popup.dismiss()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => { document.removeEventListener('pointerdown', onPointerDown, true) }
  }, [state.open, state.confirming, popup])

  useEffect(() => {
    if (!state.open || state.confirming !== null) return
    if (isMobileDevice()) return
    searchRef.current?.focus()
  }, [state.open, state.confirming])

  const onKeyDown = useCallback((event) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        popup.move(1)
        return
      case 'ArrowUp':
        event.preventDefault()
        popup.move(-1)
        return
      case 'Enter':
        event.preventDefault()
        void popup.select(state.active)
        return
      case 'Tab':
        if (!event.shiftKey && (state.status !== 'ready' || rows.length === 0)) return
        event.preventDefault()
        if (event.shiftKey) popup.dismiss({ focusComposer: true })
        else void popup.select(state.active)
        return
      case 'Escape':
        event.preventDefault()
        popup.dismiss({ focusComposer: true })
        return
      default:
    }
  }, [popup, rows.length, state.active, state.status])

  const acknowledgeRisk = useCallback((value) => { popup.acknowledge(value) }, [popup])
  const cancelRisk = useCallback(() => { popup.cancelConfirmation() }, [popup])
  const confirmRisk = useCallback(() => { void popup.confirm() }, [popup])

  if (!state.open) return null

  const confirmation = state.confirming?.confirmation
  const emptyLabel = state.searchLabels === null
    ? t('popupEmpty')
    : state.options.length === 0 ? state.searchLabels.empty : state.searchLabels.noResults

  const renderOption = (option, index) => (
    <div
      key={option.id}
      role="option"
      aria-selected={index === state.active}
      aria-label={option.badge === undefined ? undefined : `${option.label} ${option.badge}`}
      className={index === state.active ? 'ms-popup-row ms-popup-row-active' : 'ms-popup-row'}
      onClick={() => { void popup.select(index) }}
      onMouseEnter={() => { popup.highlight(index) }}
    >
      <span className="ms-popup-label">
        <span className="ms-popup-label-text">{option.label}</span>
        {option.badge !== undefined && <sup className="ms-popup-badge">{option.badge}</sup>}
      </span>
      {option.detail !== undefined && <span className="ms-popup-detail">{option.detail}</span>}
      {option.active === true && <span className="ms-popup-check"><IconCheckOutlineRegular /></span>}
    </div>
  )
  let optionIndex = 0
  return (
    <>
      {state.confirming === null && (
        <MenuSurface
          ref={cardRef}
          className="ms-cmd-card"
          style={{ maxHeight }}
          aria-label={t('popupOverlayAria', { command: String(state.command) })}
          onKeyDown={onKeyDown}
        >
          <input
            ref={searchRef}
            className="ms-popup-search"
            type="text"
            placeholder={state.searchLabels?.placeholder ?? t('popupSearchPlaceholder')}
            aria-label={t('popupSearchAria')}
            value={state.search}
            readOnly={state.submitting}
            onChange={(event) => { popup.setSearch(event.currentTarget.value) }}
          />
          {state.error !== null && (
            <div className="ms-popup-error" role="alert">
              <span className="ms-popup-error-text">{state.error}</span>
              {state.status === 'failed' && (
                <button type="button" className="ms-popup-retry" onClick={() => { popup.retry() }}>{t('retry')}</button>
              )}
            </div>
          )}
          {state.status === 'pending' && <div className="ms-popup-status">{t('popupLoading')}</div>}
          {state.submitting && <div className="ms-popup-status">{t('popupApplying')}</div>}
          {state.status === 'ready' && rows.length === 0 && <div className="ms-popup-status">{emptyLabel}</div>}
          {state.status === 'ready' && (
            <div
              ref={viewportRef}
              role="listbox"
              aria-label={t('popupListboxAria', { command: String(state.command) })}
              className="ms-popup-viewport"
            >
              {groups.map(({ group, rows: groupRows }) => group === undefined
                ? <Fragment key="ungrouped">{groupRows.map((option) => renderOption(option, optionIndex++))}</Fragment>
                : (
                  <MenuGroup key={`group:${group.name}`} label={group.label}>
                    {groupRows.map((option) => renderOption(option, optionIndex++))}
                  </MenuGroup>
                ))}
            </div>
          )}
        </MenuSurface>
      )}
      {confirmation !== undefined && (
        <RiskConfirmation
          open
          title={confirmation.title}
          description={confirmation.description}
          acknowledgeLabel={confirmation.acknowledgeLabel}
          cancelLabel={confirmation.cancelLabel}
          closeLabel={t('close')}
          confirmLabel={confirmation.confirmLabel}
          acknowledged={state.acknowledged}
          onAcknowledgedChange={acknowledgeRisk}
          onCancel={cancelRisk}
          onConfirm={confirmRisk}
        />
      )}
    </>
  )
}

/**
 * The `/model` popup rendered as the same two-pane cascade the composer seat
 * uses. Selection rides the shared ModelDirectory and settles through the
 * popup controller, which consumes the `/model` token and closes the card.
 */
function ModelPopup({
  popup,
  t,
  directory,
  load,
  select,
  resolveText,
  slots,
  locale,
  sessionId,
}) {
  const state = useSyncExternalStore(
    (fn) => popup.state.subscribe(fn),
    () => popup.state.getSnapshot(),
    () => popup.state.getSnapshot(),
  )
  const dir = useSyncExternalStore(
    (fn) => directory.subscribe(fn),
    () => directory.getSnapshot(),
    () => directory.getSnapshot(),
  )
  const cardRef = useRef(null)
  const [failure, setFailure] = useState(null)
  const [applying, setApplying] = useState(false)
  const maxHeight = useAnchoredMaxHeight(cardRef, MODEL_MAX_HEIGHT, state)

  const groups = dir.groups ?? []
  const current = dir.current ?? null
  const entry = useMemo(() => currentEntry(groups, current), [groups, current])
  const effort = useMemo(
    () => effortState(entry, current, dir.retainedEffort, t),
    [entry, current, dir.retainedEffort, t],
  )
  const busy = applying || state.submitting || dir.pending !== null || dir.status === 'selecting'

  useEffect(() => {
    if (state.open) load()
  }, [state.open, load])

  useEffect(() => {
    if (!state.open) setFailure(null)
  }, [state.open])

  // Outside pointer interaction dismisses (the click's target takes focus).
  useEffect(() => {
    if (!state.open) return undefined
    const onPointerDown = (event) => {
      if (cardRef.current !== null && cardRef.current.contains(event.target)) return
      popup.dismiss()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => { document.removeEventListener('pointerdown', onPointerDown, true) }
  }, [state.open, popup])

  const onKeyDown = useCallback((event) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    popup.dismiss({ focusComposer: true })
  }, [popup])

  // Reset the controller's own search so `select(index)` sees the full, stable
  // option order and the model's row index is simply its id in `state.options`.
  const optionIndexOf = useCallback((providerId, modelId) => {
    if (popup.state.getSnapshot().search !== '') popup.setSearch('')
    const snapshot = popup.state.getSnapshot()
    return snapshot.options.findIndex((option) => option.id === `${providerId}/${modelId}`)
  }, [popup])

  const chooseModel = useCallback(async (providerId, model) => {
    if (applying) return
    setFailure(null)
    const snapshot = popup.state.getSnapshot()
    if (snapshot.status !== 'ready') {
      setFailure(t('popupLoading'))
      return
    }
    const index = optionIndexOf(providerId, model.id)
    if (index < 0) {
      setFailure(t('popupMissingModel', { model: model.name }))
      return
    }
    setApplying(true)
    try {
      await popup.select(index)
    } finally {
      setApplying(false)
    }
  }, [applying, popup, optionIndexOf, t])

  const chooseEffort = useCallback(async (level) => {
    if (applying || current === null) return
    setFailure(null)
    const selection = {
      provider: current.provider,
      model: current.model,
      ...(level === undefined ? {} : { reasoningEffort: level }),
    }
    setApplying(true)
    try {
      const result = await select(selection)
      if (result === undefined) return
      if (!result.ok) {
        const error = result.error
        setFailure(error?.code === 'session/writer-held'
          ? t('errorInUse')
          : t('errorAction', { message: `${error?.code ?? 'error'}: ${error?.message ?? ''}` }))
        return
      }
      // Settle through the popup controller after the shared directory reflects
      // the new effort, so its onSelect re-reads that effort (not the old one)
      // while it consumes the /model token, closes the card and restores focus.
      const reflected = await waitForSelection(directory, selection)
      if (!reflected) {
        popup.dismiss({ focusComposer: true })
        return
      }
      const index = optionIndexOf(selection.provider, selection.model)
      const snapshot = popup.state.getSnapshot()
      if (snapshot.status !== 'ready' || index < 0) {
        popup.dismiss({ focusComposer: true })
        return
      }
      await popup.select(index)
    } finally {
      setApplying(false)
    }
  }, [applying, current, select, directory, popup, optionIndexOf, t])

  const errorText = failure ?? state.error ?? (dir.status === 'error' && dir.error !== null
    ? t('errorAction', { message: dir.error })
    : null)

  return (
    <MenuSurface
      ref={cardRef}
      className="ms-cmd-card ms-cmd-model"
      style={{ maxHeight }}
      role="group"
      aria-label={t('menuAria')}
      onKeyDown={onKeyDown}
      onMouseDown={(event) => {
        const target = event.target
        if (target.closest?.('button, input, [role="button"], [tabindex]') === null) {
          event.preventDefault()
        }
      }}
    >
      {errorText !== null && (
        <p className="ms-warn" role="alert">
          {errorText}
          {state.status === 'failed' && (
            <>{' '}<button type="button" className="ms-btn" onClick={() => { popup.retry() }}>{t('retry')}</button></>
          )}
        </p>
      )}
      {(dir.failures ?? []).map((failureItem) => (
        <p className="ms-warn" key={failureItem.id}>{failureItem.name}: {failureItem.message}</p>
      ))}
      <CascadePanel
        groups={groups}
        current={current}
        status={dir.status}
        locked={busy || state.status !== 'ready'}
        effort={effort}
        t={t}
        resolveText={resolveText}
        slots={slots}
        locale={locale}
        sessionId={sessionId}
        immediate
        autoFocus={!isMobileDevice()}
        onChoose={chooseModel}
        onEffort={chooseEffort}
      />
    </MenuSurface>
  )
}

/** Route the open popupSelect to the cascade or the shipped flat shell. */
function PopupBody({ popup, currentMode, t, available, directory, load, select, resolveText, slots, locale, sessionId }) {
  const state = useSyncExternalStore(
    (fn) => popup.state.subscribe(fn),
    () => popup.state.getSnapshot(),
    () => popup.state.getSnapshot(),
  )
  if (!state.open) return null
  const modelCascade = state.command === 'model' && available && currentMode !== 'native'
  return (
    <>
      <style>{COMMAND_POPUP_CSS}</style>
      {modelCascade
        ? (
          <>
            <style>{CSS}</style>
            <ModelPopup
              popup={popup}
              t={t}
              directory={directory}
              load={load}
              select={select}
              resolveText={resolveText}
              slots={slots}
              locale={locale}
              sessionId={sessionId}
            />
          </>
        )
        : <GenericPopup popup={popup} t={t} />}
    </>
  )
}

/**
 * Slot occupant for the shadowed `command-popup` cell.
 */
export function CommandPopup({
  popup,
  t,
  mode,
  available,
  directory,
  load,
  select,
  resolveText,
  slots,
  locale,
  sessionId,
}) {
  const currentMode = useSyncExternalStore(
    (fn) => mode.subscribe(fn),
    () => mode.getSnapshot(),
    () => mode.getSnapshot(),
  )
  if (popup === null || popup === undefined) return null
  return (
    <PopupBody
      popup={popup}
      currentMode={currentMode}
      t={t}
      available={available}
      directory={directory}
      load={load}
      select={select}
      resolveText={resolveText}
      slots={slots}
      locale={locale}
      sessionId={sessionId}
    />
  )
}
