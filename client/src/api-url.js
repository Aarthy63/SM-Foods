/** Production API (Render Web Service). */
const PRODUCTION_API_ORIGIN = 'https://sm-foods-server.onrender.com'

export function apiBase() {
  const fromEnv = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '')
  if (fromEnv) return fromEnv
  if (import.meta.env.PROD) return PRODUCTION_API_ORIGIN
  return ''
}

export function apiUrl(path) {
  const base = apiBase()
  const p = path.startsWith('/') ? path : `/${path}`
  return base ? `${base}${p}` : p
}