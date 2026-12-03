/** Production API when client and server are on separate Render services. */
const PRODUCTION_API_ORIGIN = 'https://sm-foods-server.onrender.com'

export function apiBase() {
  const fromEnv = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '')
  if (fromEnv) return fromEnv

  if (import.meta.env.PROD && typeof window !== 'undefined') {
    const { hostname, protocol } = window.location
    const onRenderStatic =
      protocol === 'https:' &&
      hostname.endsWith('.onrender.com') &&
      hostname !== 'sm-foods-server.onrender.com'
    if (onRenderStatic) return PRODUCTION_API_ORIGIN
  }

  return ''
}

export function isApiConfigured() {
  return Boolean(apiBase())
}

export function splitDeploySetupHint() {
  return (
    'Set VITE_API_URL to https://sm-foods-server.onrender.com on the Render static site, ' +
    'or open the site at https://sm-foods-frontend.onrender.com (API is picked automatically).'
  )
}

export function apiUrl(path) {
  const base = apiBase()
  const p = path.startsWith('/') ? path : `/${path}`
  return base ? `${base}${p}` : p
}