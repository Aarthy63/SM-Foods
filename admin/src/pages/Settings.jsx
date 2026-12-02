import { useEffect, useState } from 'react'
import { api, money } from '../api.js'

export default function Settings() {
  const [form, setForm] = useState(null)
  const [outlets, setOutlets] = useState([])
  const [payment, setPayment] = useState(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([api.settings(), api.outlets()])
      .then(([{ settings, payment: mode }, { outlets: list }]) => {
        if (!active) return
        setForm(settings)
        setPayment(mode)
        setOutlets(list)
      })
      .catch((err) => active && setError(err.message))
    return () => {
      active = false
    }
  }, [])

  function update(field) {
    return (event) =>
      setForm((current) => ({
        ...current,
        [field]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
      }))
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setSaved(false)
    try {
      const { settings, payment: mode } = await api.updateSettings({
        ...form,
        deliveryFee: Number(form.deliveryFee),
        freeDeliveryAbove: Number(form.freeDeliveryAbove),
        taxPercent: Number(form.taxPercent),
        minOrder: Number(form.minOrder),
      })
      setForm(settings)
      setPayment(mode)
      setSaved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!form) return error ? <div className="form-error">{error}</div> : <p className="muted">Loading settings…</p>

  return (
    <div className="stack">
      <form className="panel" onSubmit={save}>
        <div className="panel-head">
          <h2>Restaurant &amp; delivery</h2>
          <label className="check">
            <input type="checkbox" checked={form.restaurantOpen} onChange={update('restaurantOpen')} />
            Accepting orders
          </label>
        </div>

        <div className="form-grid">
          <label className="field"><span>Delivery fee (₹)</span><input type="number" min="0" max="500" value={form.deliveryFee} onChange={update('deliveryFee')} /></label>
          <label className="field"><span>Free delivery above (₹)</span><input type="number" min="0" value={form.freeDeliveryAbove} onChange={update('freeDeliveryAbove')} /></label>
          <label className="field"><span>GST (%)</span><input type="number" min="0" max="28" step="0.5" value={form.taxPercent} onChange={update('taxPercent')} /></label>
          <label className="field"><span>Minimum order (₹)</span><input type="number" min="0" value={form.minOrder} onChange={update('minOrder')} /></label>
          <label className="field"><span>Primary outlet</span>
            <select value={form.outlet || ''} onChange={update('outlet')}>
              {outlets.map((outlet) => <option key={outlet.id} value={outlet.id}>{outlet.name}</option>)}
            </select>
          </label>
          <label className="field"><span>Delivery radius</span><input value={form.deliveryRadius || ''} onChange={update('deliveryRadius')} placeholder="8 km" /></label>
          <label className="field"><span>Phone</span><input value={form.phone} onChange={update('phone')} /></label>
          <label className="field"><span>Email</span><input type="email" value={form.email || ''} onChange={update('email')} /></label>
          <label className="field span-2"><span>Address</span><input value={form.address} onChange={update('address')} /></label>
          <label className="field span-2"><span>Opening hours</span><input value={form.hours} onChange={update('hours')} /></label>
          <label className="field span-2"><span>Announcement</span><input value={form.announcement} onChange={update('announcement')} /></label>
          <label className="field span-2"><span>About text (About Us page)</span><textarea rows={3} value={form.about || ''} onChange={update('about')} /></label>
        </div>

        <p className="muted small">
          Checkout blocks orders below {money(form.minOrder)}. Free delivery applies above {money(form.freeDeliveryAbove)}.
        </p>

        {error && <div className="form-error" role="alert">{error}</div>}
        {saved && <div className="form-ok" role="status">Settings saved.</div>}

        <button className="btn small" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>

      <div className="panel">
        <h2>Payment gateway</h2>
        <p className={payment?.mode === 'razorpay' ? 'open' : 'warn'}>
          {payment?.mode === 'razorpay' ? 'Razorpay is configured' : 'Demo mode — Razorpay keys are missing'}
        </p>
        <p className="muted small">
          Payments are created and verified on the server. Set these in <code>.env</code> and restart:
        </p>
        <ul className="env-list">
          <li><code>RAZORPAY_KEY_ID</code><span>{payment?.keyId || 'not set'}</span></li>
          <li><code>RAZORPAY_KEY_SECRET</code><span>{payment?.mode === 'razorpay' ? 'set (hidden)' : 'not set'}</span></li>
        </ul>
        <p className="muted small">
          Cash on delivery is always available. When keys are present, demo payments are rejected and every
          online payment is checked against the Razorpay HMAC signature.
        </p>
      </div>
    </div>
  )
}
