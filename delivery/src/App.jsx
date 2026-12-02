import { useCallback, useEffect, useState } from 'react'
import { api, getToken, money, setToken, statusLabel } from './api.js'

const TABS = [
  { id: 'available', label: 'Available orders' },
  { id: 'active', label: 'My deliveries' },
  { id: 'history', label: 'History & earnings' },
  { id: 'profile', label: 'Profile' },
]

export default function App() {
  const [session, setSession] = useState(getToken())
  const [tab, setTab] = useState('available')
  const [data, setData] = useState(null)
  const [jobs, setJobs] = useState({ available: [], active: [] })
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    try {
      const [me, deliveries] = await Promise.all([api.me(), api.deliveries()])
      setData(me)
      setJobs(deliveries)
    } catch (err) {
      setError(err.message)
      if (!getToken()) setSession('')
    }
  }, [])

  useEffect(() => {
    if (!session) return
    load()
    const timer = setInterval(load, 25000)
    return () => clearInterval(timer)
  }, [session, load])

  if (!session) {
    return (
      <Login
        onLogin={(token) => {
          setToken(token)
          setSession(token)
        }}
      />
    )
  }

  async function accept(id) {
    setBusyId(id)
    setError('')
    try {
      await api.accept(id)
      await load()
      setTab('active')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId('')
    }
  }

  async function act(id, action) {
    setBusyId(id)
    setError('')
    try {
      await api.act(id, action)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId('')
    }
  }

  async function toggleStatus() {
    const next = data?.partner?.status === 'off' ? 'available' : 'off'
    try {
      await api.setStatus(next)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  const partner = data?.partner
  const stats = data?.stats

  return (
    <div className="rider-shell">
      <header className="rider-top">
        <div className="rider-brand">
          <img src="/logo.webp" alt="SM Foods" />
          <div>
            <strong>SM Foods rider</strong>
            <span>Delivery panel</span>
          </div>
        </div>
        <div className="rider-actions">
          <button type="button" className="status-toggle" onClick={toggleStatus}>
            <span className={partner?.status === 'off' ? 'dot off' : partner?.status === 'busy' ? 'dot busy' : 'dot'} />
            {partner?.status === 'off' ? 'Off duty' : partner?.status === 'busy' ? 'On a delivery' : 'Available'}
          </button>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => {
              setToken('')
              setSession('')
            }}
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="rider-stats">
        <div className="rider-stat"><span>Today</span><strong>{stats?.today ?? 0}</strong></div>
        <div className="rider-stat"><span>Total deliveries</span><strong>{stats?.deliveries ?? 0}</strong></div>
        <div className="rider-stat"><span>Active now</span><strong>{stats?.active ?? 0}</strong></div>
        <div className="rider-stat"><span>Earnings</span><strong>{money(stats?.earnings ?? 0)}</strong></div>
      </div>

      <nav className="rider-tabs">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'rider-tab active' : 'rider-tab'}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            {item.id === 'available' && jobs.available.length > 0 ? ` (${jobs.available.length})` : ''}
            {item.id === 'active' && jobs.active.length > 0 ? ` (${jobs.active.length})` : ''}
          </button>
        ))}
        <button type="button" className="rider-tab" onClick={load}>Refresh</button>
      </nav>

      {error && <div className="form-error">{error}</div>}

      {tab === 'available' && (
        <div className="rider-list">
          {jobs.available.map((order) => (
            <article className="delivery-card" key={order.id}>
              <div className="delivery-head">
                <div>
                  <strong>{order.orderNo}</strong>
                  <p className="muted small">{order.address?.line}</p>
                  <p className="muted small">{[order.address?.area, order.address?.city, order.address?.pincode].filter(Boolean).join(', ')}</p>
                </div>
                <span className="tag gold">{statusLabel(order.status)}</span>
              </div>
              <div className="delivery-meta">
                <span>{order.items.reduce((sum, item) => sum + item.qty, 0)} items</span>
                <span>{money(order.total)}</span>
                <span>{order.paymentMethod === 'cod' ? 'Collect cash' : 'Prepaid'}</span>
                <span>{order.customer?.name} · {order.customer?.phone}</span>
              </div>
              <div className="delivery-actions">
                <button className="btn small" type="button" disabled={busyId === order.id} onClick={() => accept(order.id)}>
                  {busyId === order.id ? 'Accepting…' : 'Accept delivery'}
                </button>
              </div>
            </article>
          ))}
          {!jobs.available.length && <p className="empty-note">No open deliveries right now. New orders appear here automatically.</p>}
        </div>
      )}

      {tab === 'active' && (
        <div className="rider-list">
          {jobs.active.map((order) => (
            <article className="delivery-card" key={order.id}>
              <div className="delivery-head">
                <div>
                  <strong>{order.orderNo}</strong>
                  <p className="muted small">{order.address?.line}</p>
                  <p className="muted small">{[order.address?.area, order.address?.city].filter(Boolean).join(', ')}</p>
                </div>
                <span className="tag green">{statusLabel(order.status)}</span>
              </div>
              <div className="delivery-meta">
                <span>{order.customer?.name} · {order.customer?.phone}</span>
                <span>{money(order.total)} · {order.paymentMethod === 'cod' ? 'Collect cash' : 'Prepaid'}</span>
              </div>
              <p className="delivery-items">{order.items.map((item) => `${item.qty}× ${item.name}`).join(', ')}</p>
              <div className="delivery-actions">
                {order.status !== 'out-for-delivery' ? (
                  <button className="btn small" type="button" disabled={busyId === order.id} onClick={() => act(order.id, 'picked')}>
                    Picked up — start delivery
                  </button>
                ) : (
                  <button className="btn small" type="button" disabled={busyId === order.id} onClick={() => act(order.id, 'delivered')}>
                    Mark delivered
                  </button>
                )}
                <button className="btn ghost small" type="button" disabled={busyId === order.id} onClick={() => act(order.id, 'rejected')}>
                  Release order
                </button>
                <a className="btn ghost small" href={`tel:${order.customer?.phone}`}>Call customer</a>
              </div>
            </article>
          ))}
          {!jobs.active.length && <p className="empty-note">No active deliveries. Accept an order from the available list.</p>}
        </div>
      )}

      {tab === 'history' && (
        <div className="rider-list">
          {data?.history?.map((order) => (
            <article className="delivery-card" key={order.id}>
              <div className="delivery-head">
                <div>
                  <strong>{order.orderNo}</strong>
                  <p className="muted small">{new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
                <span className="tag green">Delivered · {money(order.total)}</span>
              </div>
              <p className="delivery-items">{order.address?.area || order.customer?.address || 'Pickup order'}</p>
            </article>
          ))}
          {!data?.history?.length && <p className="empty-note">No completed deliveries yet.</p>}
        </div>
      )}

      {tab === 'profile' && partner && (
        <div className="delivery-card">
          <h2 className="serif">Rider profile</h2>
          <div className="delivery-meta">
            <span>Name: {partner.name}</span>
            <span>Email: {partner.email}</span>
            <span>Phone: {partner.phone}</span>
            <span>Vehicle: {partner.vehicle}</span>
            <span>Rating: ★ {partner.rating}</span>
          </div>
          <p className="muted small">Ask the owner panel to update your details or reset your password.</p>
        </div>
      )}
    </div>
  )
}

