import './load-env.js'
import express from 'express'
import path from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { initDb } from './db.js'
import { paymentConfig } from './payment.js'
import api from './routes.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const production = process.argv.includes('--prod') || process.env.NODE_ENV === 'production'
const configuredPort = Number(process.env.PORT)
const port = Number.isInteger(configuredPort) && configuredPort > 0 ? configuredPort : 3000

await initDb()

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '256kb' }))

app.use('/api', api)

if (production) {
  const clientDist = path.join(root, 'dist', 'client')
  const adminDist = path.join(root, 'dist', 'admin')
  const deliveryDist = path.join(root, 'dist', 'delivery')

  if (!existsSync(path.join(clientDist, 'index.html')) || !existsSync(path.join(adminDist, 'index.html'))) {
    console.error('[server] Build output missing. Run `npm run build` before `npm start`.')
    process.exit(1)
  }

  const clientHtml = readFileSync(path.join(clientDist, 'index.html'), 'utf8')
  const adminHtml = readFileSync(path.join(adminDist, 'index.html'), 'utf8')
  const deliveryHtml = existsSync(path.join(deliveryDist, 'index.html'))
    ? readFileSync(path.join(deliveryDist, 'index.html'), 'utf8')
    : adminHtml
  const wantsHtml = (req) => (req.method === 'GET' || req.method === 'HEAD') && req.accepts('html') && !path.extname(req.path)

  app.use('/admin', express.static(adminDist, { index: false }))
  if (existsSync(path.join(deliveryDist, 'index.html'))) {
    app.use('/delivery', express.static(deliveryDist, { index: false }))
  }
  app.use('/', express.static(clientDist, { index: false }))

  app.use((req, res, next) => {
    if (!wantsHtml(req)) return next()
    const html = req.path === '/delivery' || req.path.startsWith('/delivery/')
      ? deliveryHtml
      : req.path === '/admin' || req.path.startsWith('/admin/')
        ? adminHtml
        : clientHtml
    res.type('html').send(html)
  })
  app.use((_req, res) => res.status(404).send('Not found'))
} else {
  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      storefront: 'http://127.0.0.1:5173',
      admin: 'http://127.0.0.1:5174',
      delivery: 'http://127.0.0.1:5175',
      api: '/api/menu',
    })
  })
}

const server = app.listen(port, '127.0.0.1')
server.on('listening', () => {
  console.log(`SM Foods API at http://127.0.0.1:${port} (${production ? 'production' : 'development'})`)
  const pay = paymentConfig()
  console.log(`[payment] ${pay.mode === 'razorpay' ? `Razorpay (${pay.keyId})` : 'Demo mode — add RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET to .env'}`)
  if (!production) {
    console.log('Storefront: http://127.0.0.1:5173   Admin: http://127.0.0.1:5174')
  }
})
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`[server] Port ${port} is already in use. Close the other process or set PORT in .env`)
  } else {
    console.error(`[server] ${error.message}`)
  }
  process.exit(1)
})
