import test from 'node:test'
import assert from 'node:assert/strict'
import { observeElementSizes } from '../src/utils/observeElementSizes.js'
import { surfaceTint } from '../src/utils/surfaceTint.js'
import { applyInertFallback } from '../src/utils/inertFallback.js'

test('size observation uses the native observer when available and disconnects', () => {
  const observed = []
  let callback, disconnected = false
  const host = { ResizeObserver: class {
    constructor(update) { callback = update }
    observe(element) { observed.push(element) }
    disconnect() { disconnected = true }
  } }
  let updates = 0
  const element = {}
  const stop = observeElementSizes([element], () => updates++, host)
  assert.deepEqual(observed, [element])
  callback()
  assert.equal(updates, 1)
  stop()
  assert.equal(disconnected, true)
})

test('fallback detects a panel resize without a window event, avoids repeated relayout and cleans up', () => {
  const events = new Map()
  const viewportEvents = new Map()
  let poll, cleared
  const host = {
    addEventListener: (name, fn) => events.set(name, fn),
    removeEventListener: (name) => events.delete(name),
    visualViewport: {
      addEventListener: (name, fn) => viewportEvents.set(name, fn),
      removeEventListener: (name) => viewportEvents.delete(name),
    },
    setInterval: (fn) => { poll = fn; return 42 },
    clearInterval: (timer) => { cleared = timer },
  }
  const element = { clientWidth: 360, clientHeight: 500, offsetHeight: 500 }
  let updates = 0
  const stop = observeElementSizes([element], () => updates++, host)
  poll()
  assert.equal(updates, 0)
  element.clientHeight = 300
  poll()
  poll()
  assert.equal(updates, 1)
  element.offsetHeight = 80
  viewportEvents.get('resize')()
  assert.equal(updates, 2)
  stop()
  assert.equal(cleared, 42)
  assert.equal(events.size, 0)
  assert.equal(viewportEvents.size, 0)
})

test('surface tint has usable fallbacks without CSS.supports and keeps modern colors', () => {
  const previous = globalThis.CSS
  try {
    delete globalThis.CSS
    assert.equal(surfaceTint('var(--category-unknown)', 14), 'var(--surface-container)')
    globalThis.CSS = { supports: () => false }
    assert.equal(surfaceTint('#28674f', 80, '#28674f'), '#28674f')
    globalThis.CSS = { supports: () => true }
    assert.equal(surfaceTint('#28674f', 14), 'color-mix(in srgb, #28674f 14%, var(--surface))')
  } finally {
    if (previous === undefined) delete globalThis.CSS
    else globalThis.CSS = previous
  }
})

function attributes(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getAttribute: (name) => values.get(name) ?? null,
    setAttribute: (name, value) => values.set(name, value),
    removeAttribute: (name) => values.delete(name),
  }
}

test('inert fallback restores tabindex and aria values, including lazily mounted controls', () => {
  const first = attributes({ tabindex: '2' })
  const lazy = attributes()
  const children = [first]
  let mutation, disconnected = false, blurred = false
  const events = new Map()
  const element = {
    ...attributes({ 'aria-hidden': 'false' }),
    querySelectorAll: () => children,
    ownerDocument: { activeElement: { blur: () => { blurred = true } } },
    contains: () => true,
    addEventListener: (name, fn) => events.set(name, fn),
    removeEventListener: (name) => events.delete(name),
  }
  const host = { MutationObserver: class {
    constructor(callback) { mutation = callback }
    observe() {}
    disconnect() { disconnected = true }
  } }
  const restore = applyInertFallback(element, host)
  assert.equal(first.getAttribute('tabindex'), '-1')
  assert.equal(element.getAttribute('aria-hidden'), 'true')
  assert.equal(blurred, true)
  children.push(lazy)
  mutation()
  assert.equal(lazy.getAttribute('tabindex'), '-1')
  restore()
  assert.equal(first.getAttribute('tabindex'), '2')
  assert.equal(lazy.getAttribute('tabindex'), null)
  assert.equal(element.getAttribute('aria-hidden'), 'false')
  assert.equal(events.size, 0)
  assert.equal(disconnected, true)
})

test('inert fallback leaves native implementations alone', () => {
  const element = { inert: true }
  assert.doesNotThrow(() => applyInertFallback(element, {})())
})
