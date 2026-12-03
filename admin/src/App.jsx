import { useState } from 'react'
import { clearToken, getToken, setToken } from './api.js'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Orders from './pages/Orders.jsx'
import Menu from './pages/Menu.jsx'
import Customers from './pages/Customers.jsx'
import Coupons from './pages/Coupons.jsx'
import Outlets from './pages/Outlets.jsx'
import Partners from './pages/Partners.jsx'
import Payments from './pages/Payments.jsx'
import Reports from './pages/Reports.jsx'
import Settings from './pages/Settings.jsx'

const TABS = [
  { id: 'overview', label: 'Dashboard' },
  { id: 'orders', label: 'Orders' },
  { id: 'menu', label: 'Food & categories' },
  { id: 'customers', label: 'Customers' },
  { id: 'outlets', label: 'Restaurants' },
  { id: 'partners', label: 'Delivery partners' },
  { id: 'coupons', label: 'Offers & coupons' },
  { id: 'payments', label: 'Payments' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
]

export default function App() {
  const [token, setSession] = useState(getToken())
  const [tab, setTab] = useState('overview')

  if (!token) {
    return (
      <Login
        onLogin={(value) => {
          setToken(value)
          setSession(value)
        }}
      />
    )
  }

  const signOut = () => {
    clearToken()
    setSession('')
  }

  const active = TABS.find((item) => item.id === tab)

  return (
    <div className="admin-shell">
      <aside className="rail">
        <div className="rail-brand">
          <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="" width="48" height="48" />
          <div>
            <strong>SM Foods</strong>
            <span>Owner panel</span>
          </div>
        </div>

        <nav className="rail-nav">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? 'rail-link active' : 'rail-link'}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="rail-foot">
          <a className="rail-link" href="/" target="_blank" rel="noreferrer">View storefront ↗</a>
          <a className="rail-link" href="/delivery/" target="_blank" rel="noreferrer">Rider panel ↗</a>
          <button type="button" className="rail-link" onClick={signOut}>Sign out</button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="eyebrow">{active?.label}</span>
            <h1>{tab === 'overview' ? 'Today at SM Foods' : active?.label}</h1>
          </div>
          <span className="live-dot"><i /> Live</span>
        </header>

        {tab === 'overview' && <Dashboard onGoToOrders={() => setTab('orders')} />}
        {tab === 'orders' && <Orders />}
        {tab === 'menu' && <Menu />}
        {tab === 'customers' && <Customers />}
        {tab === 'outlets' && <Outlets />}
        {tab === 'partners' && <Partners />}
        {tab === 'coupons' && <Coupons />}
        {tab === 'payments' && <Payments />}
        {tab === 'reports' && <Reports />}
        {tab === 'settings' && <Settings />}
      </main>
    </div>
  )
}
