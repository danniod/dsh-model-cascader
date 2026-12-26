/**
 * Replacement for the shipped composer model seat.
 *
 * This seat is the `cascade` display mode. It shadows the shipped component
 * entirely (the seat is a `single` slot, so a lower priority wins) and reproduces
 * its chrome — trigger chip, portaled menu, outside-click and Escape handling —
 * while swapping the hard-coded flat list for our two-pane cascade. A button in
 * the view bar switches to the shipped `native` panel; all selection state rides
 * the shared per-session ModelDirectory, the same store the shipped seat and the
 * /model popup use, so nothing forks.
 */

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  IconChevronDownOutlineRegular,
  IconDataOutlineRegular,
  IconWarningOutlineRegular,
  MenuSurface,
  StateDot,
  Toast,
} from '@deepseek-ai/dsh-client-ui-primitives/client'

import { currentEntry, effortState } from './effort.js'

/** Join truthy class names; a local stand-in for clsx to avoid a bundle dependency. */
function cx(...parts) {
  return parts.filter(Boolean).join(' ')
}

/** Three horizontal rules; the shipped icon set has no menu glyph. */
function MenuLinesIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
    </svg>
  )
}
import { CascadePanel } from './panel.jsx'
import { ModelLabel } from './ModelLabel.jsx'
import { SEAT_CSS } from './seat-css.js'
import { CSS } from './styles.js'
import { GearIcon } from './GearOption.jsx'
import { TeamRow } from './team.jsx'
import { OtherOptions } from './OtherOptions.jsx'
import { MIRROR_PANE, sidePaneLayout } from './other-options.js'

/**
 * @param props - composed slot props.
 * @param props.locked - the composer refuses interaction while true.
 * @param props.available - whether this session supports model selection.
 * @param props.directory - the shared per-session model directory store.
 * @param props.load - ensure the shared catalog is loaded.
 * @param props.select - submit a complete selection through the shared directory.
 * @param props.resolveText - resolve a localized provider/model caption.
 * @param props.useDocumentPortal - host-provided portal component.
 * @param props.t - translator bound to this plugin's namespace.
 * @param props.openSettings - open the Models settings section.
 * @param props.setMode - switch the display mode (`native` steps aside to the shipped seat).
 * @param props.team - Team write channel store; absent when the agent-team host
 *   unit is not mounted, which hides the switch entirely.
 * @param props.useProjection - projection reader, for the Team mode state.
 * @param props.useSession - this session's snapshot selector.
 * @param props.useSessions - the sessions store selector.
 * @param props.sessionId - the session this seat belongs to.
 * @param props.otherOptions - observable key of mirrored foreign option ids.
 * @param props.renderSlot - our seat's bound slot renderer for mirrored rows.
 */
