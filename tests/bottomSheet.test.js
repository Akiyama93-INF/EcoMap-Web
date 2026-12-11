import test from 'node:test'
import assert from 'node:assert/strict'
import { INITIAL_SHEET_POSITION, getSheetStops, getNextPosition, resolveSheetPosition, clamp } from '../src/utils/bottomSheet.js'

test('sheet starts minimized and accessible commands visit all three positions', () => {
  assert.equal(INITIAL_SHEET_POSITION, 'minimized')
  assert.equal(getNextPosition('minimized'), 'medium')
  assert.equal(getNextPosition('medium'), 'expanded')
  assert.equal(getNextPosition('expanded'), 'expanded')
  assert.equal(getNextPosition('expanded', -1), 'medium')
  assert.equal(getNextPosition('minimized', -1), 'minimized')
})

test('stops adapt to viewport, landscape, keyboard and increased header text', () => {
  for (const available of [0, 100, 220, 320, 500, 720, 1024]) {
    const stops = getSheetStops(available)
    assert.ok(stops.minimized <= stops.medium)
    assert.ok(stops.medium <= stops.expanded)
    assert.ok(stops.expanded <= available)
    assert.ok(stops.minimized >= 0)
  }
  assert.equal(getSheetStops(720, 96).minimized, 96)
  assert.ok(getSheetStops(720).minimized < 720 * .15)
  assert.equal(getSheetStops(720).expanded, 576)
  const landscape = getSheetStops(269)
  assert.equal(269 - landscape.expanded, 144)
  assert.ok(landscape.medium > landscape.minimized && landscape.medium < landscape.expanded)
  const compact = getSheetStops(269, 72, 84)
  assert.equal(269 - compact.expanded, 84)
  assert.ok(compact.minimized < compact.medium && compact.medium < compact.expanded)
})

test('release snaps to nearest stop with bounded momentum in either direction', () => {
  const stops = getSheetStops(720)
  assert.equal(resolveSheetPosition(80, 0, stops), 'minimized')
  assert.equal(resolveSheetPosition(340, 0, stops), 'medium')
  assert.equal(resolveSheetPosition(570, 0, stops), 'expanded')
  assert.equal(resolveSheetPosition(220, .8, stops), 'medium')
  assert.equal(resolveSheetPosition(440, 1, stops), 'expanded')
  assert.equal(resolveSheetPosition(220, -.8, stops), 'minimized')
  assert.equal(resolveSheetPosition(440, -1, stops), 'medium')
})

test('drag cannot exceed boundaries and cancellation restores its original position', () => {
  const stops = getSheetStops(720)
  assert.equal(clamp(-200, stops.minimized, stops.expanded), stops.minimized)
  assert.equal(clamp(3000, stops.minimized, stops.expanded), stops.expanded)
  assert.equal(resolveSheetPosition(-500, -100, stops), 'minimized')
  assert.equal(resolveSheetPosition(4000, 100, stops), 'expanded')
  assert.equal(resolveSheetPosition(500, 1, stops, 'minimized'), 'minimized')
  assert.equal(resolveSheetPosition(72, -1, stops, 'expanded'), 'expanded')
})
