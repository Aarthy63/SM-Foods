import { apiUrl } from '../../shared/api-url.js'

const TOKEN_KEY = 'sm-foods-customer-token'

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
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`)
  return data
}

const post = (url, body) => request(url, { method: 'POST', body: JSON.stringify(body) })
const patch = (url, body) => request(url, { method: 'PATCH', body: JSON.stringify(body) })
const del = (url) => request(url, { method: 'DELETE' })

export const api = {
  menu: () => request(apiUrl('/api/menu')),
  product: (id) => request(apiUrl(`/api/products/${encodeURIComponent(id)}`)),
  restaurants: () => request(apiUrl('/api/restaurants')),
  offers: () => request(apiUrl('/api/offers')),
  validateCoupon: (code, subtotal) => post(apiUrl('/api/coupons/validate'), { code, subtotal }),
  createOrder: (body) => post(apiUrl('/api/orders'), body),
  order: (key) => request(apiUrl(`/api/orders/${encodeURIComponent(key)}`)),
  cancelOrder: (id, phone) => post(apiUrl(`/api/orders/${encodeURIComponent(id)}/cancel`), { phone }),
  startRazorpayPayment: (orderId) => post(apiUrl('/api/payments/razorpay/order'), { orderId }),
  verifyRazorpayPayment: (body) => post(apiUrl('/api/payments/razorpay/verify'), body),
  payDemo: (orderId, method) => post(apiUrl('/api/payments/demo'), { orderId, method }),

  register: (body) => post(apiUrl('/api/customer/register'), body),
  login: (email, password) => post(apiUrl('/api/customer/login'), { email, password }),
  me: () => request(apiUrl('/api/customer/me')),
  updateProfile: (body) => patch(apiUrl('/api/customer/profile'), body),
  changePassword: (current, next) => post(apiUrl('/api/customer/password'), { current, next }),
  addAddress: (body) => post(apiUrl('/api/customer/addresses'), body),
  deleteAddress: (id) => del(apiUrl(`/api/customer/addresses/${encodeURIComponent(id)}`)),
  toggleWishlist: (productId) => post(apiUrl('/api/customer/wishlist'), { productId }),
}

export const money = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

export const discountPrice = (product) =>
  Math.round(Number(product?.price || 0) * (1 - Number(product?.discount || 0) / 100))

export function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load the Razorpay checkout. Check your connection and try again.'))
    document.body.appendChild(script)
  })
}
