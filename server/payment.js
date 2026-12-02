import { createHmac, timingSafeEqual } from 'node:crypto'

const keyId = () => process.env.RAZORPAY_KEY_ID?.trim() || ''
const keySecret = () => process.env.RAZORPAY_KEY_SECRET?.trim() || ''

export function paymentMode() {
  return keyId() && keySecret() ? 'razorpay' : 'demo'
}

export function paymentConfig() {
  const mode = paymentMode()
  return { mode, keyId: mode === 'razorpay' ? keyId() : null, currency: 'INR' }
}

const authorization = () => `Basic ${Buffer.from(`${keyId()}:${keySecret()}`).toString('base64')}`

export async function createRazorpayOrder(order) {
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: authorization(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: Math.round(order.total * 100),
      currency: 'INR',
      receipt: order.orderNo,
      notes: { orderId: order.id, customer: order.customer?.name || '', phone: order.customer?.phone || '' },
    }),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const detail = payload?.error?.description || `Razorpay responded with ${response.status}`
    throw new Error(detail)
  }
  return payload
}

export function verifySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return false
  const expected = createHmac('sha256', keySecret())
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(String(razorpay_signature))
  return a.length === b.length && timingSafeEqual(a, b)
}
