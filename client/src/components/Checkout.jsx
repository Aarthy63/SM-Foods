import { useEffect, useState } from 'react'
import { api, loadRazorpayScript, money } from '../api.js'

const SLOTS = ['As soon as possible', 'Within 30 minutes', 'Within 1 hour', 'Evening · 7–8 PM', 'Night · 9–10 PM']

export default function Checkout({ lines, settings, payment: menuPayment, coupon, setCoupon, totals, user, navigate, onPlaced }) {
  const [payment, setPayment] = useState(menuPayment)
  useEffect(() => {
    setPayment(menuPayment)
  }, [menuPayment])
  useEffect(() => {
    api
      .menu()
      .then((data) => setPayment(data.payment))
      .catch(() => {})
  }, [])

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    line: '',
    area: '',
    city: 'Hyderabad',
    pincode: '',
    label: 'Home',
  })
  const [addresses, setAddresses] = useState(user?.addresses || [])
  const [selectedAddress, setSelectedAddress] = useState(user?.addresses?.[0]?.id || '')
  const [type, setType] = useState('delivery')
  const [method, setMethod] = useState('razorpay')
  const [slot, setSlot] = useState(SLOTS[0])
  const [instructions, setInstructions] = useState('')
  const [code, setCode] = useState('')
  const [couponError, setCouponError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [demoOrder, setDemoOrder] = useState(null)
  const [demoMethod, setDemoMethod] = useState('upi')

  useEffect(() => {
    setAddresses(user?.addresses || [])
    if (user) {
      setForm((current) => ({
        ...current,
        name: current.name || user.name || '',
        phone: current.phone || user.phone || '',
        email: current.email || user.email || '',
      }))
      if (user.addresses?.length && !selectedAddress) setSelectedAddress(user.addresses[0].id)
    }
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  const chosen = addresses.find((address) => address.id === selectedAddress)
  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }))

  async function applyCoupon(event) {
    event.preventDefault()
    setCouponError('')
    try {
      const result = await api.validateCoupon(code, totals.subtotal)
      setCoupon({ code: result.coupon.code, discount: result.discount })
      setCode('')
    } catch (err) {
      setCouponError(err.message)
    }
  }

  async function payOnline(order) {
    try {
      const config = await api.startRazorpayPayment(order.id)
      await loadRazorpayScript()
      const checkout = new window.Razorpay({
        key: config.keyId,
        amount: config.amount,
        currency: config.currency,
        order_id: config.razorpayOrderId,
        name: 'SM Foods',
        description: `Order ${config.orderNo}`,
        image: '/logo.webp',
        prefill: { name: form.name, email: form.email, contact: form.phone },
        notes: { orderNo: config.orderNo },
        theme: { color: '#d8b25c' },
        handler: async (response) => {
          try {
            await api.verifyRazorpayPayment({ orderId: order.id, ...response })
            onPlaced()
            navigate(`/order/${order.id}`)
          } catch (err) {
            setError(err.message)
            setBusy(false)
          }
        },
        modal: {
          ondismiss: () => {
            setBusy(false)
            setError(`Payment window closed. Order ${order.orderNo} is saved — pay again from the order page.`)
          },
        },
      })
      checkout.on('payment.failed', (response) => {
        setError(response?.error?.description || 'The payment did not go through. Please try again.')
        setBusy(false)
      })
      checkout.open()
    } catch (err) {
      setError(`${err.message} Order ${order.orderNo} is saved.`)
      setBusy(false)
    }
  }

  async function placeOrder(event) {
    event.preventDefault()
    if (!settings.restaurantOpen) return
    setBusy(true)
    setError('')

    const address = chosen
      ? { label: chosen.label, line: chosen.line, area: chosen.area, city: chosen.city, pincode: chosen.pincode }
      : { label: form.label, line: form.line, area: form.area, city: form.city, pincode: form.pincode }

    let order
    try {
      ;({ order } = await api.createOrder({
        items: lines.map((line) => ({
          productId: line.productId,
          qty: line.qty,
          sizeLabel: line.sizeLabel,
          sizeDelta: line.sizeDelta,
          addons: (line.addons || []).map((addon) => addon.id),
          note: line.note,
        })),
        customer: { name: form.name, phone: form.phone, email: form.email },
        address,
        type,
        slot,
        instructions,
        paymentMethod: method,
        couponCode: coupon?.code || '',
      }))
    } catch (err) {
      setError(err.message)
      setBusy(false)
      return
    }

    if (method === 'cod') {
      onPlaced()
      navigate(`/order/${order.id}`)
      return
    }
    if (payment.mode === 'razorpay') {
      await payOnline(order)
      return
    }
    setBusy(false)
    setDemoOrder(order)
  }

  async function payDemo() {
    setBusy(true)
    setError('')
    try {
      await api.payDemo(demoOrder.id, demoMethod)
      onPlaced()
      navigate(`/order/${demoOrder.id}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (!lines.length) {
    return (
      <div className="page-status">
        <h1 className="serif">Your cart is empty</h1>
        <p>Add a few dishes and the checkout will be waiting.</p>
        <button className="btn" type="button" onClick={() => navigate('/menu')}>Browse the menu</button>
      </div>
    )
  }

  return (
    <div className="checkout-page">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Almost there</span>
            <h1 className="serif">Checkout</h1>
          </div>
          <span className="secure-tag">🔒 Secure checkout</span>
        </div>

        {!settings.restaurantOpen && (
          <div className="notice warning">The kitchen is closed right now. Orders reopen during {settings.hours}.</div>
        )}

        <div className="checkout-grid">
          <form className="panel checkout-form" onSubmit={placeOrder}>
            <fieldset>
              <legend>Order type</legend>
              <div className="segmented">
                {[
                  { id: 'delivery', label: 'Delivery', hint: `Free above ${money(settings.freeDeliveryAbove)}` },
                  { id: 'pickup', label: 'Pickup', hint: 'Collect from the kitchen' },
                ].map((option) => (
                  <label key={option.id} className={type === option.id ? 'segment active' : 'segment'}>
                    <input type="radio" name="orderType" checked={type === option.id} onChange={() => setType(option.id)} />
                    <strong>{option.label}</strong>
                    <span>{option.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Your details</legend>
              <div className="field-row">
                <label className="field">
                  <span>Full name</span>
                  <input value={form.name} onChange={update('name')} required minLength={2} autoComplete="name" placeholder="Ramesh Kumar" />
                </label>
                <label className="field">
                  <span>Mobile number</span>
                  <input value={form.phone} onChange={update('phone')} required inputMode="tel" autoComplete="tel" placeholder="98765 43210" />
                </label>
              </div>
              <label className="field">
                <span>Email <em>(for the receipt)</em></span>
                <input type="email" value={form.email} onChange={update('email')} autoComplete="email" placeholder="you@example.com" />
              </label>
            </fieldset>

            {type === 'delivery' && (
              <fieldset>
                <legend>Delivery address</legend>
                {addresses.length > 0 && (
                  <div className="address-options">
                    {addresses.map((address) => (
                      <label key={address.id} className={selectedAddress === address.id ? 'address-option active' : 'address-option'}>
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddress === address.id}
                          onChange={() => setSelectedAddress(address.id)}
                        />
                        <div>
                          <strong>{address.label}</strong>
                          <span>{address.line}</span>
                          <span className="muted small">{[address.area, address.city, address.pincode].filter(Boolean).join(', ')}</span>
                        </div>
                      </label>
                    ))}
                    <label className={selectedAddress === 'new' ? 'address-option active' : 'address-option'}>
                      <input type="radio" name="address" checked={selectedAddress === 'new'} onChange={() => setSelectedAddress('new')} />
                      <div><strong>+ Use a new address</strong></div>
                    </label>
                  </div>
                )}

                {(selectedAddress === 'new' || !addresses.length) && (
                  <>
                    <div className="field-row">
                      <label className="field">
                        <span>Address line</span>
                        <input value={form.line} onChange={update('line')} required={!addresses.length || selectedAddress === 'new'} placeholder="Flat 402, Lake View Apartments" />
                      </label>
                      <label className="field small-field">
                        <span>Label</span>
                        <select value={form.label} onChange={update('label')}>
                          <option>Home</option>
                          <option>Office</option>
                          <option>Other</option>
                        </select>
                      </label>
                    </div>
                    <div className="field-row">
                      <label className="field">
                        <span>Area / landmark</span>
                        <input value={form.area} onChange={update('area')} placeholder="Jubilee Hills, near the park" />
                      </label>
                      <label className="field">
                        <span>Pincode</span>
                        <input value={form.pincode} onChange={update('pincode')} inputMode="numeric" maxLength={10} placeholder="500033" />
                      </label>
                    </div>
                  </>
                )}
              </fieldset>
            )}

            <fieldset>
              <legend>Delivery time</legend>
              <div className="field-row">
                <label className="field">
                  <span>Preferred slot</span>
                  <select value={slot} onChange={(event) => setSlot(event.target.value)}>
                    {SLOTS.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>Delivery instructions</span>
                  <input value={instructions} onChange={(event) => setInstructions(event.target.value)} maxLength={200} placeholder="Gate code, leave at the door…" />
                </label>
              </div>
            </fieldset>

            <fieldset>
              <legend>Payment</legend>
              <div className="pay-options">
                <label className={method === 'razorpay' ? 'pay-option active' : 'pay-option'}>
                  <input type="radio" name="payment" checked={method === 'razorpay'} onChange={() => setMethod('razorpay')} />
                  <div>
                    <strong>Pay online</strong>
                    <span>UPI · Credit / debit card · Net banking</span>
                  </div>
                  <span className="pay-logo">Razorpay</span>
                </label>
                <label className={method === 'cod' ? 'pay-option active' : 'pay-option'}>
                  <input type="radio" name="payment" checked={method === 'cod'} onChange={() => setMethod('cod')} />
                  <div>
                    <strong>Cash on delivery</strong>
                    <span>Pay the rider when your food arrives</span>
                  </div>
                  <span className="pay-logo">COD</span>
                </label>
              </div>
              {payment.mode === 'razorpay' && (
                <p className="field-note">
                  Secured by <strong>Razorpay</strong>
                  {payment.keyId?.startsWith('rzp_test_')
                    ? ' · test mode — use Razorpay test UPI/cards, no real money.'
                    : ' · UPI, cards and net banking.'}
                </p>
              )}
              {payment.mode === 'demo' && (
                <p className="field-note">
                  Razorpay keys are not configured, so online payments run in <strong>demo mode</strong> — no real money is charged.
                </p>
              )}
            </fieldset>

            {error && <div className="form-error" role="alert">{error}</div>}

            <button className="btn block" type="submit" disabled={busy || !settings.restaurantOpen}>
              {busy ? 'Please wait…' : method === 'cod' ? `Place order · ${money(totals.total)}` : `Pay ${money(totals.total)}`}
            </button>
          </form>

          <aside className="panel summary">
            <h2 className="serif">Order summary</h2>
            <div className="summary-lines">
              {lines.map((line) => (
                <div className="summary-line" key={line.key}>
                  <span className="summary-qty">{line.qty}×</span>
                  <span className="summary-name">
                    {line.name}
                    {(line.sizeLabel || line.addons?.length) && (
                      <em className="muted small">{[line.sizeLabel, ...(line.addons || []).map((a) => a.label)].filter(Boolean).join(' · ')}</em>
                    )}
                  </span>
                  <span>{money(line.unitPrice * line.qty)}</span>
                </div>
              ))}
            </div>

            <form className="coupon-form" onSubmit={applyCoupon}>
              <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="Coupon code" aria-label="Coupon code" />
              <button className="btn ghost small" type="submit" disabled={!code.trim()}>Apply</button>
            </form>
            {couponError && <div className="form-error">{couponError}</div>}

            <div className="summary-totals">
              <div className="summary-row"><span>Item total</span><span>{money(totals.subtotal)}</span></div>
              {coupon && (
                <div className="summary-row discount">
                  <span>{coupon.code} <button className="link-button" type="button" onClick={() => setCoupon(null)}>Remove</button></span>
                  <span>−{money(coupon.discount)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>{type === 'pickup' ? 'Pickup' : 'Delivery'}</span>
                <span>{totals.deliveryFee === 0 ? 'Free' : money(totals.deliveryFee)}</span>
              </div>
              <div className="summary-row"><span>GST ({settings.taxPercent}%)</span><span>{money(totals.tax)}</span></div>
              <div className="summary-row total"><span>Grand total</span><span>{money(totals.total)}</span></div>
            </div>
            <p className="field-note">{settings.address} · {settings.phone}</p>
          </aside>
        </div>
      </div>

      {demoOrder && (
        <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Demo payment">
          <div className="modal">
            <span className="pill">Demo gateway</span>
            <h2 className="serif">Pay {money(demoOrder.total)}</h2>
            <p>
              Razorpay keys are not configured on the server, so this payment is simulated. Add
              <code> RAZORPAY_KEY_ID </code> and <code> RAZORPAY_KEY_SECRET </code> to <code>.env</code> to accept real payments.
            </p>
            <div className="pay-options">
              {[
                { id: 'upi', label: 'UPI', hint: 'Simulated UPI collect' },
                { id: 'card', label: 'Card', hint: 'Simulated card payment' },
                { id: 'netbanking', label: 'Net banking', hint: 'Simulated bank redirect' },
              ].map((option) => (
                <label key={option.id} className={demoMethod === option.id ? 'pay-option active' : 'pay-option'}>
                  <input type="radio" name="demo" checked={demoMethod === option.id} onChange={() => setDemoMethod(option.id)} />
                  <div><strong>{option.label}</strong><span>{option.hint}</span></div>
                </label>
              ))}
            </div>
            <button className="btn block" type="button" onClick={payDemo} disabled={busy}>
              {busy ? 'Confirming…' : `Pay ${money(demoOrder.total)} (test)`}
            </button>
            <button className="text-button center" type="button" onClick={() => setDemoOrder(null)} disabled={busy}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}
