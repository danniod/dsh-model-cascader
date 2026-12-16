/**
 * Renders the winning `conversation.input.model.label` occupant for one model.
 *
 * The shipped ModelSelect declares that single slot and provider plugins
 * (WorkBuddy, Doubao, ...) register into it to draw rate markers and load
 * icons beside the model name. Our seat shadows ModelSelect, so the outlet
 * never runs; the declaration survives, and the winning entry's component can
 * still be rendered directly with the same owner props the native picker
 * passes. Falls back to the catalog name and badge when no occupant exists.
 */

import { Component, useCallback, useMemo, useSyncExternalStore } from 'react'
import { Tag } from '@deepseek-ai/dsh-client-ui-primitives/client'

const LABEL_SLOT = 'conversation.input.model.label'

const NOOP_SUBSCRIBE = () => () => {}
const ZERO = () => 0

/** Keep a crashing third-party label from taking down the row. */
class LabelBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/**
 * @param props.slots - the host `slots` service.
 * @param props.locale - the host `locale` service.
 * @param props.sessionId - the session the label is rendered for.
 * @param props.provider - `{ id, name }` of the model's provider.
 * @param props.model - catalog model.
 * @param props.placement - `'trigger' | 'menu' | 'option'`.
 * @param props.selected - whether this model is the current selection.
 * @param props.resolveText - resolves a catalog badge caption.
 */
export function ModelLabel({
  slots,
  locale,
  sessionId,
  provider,
  model,
  placement,
  selected,
  resolveText,
}) {
  const subscribe = useCallback(
    (listener) => (typeof slots?.subscribe === 'function'
      ? slots.subscribe(LABEL_SLOT, listener)
      : NOOP_SUBSCRIBE()),
    [slots],
  )
  const getSnapshot = useCallback(
    () => (typeof slots?.getVersion === 'function' ? slots.getVersion(LABEL_SLOT) : 0),
    [slots],
  )
  const version = useSyncExternalStore(subscribe, getSnapshot, ZERO)

  const entry = useMemo(() => {
    if (typeof slots?.entriesOfSlot !== 'function') return undefined
    try {
      const winner = slots.entriesOfSlot(LABEL_SLOT)[0]
      return winner !== undefined && typeof winner.component === 'function' ? winner : undefined
    } catch {
      return undefined
    }
  }, [slots, version])

  const face = useMemo(() => {
    if (entry === undefined || typeof entry.inject !== 'function') return {}
    try {
      const injected = entry.inject(sessionId)
      return injected !== null && typeof injected === 'object' ? injected : {}
    } catch {
      return {}
    }
  }, [entry, sessionId])

  const translate = useMemo(() => {
    if (entry?.locale === undefined || typeof locale?.bind !== 'function') return undefined
    try {
      return locale.bind(entry.locale)
    } catch {
      return undefined
    }
  }, [entry, locale])

  const fallback = placement === 'trigger'
    ? model.name
    : (
      <>
        <span className="ms-name">{model.name}</span>
        {model.badge !== undefined && (
          <Tag className="ms-badge" tone={model.badge.tone}>
            {resolveText(model.badge.text)}
          </Tag>
        )}
      </>
    )

  if (entry === undefined) return fallback
  const Occupant = entry.component
  const props = {
    ...face,
    ...(translate === undefined ? {} : { t: translate }),
    provider,
    model,
    placement,
    selected,
  }
  return (
    <LabelBoundary key={`${entry.options?.id ?? entry.registrant ?? 'entry'}:${provider.id}/${model.id}`} fallback={fallback}>
      <Occupant {...props} />
    </LabelBoundary>
  )
}