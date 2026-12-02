import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const secret = process.env.APP_SECRET || process.env.ADMIN_SECRET || 'sm-foods-local-dev-secret'
const adminEmail = (process.env.ADMIN_EMAIL || 'admin@smfoods.in').toLowerCase()
const adminPassword = process.env.ADMIN_PASSWORD || 'smfoods@2026'
const TTL_MS = 8 * 60 * 60 * 1000

const sign = (value) => createHmac('sha256', secret).update(value).digest('base64url')

function sameString(a, b) {
  const left = createHmac('sha256', secret).update(String(a)).digest()
  const right = createHmac('sha256', secret).update(String(b)).digest()
  return timingSafeEqual(left, right)
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(String(password), salt, 32).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || !stored.includes(':')) return false
  const [salt, expected] = stored.split(':')
  const derived = scryptSync(String(password), salt, 32).toString('hex')
  const a = Buffer.from(derived, 'hex')
  const b = Buffer.from(expected, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * Signed session token. `role` is one of admin | customer | partner, so the
 * same token format works for the admin panel, the storefront and the riders.
 */
export function createToken({ sub = 'admin', role = 'admin', email = adminEmail, name = 'Admin' } = {}) {
  const body = Buffer.from(
    JSON.stringify({ sub, role, email, name, exp: Date.now() + TTL_MS })
  ).toString('base64url')
  return `${body}.${sign(body)}`
}

export function readToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null
  const [body, signature] = token.split('.')
  if (!body || !signature || sign(body) !== signature) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    if (!payload.exp || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export function checkCredentials(email, password) {
  return sameString(String(email || '').trim().toLowerCase(), adminEmail) && sameString(password || '', adminPassword)
}

function bearer(req) {
  const header = req.headers.authorization || ''
  return header.startsWith('Bearer ') ? header.slice(7) : ''
}

export function requireRole(...roles) {
  return (req, res, next) => {
    const payload = readToken(bearer(req))
    if (!payload) return res.status(401).json({ error: 'Your session expired. Please sign in again.' })
    if (roles.length && !roles.includes(payload.role)) {
      return res.status(403).json({ error: 'You do not have access to this section.' })
    }
    req.session = payload
    next()
  }
}

export const requireAdmin = requireRole('admin')
export const requireCustomer = requireRole('customer')
export const requirePartner = requireRole('partner')

export function optionalSession(req, _res, next) {
  req.session = readToken(bearer(req)) || null
  next()
}

export function adminIdentity() {
  return adminEmail
}
