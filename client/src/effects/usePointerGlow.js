import { useEffect } from 'react'

const GLOW_SELECTORS = '.dish-card, .restaurant-card, .category-tile, .coupon-card, .value-card, .testimonial'

/** Sets --mouse-x / --mouse-y on interactive cards for hover spotlight (CSS). */
export default function usePointerGlow(enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return undefined

    const onMove = (event) => {
      const card = event.target.closest(GLOW_SELECTORS)
      if (!card) return
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`)
      card.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`)
    }

    document.addEventListener('pointermove', onMove, { passive: true })
    return () => document.removeEventListener('pointermove', onMove)
  }, [enabled])
}