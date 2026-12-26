/**
 * Expandable "Other" section for the cascade seat.
 *
 * Other plugins can contribute rows to the shipped model menu's
 * `conversation.input.model.options` slot. This seat shadows the shipped
 * menu, so those rows would otherwise vanish. The seat mirrors the entries
 * into its own child slot; this component renders them behind one "Other"
 * toggle. The list stays mounted while collapsed (hidden by CSS) so foreign
 * rows that load asynchronously still become detectable, and the toggle only
 * appears once at least one foreign row rendered something interactive.
 */

import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { IconChevronDownOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'

import { MIRROR_OPTIONS } from './other-options.js'

const INTERACTIVE = 'button, [role="switch"], a[href], input, select, textarea'

/**
 * @param props - seat wiring.
 * @param props.t - translator bound to this plugin's namespace.
 * @param props.locked - the composer refuses changes while true.
 * @param props.store - observable string key of mirrored foreign option ids.
 * @param props.renderSlot - our seat's bound slot renderer.
 * @param props.controls - ModelMenuOptions handed to foreign option rows.
 * @param props.expanded - whether the section is expanded (owned by the seat).
 * @param props.onToggle - flips the expanded state.
 */
export function OtherOptions({ t, locked, store, renderSlot, controls, expanded, onToggle }) {
  const [visible, setVisible] = useState(true)
  const listRef = useRef(null)
  const subscribe = useCallback((fn) => store.subscribe(fn), [store])
  const getSnapshot = useCallback(() => store.getSnapshot(), [store])
  const key = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const hasEntries = key !== ''

  // Foreign rows can render nothing at first and appear after their own
  // async load, so watch the list subtree instead of checking once.
  useLayoutEffect(() => {
    if (!hasEntries) return undefined
    const list = listRef.current
    if (list === null) return undefined
    const update = () => {
      const found = list.querySelector(INTERACTIVE) !== null
      setVisible((prev) => (prev === found ? prev : found))
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(list, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'hidden'],
    })
    return () => observer.disconnect()
  }, [hasEntries, key])

  if (!hasEntries) return null
  const render = typeof renderSlot === 'function' ? renderSlot : () => null
  return (
    <div className="ms-other" style={visible ? undefined : { display: 'none' }}>
      <button
        type="button"
        className="ms-other-toggle"
        aria-expanded={expanded}
        disabled={locked}
        onClick={onToggle}
      >
        <span className="ms-other-label">{t('otherOptions')}</span>
        <IconChevronDownOutlineRegular
          className={expanded ? 'ms-other-chevron ms-other-chevron-open' : 'ms-other-chevron'}
          size={12}
          aria-hidden="true"
        />
      </button>
      <div ref={listRef} className="ms-other-list" hidden={!expanded}>
        {render(MIRROR_OPTIONS, controls)}
      </div>
    </div>
  )
}
