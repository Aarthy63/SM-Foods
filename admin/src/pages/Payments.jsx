import { useEffect, useState } from 'react'
import { api, money } from '../api.js'

export default function Payments() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    api
      .payments()
      .then(setData)
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <div className="form-error">{error}</div>
  if (!data) return <p className="muted">Loading payments…</p>

  const rows = data.transactions.filter((row) => filter === 'all' || row.status === filter)

  return (
    <div className="stack">
      <div className="kpi-grid">
        <div className="kpi"><span>Collected</span><strong>{money(data.summary.total)}</strong><em>{data.summary.paid} paid orders</em></div>
        <div className="kpi"><span>Refunded</span><strong>{money(data.summary.refunded)}</strong><em>{data.summary.refundCount} refunds</em></div>
        <div className="kpi"><span>Pending</span><strong>{data.summary.pending}</strong><em>Awaiting payment</em></div>
        <div className="kpi"><span>Split</span><strong>{data.summary.online} / {data.summary.cod}</strong><em>Online / COD</em></div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Transactions</h2>
          <div className="filter-row inline">
            {['all', 'paid', 'pending', 'refunded'].map((status) => (
              <button key={status} type="button" className={filter === status ? 'chip active' : 'chip'} onClick={() => setFilter(status)}>
                {status}
              </button>
            ))}
          </div>
        </div>

        <p className="muted small">
          Gateway mode: <strong>{data.mode === 'razorpay' ? 'Razorpay (live keys)' : 'Demo mode'}</strong>
          {data.mode !== 'razorpay' && ' — add RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET to accept real payments.'}
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.orderNo}</strong></td>
                  <td>{row.customer}</td>
                  <td className="muted small">{row.method}</td>
                  <td className="muted small">{row.ref || '—'}</td>
                  <td>{money(row.total)}</td>
                  <td><span className={`tag ${row.status}`}>{row.status}</span></td>
                  <td className="muted small">{new Date(row.at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="muted">No transactions in this view.</p>}
      </div>
    </div>
  )
}