export function ModelSeat({
  locked,
  available,
  directory,
  load,
  select,
  resolveText,
  slots,
  locale,
  useDocumentPortal,
  useProjection,
  useSession,
  useSessions,
  sessionId,
  team,
  otherOptions,
  renderSlot,
  t,
  openSettings,
  setMode,
}) {
  const state = useSyncExternalStore(
    (fn) => directory.subscribe(fn),
    () => directory.getSnapshot(),
  )
  const setTeamMode = useSyncExternalStore(
    (fn) => team.subscribe(fn),
    () => team.getSnapshot(),
  )
  const Portal = useDocumentPortal()
  const id = useId()
  const anchorStyle = useMemo(
    () => ({ '--ms-anchor': `--ms-${id.replace(/[^\w-]/g, '')}` }),
    [id],
  )

  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const paneRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [selectionFocus, setSelectionFocus] = useState(false)
  const [otherOpen, setOtherOpen] = useState(false)
  const [detailPane, setDetailPane] = useState(null)
  const [paneLayout, setPaneLayout] = useState(null)
  const [toast, setToast] = useState(null)
  const toastSeq = useRef(0)
  const lastAction = useRef('load')

  const groups = state.groups ?? []
  const current = state.current ?? null
  const entry = useMemo(() => currentEntry(groups, current), [groups, current])
  const effort = useMemo(
    () => effortState(entry, current, state.retainedEffort, t),
    [entry, current, state.retainedEffort, t],
  )
  const busy = state.pending !== null || state.status === 'selecting'
  const modelName = current === null
    ? t('triggerFallback')
    : entry?.model.name ?? t('triggerFallback')
  const triggerLabel = effort.label === undefined
    ? modelName
    : `${modelName} · ${effort.label}`
  const triggerAria = current === null
    ? t('triggerSelectAria')
    : t('triggerAria', { model: modelName, effort: effort.label ?? '' })

  const dismissToast = useCallback(() => setToast(null), [])
  const reportFailure = useCallback((message) => {
    toastSeq.current += 1
    setToast({ seq: toastSeq.current, text: message })
  }, [])

  // Load the shared catalog on open; a failure stays on the directory store.
  useEffect(() => {
    if (open) load()
  }, [open, load])

  // Every close path resets the option drill-down, so reopening starts on the
  // model list rather than in a stale detail pane.
  useEffect(() => {
    if (!open) {
      setOtherOpen(false)
      setDetailPane(null)
      setPaneLayout(null)
    }
  }, [open])

  // Close on a press outside either the trigger subtree or the portaled card.
  useEffect(() => {
    if (!open) return undefined
    const closeOutside = (event) => {
      if (rootRef.current?.contains(event.target) === true) return
      if (menuRef.current?.contains(event.target) === true) return
      if (paneRef.current?.contains(event.target) === true) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('mousedown', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('mousedown', closeOutside)
    }
  }, [open])

  const closeAfterSelection = useCallback(() => {
    setOpen(false)
    setSelectionFocus(true)
    triggerRef.current?.focus()
  }, [])

  // Switch to the shipped native panel. Close ours and hand focus back first,
  // like every other dismissal path — the seat is disposed on the next tick.
  const switchToNative = useCallback(() => {
    setOpen(false)
    triggerRef.current?.focus()
    if (typeof setMode === 'function') setMode('native')
  }, [setMode])

  // The gear opens the Models settings section. Dismiss our menu first so the
  // settings panel is not covered by the still-open portaled card, and hand
  // focus back to the trigger like every other dismissal path.
  const openSettingsAndClose = useCallback(() => {
    setOpen(false)
    triggerRef.current?.focus()
    openSettings()
  }, [openSettings])

  const submit = useCallback(async (selection, close) => {
    lastAction.current = 'select'
    const result = await select(selection)
    if (result === undefined || result.ok) {
      if (close) closeAfterSelection()
      return
    }
    const { error } = result
    reportFailure(
      error?.code === 'session/writer-held'
        ? t('errorInUse')
        : t('errorAction', { message: `${error?.code ?? 'error'}: ${error?.message ?? ''}` }),
    )
  }, [select, closeAfterSelection, reportFailure, t])

  const chooseModel = useCallback((providerId, model, close = false) => {
    const modelEffort = model.reasoning?.defaultEffort
    void submit({
      provider: providerId,
      model: model.id,
      ...(modelEffort === undefined ? {} : { reasoningEffort: modelEffort }),
    }, close)
  }, [submit])

  const chooseEffort = useCallback((level, close = false) => {
    if (current === null) return
    void submit({
      provider: current.provider,
      model: current.model,
      ...(level === undefined ? {} : { reasoningEffort: level }),
    }, close)
  }, [current, submit])

  const onRootKeyDown = useCallback((event) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    if (detailPane !== null) {
      event.preventDefault()
      setDetailPane(null)
      setPaneLayout(null)
      return
    }
    setOpen(false)
    triggerRef.current?.focus()
  }, [detailPane])

  const dismissMenu = useCallback(() => {
    setOpen(false)
    triggerRef.current?.focus()
  }, [])

  // Place the detail pane as a separate card beside the menu when the
  // viewport has room on either side; otherwise it replaces the menu content
  // in place. Measured in client coordinates so the popup stays clear of the
  // menu and inside the window.
  const computePaneLayout = useCallback(() => {
    const rect = menuRef.current?.getBoundingClientRect()
    return sidePaneLayout(rect, window.innerWidth, window.innerHeight)
  }, [])

  const closePane = useCallback(() => {
    setDetailPane(null)
    setPaneLayout(null)
  }, [])

  // The mirrored option row acts as a toggle: clicking the already-open
  // option closes the second-level list again.
  const openPane = useCallback((pane) => {
    if (pane !== null && pane !== undefined && typeof pane.key === 'string') {
      if (detailPane !== null && detailPane.key === pane.key) {
        closePane()
        return
      }
      setPaneLayout(computePaneLayout())
      setDetailPane(pane)
    }
  }, [computePaneLayout, detailPane, closePane])

  // Keep a side popup inside the window when the viewport changes.
  useEffect(() => {
    if (detailPane === null) return undefined
    const onResize = () => setPaneLayout(computePaneLayout())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [detailPane, computePaneLayout])

  const sidePane = open && detailPane !== null && paneLayout?.side === true
  const pagePane = open && detailPane !== null && !sidePane

  // Move keyboard focus into the side popup unless the pane already placed
  // it (for example an auto-focused search field).
  useEffect(() => {
    if (!sidePane) return
    const pane = paneRef.current
    if (pane === null || pane.contains(document.activeElement)) return
    pane.querySelector('button, input, [role="switch"], a[href], select, textarea')?.focus()
  }, [sidePane, detailPane])

  const controls = useMemo(() => ({
    locked: locked || busy,
    dismiss: dismissMenu,
    reportFailure,
    openPane,
  }), [locked, busy, dismissMenu, reportFailure, openPane])

  const retry = useCallback(() => {
    lastAction.current = 'load'
    load()
  }, [load])

  const failText = state.error === null
    ? null
    : t('errorAction', { message: state.error })

  return (
    <div ref={rootRef} className="ms-seat" onKeyDown={onRootKeyDown}>
      <style>{SEAT_CSS}</style>
      <style>{CSS}</style>
      <button
        ref={triggerRef}
        type="button"
        className="ms-trigger"
        style={anchorStyle}
        aria-label={triggerAria}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        title={triggerLabel}
        aria-busy={busy}
        data-selection-focus={selectionFocus ? '' : undefined}
        onBlur={() => setSelectionFocus(false)}
        disabled={locked || !available}
        onClick={() => {
          if (open) {
            setOpen(false)
          } else {
            setOpen(true)
          }
        }}
      >
        <IconDataOutlineRegular className="ms-trigger-icon" size={16} />
        <span className="ms-trigger-label">
          {entry === null
            ? modelName
            : (
              <ModelLabel
                slots={slots}
                locale={locale}
                sessionId={sessionId}
                provider={{ id: entry.group.id, name: entry.group.name }}
                model={entry.model}
                placement="trigger"
                selected
                resolveText={resolveText}
              />
            )}
        </span>
        {effort.label !== undefined && <span className="ms-trigger-effort">{effort.label}</span>}
        {busy
          ? <StateDot state="ongoing" />
          : (
            <IconChevronDownOutlineRegular
              className={cx('ms-chevron', open && 'ms-chevron-open')}
            />
          )}
      </button>

      {open && (
        <Portal>
          <MenuSurface
            ref={menuRef}
            data-model-menu=""
            id={`${id}-menu`}
            className="ms-menu"
            style={anchorStyle}
            role="group"
            aria-label={pagePane ? (detailPane.title ?? t('menuAria')) : t('menuAria')}
            aria-busy={state.status === 'loading' || busy}
            onMouseDown={(event) => {
              // Keep focus on the menu's interactive rows; pressing card chrome
              // would otherwise blur and close it through the outside handler.
              const target = event.target
              if (target.closest?.('button, input, [role="button"], [tabindex]') === null) {
                event.preventDefault()
              }
            }}
          >
            {!pagePane && (
              <div className="ms-viewbar">
                <span className="ms-viewbar-label">{t('menuAria')}</span>
                <div className="ms-viewbar-actions">
                  <button
                    type="button"
                    className="ms-btn ms-viewbar-btn"
                    onClick={switchToNative}
                    title={t('switchToNativeTitle')}
                  >
                    <MenuLinesIcon />
                    <span>{t('switchToNative')}</span>
                  </button>
                  <button type="button" className="ms-gear-btn" onClick={openSettingsAndClose} title={t('gear')}>
                    <GearIcon />
                    <span>{t('gear')}</span>
                  </button>
                </div>
              </div>
            )}

            {lastAction.current === 'load' && failText !== null && (
              <p className="ms-warn">{failText}{' '}<button type="button" className="ms-btn" onClick={retry}>{t('retry')}</button></p>
            )}
            {(state.failures ?? []).map((failure) => (
              <p className="ms-warn" key={failure.id}>{failure.name}: {failure.message}</p>
            ))}

            {!pagePane ? (
              <>
                <CascadePanel
                  groups={groups}
                  current={current}
                  status={state.status}
                  locked={locked}
                  effort={effort}
                  t={t}
                  resolveText={resolveText}
                  slots={slots}
                  locale={locale}
                  sessionId={sessionId}
                  onChoose={chooseModel}
                  onEffort={chooseEffort}
                />

                {/* Session options below the list: the shipped build appends these
                    to its root menu, and this seat has no root menu to append to. */}
                <TeamRow
                  useProjection={useProjection}
                  useSession={useSession}
                  useSessions={useSessions}
                  sessionId={sessionId}
                  locked={locked}
                  setTeamMode={setTeamMode}
                  reportFailure={reportFailure}
                  t={t}
                />

                {/* Options other plugins added to the shipped menu, folded
                    behind one expandable "Other" row at the very bottom. */}
                <OtherOptions
                  t={t}
                  locked={locked || busy}
                  store={otherOptions}
                  renderSlot={renderSlot}
                  controls={controls}
                  expanded={otherOpen}
                  onToggle={() => {
                    if (otherOpen) closePane()
                    setOtherOpen((value) => !value)
                  }}
                />
              </>
            ) : (
              <div className="ms-root">
                <div className="ms-detail-head">
                  <span className="ms-detail-title">{detailPane.title ?? t('menuAria')}</span>
                </div>
                <div className="ms-detail-body">
                  {typeof renderSlot === 'function'
                    ? renderSlot(MIRROR_PANE, controls, { entryKey: detailPane.key })
                    : null}
                </div>
              </div>
            )}
          </MenuSurface>
        </Portal>
      )}

      {sidePane && (
        <Portal>
          <MenuSurface
            ref={paneRef}
            className="ms-pane-popup"
            style={{
              top: paneLayout.top,
              left: paneLayout.left,
              width: paneLayout.width,
              height: paneLayout.height,
              maxHeight: paneLayout.maxHeight,
            }}
            role="dialog"
            aria-label={detailPane.title ?? t('menuAria')}
          >
            <div className="ms-pane-head">
              <span className="ms-detail-title">{detailPane.title ?? t('menuAria')}</span>
            </div>
            <div className="ms-pane-body">
              {typeof renderSlot === 'function'
                ? renderSlot(MIRROR_PANE, controls, { entryKey: detailPane.key })
                : null}
            </div>
          </MenuSurface>
        </Portal>
      )}

      {toast !== null && (
        <Toast
          key={toast.seq}
          text={toast.text}
          icon={<IconWarningOutlineRegular />}
          anchor={rootRef.current?.closest('[data-composer-card]') ?? null}
          onDone={dismissToast}
        />
      )}
    </div>
  )
}
