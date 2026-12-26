/**
 * Cascading model selector — Client plugin entry.
 *
 * This plugin shadows the shipped composer model seat (`conversation.input.model`)
 * with our own two-pane seat. The shipped seat is a `single` slot, so a
 * registration at a lower priority wins the cell and replaces it entirely. The
 * replacement reproduces the seat's chrome — trigger chip, portaled menu,
 * outside-click and Escape handling — but swaps the hard-coded flat list for a
 * cascade with search and name/rate sorting.
 *
 * Two display modes are supported, and the user can move freely between them:
 *  - `cascade` (default): our seat owns the cell and renders the two-pane picker.
 *  - `native`: we dispose our registration so the shipped `ModelSelect` inherits
 *    the cell; a row we add to its `conversation.input.model.options` child slot
 *    carries the way back at the bottom of the native panel.
 *
 * The mode lives in a small uSES-safe store shared by the seat's switch button
 * and the native return row. Its `set` notifies on the next microtask: the click
 * that switches mode disposes the very slot entry that owns the button, so a
 * synchronous notify would mutate the slot registry inside React's own event
 * dispatch. The mode is persisted in localStorage, guarded against storage
 * being unavailable, with a corrupt/missing value falling back to `cascade`.
 *
 * All model data and selection state ride shipped services only: the shared
 * per-session `ModelDirectory` (`ctx.modelDirectories`) and its `directoryFor`
 * store, the same one the built-in seat and the /model popup use. So the
 * composer trigger, the session projection and this seat never disagree, and
 * selecting a model here updates every other entry.
 *
 * The gear button opens the Models settings section through the official
 * `openSettings(sectionId)` channel that the settings shell hands to its
 * `settings.notice` slot. A tiny sentinel component captures that callback;
 * no private command or guessed key binding is involved.
 *
 * This file is source: `npm run build` bundles it into `client.js`, the
 * `window.__ModuleLoader__` artifact DSH actually loads.
 */

import { useCallback, useEffect, useSyncExternalStore } from 'react'

import { CommandPopup } from './CommandPopup.jsx'
import { ModelSeat } from './ModelSeat.jsx'
import { NATIVE_ROW_CSS, SEAT_CSS } from './seat-css.js'
import { CSS } from './styles.js'
import { DICTIONARIES, NS } from './locale.js'
import {
  EXCLUDED_OPTION_IDS,
  EXCLUDED_PANE_KEYS,
  MIRROR_OPTIONS,
  MIRROR_PANE,
  otherOptionKey,
} from './other-options.js'

/** localStorage key for the persisted display mode. */
const MODE_KEY = 'model-selector:display-mode'
/** The mode used when nothing valid was stored. */
const MODE_DEFAULT = 'cascade'
const SOURCE_OPTIONS = 'conversation.input.model.options'
const SOURCE_PANE = 'conversation.input.model.pane'
const KEY_SEP = String.fromCharCode(0)

/** Read the persisted display mode, or the default if absent/corrupt. */
function readMode() {
  try {
    if (typeof localStorage === 'undefined') return MODE_DEFAULT
    const value = localStorage.getItem(MODE_KEY)
    return value === 'cascade' || value === 'native' ? value : MODE_DEFAULT
  } catch {
    return MODE_DEFAULT
  }
}

/** Persist one display mode; a storage failure keeps the in-memory choice. */
function writeMode(value) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(MODE_KEY, value)
  } catch {
    /* storage unavailable — keep the in-memory choice only */
  }
}

/** Run a callback outside the current event dispatch. */
const schedule = typeof queueMicrotask === 'function'
  ? queueMicrotask
  : (callback) => { Promise.resolve().then(callback) }

/**
 * The single display-mode store for this plugin generation: a uSES-safe
 * snapshot (stable identity until the value changes) shared by the seat's
 * switch button and the native return row.
 *
 * `set` notifies on the next microtask on purpose — see the file header.
 */
