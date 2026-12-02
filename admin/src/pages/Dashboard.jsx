import { useEffect, useState } from 'react'
import { api, money, statusLabel } from '../api.js'

export default function Dashboard({ onGoToOrders }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .overview()
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
    return () => {
      active = false
    }
  }, [])

  if (error) return <div className="form-error">{error}</div>
  if (!data) return <p className="muted">Loading the overview…</p>

  const { stats, recent, settings, payment, series, topDishes } = data
  const peak = Math.max(1, ...series.map((day) => day.revenue))

  return (
    <div className="stack">
      <div className="kpi-grid">
        {[
          { label: 'Total orders', value: stats.orders, note: `${stats.todayOrders} today` },
          { label: 'Revenue', value: money(stats.revenue), note: `${money(stats.paidRevenue)} paid` },
          { label: 'Avg order value', value: money(stats.avgOrder), note: 'Across all orders' },
          { label: 'Pending orders', value: stats.pending, note: `${stats.completed} completed` },
          { label: 'Customers', value: stats.customers, note: `${stats.cancelled} cancelled orders` },
          { label: 'Dishes live', value: stats.products, note: `${stats.categories} categories` },
        ].map((kpi) => (
          <div className="kpi" key={kpi.label}>
            <span>{kpi.label}</span>
            <strong>{kpi.value}</strong>
            <em>{kpi.note}</em>
          </div>
        ))}
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-head">
            <h2>Revenue · last 7 days</h2>
            <span className="muted small">{money(series.reduce((sum, day) => sum + day.revenue, 0))}</span>
          </div>
          <div className="bar-chart" role="img" aria-label="Revenue for the last seven days">
            {series.map((day) => (
              <div className="bar-col" key={day.day}>
                <span className="bar-value">{day.revenue ? money(day.revenue) : ''}</span>
                <div className="bar" style={{ height: `${Math.max(4, (day.revenue / peak) * 100)}%` }} title={`${day.orders} orders`} />
                <span className="bar-label">{new Date(day.day).toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Top selling dishes</h2>
          </div>
          {topDishes?.length ? (
            <div className="top-list">
              {topDishes.map((dish, index) => (
                <div className="top-row" key={dish.name}>
                  <span className="rank">{index + 1}</span>
                  <div>
                    <strong>{dish.name}</strong>
                    <span className="muted small">{dish.qty} sold · {money(dish.revenue)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No sales yet.</p>
          )}

          <div className="mini-stats">
            <div><span>Restaurants</span><strong>{stats.outlets}</strong></div>
            <div><span>Riders</span><strong>{stats.partners}</strong></div>
            <div><span>Coupons</span><strong>{stats.coupons}</strong></div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Recent orders</h2>
          <button className="link-button" type="button" onClick={onGoToOrders}>All orders →</button>
        </div>
        {recent.length === 0 ? (
          <p className="muted">No orders yet. They will land here the moment someone checks out.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.orderNo}</strong>
                      <br />
                      <span className="muted small">{new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    </td>
                    <td>{order.customer?.name}<br /><span className="muted small">{order.customer?.phone}</span></td>
                    <td>{order.items?.reduce((sum, item) => sum + item.qty, 0)}</td>
                    <td>{money(order.total)}</td>
                    <td><span className={`tag ${order.paymentStatus}`}>{order.paymentStatus}</span></td>
                    <td><span className={`tag status-${order.status}`}>{statusLabel(order.status)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="two-col">
        <div className="panel">
          <h2>Kitchen status</h2>
          <p className={settings.restaurantOpen ? 'open' : 'closed'}>
            {settings.restaurantOpen ? 'Accepting orders' : 'Closed — checkout is blocked'}
          </p>
          <p className="muted small">Hours: {settings.hours}</p>
          <p className="muted small">
            Delivery fee {money(settings.deliveryFee)} · free above {money(settings.freeDeliveryAbove)} · GST {settings.taxPercent}%
          </p>
        </div>
        <div className="panel">
          <h2>Payment gateway</h2>
          <p className={payment.mode === 'razorpay' ? 'open' : 'warn'}>
            {payment.mode === 'razorpay' ? 'Razorpay live keys detected' : 'Demo mode — no Razorpay keys'}
          </p>
          <p className="muted small">
            {payment.mode === 'razorpay'
              ? 'Online payments are verified with the Razorpay signature on the server.'
              : 'Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env, then restart the server, to accept real payments.'}
          </p>
        </div>
      </div>
    </div>
  )
}
