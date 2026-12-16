/**
 * Relative cost multipliers for the "sort by rate" control.
 *
 * DSH's model catalog carries no price or rate data (`remote.models.catalog`
 * returns only provider, model id, name, description and reasoning levels), so
 * the selector has to supply its own numbers. Two sources, in order:
 *
 *   1. `RATES` below — edit this table for the routes you actually use.
 *   2. A `2x` / `2×` or `x0.3` / `×0.3` hint written into the model name or
 *      id by the provider.
 *   3. The same hint inside the row's badge ("2×"), used when the name and id
 *      carry none — some providers price only through that tag.
 *
 * Anything unmatched counts as 1x. The values are *relative*: they only have to
 * be ordered correctly for sorting to be useful.
 */

/** Relative multiplier per model id. Values are indicative, not billing facts. */
export const RATES = {
  'deepseek-chat': 1,
  'deepseek-reasoner': 4,
  'deepseek-coder': 1,
  'gpt-4o': 2.5,
  'gpt-4o-mini': 0.2,
  'gpt-4.1': 2,
  'gpt-4.1-mini': 0.4,
  'gpt-4.1-nano': 0.1,
  o3: 10,
  'o3-mini': 1.1,
  'o4-mini': 1.1,
  'claude-sonnet-4': 3,
  'claude-opus-4': 15,
  'claude-3-5-sonnet': 3,
  'claude-3-5-haiku': 0.8,
  'gemini-2.5-pro': 1.25,
  'gemini-2.5-flash': 0.3,
  'qwen-max': 2,
  'qwen-plus': 0.8,
  'qwen-turbo': 0.3,
  'glm-4': 0.5,
  'glm-4-plus': 0.5,
  kimi: 0.6,
  moonshot: 0.6,
}

const HINT = /(?:(\d+(?:\.\d+)?)\s*[x×])|(?:[x×]\s*(\d+(?:\.\d+)?))/i

/** Badge captions are localized; the digits are the same in every locale. */
function badgeText(text) {
  if (typeof text === 'string') return text
  return Object.values(text ?? {}).join(' ')
}

/** @returns the hinted multiplier in `text`, or null when it carries none. */
function hinted(text) {
  const match = HINT.exec(text)
  if (match === null) return null
  return Number.parseFloat(match[1] !== undefined ? match[1] : match[2])
}

/**
 * Relative multiplier of one catalog model.
 * @param model - catalog model with `id`, `name` and an optional `badge`.
 * @returns the multiplier used for display and sorting.
 */
export function multiplierOf(model) {
  const known = RATES[model.id]
  if (known !== undefined) return known
  const named = hinted(`${model.name} ${model.id}`)
  if (named !== null) return named
  const badged = hinted(badgeText(model.badge?.text))
  return badged ?? 1
}

/**
 * Sort key for one provider group: its most expensive model, so "rate" order
 * groups providers by what they can cost rather than by their cheapest route.
 * @param group - catalog group with `models`.
 * @returns the highest multiplier in the group.
 */
export function rateScore(group) {
  let max = 0
  for (const model of group.models) max = Math.max(max, multiplierOf(model))
  return max
}
