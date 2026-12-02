import { useCallback, useEffect, useState } from 'react'
import { api, money, orderStatuses, statusLabel } from '../api.js'

const FILTERS = [{ id: 'all', label: 'All' }, ...orderStatuses.map((status) => ({ id: status, label: statusLabel(status) }))]

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [partners, setPartners] = useState([])
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { orders: list } = await api.orders(filter, query)
      setOrders(list)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [filter, query])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    api.partners().then(({ partners: list }) => setPartners(list)).catch(() => {})
  }, [])

  async function patch(order, body) {
    setBusyId(order.id)
    setError('')
    try {
      const { order: updated } = await api.updateOrder(order.id, body)
      setOrders((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      if (filter !== 'all' && updated.status !== filter) {
        setOrders((current) => current.filter((item) => item.id !== updated.id))
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="stack">
      <div className="filter-row">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={filter === item.id ? 'chip active' : 'chip'}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
        <input
          className="input push"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search order no, name or phone"
          aria-label="Search orders"
        />
        <button className="link-button" type="button" onClick={load}>Refresh</button>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}
      {loading && <p className="muted">Loading orders…</p>}
      {!loading && orders.length === 0 && <p className="muted">No orders in this view yet.</p>}

      <div className="order-list">
        {orders.map((order) => {
          const expanded = openId === order.id
          return (
            <article className="order-item" key={order.id}>
              <button className="order-summary" type="button" onClick={() => setOpenId(expanded ? null : order.id)}>
                <div className="order-id">
                  <strong>{order.orderNo}</strong>
                  <span>{new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                </div>
                <div className="order-customer">
                  {order.customer?.name}
                  <span>{order.customer?.phone}</span>
                </div>
                <div className="order-total">{money(order.total)}</div>
                <div className="order-tags">
                  <span className={`tag ${order.paymentStatus}`}>{order.paymentStatus === 'paid' ? 'Paid' : order.paymentStatus}</span>
                  <span className={`tag status-${order.status}`}>{statusLabel(order.status)}</span>
                </div>
                <span className="chevron" aria-hidden="true">{expanded ? '−' : '+'}</span>
              </button>

              {expanded && (
                <div className="order-details">
                  <div className="order-details-grid">
                    <div>
                      <h4>Dishes</h4>
                      {order.items.map((item, index) => (
                        <div className="detail-line" key={`${item.productId}-${index}`}>
                          <span>
                            {item.qty}× {item.name}
                            {(item.size || item.addons?.length) && (
                              <em className="muted small"> {[item.size, ...(item.addons || []).map((a) => a.label)].filter(Boolean).join(' · ')}</em>
                            )}
                          </span>
                          <span>{money(item.lineTotal)}</span>
                        </div>
                      ))}
                      <div className="detail-line muted"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
                      {order.discount > 0 && (
                        <div className="detail-line muted"><span>Coupon {order.coupon?.code}</span><span>−{money(order.discount)}</span></div>
                      )}
                      <div className="detail-line muted"><span>Delivery</span><span>{order.deliveryFee ? money(order.deliveryFee) : 'Free'}</span></div>
                      <div className="detail-line muted"><span>GST</span><span>{money(order.tax)}</span></div>
                      <div className="detail-line total"><span>Total</span><span>{money(order.total)}</span></div>
                    </div>

                    <div>
                      <h4>{order.type === 'pickup' ? 'Pickup customer' : 'Delivery details'}</h4>
                      <p>{order.customer?.name}</p>
                      <p className="muted small">{order.customer?.phone}</p>
                      {order.customer?.email && <p className="muted small">{order.customer.email}</p>}
                      {order.address?.line && (
                        <p className="muted small">
                          {[order.address.line, order.address.area, order.address.city, order.address.pincode].filter(Boolean).join(', ')}
                        </p>
                      )}
                      {order.instructions && <p className="muted small">Instructions: {order.instructions}</p>}
                      <p className="muted small">Slot: {order.slot}</p>
                      <p className="muted small">Payment: {order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online (Razorpay)'}</p>
                      {order.paymentRef && <p className="muted small">Ref: {order.paymentRef}</p>}
                      {order.partner && <p className="muted small">Rider: {order.partner.name} · {order.partner.phone}</p>}
                    </div>
                  </div>

                  <div className="order-controls">
                    <label className="field inline">
                      <span>Order status</span>
                      <select
                        value={order.status}
                        disabled={busyId === order.id}
                        onChange={(event) => patch(order, { status: event.target.value })}
                      >
                        {orderStatuses.map((status) => (
                          <option key={status} value={status}>{statusLabel(status)}</option>
                        ))}
                      </select>
                    </label>
                    <label className="field inline">
                      <span>Payment</span>
                      <select
                        value={order.paymentStatus}
                        disabled={busyId === order.id}
                        onChange={(event) => patch(order, { paymentStatus: event.target.value })}
                      >
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="refunded">Refunded</option>
                        <option value="failed">Failed</option>
                      </select>
                    </label>
                    <label className="field inline">
                      <span>Delivery partner</span>
                      <select
                        value={order.partner?.id || ''}
                        disabled={busyId === order.id}
                        onChange={(event) => patch(order, { partnerId: event.target.value })}
                      >
                        <option value="">Unassigned</option>
                        {partners.map((partner) => (
                          <option key={partner.id} value={partner.id}>{partner.name} ({partner.status})</option>
                        ))}
                      </select>
                    </label>
                    <span className="muted small">{order.timeline?.length || 0} updates · last {order.timeline?.at(-1)?.status}</span>
                  </div>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