function createModeStore() {
  let value = readMode()
  const listeners = new Set()
  let scheduled = false
  const flush = () => {
    scheduled = false
    for (const listener of [...listeners]) {
      try {
        listener()
      } catch {
        /* one bad subscriber must not starve the others */
      }
    }
  }
  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      const normalized = next === 'native' ? 'native' : 'cascade'
      if (normalized === value) return
      value = normalized
      writeMode(value)
      if (scheduled) return
      scheduled = true
      schedule(flush)
    },
    dispose() {
      listeners.clear()
      scheduled = false
    },
  }
}

/**
 * Small uSES-safe store for the ids of foreign option entries mirrored into
 * our cascade seat, so the "Other" row appears only when there is something
 * to show. Notifications are deferred to a microtask like the mode store.
 */
function createOtherOptionsStore() {
  let value = ''
  const listeners = new Set()
  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      if (next === value) return
      value = next
      schedule(() => {
        for (const listener of [...listeners]) {
          try { listener() } catch { /* one bad subscriber must not starve the others */ }
        }
      })
    },
  }
}
/** The plugin's own icon artwork (icon.svg), theme-colored via currentColor. */
function PluginIcon() {
  return (
    <svg viewBox="0 0 36 36" width="16" height="16" fill="none" aria-hidden="true">
      <rect x="4" y="7" width="12" height="22" rx="2.5" stroke="currentColor" strokeWidth="2" />
      <rect x="20" y="7" width="12" height="22" rx="2.5" stroke="currentColor" strokeWidth="2" />
      <path d="M7 13h6M7 17h6M7 21h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
      <circle cx="26" cy="13" r="2.4" fill="currentColor" />
      <path d="M23 19h6M23 23h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
    </svg>
  )
}

/**
 * The row added to the shipped menu's `conversation.input.model.options` slot.
 * It is the way BACK from native mode and lives on the shipped entry, so it
 * survives our seat being disposed. It renders nothing while in cascade mode.
 * `dismiss` (the shipped menu's own close handler) comes from the slot owner.
 */
function NativeSwitchRow({ t, dismiss, mode, setDisplayMode }) {
  const translate = typeof t === 'function' ? t : (key) => key
  // Gate on the store: this row lives on the shipped entry's slot, so it can be
  // reconciled into existence while cascade mode still owns the cell. Rendering
  // nothing there keeps a stray "back" button from flashing in the wrong panel.
  const subscribeMode = useCallback(
    (listener) => mode?.subscribe(listener) ?? (() => {}),
    [mode],
  )
  const getMode = useCallback(() => mode?.getSnapshot() ?? 'cascade', [mode])
  const currentMode = useSyncExternalStore(subscribeMode, getMode, getMode)
  if (currentMode !== 'native') return null
  return (
    <div className="ms-native-action">
      <style>{NATIVE_ROW_CSS}</style>
      <style>{SEAT_CSS}</style>
      <style>{CSS}</style>
      <button
        type="button"
        className="ms-native-btn"
        title={translate('nativeBack')}
        onClick={() => {
          // Let the host close its own menu before switching: the switch
          // disposes our seat entry, so closing on the host's terms (its state,
          // its listener cleanup, its focus handoff) beats unmounting underneath
          // the click.
          if (typeof dismiss === 'function') dismiss()
          if (typeof setDisplayMode === 'function') setDisplayMode('cascade')
        }}
      >
        <span className="ms-native-glyph"><PluginIcon /></span>
        <span>{translate('nativeBack')}</span>
      </button>
    </div>
  )
}

/**
 * One-slot store for the Team write channel.
 *
 * The channel comes from `remote.agentTeams`, which only exists while the
 * agent-team host unit is mounted. That is a separate inject scope from the
 * model directory, so it is discovered in its own `ctx.inject` and published
 * here: the seat reads it through `useSyncExternalStore`, so the switch appears
 * when the unit mounts instead of depending on registration order.
 *
 * @type {{ current: ((sessionId: string, enabled: boolean) => Promise<string | null>) | undefined, listeners: Set<() => void> }}
 */
