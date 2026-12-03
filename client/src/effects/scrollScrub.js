const entries = new Set()
let frame = 0
let listening = false

export function measureRevealProgress(el) {
  const rect = el.getBoundingClientRect()
  const vh = window.innerHeight
  const start = vh * 0.94
  const end = vh * 0.18
  const span = Math.max(1, start - end)
  const raw = (start - rect.top) / span
  return Math.min(1, Math.max(0, raw))
}

function flush() {
  frame = 0
  for (const entry of entries) {
    const progress = measureRevealProgress(entry.el)
    entry.onProgress(progress)
  }
}

function onScroll() {
  if (!frame) frame = requestAnimationFrame(flush)
}

export function registerScrollScrub(el, onProgress) {
  const entry = { el, onProgress }
  entries.add(entry)
  if (!listening) {
    listening = true
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
  }
  onProgress(measureRevealProgress(el))

  return () => {
    entries.delete(entry)
    if (!entries.size && listening) {
      listening = false
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }
}