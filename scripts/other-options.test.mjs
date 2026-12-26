/**
 * Tests for the pure option-mirroring helpers. No DOM or React.
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  EXCLUDED_OPTION_IDS,
  PANE_GAP,
  PANE_MARGIN,
  otherOptionEntries,
  otherOptionKey,
  sidePaneLayout,
} from '../src/other-options.js'

const NUL = String.fromCharCode(0)

test('otherOptionEntries keeps foreign options in slot order', () => {
  const entries = [
    { options: { id: 'agent-team' } },
    { options: { id: 'agents-model-menu', order: 20 } },
    { options: { id: 'dsh-model-selector.native' } },
  ]
  assert.deepEqual(otherOptionEntries(entries), [entries[1]])
  assert.equal(otherOptionKey(entries), 'agents-model-menu')
})

test('otherOptionKey is empty for only excluded or malformed entries', () => {
  assert.equal(otherOptionKey([]), '')
  assert.equal(otherOptionKey(undefined), '')
  assert.equal(otherOptionKey(EXCLUDED_OPTION_IDS.map((id) => ({ options: { id } }))), '')
  assert.equal(otherOptionKey([{}, { options: {} }]), '')
})

test('otherOptionEntries preserves multiple foreign ids in order', () => {
  const entries = [
    { options: { id: 'plugin-b', order: 30 } },
    { options: { id: 'plugin-a', order: 10 } },
  ]
  assert.equal(otherOptionKey(entries), ['plugin-b', 'plugin-a'].join(NUL))
})

test('sidePaneLayout prefers the right side when it fits', () => {
  const rect = { left: 100, right: 400, top: 200, height: 400 }
  const layout = sidePaneLayout(rect, 1200, 900)
  assert.equal(layout.side, true)
  assert.equal(layout.left, 400 + PANE_GAP)
  assert.equal(layout.top, 200)
  assert.equal(layout.width, 420)
  assert.equal(layout.height, 400)
  assert.equal(layout.maxHeight, 400)
})

test('sidePaneLayout flips to the left when the right side has no room', () => {
  const rect = { left: 700, right: 1000, top: 200, height: 400 }
  const layout = sidePaneLayout(rect, 1200, 900)
  assert.equal(layout.side, true)
  assert.equal(layout.left, 700 - PANE_GAP - 420)
})

test('sidePaneLayout reports no side when neither side fits', () => {
  const rect = { left: 100, right: 500, top: 200, height: 400 }
  assert.deepEqual(sidePaneLayout(rect, 620, 900), { side: false })
  assert.deepEqual(sidePaneLayout(undefined, 1200, 900), { side: false })
})

test('sidePaneLayout clamps the width to the viewport', () => {
  const rect = { left: 100, right: 400, top: 700, height: 600 }
  const layout = sidePaneLayout(rect, 1200, 900)
  assert.equal(layout.side, true)
  assert.equal(layout.height, 600)
  assert.equal(layout.top, 900 - PANE_MARGIN - 600)
  assert.equal(layout.maxHeight, 600)
})

test('sidePaneLayout matches the menu height when the viewport allows', () => {
  const rect = { left: 100, right: 400, top: 100, height: 300 }
  const layout = sidePaneLayout(rect, 1200, 900)
  assert.equal(layout.side, true)
  assert.equal(layout.height, 300)
  assert.equal(layout.top, 100)
})

test('sidePaneLayout shrinks to the viewport when the menu is taller', () => {
  const rect = { left: 100, right: 400, top: 100, height: 800 }
  const layout = sidePaneLayout(rect, 1200, 700)
  assert.equal(layout.side, true)
  assert.equal(layout.height, 700 - PANE_MARGIN * 2)
  assert.equal(layout.top, PANE_MARGIN)
})
