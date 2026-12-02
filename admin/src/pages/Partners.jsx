import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

const blank = { name: '', email: '', phone: '', password: 'rider@2026', vehicle: 'Bike' }

export default function Partners() {
  const [partners, setPartners] = useState([])
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const { partners: list } = await api.partners()
      setPartners(list)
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
      await api.createPartner(form)
      setForm(blank)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function setStatus(partner, status) {
    try {
      await api.updatePartner(partner.id, { status })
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
          <h2>Delivery partners <span className="muted small">({partners.length})</span></h2>
          <a className="link-button" href="/delivery/" target="_blank" rel="noreferrer">Open rider panel ↗</a>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rider</th>
                <th>Contact</th>
                <th>Vehicle</th>
                <th>Deliveries</th>
                <th>Active</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {partners.map((partner) => (
                <tr key={partner.id}>
                  <td><strong>{partner.name}</strong><br /><span className="muted small">★ {partner.rating}</span></td>
                  <td>{partner.phone}<br /><span className="muted small">{partner.email}</span></td>
                  <td className="muted small">{partner.vehicle}</td>
                  <td>{partner.deliveries}</td>
                  <td>{partner.active}</td>
                  <td>
                    <select className="input" value={partner.status} onChange={(event) => setStatus(partner, event.target.value)}>
                      <option value="available">Available</option>
                      <option value="busy">Busy</option>
                      <option value="off">Off duty</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!partners.length && <p className="muted">No riders yet.</p>}
      </div>

      <form className="panel" onSubmit={create}>
        <h2>Add a rider</h2>
        <div className="form-grid">
          <label className="field"><span>Name</span><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
          <label className="field"><span>Email (login)</span><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
          <label className="field"><span>Phone</span><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
          <label className="field"><span>Temp password</span><input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength={6} /></label>
          <label className="field span-2"><span>Vehicle</span><input value={form.vehicle} onChange={(event) => setForm({ ...form, vehicle: event.target.value })} placeholder="Bike · TS09 AB 1234" /></label>
        </div>
        <p className="muted small">Share the email and temp password with the rider. They sign in at <code>/delivery/</code>.</p>
        <button className="btn small" type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add rider'}</button>
      </form>
    </div>
  )
}
