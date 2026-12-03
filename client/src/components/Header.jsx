import { useEffect, useRef, useState } from 'react'

const NAV = [
  { to: '/', label: 'Home' },
  { to: '/restaurants', label: 'Restaurants' },
  { to: '/menu', label: 'Food Menu' },
  { to: '/offers', label: 'Offers' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
]

export default function Header({
  cartCount,
  onCart,
  navigate,
  path,
  query,
  onSearch,
  outlets = [],
  location,
  onLocation,
  user,
  onLogout,
}) {
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [text, setText] = useState(query || '')
  const profileRef = useRef(null)

  useEffect(() => setText(query || ''), [query])

  useEffect(() => {
    const onClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEffect(() => setOpen(false), [path])

  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const submitSearch = (event) => {
    event.preventDefault()
    onSearch(text.trim())
    navigate('/menu')
  }

  const go = (to) => (event) => {
    event.preventDefault()
    navigate(to)
  }

  return (
    <header className={scrolled ? 'site-header is-scrolled' : 'site-header'}>
      <div className="container header-top">
        <a className="brand" href="/" onClick={go('/')}>
          <img src="/logo.webp" alt="SM Foods" width="44" height="44" />
          <span>
            <span className="brand-name">SM Foods</span>
            <span className="brand-sub">Tandoor · Curry · Grill</span>
          </span>
        </a>

        <form className="header-search" onSubmit={submitSearch} role="search">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Search food or restaurant…"
            aria-label="Search food"
          />
          <button type="submit">Search</button>
        </form>

        <div className="header-actions">
          <label className="location-picker" title="Delivery location">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="12" cy="10" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <select value={location} onChange={(event) => onLocation(event.target.value)} aria-label="Delivery area">
              {outlets.map((outlet) => (
                <option key={outlet.id} value={outlet.area}>{outlet.area}</option>
              ))}
              {!outlets.length && <option value="Hyderabad">Hyderabad</option>}
            </select>
          </label>

          {user ? (
            <div className="profile-menu" ref={profileRef}>
              <button
                className="profile-trigger"
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                aria-expanded={profileOpen}
              >
                <span className="avatar">{user.name?.slice(0, 1).toUpperCase() || 'U'}</span>
                <span className="profile-name">{user.name?.split(' ')[0]}</span>
              </button>
              {profileOpen && (
                <div className="profile-drop" role="menu">
                  <a href="/account" onClick={(event) => { event.preventDefault(); setProfileOpen(false); navigate('/account') }}>My profile</a>
                  <a href="/account?tab=orders" onClick={(event) => { event.preventDefault(); setProfileOpen(false); navigate('/account?tab=orders') }}>My orders</a>
                  <a href="/account?tab=addresses" onClick={(event) => { event.preventDefault(); setProfileOpen(false); navigate('/account?tab=addresses') }}>Saved addresses</a>
                  <a href="/account?tab=wishlist" onClick={(event) => { event.preventDefault(); setProfileOpen(false); navigate('/account?tab=wishlist') }}>Wishlist</a>
                  <a href="/account?tab=coupons" onClick={(event) => { event.preventDefault(); setProfileOpen(false); navigate('/account?tab=coupons') }}>Coupons</a>
                  <a href="/account?tab=security" onClick={(event) => { event.preventDefault(); setProfileOpen(false); navigate('/account?tab=security') }}>Change password</a>
                  <button type="button" onClick={() => { setProfileOpen(false); onLogout() }}>Log out</button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-links">
              <a href="/login" onClick={go('/login')}>Login</a>
              <a className="btn tiny" href="/signup" onClick={go('/signup')}>Sign up</a>
            </div>
          )}

          <button className="cart-button" type="button" onClick={onCart} aria-label={`Open cart, ${cartCount} items`}>
            <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
              <path
                d="M4 5h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.5L21 8H7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="10" cy="20" r="1.3" fill="currentColor" />
              <circle cx="18" cy="20" r="1.3" fill="currentColor" />
            </svg>
            <span className="cart-label">Cart</span>
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </button>

          <button className="menu-toggle" type="button" onClick={() => setOpen((value) => !value)} aria-label="Toggle navigation" aria-expanded={open}>
            <span /><span /><span />
          </button>
        </div>
      </div>

      <nav className={open ? 'site-nav open' : 'site-nav'} aria-label="Main">
        <div className="container nav-inner">
          {NAV.map((item) => (
            <a
              key={item.to}
              href={item.to}
              className={path === item.to || (item.to !== '/' && path.startsWith(item.to)) ? 'active' : ''}
              onClick={go(item.to)}
            >
              {item.label}
            </a>
          ))}
          <a href="/track" className={path === '/track' ? 'active' : ''} onClick={go('/track')}>Track order</a>
        </div>
      </nav>
    </header>
  )
}
