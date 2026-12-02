import { useEffect, useState } from 'react'
import { api, money } from '../api.js'

export default function Reports() {
  const [days, setDays] = useState(7)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setData(null)
    api
      .reports(days)
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message))
    return () => {
      active = false
    }
  }, [days])

  if (error) return <div className="form-error">{error}</div>
  if (!data) return <p className="muted">Building the report…</p>

  const revenue = data.series.reduce((sum, day) => sum + day.revenue, 0)
  const orders = data.series.reduce((sum, day) => sum + day.orders, 0)
  const tax = data.series.reduce((sum, day) => sum + day.tax, 0)
  const discount = data.series.reduce((sum, day) => sum + day.discount, 0)
  const peak = Math.max(1, ...data.series.map((day) => day.revenue))

  return (
    <div className="stack">
      <div className="filter-row">
        {[{ id: 7, label: 'Last 7 days' }, { id: 30, label: 'Last 30 days' }, { id: 90, label: 'Last 90 days' }].map((option) => (
          <button key={option.id} type="button" className={days === option.id ? 'chip active' : 'chip'} onClick={() => setDays(option.id)}>
            {option.label}
          </button>
        ))}
      </div>

      <div className="kpi-grid">
        <div className="kpi"><span>Revenue</span><strong>{money(revenue)}</strong><em>{orders} orders</em></div>
        <div className="kpi"><span>Average order</span><strong>{money(orders ? revenue / orders : 0)}</strong><em>Per order</em></div>
        <div className="kpi"><span>Tax collected</span><strong>{money(tax)}</strong><em>GST</em></div>
        <div className="kpi"><span>Discounts given</span><strong>{money(discount)}</strong><em>Coupons</em></div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Daily revenue</h2>
          <span className="muted small">{data.byType.map((row) => `${row.type}: ${row.orders}`).join(' · ')}</span>
        </div>
        <div className="bar-chart tall" role="img" aria-label="Daily revenue chart">
          {data.series.map((day) => (
            <div className="bar-col" key={day.day}>
              <span className="bar-value">{day.revenue ? money(day.revenue) : ''}</span>
              <div className="bar" style={{ height: `${Math.max(3, (day.revenue / peak) * 100)}%` }} title={`${day.orders} orders`} />
              <span className="bar-label">{new Date(day.day).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Day by day</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Orders</th><th>Revenue</th><th>Tax</th><th>Discounts</th></tr>
            </thead>
            <tbody>
              {[...data.series].reverse().map((day) => (
                <tr key={day.day}>
                  <td>{new Date(day.day).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td>
                  <td>{day.orders}</td>
                  <td>{money(day.revenue)}</td>
                  <td>{money(day.tax)}</td>
                  <td>{money(day.discount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
