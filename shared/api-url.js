/** Build-time API origin for split deploys (Render static + API web service). */
export function apiUrl(path) {
  const base = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '')
  const p = path.startsWith('/') ? path : `/${path}`
  return base ? `${base}${p}` : p
}