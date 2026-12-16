/**
 * Tests for the pure catalog shaping used by the picker. No DOM and no React,
 * so they run under plain `node --test`.
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  SORT_DEFAULT,
  SORT_NAME,
  SORT_NAME_ASC,
  SORT_NAME_DESC,
  SORT_RATE,
  SORT_RATE_ASC,
  SORT_RATE_DESC,
  SORT_PROVIDER_ASC,
  SORT_PROVIDER_DESC,
  filterGroups,
  nextSortState,
  resolveProvider,
  sortGroups,
} from '../src/catalog.js'
import { multiplierOf, rateScore } from '../src/rates.js'

/** Two providers with deliberately unsorted models. */
const GROUPS = [
  {
    id: 'openai',
    name: 'OpenAI',
    models: [
      { id: 'gpt-4o-mini', name: 'GPT-4o mini' },
      { id: 'gpt-4o', name: 'GPT-4o' },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    models: [
      { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner' },
      { id: 'deepseek-chat', name: 'DeepSeek Chat' },
    ],
  },
]

test('multiplierOf prefers the rate table', () => {
  assert.equal(multiplierOf({ id: 'deepseek-chat', name: 'anything' }), 1)
  assert.equal(multiplierOf({ id: 'claude-opus-4', name: 'Claude Opus 4' }), 15)
})

test('multiplierOf reads a name hint and defaults to 1', () => {
  assert.equal(multiplierOf({ id: 'custom-a', name: 'Custom A 3x' }), 3)
  assert.equal(multiplierOf({ id: 'custom-b', name: 'Custom B 2.5×' }), 2.5)
  assert.equal(multiplierOf({ id: 'custom-d', name: 'Custom D x0.3' }), 0.3)
  assert.equal(multiplierOf({ id: 'custom-e', name: 'Custom E ×1.5' }), 1.5)
  assert.equal(multiplierOf({ id: 'x0.8', name: 'Custom F' }), 0.8)
  assert.equal(multiplierOf({ id: 'custom-c', name: 'Custom C' }), 1)
})

test('multiplierOf falls back to a badge hint when the name has none', () => {
  assert.equal(multiplierOf({ id: 'custom-g', name: 'Custom G', badge: { text: '2×', tone: 'info' } }), 2)
  assert.equal(multiplierOf({ id: 'custom-h', name: 'Custom H', badge: { text: { en: 'x0.5', zh: 'x0.5' }, tone: 'info' } }), 0.5)
  assert.equal(multiplierOf({ id: 'custom-i', name: 'Custom I 3x', badge: { text: '9×', tone: 'info' } }), 3)
  assert.equal(multiplierOf({ id: 'custom-j', name: 'Custom J', badge: { text: 'New', tone: 'neutral' } }), 1)
})

test('rateScore uses the most expensive model in the group', () => {
  assert.equal(rateScore(GROUPS[0]), 2.5)
  assert.equal(rateScore(GROUPS[1]), 4)
})

test('filterGroups keeps everything for a blank query', () => {
  assert.equal(filterGroups(GROUPS, '   ').length, 2)
})

test('filterGroups matches model names case-insensitively', () => {
  const result = filterGroups(GROUPS, 'REASONER')
  assert.equal(result.length, 1)
  assert.equal(result[0].id, 'deepseek')
  assert.deepEqual(
    result[0].models.map((model) => model.id),
    ['deepseek-reasoner'],
  )
})

test('filterGroups keeps every model when the provider matches', () => {
  const result = filterGroups(GROUPS, 'openai')
  assert.equal(result.length, 1)
  assert.equal(result[0].models.length, 2)
})

test('filterGroups drops groups with no match', () => {
  assert.deepEqual(filterGroups(GROUPS, 'nothing-here'), [])
})

test('sortGroups orders models by name without mutating the input', () => {
  const sorted = sortGroups(GROUPS, SORT_NAME)
  // Providers stay in catalog order (OpenAI, DeepSeek); only models re-sort.
  assert.deepEqual(
    sorted.map((group) => group.id),
    ['openai', 'deepseek'],
  )
  assert.deepEqual(
    sorted[0].models.map((model) => model.id),
    ['gpt-4o', 'gpt-4o-mini'],
  )
  assert.equal(GROUPS[0].models[0].id, 'gpt-4o-mini', 'input stays untouched')
})

test('sortGroups orders only models by rate descending, providers unchanged', () => {
  const sorted = sortGroups(GROUPS, SORT_RATE)
  assert.deepEqual(
    sorted.map((group) => group.id),
    ['openai', 'deepseek'],
  )
  assert.deepEqual(
    sorted[1].models.map((model) => model.id),
    ['deepseek-reasoner', 'deepseek-chat'],
  )
})

test('sortGroups name ascending and descending are inverses', () => {
  assert.deepEqual(
    sortGroups(GROUPS, SORT_NAME_ASC)[0].models.map((m) => m.id),
    ['gpt-4o', 'gpt-4o-mini'],
  )
  assert.deepEqual(
    sortGroups(GROUPS, SORT_NAME_DESC)[0].models.map((m) => m.id),
    ['gpt-4o-mini', 'gpt-4o'],
  )
})

test('sortGroups rate ascending orders cheapest first', () => {
  assert.deepEqual(
    sortGroups(GROUPS, SORT_RATE_ASC)[1].models.map((m) => m.id),
    ['deepseek-chat', 'deepseek-reasoner'],
  )
})

test('sortGroups provider ascending reorders groups by name', () => {
  const sorted = sortGroups(GROUPS, SORT_DEFAULT, SORT_PROVIDER_ASC)
  assert.deepEqual(
    sorted.map((group) => group.id),
    ['deepseek', 'openai'],
  )
})

test('sortGroups provider descending reverses group order', () => {
  const sorted = sortGroups(GROUPS, SORT_DEFAULT, SORT_PROVIDER_DESC)
  assert.deepEqual(
    sorted.map((group) => group.id),
    ['openai', 'deepseek'],
  )
  assert.equal(GROUPS[0].id, 'openai', 'input stays untouched')
})

test('sortGroups provider and model sorts compose independently', () => {
  const sorted = sortGroups(GROUPS, SORT_NAME_ASC, SORT_PROVIDER_ASC)
  assert.deepEqual(
    sorted.map((group) => group.id),
    ['deepseek', 'openai'],
    'provider order reSorted',
  )
  assert.deepEqual(
    sorted[1].models.map((model) => model.id),
    ['gpt-4o', 'gpt-4o-mini'],
    'model sort still applies within each reordered group',
  )
})

test('nextSortState cycles provider ascending → descending → default', () => {
  assert.equal(nextSortState('provider-hint-default'), SORT_PROVIDER_ASC)
  assert.equal(nextSortState(SORT_PROVIDER_ASC), SORT_PROVIDER_DESC)
  assert.equal(nextSortState(SORT_PROVIDER_DESC), SORT_DEFAULT)
})

test('sortGroups SORT_DEFAULT keeps the original catalog order', () => {
  const sorted = sortGroups(GROUPS, SORT_DEFAULT)
  assert.equal(sorted, GROUPS, 'returns the input array unchanged')
  assert.deepEqual(
    sorted[0].models.map((m) => m.id),
    ['gpt-4o-mini', 'gpt-4o'],
  )
})

test('nextSortState cycles ascending → descending → default for each key', () => {
  assert.equal(nextSortState(SORT_DEFAULT), SORT_NAME_ASC, 'default + no hint picks name')
  assert.equal(nextSortState(SORT_NAME_ASC), SORT_NAME_DESC)
  assert.equal(nextSortState(SORT_NAME_DESC), SORT_DEFAULT)
  assert.equal(nextSortState(SORT_RATE_ASC), SORT_RATE_DESC)
  assert.equal(nextSortState(SORT_RATE_DESC), SORT_DEFAULT)
  assert.equal(nextSortState('rate-hint-default'), SORT_RATE_ASC)
})

test('resolveProvider prefers the clicked provider', () => {
  assert.equal(resolveProvider(GROUPS, 'openai', { provider: 'deepseek' }), 'openai')
})

test('resolveProvider falls back to the current selection', () => {
  assert.equal(resolveProvider(GROUPS, null, { provider: 'openai' }), 'openai')
})

test('resolveProvider ignores a stale click and unknown selection', () => {
  assert.equal(resolveProvider(GROUPS, 'gone', { provider: 'also-gone' }), 'openai')
  assert.equal(resolveProvider([], 'openai', null), undefined)
})
