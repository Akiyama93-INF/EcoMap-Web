// Keep layout usable when ResizeObserver is absent (older Android WebViews).
// Poll only in that fallback; resize events alone miss panel/font/content changes.
export function observeElementSizes(elements, onResize, host = window) {
  if (typeof host.ResizeObserver === 'function') {
    const observer = new host.ResizeObserver(onResize)
    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }

  const measure = () => elements.map((element) => `${element.clientWidth}:${element.clientHeight}:${element.offsetHeight}`).join('|')
  let previous = measure()
  const check = () => {
    const next = measure()
    if (next === previous) return
    previous = next
    onResize()
  }
  host.addEventListener('resize', check)
  host.addEventListener('orientationchange', check)
  host.visualViewport?.addEventListener('resize', check)
  const timer = host.setInterval(check, 250)
  return () => {
    host.clearInterval(timer)
    host.removeEventListener('resize', check)
    host.removeEventListener('orientationchange', check)
    host.visualViewport?.removeEventListener('resize', check)
  }
}
