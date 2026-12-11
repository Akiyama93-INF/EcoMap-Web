import { useLayoutEffect, useState } from 'react'

// Scope viewport measurements to map pages; do not alter document or native settings.
export default function useVisualViewport(ref) {
  const [compact, setCompact] = useState(() => (window.visualViewport?.height ?? window.innerHeight) < 500)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const viewport = window.visualViewport
    const update = () => {
      const height = Math.min(window.innerHeight, viewport?.height ?? window.innerHeight)
      element.style.setProperty('--visual-viewport-height', `${height}px`)
      element.dataset.compactHeight = height < 500 ? 'true' : 'false'
      setCompact(height < 500)
    }
    update()
    viewport?.addEventListener('resize', update)
    window.addEventListener('resize', update)
    return () => {
      viewport?.removeEventListener('resize', update)
      window.removeEventListener('resize', update)
      element.style.removeProperty('--visual-viewport-height')
      delete element.dataset.compactHeight
    }
  }, [ref])
  return compact
}
