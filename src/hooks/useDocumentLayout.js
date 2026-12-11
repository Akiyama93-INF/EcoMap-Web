import { useLayoutEffect } from 'react'

// Explicit page ownership replaces structural :has() selectors on older WebViews.
export default function useDocumentLayout(layout) {
  useLayoutEffect(() => {
    const root = document.documentElement
    const previous = root.getAttribute('data-eco-layout')
    root.setAttribute('data-eco-layout', layout)
    return () => {
      if (previous === null) root.removeAttribute('data-eco-layout')
      else root.setAttribute('data-eco-layout', previous)
    }
  }, [layout])
}
