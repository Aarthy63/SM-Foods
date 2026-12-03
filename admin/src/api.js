import { apiUrl } from '../../shared/api-url.js'

const TOKEN_KEY = 'sm-foods-admin-token-v2'

export const getToken = () => localStorage.getItem(TOKEN_KEY) || ''
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(options.headers || {}),
    },
  })
  const data = await response.json().catch(() => ({}))
  if (response.status === 401 || response.status === 403) {
    clearToken()
    throw new Error(data.error || 'Session expired. Please sign in again.')
  }
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`)
  return data
}

const post = (url, body) => request(url, { method: 'POST', body: JSON.stringify(body) })
const patch = (url, body) => request(url, { method: 'PATCH', body: JSON.stringify(body) })
const del = (url) => request(url, { method: 'DELETE' })

const p = (path) => apiUrl(path)

export const api = {
  login: (email, password) => post(p('/api/admin/login'), { email, password }),
  overview: () => request(p('/api/admin/overview')),
  orders: (status = 'all', q = '') =>
    request(p(`/api/admin/orders?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`)),
  updateOrder: (id, body) => patch(p(`/api/admin/orders/${id}`), body),
  products: () => request(p('/api/admin/products')),
  createProduct: (body) => post(p('/api/admin/products'), body),
  updateProduct: (id, body) => patch(p(`/api/admin/products/${id}`), body),
  deleteProduct: (id) => del(p(`/api/admin/products/${id}`)),
  categories: () => request(p('/api/admin/categories')),
  createCategory: (body) => post(p('/api/admin/categories'), body),
  updateCategory: (id, body) => patch(p(`/api/admin/categories/${id}`), body),
  deleteCategory: (id) => del(p(`/api/admin/categories/${id}`)),
  customers: () => request(p('/api/admin/customers')),
  updateCustomer: (id, body) => patch(p(`/api/admin/customers/${id}`), body),
  coupons: () => request(p('/api/admin/coupons')),
  createCoupon: (body) => post(p('/api/admin/coupons'), body),
  updateCoupon: (code, body) => patch(p(`/api/admin/coupons/${code}`), body),
  deleteCoupon: (code) => del(p(`/api/admin/coupons/${code}`)),
  outlets: () => request(p('/api/admin/outlets')),
  createOutlet: (body) => post(p('/api/admin/outlets'), body),
  updateOutlet: (id, body) => patch(p(`/api/admin/outlets/${id}`), body),
  deleteOutlet: (id) => del(p(`/api/admin/outlets/${id}`)),
  partners: () => request(p('/api/admin/partners')),
  createPartner: (body) => post(p('/api/admin/partners'), body),
  updatePartner: (id, body) => patch(p(`/api/admin/partners/${id}`), body),
  payments: () => request(p('/api/admin/payments')),
  reports: (days = 7) => request(p(`/api/admin/reports?days=${days}`)),
  settings: () => request(p('/api/admin/settings')),
  updateSettings: (body) => patch(p('/api/admin/settings'), body),
}

export const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`

export const orderStatuses = ['placed', 'confirmed', 'preparing', 'ready', 'out-for-delivery', 'delivered', 'cancelled']

export const statusLabel = (status) =>
  ({
    placed: 'Placed',
    confirmed: 'Confirmed',
    preparing: 'Preparing',
    ready: 'Ready',
    'out-for-delivery': 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  })[status] || status