const DEMO_RIDERS = [
  { name: 'Ravi Kumar', email: 'ravi@smfoods.in', password: 'rider@2026' },
  { name: 'Anil Reddy', email: 'anil@smfoods.in', password: 'rider@2026' },
  { name: 'Suresh Babu', email: 'suresh@smfoods.in', password: 'rider@2026' },
]

function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { token } = await api.login(email, password)
      onLogin(token)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  function fillDemo(rider) {
    setEmail(rider.email)
    setPassword(rider.password)
    setError('')
  }

  return (
    <div className="rider-login">
      <form className="rider-card" onSubmit={submit}>
        <img src="/logo.webp" alt="SM Foods" />
        <span className="eyebrow">Delivery partner</span>
        <h1>Rider sign in</h1>
        <p className="muted small">Sign in to pick up deliveries and track your earnings.</p>

        <label className="field">
          <span>Email</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="username" placeholder="ravi@smfoods.in" />
        </label>
        <label className="field">
          <span>Password</span>
          <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
        </label>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
          <span>Show password</span>
        </label>

        {error && <div className="form-error">{error}</div>}

        <button className="btn block" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>

        <div className="demo-login">
          <p className="demo-login-title">Demo riders (click to fill)</p>
          <ul className="demo-login-list">
            {DEMO_RIDERS.map((rider) => (
              <li key={rider.email}>
                <button type="button" className="demo-login-btn" onClick={() => fillDemo(rider)}>
                  <span className="demo-login-name">{rider.name}</span>
                  <span className="demo-login-email">{rider.email}</span>
                  <span className="demo-login-pass">password: {rider.password}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="muted small">Shared password for all demo riders: <code>rider@2026</code></p>
        </div>
      </form>
    </div>
  )
}
