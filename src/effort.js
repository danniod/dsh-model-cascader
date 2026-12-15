/**
 * Reasoning-effort presentation, derived from the shipped catalog entry of the
 * model in use.
 *
 * The composer seat used to render "推理等级" as a root-menu row backed by the
 * model package's private reasoning vocabulary. Because this plugin replaces the
 * whole seat, the same facts are recomputed here from `model.reasoning`, which
 * the catalog publishes: its `defaultEffort`, the provider's ordered `efforts`,
 * and the session's saved effort on the current selection.
 */

/**
 * Providers whose "off" level the shipped seat hides.
 *
 * DeepSeek's own routes accept `off`, but conversations with thinking disabled
 * give poor results, so the shipped seat offers it only as the model's default.
 */
const OFF_HIDDEN_PROVIDERS = new Set(['deepseek-account', 'deepseek-official'])

/**
 * Locate the catalog entry behind the session's current selection.
 *
 * @param groups - provider groups from the shared directory.
 * @param current - the session's saved selection, if any.
 * @returns the group and model when both are still in the catalog.
 */
export function currentEntry(groups, current) {
  if (current === null || current === undefined) return null
  const group = groups.find((entry) => entry.id === current.provider)
  const model = group?.models.find((entry) => entry.id === current.model)
  return group === undefined || model === undefined ? null : { group, model }
}

/**
 * Describe the effort levels the current model offers.
 *
 * Mirrors the shipped seat: the provider default appears first only when the
 * model exposes no default of its own, and `off` is withdrawn for DeepSeek's own
 * providers unless it is that default.
 *
 * @param entry - the group/model pair from {@link currentEntry}.
 * @param current - the session's saved selection, for its pinned effort.
 * @param retainedEffort - caption saved with a selection whose model left the catalog.
 * @param t - translator for the "provider default" caption.
 * @returns the caption to show beside the trigger, the pinned effort, and the choices.
 */
export function effortState(entry, current, retainedEffort, t) {
  const reasoning = entry?.model.reasoning
  if (reasoning === undefined) {
    return {
      label: retainedEffort ?? undefined,
      effective: undefined,
      choices: [],
    }
  }
  const effective = current?.reasoningEffort ?? reasoning.defaultEffort
  const defaultLabel = t('effortDefault')
  const label = effective === undefined
    ? defaultLabel
    : reasoning.efforts.find((level) => level.id === effective)?.name ?? effective
  const hidesOff = OFF_HIDDEN_PROVIDERS.has(entry.group.id)
  const offered = hidesOff
    ? reasoning.efforts.filter((level) => level.id !== 'off' || level.id === reasoning.defaultEffort)
    : reasoning.efforts
  const choices = [
    ...(reasoning.defaultEffort === undefined
      ? [{ key: 'provider-default', effort: undefined, label: defaultLabel }]
      : []),
    ...offered.map((level) => ({ key: `effort:${level.id}`, effort: level.id, label: level.name })),
  ]
  return { label, effective, choices }
}