import { useEffect, useRef, useState } from 'react'
import { registerScrollScrub } from '../effects/scrollScrub.js'

/**
 * Fade/slide elements into view on scroll (or immediately on mount for hero blocks).
 * Respects prefers-reduced-motion.
 */
export default function ScrollReveal({
  as: Tag = 'div',
  children,
  className = '',
  variant = 'fade-up',
  delay = 0,
  immediate = false,
  scrub = false,
  threshold = 0.14,
  rootMargin = '0px 0px -6% 0px',
  ...rest
}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(immediate)
  const [scrollProgress, setScrollProgress] = useState(immediate ? 1 : 0)

  useEffect(() => {
    if (immediate) return undefined
    const el = ref.current
    if (!el) return undefined

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setVisible(true)
      setScrollProgress(1)
      return undefined
    }

    if (scrub) {
      return registerScrollScrub(el, (progress) => {
        setScrollProgress(progress)
        if (progress >= 0.88) setVisible(true)
      })
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true)
          setScrollProgress(1)
          observer.disconnect()
        }
      },
      { threshold, rootMargin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [immediate, scrub, threshold, rootMargin])

  const classes = [
    'reveal',
    `reveal--${variant}`,
    scrub && 'reveal--scrub',
    visible && 'reveal--visible',
    className,
  ].filter(Boolean).join(' ')
  const style = {
    ...(delay ? { '--reveal-delay': `${delay}ms` } : {}),
    ...(scrub ? { '--reveal-progress': scrollProgress } : {}),
  }

  return (
    <Tag ref={ref} className={classes} style={style} {...rest}>
      {children}
    </Tag>
  )
}