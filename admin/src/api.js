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

export const api = {
  login: (email, password) => post('/api/admin/login', { email, password }),
  overview: () => request('/api/admin/overview'),
  orders: (status = 'all', q = '') =>
    request(`/api/admin/orders?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`),
  updateOrder: (id, body) => patch(`/api/admin/orders/${id}`, body),
  products: () => request('/api/admin/products'),
  createProduct: (body) => post('/api/admin/products', body),
  updateProduct: (id, body) => patch(`/api/admin/products/${id}`, body),
  deleteProduct: (id) => del(`/api/admin/products/${id}`),
  categories: () => request('/api/admin/categories'),
  createCategory: (body) => post('/api/admin/categories', body),
  updateCategory: (id, body) => patch(`/api/admin/categories/${id}`, body),
  deleteCategory: (id) => del(`/api/admin/categories/${id}`),
  customers: () => request('/api/admin/customers'),
  updateCustomer: (id, body) => patch(`/api/admin/customers/${id}`, body),
  coupons: () => request('/api/admin/coupons'),
  createCoupon: (body) => post('/api/admin/coupons', body),
  updateCoupon: (code, body) => patch(`/api/admin/coupons/${code}`, body),
  deleteCoupon: (code) => del(`/api/admin/coupons/${code}`),
  outlets: () => request('/api/admin/outlets'),
  createOutlet: (body) => post('/api/admin/outlets', body),
  updateOutlet: (id, body) => patch(`/api/admin/outlets/${id}`, body),
  deleteOutlet: (id) => del(`/api/admin/outlets/${id}`),
  partners: () => request('/api/admin/partners'),
  createPartner: (body) => post('/api/admin/partners', body),
  updatePartner: (id, body) => patch(`/api/admin/partners/${id}`, body),
  payments: () => request('/api/admin/payments'),
  reports: (days = 7) => request(`/api/admin/reports?days=${days}`),
  settings: () => request('/api/admin/settings'),
  updateSettings: (body) => patch('/api/admin/settings', body),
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
