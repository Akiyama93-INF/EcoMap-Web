import { useLayoutEffect } from 'react'
import { applyInertFallback } from '../utils/inertFallback'

export default function useInertFallback(ref, inactive) {
  useLayoutEffect(() => {
    if (inactive && ref.current) return applyInertFallback(ref.current)
  }, [ref, inactive])
}
