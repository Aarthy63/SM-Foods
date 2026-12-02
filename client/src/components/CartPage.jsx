import { useState } from 'react'
import { api, money } from '../api.js'

export default function CartPage({ lines, settings, coupon, setCoupon, totals, onChangeQty, onRemove, navigate }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const applyCoupon = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api.validateCoupon(code, totals.subtotal)
      setCoupon({ code: result.coupon.code, discount: result.discount })
      setCode('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!lines.length) {
    return (
      <div className="page-status">
        <h1 className="serif">Your cart is empty</h1>
        <p className="muted">Add a dish and it will show up here with add-ons and quantities.</p>
        <button className="btn" type="button" onClick={() => navigate('/menu')}>Browse the menu</button>
      </div>
    )
  }

  return (
    <div className="cart-page">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Your order</span>
            <h1 className="serif">Cart</h1>
            <p className="muted">{lines.reduce((sum, line) => sum + line.qty, 0)} items from SM Foods</p>
          </div>
          <button className="text-button" type="button" onClick={() => navigate('/menu')}>+ Add more dishes</button>
        </div>

        <div className="cart-layout">
          <div className="cart-lines">
            {lines.map((line) => (
              <article key={line.key} className="cart-line-card">
                <img src={line.image} alt="" />
                <div className="cart-line-body">
                  <div className="cart-line-head">
                    <h3>{line.name}</h3>
                    <button className="remove-button" type="button" onClick={() => onRemove(line.key)}>Remove</button>
                  </div>
                  <p className="muted small">
                    {[line.sizeLabel, ...(line.addons || []).map((addon) => addon.label)].filter(Boolean).join(' · ') || 'Standard'}
                  </p>
                  {line.note && <p className="muted small">Note: {line.note}</p>}
                  <div className="cart-line-foot">
                    <div className="qty-stepper">
                      <button type="button" onClick={() => onChangeQty(line.key, line.qty - 1)} aria-label="Decrease">−</button>
                      <span>{line.qty}</span>
                      <button type="button" onClick={() => onChangeQty(line.key, line.qty + 1)} aria-label="Increase">+</button>
                    </div>
                    <strong>{money(line.unitPrice * line.qty)}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <aside className="panel summary">
            <h2 className="serif">Bill details</h2>

            <form className="coupon-form" onSubmit={applyCoupon}>
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                placeholder="Coupon code"
                aria-label="Coupon code"
              />
              <button className="btn ghost small" type="submit" disabled={busy || !code.trim()}>Apply</button>
            </form>
            {error && <div className="form-error">{error}</div>}

            <div className="summary-totals">
              <div className="summary-row"><span>Item total</span><span>{money(totals.subtotal)}</span></div>
              {coupon && (
                <div className="summary-row discount">
                  <span>Coupon {coupon.code} <button className="link-button" type="button" onClick={() => setCoupon(null)}>Remove</button></span>
                  <span>−{money(coupon.discount)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Delivery fee</span>
                <span>{totals.deliveryFee === 0 ? 'Free' : money(totals.deliveryFee)}</span>
              </div>
              <div className="summary-row"><span>GST ({settings.taxPercent}%)</span><span>{money(totals.tax)}</span></div>
              <div className="summary-row total"><span>Grand total</span><span>{money(totals.total)}</span></div>
            </div>

            {totals.subtotal < settings.minOrder && (
              <p className="field-note">Add {money(settings.minOrder - totals.subtotal)} more to reach the {money(settings.minOrder)} minimum order.</p>
            )}
            {totals.subtotal < settings.freeDeliveryAbove && (
              <p className="field-note">Add {money(settings.freeDeliveryAbove - totals.subtotal)} more for free delivery.</p>
            )}

            <button
              className="btn block"
              type="button"
              disabled={totals.subtotal < settings.minOrder}
              onClick={() => navigate('/checkout')}
            >
              Proceed to checkout
            </button>
          </aside>
        </div>
      </div>
    </div>
  )
}