const teamChannel = { current: undefined, listeners: new Set() }

/** Publish the Team write channel and notify the seat. */
function publishTeamChannel(next) {
  if (teamChannel.current === next) return
  teamChannel.current = next
  for (const listener of teamChannel.listeners) listener()
}

/**
 * Read-only store view of the Team channel, handed to the seat through its
 * inject face so the component re-renders when the unit mounts or unmounts.
 */
const teamStore = {
  subscribe(listener) {
    teamChannel.listeners.add(listener)
    return () => teamChannel.listeners.delete(listener)
  },
  getSnapshot() {
    return teamChannel.current
  },
}

/**
 * Captured `openSettings(sectionId?: string)` from the settings shell.
 * Set by the sentinel while the settings root is mounted; cleared on unmount.
 * @type {((sectionId?: string) => void) | null}
 */
let openSettingsRef = null

/**
 * Sentinel mounted into the empty `settings.notice` slot purely to receive the
 * official openSettings callback that SettingsRoot passes to that slot's owner.
 * Renders nothing; it exists only for the capture side effect.
 *
 * @param props - owner props of `settings.notice`.
 * @param props.openSettings - opens the settings panel, optionally at a section.
 */
function SettingsNoticeSentinel({ openSettings }) {
  useEffect(() => {
    openSettingsRef = openSettings
    return () => {
      if (openSettingsRef === openSettings) openSettingsRef = null
    }
  }, [openSettings])
  return null
}

/**
 * Last-resort fallback when the settings sentinel is not mounted: dispatch the
 * default `settings.open` shortcut (Comma + primary). This only opens the
 * panel's default section; the sentinel path is the one that targets Models.
 */
function fallbackOpenSettings() {
  const isMac = typeof navigator !== 'undefined'
    && /Mac|iPhone|iPad|iPod/.test(navigator.platform)
  // Desktop binds Comma+primary; web binds Comma+primary+alt. The shortcut
  // registry matches modifiers exactly, so emit both — only the matching one
  // resolves, the other is ignored.
  for (const alt of [false, true]) {
    window.dispatchEvent(new KeyboardEvent('keydown', {
      key: ',',
      code: 'Comma',
      metaKey: isMac,
      ctrlKey: !isMac,
      altKey: alt,
      bubbles: true,
    }))
  }
}

/**
 * Open the Models settings section through the best available channel.
 */
function openModelSettings() {
  if (openSettingsRef !== null) openSettingsRef('models')
  else fallbackOpenSettings()
}

