export const SHEET_POSITIONS = ['minimized', 'medium', 'expanded']
export const INITIAL_SHEET_POSITION = 'minimized'

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

// Reserve a usable strip for map controls, including in landscape/with a keyboard.
export function getSheetStops(availableHeight, headerHeight = 72, mapReserve = 144) {
  const height = Math.max(0, availableHeight)
  const minimized = Math.min(headerHeight, height)
  const expanded = Math.max(minimized, height - Math.min(mapReserve, height * .6))
  return { minimized, medium: minimized + (expanded - minimized) * .55, expanded }
}

export function getNextPosition(position, direction = 1) {
  return SHEET_POSITIONS[clamp(SHEET_POSITIONS.indexOf(position) + direction, 0, 2)]
}

export function resolveSheetPosition(height, velocity, stops, cancelledPosition) {
  if (cancelledPosition) return cancelledPosition
  const bounded = clamp(height, stops.minimized, stops.expanded)
  // Projection adds momentum without skipping a stop on small accidental moves.
  const projected = clamp(bounded + clamp(velocity, -1.5, 1.5) * 140, stops.minimized, stops.expanded)
  return SHEET_POSITIONS.reduce((closest, position) =>
    Math.abs(stops[position] - projected) < Math.abs(stops[closest] - projected) ? position : closest,
  'minimized')
}
