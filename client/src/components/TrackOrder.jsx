import { useState } from 'react'
import { api } from '../api.js'

export default function TrackOrder({ navigate, initial = '' }) {
  const [value, setValue] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function lookup(event) {
    event.preventDefault()
    const key = value.trim()
    if (!key) return
    setBusy(true)
    setError('')
    try {
      const { order } = await api.order(key)
      navigate(`/order/${order.id}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="track-page">
      <div className="container narrow">
        <span className="eyebrow">Order status</span>
        <h1 className="serif">Track your order</h1>
        <p className="muted">Enter the order number from your confirmation, for example SM20261202-A1B2.</p>

        <form className="track-form" onSubmit={lookup}>
          <input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Order number"
            aria-label="Order number"
            autoFocus
          />
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Find order'}</button>
        </form>
        {error && <div className="form-error" role="alert">{error}</div>}

        <div className="track-steps">
          {[
            ['Order placed', 'You get a confirmation with the order number'],
            ['Food preparation', 'The kitchen starts cooking to order'],
            ['Out for delivery', 'A rider is assigned and on the way'],
            ['Delivered', 'Enjoy — and rate your dishes'],
          ].map(([title, text], index) => (
            <div key={title} className="track-step">
              <span>{index + 1}</span>
              <div><strong>{title}</strong><p className="muted small">{text}</p></div>
            </div>
          ))}
        </div>

        <p className="field-note">Signed-in customers can also open <button className="link-button" type="button" onClick={() => navigate('/account?tab=orders')}>My orders</button>.</p>
      </div>
    </div>
  )
}
