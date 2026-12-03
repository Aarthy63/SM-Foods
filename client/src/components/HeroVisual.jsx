import { useEffect, useRef } from 'react'

/** Right hero column: load-in animation + subtle scroll parallax on image and overlays. */
export default function HeroVisual({ settings }) {
  const rootRef = useRef(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return undefined

    const root = rootRef.current
    if (!root) return undefined

    let frame = 0
    const update = () => {
      frame = 0
      const rect = root.getBoundingClientRect()
      const vh = window.innerHeight
      if (rect.bottom < 0 || rect.top > vh) return
      const progress = Math.min(1, Math.max(0, 1 - rect.top / (vh * 0.75)))
      root.style.setProperty('--hero-scroll', String(progress))
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div ref={rootRef} className="hero-visual hero-enter-right">
      <div className="hero-parallax-layer hero-layer-frame" data-depth="1">
        <div className="hero-frame hero-enter-frame">
          <img src="/images/hero.jpg" alt="An SM Foods spread of curries, tandoori chicken, naan and fried rice" />
        </div>
      </div>

      <div className="hero-parallax-layer hero-layer-offer" data-depth="3">
        <div className="hero-offer-banner hero-enter-card">
          <span>Today’s offer</span>
          <strong>50% off up to ₹150</strong>
          <em>Use WELCOME50</em>
        </div>
      </div>

      <div className="hero-parallax-layer hero-layer-badge" data-depth="2">
        <div className="hero-badge hero-enter-card">
          <img src="/logo.webp" alt="" width="42" height="42" aria-hidden="true" />
          <div>
            <strong>{settings.restaurantOpen ? 'Open now' : 'Currently closed'}</strong>
            <span>{settings.hours}</span>
          </div>
        </div>
      </div>
    </div>
  )
}