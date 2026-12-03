/** Build-time API origin for split deploys (Render static + API web service). */
export function apiBase() {
  return String(import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '')
}

export function isApiConfigured() {
  return Boolean(apiBase())
}

export function splitDeploySetupHint() {
  return (
    'Set VITE_API_URL on Render to your API Web Service (example: https://sm-foods-api.onrender.com), ' +
    'then redeploy this static site. The storefront cannot serve /api — only the Node API can.'
  )
}

export function apiUrl(path) {
  const base = apiBase()
  const p = path.startsWith('/') ? path : `/${path}`
  return base ? `${base}${p}` : p
}