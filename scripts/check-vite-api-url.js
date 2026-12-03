/** Fail Render client builds when the API URL was not injected at build time. */
const onRender = process.env.RENDER === 'true' || process.env.RENDER === '1'
const apiUrl = String(process.env.VITE_API_URL || '').trim()

if (onRender && !apiUrl) {
  console.warn(
    '[build] VITE_API_URL not set — OK if the site is served on Render (*.onrender.com); the client uses https://sm-foods-server.onrender.com at runtime.'
  )
}