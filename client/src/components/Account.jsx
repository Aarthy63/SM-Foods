import { useCallback, useEffect, useState } from 'react'
import DishCard from './DishCard.jsx'
import { api, money } from '../api.js'

const TABS = [
  { id: 'profile', label: 'My profile' },
  { id: 'orders', label: 'My orders' },
  { id: 'addresses', label: 'Saved addresses' },
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'coupons', label: 'Coupons' },
  { id: 'security', label: 'Change password' },
]

const STATUS_LABEL = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export default function Account({ tab, setTab, user, navigate, menu, onAdd, onWish, wishlist, onUser }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    try {
      const result = await api.me()
      setData(result)
      onUser(result.user)
    } catch (err) {
      setError(err.message)
    }
  }, [onUser])

  useEffect(() => {
    load()
  }, [load])

  if (error) {
    return (
      <div className="page-status">
        <h1 className="serif">Please sign in</h1>
        <p>{error}</p>
        <button className="btn" type="button" onClick={() => navigate('/login')}>Sign in</button>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="page-status" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>Loading your account…</p>
      </div>
    )
  }

  return (
    <div className="account-page">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Hi {data.user.name.split(' ')[0]}</span>
            <h1 className="serif">My account</h1>
            <p className="muted">{data.user.email} · {data.user.phone}</p>
          </div>
          <button className="btn ghost small" type="button" onClick={() => navigate('/menu')}>Order again</button>
        </div>

        <div className="account-layout">
          <nav className="account-nav" aria-label="Account sections">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={tab === item.id ? 'filter-link active' : 'filter-link'}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="account-body">
            {notice && <div className="form-note">{notice}</div>}

            {tab === 'profile' && <Profile data={data} onSaved={load} setNotice={setNotice} />}
            {tab === 'orders' && <Orders orders={data.orders} navigate={navigate} onPlaced={load} />}
            {tab === 'addresses' && <Addresses addresses={data.user.addresses || []} onChange={load} user={user} />}
            {tab === 'wishlist' && (
              <Wishlist
                ids={data.user.wishlist || []}
                products={menu.products}
                navigate={navigate}
                wishlist={wishlist}
                onWish={onWish}
                onAdd={onAdd}
              />
            )}
            {tab === 'coupons' && <Coupons coupons={data.coupons} />}
            {tab === 'security' && <Security setNotice={setNotice} />}
          </div>
        </div>
      </div>
    </div>
  )
}

function Profile({ data, onSaved, setNotice }) {
  const [form, setForm] = useState({ name: data.user.name, phone: data.user.phone, email: data.user.email })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.updateProfile(form)
      setNotice('Profile updated.')
      await onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="panel stack" onSubmit={save}>
      <h2 className="serif">Personal details</h2>
      <div className="field-row">
        <label className="field"><span>Full name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
        <label className="field"><span>Mobile</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></label>
      </div>
      <label className="field"><span>Email</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
      {error && <div className="form-error">{error}</div>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
    </form>
  )
}

function Orders({ orders, navigate, onPlaced }) {
  if (!orders.length) {
    return (
      <div className="empty-state">
        <h3 className="serif">No orders yet</h3>
        <p className="muted">Your first order will appear here with live tracking.</p>
        <button className="btn small" type="button" onClick={() => navigate('/menu')}>Browse the menu</button>
      </div>
    )
  }
  return (
    <div className="order-history">
      {orders.map((order) => (
        <article key={order.id} className="history-card">
          <div>
            <strong>{order.orderNo}</strong>
            <span className="muted small">
              {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
            <p className="muted small">{order.items.map((item) => `${item.qty}× ${item.name}`).join(', ')}</p>
          </div>
          <div className="history-right">
            <span className={`status-badge ${order.status}`}>{STATUS_LABEL[order.status] || order.status}</span>
            <strong>{money(order.total)}</strong>
            <button className="text-button" type="button" onClick={() => navigate(`/order/${order.id}`)}>Track / details →</button>
          </div>
        </article>
      ))}
    </div>
  )
}

function Addresses({ addresses, onChange }) {
  const [form, setForm] = useState({ label: 'Home', line: '', area: '', city: 'Hyderabad', pincode: '' })
  const [error, setError] = useState('')

  async function add(event) {
    event.preventDefault()
    setError('')
    try {
      await api.addAddress(form)
      setForm({ label: 'Home', line: '', area: '', city: 'Hyderabad', pincode: '' })
      await onChange()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(id) {
    await api.deleteAddress(id)
    await onChange()
  }

  return (
    <div className="stack">
      <div className="panel">
        <h2 className="serif">Saved addresses</h2>
        {addresses.length ? (
          <div className="address-list">
            {addresses.map((address) => (
              <div key={address.id} className="address-row">
                <div>
                  <strong>{address.label}</strong>
                  <p>{address.line}</p>
                  <p className="muted small">{[address.area, address.city, address.pincode].filter(Boolean).join(', ')}</p>
                </div>
                <button className="link-button danger" type="button" onClick={() => remove(address.id)}>Delete</button>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">No saved addresses yet.</p>
        )}
      </div>

      <form className="panel stack" onSubmit={add}>
        <h3 className="serif">Add an address</h3>
        <div className="field-row">
          <label className="field"><span>Label</span>
            <select value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })}>
              <option>Home</option><option>Office</option><option>Other</option>
            </select>
          </label>
          <label className="field"><span>Pincode</span><input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} /></label>
        </div>
        <label className="field"><span>Address line</span><input required value={form.line} onChange={(e) => setForm({ ...form, line: e.target.value })} placeholder="Flat, building, street" /></label>
        <label className="field"><span>Area / landmark</span><input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></label>
        {error && <div className="form-error">{error}</div>}
        <button className="btn small" type="submit">Save address</button>
      </form>
    </div>
  )
}

function Wishlist({ ids, products, navigate, wishlist, onWish, onAdd }) {
  const saved = products.filter((product) => ids.includes(product.id))
  if (!saved.length) {
    return (
      <div className="empty-state">
        <h3 className="serif">Your wishlist is empty</h3>
        <p className="muted">Tap the heart on any dish to save it here.</p>
        <button className="btn small" type="button" onClick={() => navigate('/menu')}>Find dishes</button>
      </div>
    )
  }
  return (
    <div className="dish-grid">
      {saved.map((product) => (
        <DishCard
          key={product.id}
          product={product}
          navigate={navigate}
          wished={wishlist.includes(product.id)}
          onWish={onWish}
          onAdd={onAdd}
        />
      ))}
    </div>
  )
}

function Coupons({ coupons }) {
  return (
    <div className="stack">
      {coupons.map((coupon) => (
        <div key={coupon.code} className="history-card">
          <div>
            <strong>{coupon.code}</strong>
            <p className="muted small">{coupon.description}</p>
          </div>
          <span className="muted small">Min {money(coupon.minOrder)}</span>
        </div>
      ))}
    </div>
  )
}

function Security({ setNotice }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(event) {
    event.preventDefault()
    setError('')
    if (form.next !== form.confirm) {
      setError('New passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await api.changePassword(form.current, form.next)
      setForm({ current: '', next: '', confirm: '' })
      setNotice('Password changed.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="panel stack" onSubmit={save}>
      <h2 className="serif">Change password</h2>
      <label className="field"><span>Current password</span><input type="password" required value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} /></label>
      <div className="field-row">
        <label className="field"><span>New password</span><input type="password" required minLength={6} value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} /></label>
        <label className="field"><span>Confirm new password</span><input type="password" required minLength={6} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></label>
      </div>
      {error && <div className="form-error">{error}</div>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
    </form>
  )
}
