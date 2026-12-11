// CSS custom properties inside color-mix can fail at computed-value time.
// Select a real fallback before assigning an inline style on older WebViews.
export function surfaceTint(color, percentage, fallback = 'var(--surface-container)') {
  return globalThis.CSS?.supports?.('color', 'color-mix(in srgb, red, white)')
    ? `color-mix(in srgb, ${color} ${percentage}%, var(--surface))`
    : fallback
}
