/**
 * Gear row in the model menu's root list.
 *
 * `data-model-menu-pane` must equal the pane key so the seat can return focus to
 * this row when the pane closes with Escape or Shift+Tab.
 */

/**
 * @param props - root-menu controls plus the localized translator.
 * @param props.openPane - drills into `pane.key` in `conversation.input.model.pane`.
 * @param props.locked - the composer refuses changes while true.
 * @param props.t - translator bound to this plugin's namespace.
 */
export function GearOption({ openPane, locked, t }) {
  return (
    <button
      type="button"
      role="menuitem"
      data-model-menu-pane="cascade"
      disabled={locked}
      className="ms-gear"
      onClick={() => openPane({ key: 'cascade', title: t('title') })}
    >
      <GearIcon />
      <span>{t('gear')}</span>
    </button>
  )
}

export function GearIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
      <path d="M8 1.8l.6 1.7c.4.1.8.3 1.1.5l1.6-.8 1.4 1.4-.8 1.6c.2.3.4.7.5 1.1l1.7.6v2l-1.7.6c-.1.4-.3.8-.5 1.1l.8 1.6-1.4 1.4-1.6-.8c-.3.2-.7.4-1.1.5L8 16l-.6-1.7c-.4-.1-.8-.3-1.1-.5l-1.6.8-1.4-1.4.8-1.6c-.2-.3-.4-.7-.5-1.1L3 10v-2l1.7-.6c.1-.4.3-.8.5-1.1l-.8-1.6 1.4-1.4 1.6.8c.3-.2.7-.4 1.1-.5L8 1.8zm0 3a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z" />
    </svg>
  )
}
