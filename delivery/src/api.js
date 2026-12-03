import { apiUrl } from '../../shared/api-url.js'

const TOKEN_KEY = 'sm-foods-rider-token'

export const getToken = () => localStorage.getItem(TOKEN_KEY) || ''
export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request(url, options = {}) {
  const token = getToken()
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  const data = await response.json().catch(() => ({}))
  if (response.status === 401 || response.status === 403) {
    setToken('')
    throw new Error(data.error || 'Session expired. Sign in again.')
  }
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`)
  return data
}

const p = (path) => apiUrl(path)

export const api = {
  login: (email, password) =>
    request(p('/api/partner/login'), { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => request(p('/api/partner/me')),
  deliveries: () => request(p('/api/partner/deliveries')),
  setStatus: (status) =>
    request(p('/api/partner/status'), { method: 'PATCH', body: JSON.stringify({ status }) }),
  accept: (id) => request(p(`/api/partner/orders/${id}/accept`), { method: 'POST', body: '{}' }),
  act: (id, action) =>
    request(p(`/api/partner/orders/${id}`), { method: 'PATCH', body: JSON.stringify({ action }) }),
}

export const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`

export const statusLabel = (status) =>
  ({
    placed: 'Placed',
    confirmed: 'Confirmed',
    preparing: 'Preparing',
    ready: 'Ready for pickup',
    'out-for-delivery': 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  })[status] || status
