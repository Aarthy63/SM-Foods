/**
 * The admin and delivery apps have no public folder of their own, but they show
 * the same brand assets as the storefront (`/logo.webp`, `/images/**`). In
 * production the API serves `dist/client` at the root, so those URLs resolve;
 * during development each Vite server is on its own port, so we serve the
 * storefront's public folder from here.
 */
import path from 'node:path'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const publicDir = fileURLToPath(new URL('../client/public', import.meta.url))

const TYPES = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}

export default function serveClientAssets() {
  return {
    name: 'sm-foods-client-assets',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next()
        const pathname = (req.url || '').split('?')[0]
        const ext = path.extname(pathname).toLowerCase()
        if (!TYPES[ext]) return next()

        let file
        try {
          file = path.join(publicDir, decodeURIComponent(pathname))
        } catch {
          return next()
        }
        if (!file.startsWith(publicDir + path.sep)) return next()
        if (!existsSync(file) || !statSync(file).isFile()) return next()

        res.setHeader('Content-Type', TYPES[ext])
        res.setHeader('Cache-Control', 'no-cache')
        if (req.method === 'HEAD') return res.end()
        createReadStream(file).pipe(res)
      })
    },
  }
}
