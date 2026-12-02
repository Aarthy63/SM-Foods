import { useCallback, useEffect, useState } from 'react'
import { api, money } from '../api.js'

const FLOW = ['placed', 'confirmed', 'preparing', 'ready', 'out-for-delivery', 'delivered']
const LABELS = {
  placed: 'Order placed',
  confirmed: 'Order confirmed',
  preparing: 'Food preparation',
  ready: 'Ready for pickup',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  paid: 'Payment received',
  assigned: 'Rider assigned',
  reassigned: 'Rider reassigned',
}

export default function OrderView({ orderId, navigate, settings }) {
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = await api.order(orderId)
      setOrder(data.order)
    } catch (err) {
      setError(err.message)
    }
  }, [orderId])

  useEffect(() => {
    load()
    const timer = setInterval(load, 20000)
    return () => clearInterval(timer)
  }, [load])

  async function cancel() {
    if (!window.confirm('Cancel this order?')) return
    setBusy(true)
    try {
      const { order: updated } = await api.cancelOrder(order.id, order.customer.phone)
      setOrder(updated)
      setNotice('Order cancelled. If you paid online, the refund is processed in 5–7 working days.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (error && !order) {
    return (
      <div className="page-status">
        <h1 className="serif">Order not found</h1>
        <p>{error}</p>
        <button className="btn" type="button" onClick={() => navigate('/track')}>Track an order</button>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="page-status" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>Fetching your order…</p>
      </div>
    )
  }

  const stepIndex = FLOW.indexOf(order.status)
  const cancelled = order.status === 'cancelled'
  const canCancel = ['placed', 'confirmed'].includes(order.status)

  return (
    <div className="order-page">
      <div className="container narrow">
        <div className="order-hero">
          <span className={cancelled ? 'status-badge cancelled' : `status-badge ${order.status}`}>
            {LABELS[order.status] || order.status}
          </span>
          <h1 className="serif">{cancelled ? 'Order cancelled' : `Order ${order.orderNo}`}</h1>
          <p className="muted">
            {order.type === 'pickup' ? 'Pickup' : `Delivery to ${order.address?.area || order.customer.address}`} ·{' '}
            {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
          {!cancelled && (
            <p className="eta">Estimated arrival · <strong>{order.status === 'delivered' ? 'Delivered' : '30–35 minutes'}</strong></p>
          )}
        </div>

        {notice && <div className="form-note">{notice}</div>}
        {error && <div className="form-error">{error}</div>}

        {!cancelled && (
          <ol className="steps">
            {FLOW.map((step, index) => {
              const event = (order.timeline || []).find((entry) => entry.status === step)
              return (
                <li key={step} className={index <= stepIndex ? 'done' : ''}>
                  <span className="step-dot" aria-hidden="true">{index <= stepIndex ? '✓' : index + 1}</span>
                  <span>{LABELS[step]}</span>
                  {event && <em>{new Date(event.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</em>}
                </li>
              )
            })}
          </ol>
        )}

        {order.partner && (
          <div className="order-card partner-card">
            <div>
              <h3 className="serif">Your delivery partner</h3>
              <p><strong>{order.partner.name}</strong> · {order.partner.vehicle}</p>
              <p className="muted small">Call {order.partner.phone}</p>
            </div>
            <a className="btn ghost small" href={`tel:${order.partner.phone}`}>Call rider</a>
          </div>
        )}

        <div className="order-card">
          <div className="order-card-head">
            <h2 className="serif">Your dishes</h2>
            <span className="muted">{order.items.reduce((sum, item) => sum + item.qty, 0)} items</span>
          </div>
          {order.items.map((item, index) => (
            <div className="order-line" key={`${item.productId}-${index}`}>
              <span className="summary-qty">{item.qty}×</span>
              <span className="summary-name">
                {item.name}
                {(item.size || item.addons?.length) && (
                  <em className="muted small">{[item.size, ...(item.addons || []).map((a) => a.label)].filter(Boolean).join(' · ')}</em>
                )}
              </span>
              <span>{money(item.lineTotal)}</span>
            </div>
          ))}
          <div className="summary-totals">
            <div className="summary-row"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
            {order.discount > 0 && (
              <div className="summary-row discount"><span>{order.coupon?.code || 'Coupon'}</span><span>−{money(order.discount)}</span></div>
            )}
            <div className="summary-row"><span>Delivery</span><span>{order.deliveryFee ? money(order.deliveryFee) : 'Free'}</span></div>
            <div className="summary-row"><span>GST</span><span>{money(order.tax)}</span></div>
            <div className="summary-row total"><span>Total</span><span>{money(order.total)}</span></div>
          </div>
        </div>

        <div className="order-meta-grid">
          <div className="order-card">
            <h3 className="serif">Delivery details</h3>
            <p><strong>{order.customer.name}</strong></p>
            <p>{order.customer.phone}</p>
            {order.address?.line && (
              <p>{[order.address.line, order.address.area, order.address.city, order.address.pincode].filter(Boolean).join(', ')}</p>
            )}
            {order.instructions && <p className="muted small">Instructions: {order.instructions}</p>}
            <p className="muted small">Slot: {order.slot}</p>
          </div>
          <div className="order-card">
            <h3 className="serif">Payment</h3>
            <p>
              {order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online'}{' '}
              <span className={order.paymentStatus === 'paid' ? 'paid' : 'pending'}>
                {order.paymentStatus === 'paid' ? 'Paid' : order.paymentStatus === 'refunded' ? 'Refunded' : 'Pending'}
              </span>
            </p>
            {order.paymentRef && <p className="muted small">Reference: {order.paymentRef}</p>}
            <p className="muted small">Need help? Call {settings?.phone || 'the kitchen'}.</p>
          </div>
        </div>

        <div className="order-actions">
          <button className="btn" type="button" onClick={() => navigate('/menu')}>Order again</button>
          <button className="btn ghost" type="button" onClick={() => navigate('/track')}>Track another order</button>
          {canCancel && (
            <button className="text-button danger" type="button" onClick={cancel} disabled={busy}>
              {busy ? 'Cancelling…' : 'Cancel order'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
