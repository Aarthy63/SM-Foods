import { useCallback, useEffect, useState } from 'react'
import { api, money } from '../api.js'

const blank = { code: '', type: 'percent', value: 20, maxDiscount: 150, minOrder: 299, expiresAt: '2027-12-31', description: '' }

export default function Coupons() {
  const [coupons, setCoupons] = useState([])
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const { coupons: list } = await api.coupons()
      setCoupons(list)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function create(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.createCoupon({
        ...form,
        value: Number(form.value),
        maxDiscount: Number(form.maxDiscount),
        minOrder: Number(form.minOrder),
      })
      setForm(blank)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggle(coupon) {
    try {
      await api.updateCoupon(coupon.code, { active: !coupon.active })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(coupon) {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return
    try {
      await api.deleteCoupon(coupon.code)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="stack">
      {error && <div className="form-error">{error}</div>}

      <div className="panel">
        <div className="panel-head">
          <h2>Coupons <span className="muted small">({coupons.length})</span></h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Min order</th>
                <th>Expires</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {coupons.map((coupon) => (
                <tr key={coupon.code}>
                  <td><strong>{coupon.code}</strong><br /><span className="muted small">{coupon.description}</span></td>
                  <td>{coupon.type === 'percent' ? `${coupon.value}%` : money(coupon.value)}<br /><span className="muted small">max {coupon.maxDiscount ? money(coupon.maxDiscount) : '—'}</span></td>
                  <td>{money(coupon.minOrder)}</td>
                  <td className="muted small">{coupon.expiresAt}</td>
                  <td>
                    <button type="button" className={coupon.active ? 'switch on' : 'switch'} onClick={() => toggle(coupon)} aria-pressed={coupon.active}>
                      <span />
                    </button>
                  </td>
                  <td><button className="link-button danger" type="button" onClick={() => remove(coupon)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!coupons.length && <p className="muted">No coupons yet.</p>}
      </div>

      <form className="panel" onSubmit={create}>
        <h2>Create a coupon</h2>
        <div className="form-grid">
          <label className="field"><span>Code</span><input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} required minLength={4} maxLength={16} placeholder="SAVE50" /></label>
          <label className="field"><span>Type</span>
            <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
              <option value="percent">Percentage</option>
              <option value="flat">Flat amount</option>
            </select>
          </label>
          <label className="field"><span>Value</span><input type="number" min="1" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} required /></label>
          <label className="field"><span>Max discount (₹)</span><input type="number" min="0" value={form.maxDiscount} onChange={(event) => setForm({ ...form, maxDiscount: event.target.value })} /></label>
          <label className="field"><span>Min order (₹)</span><input type="number" min="0" value={form.minOrder} onChange={(event) => setForm({ ...form, minOrder: event.target.value })} /></label>
          <label className="field"><span>Expires</span><input type="date" value={form.expiresAt} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} /></label>
          <label className="field span-2"><span>Description</span><input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="50% off up to ₹150" /></label>
        </div>
        <button className="btn small" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create coupon'}</button>
      </form>
    </div>
  )
}
