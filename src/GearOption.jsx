import { IconSettingsOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'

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
  return <IconSettingsOutlineRegular size={14} aria-hidden="true" />
}
