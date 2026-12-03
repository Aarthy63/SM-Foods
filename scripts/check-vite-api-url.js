/** Fail Render client builds when the API URL was not injected at build time. */
const onRender = process.env.RENDER === 'true' || process.env.RENDER === '1'
const apiUrl = String(process.env.VITE_API_URL || '').trim()

if (onRender && !apiUrl) {
  console.error(`
[build] VITE_API_URL is required for the client static site on Render.
Add an environment variable on the static site:
  VITE_API_URL = https://YOUR-API-SERVICE.onrender.com
Then trigger a new deploy (static sites only read env vars during build).
`)
  process.exit(1)
}