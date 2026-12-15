/**
 * A circled "i" that reveals its explanation only when asked.
 *
 * The panel used to spend a paragraph on every explanation (the teamwork row
 * carried two lines of prose under its switch), which pushed the controls apart
 * and made the card's typography read as two different sizes. The explanation is
 * still one click away, but it no longer occupies layout space.
 *
 * The tip is rendered above its button because these hints sit at the bottom of
 * the card, whose `overflow: hidden` would clip anything hanging below. Closing
 * follows the two gestures a reader expects: Escape, and a press anywhere else.
 */

import { useCallback, useEffect, useId, useRef, useState } from 'react'

/**
 * @param props - hint props.
 * @param props.text - the explanation shown when open.
 * @param props.label - accessible name for the button.
 * @param props.t - translator bound to this plugin's namespace.
 */
export function InfoTip({ text, label, t }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const tipId = useId()

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event) => {
      if (wrapRef.current !== null && !wrapRef.current.contains(event.target)) close()
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        close()
      }
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open, close])

  return (
    <span className="ms-info-wrap" ref={wrapRef}>
      <button
        type="button"
        className="ms-info"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? tipId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
          <circle cx="8" cy="8" r="6.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="8" cy="4.9" r="0.85" fill="currentColor" />
          <path
            d="M8 7.1v4.2"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </button>
      {open && (
        <span className="ms-tip" id={tipId} role="tooltip">
          {text}
          <button type="button" className="ms-tip-close" onClick={close} aria-label={t('tipClose')}>
            ×
          </button>
        </span>
      )}
    </span>
  )
}