export default {
  // Only services that always exist belong here. `modelDirectories` is provided
  // by the shipped model-selection plugin through `ctx.plugin()`, so declaring it
  // as a top-level hard dependency would keep this plugin inactive whenever that
  // service is not yet mounted. It is requested lazily inside `apply` instead —
  // the same pattern the shipped model seat uses.
  inject: ['slots', 'locale', 'sessions'],

  /**
   * @param ctx - guarded plugin context; only the declared services resolve.
   */
  apply(ctx) {
    ctx.effect(
      () => ctx.locale.register(NS, DICTIONARIES),
      'model-selector: dictionaries',
    )

    // The display mode is shared by the composer seat and the /model popup:
    // in cascade mode both render the two-pane picker, in native mode both
    // leave the shipped selector in charge.
    const modeStore = createModeStore()
    ctx.effect(() => () => modeStore.dispose(), 'model-selector: display mode')
    const otherOptionsStore = createOtherOptionsStore()

    // Capture the settings shell's official openSettings channel. The slot
    // is also occupied by the host's AccountNotices entry, so registering
    // with the same priority would throw on newer DSH builds. A lower
    // priority shadows it while keeping its component mounted underneath.
    ctx.slots.inject('settings.notice', () =>
      ctx.slots.register(
        { name: 'settings.notice', locale: NS, priority: -1 },
        SettingsNoticeSentinel,
      ),
    )

    // Own the shared per-session directories and session addressing. These are
    // the same objects the shipped seat uses, so nothing forks.
    ctx.inject(['modelDirectories', 'sessions'], (scope) => {
      const models = scope.modelDirectories
      const sessions = scope.sessions

      // Idempotent seat mount/unmount. Native mode DISPOSES our entry so the
      // shipped picker inherits the cell; cascade mode keeps ours registered.
      // Both halves are guarded because our own slot mutations notify sync and
      // re-enter `syncMode` through the `slots.inject` reconciliation below.
      let seatDispose
      let disposeMirrors
      let syncing = false

      const registerSeat = () => scope.slots.register({
        name: 'conversation.input.model',
        locale: NS,
        // Lower than the shipped seat's default 0, so this cell wins. The
        // shipped registration declares the options/pane/label slots; we
        // declare our own child slots for mirrored foreign entries.
        priority: -1,
        children: {
          [MIRROR_OPTIONS]: { kind: 'list', scope: 'session' },
          [MIRROR_PANE]: { kind: 'keyed', scope: 'session' },
        },
        inject: (sessionId) => {
          const directory = models.directoryFor(sessionId)
          const address = sessions.subagentAddress(sessionId)
          const available = address === undefined || address.mode === 'continuable'
          return {
            available,
            directory: directory.store,
            load: () => {
              if (available) directory.load().catch(() => { /* surfaced on the store */ })
            },
            resolveText: (text) => ctx.locale.resolveText(text),
            select: (selection) => available
              ? directory.select(selection)
              : Promise.resolve(undefined),
            openSettings: openModelSettings,
            slots: ctx.slots,
            locale: ctx.locale,
            team: teamStore,
            mode: modeStore,
            otherOptions: otherOptionsStore,
            setMode: (value) => modeStore.set(value),
          }
        },
      }, ModelSeat)

      // Mirror foreign option rows and their detail panes into our own child
      // slots. Entries stay live in the shipped registry; copying component
      // and inject lets the renderer supply the same session props.
      const startMirrors = () => {
        const mirrors = new Map()
        const syncSource = (sourceKey, targetKey, isKeyed, excluded) => {
          const live = new Set()
          for (const entry of ctx.slots.entriesOfSlot(sourceKey)) {
            const id = isKeyed ? entry.options.key : entry.options.id
            if (typeof id !== 'string' || id === '' || excluded.has(id)) continue
            live.add(id)
            const mapKey = targetKey + KEY_SEP + id
            if (mirrors.has(mapKey)) continue
            mirrors.set(mapKey, ctx.slots.register({
              name: targetKey,
              ...(isKeyed ? { key: id } : { id }),
              order: entry.options.order,
              label: entry.options.label,
              locale: entry.locale,
              inject: entry.inject,
              store: entry.store,
            }, entry.component))
          }
          for (const [mapKey, dispose] of [...mirrors]) {
            if (!mapKey.startsWith(targetKey + KEY_SEP)) continue
            if (live.has(mapKey.slice(targetKey.length + 1))) continue
            mirrors.delete(mapKey)
            dispose()
          }
        }
        const sync = () => {
          if (ctx.slots.spec(MIRROR_OPTIONS) === undefined) return
          syncSource(SOURCE_OPTIONS, MIRROR_OPTIONS, false, new Set(EXCLUDED_OPTION_IDS))
          syncSource(SOURCE_PANE, MIRROR_PANE, true, new Set(EXCLUDED_PANE_KEYS))
          otherOptionsStore.set(otherOptionKey(ctx.slots.entriesOfSlot(SOURCE_OPTIONS)))
        }
        const offOptions = ctx.slots.subscribe(SOURCE_OPTIONS, sync)
        const offPanes = ctx.slots.subscribe(SOURCE_PANE, sync)
        sync()
        return () => {
          offOptions()
          offPanes()
          for (const dispose of mirrors.values()) dispose()
          mirrors.clear()
          otherOptionsStore.set('')
        }
      }

      const mountSeat = () => {
        if (seatDispose === undefined) {
          seatDispose = registerSeat()
          disposeMirrors = startMirrors()
        }
      }
      const unmountSeat = () => {
        const stopMirrors = disposeMirrors
        disposeMirrors = undefined
        if (stopMirrors !== undefined) stopMirrors()
        const dispose = seatDispose
        if (dispose === undefined) return
        seatDispose = undefined
        try {
          dispose()
        } catch (error) {
          console.error('model-selector: the model seat did not dispose cleanly', error)
        }
      }
      const syncMode = () => {
        if (syncing) return
        syncing = true
        try {
          if (modeStore.getSnapshot() === 'native') unmountSeat()
          else mountSeat()
        } finally {
          syncing = false
        }
      }

      scope.slots.inject('conversation.input.model', () => {
        syncMode()
        const offMode = modeStore.subscribe(syncMode)
        return () => {
          offMode()
          unmountSeat()
        }
      })

      // The way back from native mode. This row rides the shipped entry's
      // `options` child slot, so it exists in the native panel and disappears
      // when our seat takes over. It renders nothing while mode is `cascade`
      // (handled by the seat itself through the store passed below).
      scope.slots.inject('conversation.input.model.options', () =>
        scope.slots.register({
          name: 'conversation.input.model.options',
          id: 'dsh-model-selector.native',
          order: 50,
          locale: NS,
          inject: () => ({
            mode: modeStore,
            setDisplayMode: (value) => modeStore.set(value),
          }),
        }, NativeSwitchRow))
    })

    // Shadow the shipped popupSelect shell so the /model command opens the
    // same two-pane picker as the composer seat. The overlay is a list slot
    // with one cell per id: registering the built-in `command-popup` id at a
    // lower priority takes the cell over, while every other popupSelect
    // command still renders through the shipped flat-list shell ported in
    // CommandPopup.jsx. Wrapped in an inject on `commandUi` because the
    // popup controller lives there and the commands UI is optional.
    ctx.inject(['commandUi', 'modelDirectories', 'sessions'], (scope) => {
      const models = scope.modelDirectories
      const sessions = scope.sessions
      const commandUi = scope.commandUi
      scope.slots.inject('conversation.input.overlay', () =>
        scope.slots.register({
          name: 'conversation.input.overlay',
          id: 'command-popup',
          order: 1,
          priority: -1,
          locale: NS,
          inject: (sessionId) => {
            const actx = sessions.scope(sessionId)
            const popup = actx === undefined ? null : commandUi.popupFor(actx)
            const directory = models.directoryFor(sessionId)
            const address = sessions.subagentAddress(sessionId)
            const available = address === undefined || address.mode === 'continuable'
            return {
              popup,
              available,
              directory: directory.store,
              load: () => {
                if (available) directory.load().catch(() => { /* surfaced on the store */ })
              },
              select: (selection) => available
                ? directory.select(selection)
                : Promise.resolve(undefined),
              resolveText: (text) => ctx.locale.resolveText(text),
              slots: ctx.slots,
              locale: ctx.locale,
              mode: modeStore,
              sessionId,
            }
          },
        }, CommandPopup))
    })

    // Discover the Team write channel separately: it belongs to the agent-team
    // host unit, which a profile may not have mounted at all. Publishing it
    // through a store keeps this optional — the seat's switch appears and
    // disappears with the unit instead of pinning the whole plugin on it.
    ctx.inject(['remote', 'remote.agentTeams'], (scope) => {
      scope.effect(() => {
        publishTeamChannel(async (sessionId, enabled) => {
          const response = await scope.remote.agentTeams.setEnabled(sessionId, enabled)
          return response.ok ? null : response.error.message
        })
        return () => publishTeamChannel(undefined)
      }, 'model-selector: team channel')
    })
  },
}
