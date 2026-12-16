/**
 * Tests for persisted sort preferences. A minimal localStorage stub keeps
 * these pure and runnable under plain `node --test`.
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  SORT_DEFAULT,
  SORT_NAME_ASC,
  SORT_NAME_DESC,
  SORT_PROVIDER_DESC,
} from '../src/catalog.js'
import { readSortState, writeSortState, DEFAULT_SORT_STATE } from '../src/sort-state.js'

function installStorage(initial) {
  const store = new Map(initial ? Object.entries(initial) : [])
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  }
  return store
}

test('readSortState returns defaults when nothing is stored', () => {
  installStorage({})
  assert.deepEqual(readSortState(), DEFAULT_SORT_STATE)
})

test('writeSortState then readSortState round-trips both keys', () => {
  installStorage({})
  const state = { models: SORT_NAME_DESC, providers: SORT_PROVIDER_DESC }
  writeSortState(state)
  assert.deepEqual(readSortState(), state)
})

test('readSortState falls back field-by-field on invalid values', () => {
  installStorage({ 'model-selector:sort': JSON.stringify({ models: 'bogus', providers: SORT_PROVIDER_DESC }) })
  assert.deepEqual(readSortState(), { models: SORT_DEFAULT, providers: SORT_PROVIDER_DESC })
})

test('readSortState tolerates corrupt JSON', () => {
  installStorage({ 'model-selector:sort': '{not json' })
  assert.deepEqual(readSortState(), DEFAULT_SORT_STATE)
})

test('writeSortState normalizes invalid fields to defaults', () => {
  const store = installStorage({})
  writeSortState({ models: 'bad', providers: SORT_NAME_ASC })
  assert.deepEqual(JSON.parse(store.get('model-selector:sort')), {
    models: SORT_DEFAULT,
    providers: SORT_DEFAULT,
  })
})

test('readSortState works when localStorage is absent', () => {
  delete globalThis.localStorage
  assert.deepEqual(readSortState(), DEFAULT_SORT_STATE)
})