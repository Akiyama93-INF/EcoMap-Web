const FOCUSABLE = 'a[href], area[href], button, input, select, textarea, iframe, [tabindex], [contenteditable], audio[controls], video[controls]'

// Scoped to the loading map. The minimized sheet already uses visibility:hidden.
// Preserve existing tabindex values, including children mounted by lazy Leaflet.
export function applyInertFallback(element, host = window) {
  if ('inert' in element) return () => {}
  const previousAria = element.getAttribute('aria-hidden')
  const saved = new Map()
  const disableFocus = () => {
    element.querySelectorAll(FOCUSABLE).forEach((child) => {
      if (!saved.has(child)) saved.set(child, child.getAttribute('tabindex'))
      if (child.getAttribute('tabindex') !== '-1') child.setAttribute('tabindex', '-1')
    })
  }
  const blockFocus = (event) => { event.target.blur?.() }
  element.setAttribute('aria-hidden', 'true')
  disableFocus()
  if (element.contains(element.ownerDocument.activeElement)) element.ownerDocument.activeElement.blur?.()
  element.addEventListener('focusin', blockFocus, true)
  const observer = new host.MutationObserver(disableFocus)
  observer.observe(element, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'tabindex', 'disabled', 'contenteditable'] })
  return () => {
    observer.disconnect()
    element.removeEventListener('focusin', blockFocus, true)
    saved.forEach((value, child) => {
      if (value === null) child.removeAttribute('tabindex')
      else child.setAttribute('tabindex', value)
    })
    if (previousAria === null) element.removeAttribute('aria-hidden')
    else element.setAttribute('aria-hidden', previousAria)
  }
}
