import { useCallback, useEffect, useState } from 'react'
import { api, money } from '../api.js'

const blank = { name: '', area: '', deliveryTime: '30–35 min', deliveryFee: 40, cuisines: '', offer: '', address: '', phone: '', hours: '11:00 AM – 11:00 PM' }

export default function Outlets() {
  const [outlets, setOutlets] = useState([])
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const { outlets: list } = await api.outlets()
      setOutlets(list)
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
      await api.createOutlet({ ...form, deliveryFee: Number(form.deliveryFee) })
      setForm(blank)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggle(outlet) {
    try {
      await api.updateOutlet(outlet.id, { open: !outlet.open })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(outlet) {
    if (!window.confirm(`Remove ${outlet.name}?`)) return
    try {
      await api.deleteOutlet(outlet.id)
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
          <h2>Restaurants <span className="muted small">({outlets.length})</span></h2>
        </div>
        <div className="category-list">
          {outlets.map((outlet) => (
            <div className="category-row" key={outlet.id}>
              <img src={outlet.image} alt="" />
              <div>
                <strong>{outlet.name}</strong>
                <span className="muted small">{outlet.address || outlet.area}</span>
                <span className="muted small">
                  ★ {outlet.rating} · {outlet.deliveryTime} · {money(outlet.deliveryFee)} delivery · {outlet.phone}
                </span>
              </div>
              <button type="button" className={outlet.open ? 'switch on' : 'switch'} onClick={() => toggle(outlet)} aria-pressed={outlet.open} aria-label={`Toggle ${outlet.name}`}>
                <span />
              </button>
              <button className="link-button danger" type="button" onClick={() => remove(outlet)}>Delete</button>
            </div>
          ))}
        </div>
      </div>

      <form className="panel" onSubmit={create}>
        <h2>Add a restaurant</h2>
        <div className="form-grid">
          <label className="field span-2"><span>Name</span><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required placeholder="SM Foods — Kondapur" /></label>
          <label className="field"><span>Area</span><input value={form.area} onChange={(event) => setForm({ ...form, area: event.target.value })} placeholder="Kondapur" /></label>
          <label className="field"><span>Delivery time</span><input value={form.deliveryTime} onChange={(event) => setForm({ ...form, deliveryTime: event.target.value })} /></label>
          <label className="field"><span>Delivery fee (₹)</span><input type="number" min="0" value={form.deliveryFee} onChange={(event) => setForm({ ...form, deliveryFee: event.target.value })} /></label>
          <label className="field"><span>Cuisines (comma separated)</span><input value={form.cuisines} onChange={(event) => setForm({ ...form, cuisines: event.target.value })} placeholder="North Indian, Tandoori" /></label>
          <label className="field"><span>Offer</span><input value={form.offer} onChange={(event) => setForm({ ...form, offer: event.target.value })} placeholder="Flat ₹100 off above ₹599" /></label>
          <label className="field"><span>Phone</span><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
          <label className="field span-2"><span>Address</span><input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label>
          <label className="field span-2"><span>Opening hours</span><input value={form.hours} onChange={(event) => setForm({ ...form, hours: event.target.value })} /></label>
        </div>
        <button className="btn small" type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add restaurant'}</button>
      </form>
    </div>
  )
}
