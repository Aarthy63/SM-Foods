import { useState } from 'react'
import DishCard from './DishCard.jsx'
import { discountPrice, money } from '../api.js'

const TABS = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'bestseller', label: 'Best selling' },
  { id: 'new', label: 'New arrivals' },
  { id: 'special', label: 'Special dishes' },
]

export default function Home({ menu, navigate, cart, onAdd, wishlist, onWish, location, onLocation }) {
  const { categories, products, outlets, coupons, testimonials, settings } = menu
  const [tab, setTab] = useState('recommended')
  const [search, setSearch] = useState('')

  const available = products.filter((product) => product.available)
  const lists = {
    recommended: [...available].sort((a, b) => (b.rating || 0) - (a.rating || 0)),
    bestseller: [...available].filter((p) => p.tags?.includes('bestseller')),
    new: [...available].filter((p) => p.tags?.includes('new')),
    special: [...available].filter((p) => p.tags?.includes('special')),
  }
  const popular = (lists[tab].length ? lists[tab] : lists.recommended).slice(0, 8)

  const submitSearch = (event) => {
    event.preventDefault()
    navigate(`/menu?q=${encodeURIComponent(search.trim())}`)
  }

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Now delivering across Hyderabad</span>
            <h1>
              Slow-cooked <em>gold</em>,<br />
              delivered hot.
            </h1>
            <p className="lede">
              Wok-tossed rice and noodles, tandoori breads brushed with butter, and gravies that simmer
              for hours — cooked to order and at your door in 30 minutes.
            </p>

            <form className="hero-search" onSubmit={submitSearch}>
              <label className="hero-field grow">
                <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
                  <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search biryani, naan, paneer…"
                  aria-label="Search food"
                />
              </label>
              <label className="hero-field">
                <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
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
              <button className="btn" type="submit">Order now</button>
            </form>

            <div className="hero-stats">
              <div><strong>38</strong><span>dishes on the menu</span></div>
              <div><strong>30 min</strong><span>average delivery</span></div>
              <div><strong>4.7★</strong><span>from 2,700+ ratings</span></div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-frame">
              <img src="/images/hero.jpg" alt="An SM Foods spread of curries, tandoori chicken, naan and fried rice" />
            </div>
            <div className="hero-badge">
              <img src="/logo.webp" alt="" width="42" height="42" aria-hidden="true" />
              <div>
                <strong>{settings.restaurantOpen ? 'Open now' : 'Currently closed'}</strong>
                <span>{settings.hours}</span>
              </div>
            </div>
            <div className="hero-offer-banner">
              <span>Today’s offer</span>
              <strong>50% off up to ₹150</strong>
              <em>Use WELCOME50</em>
            </div>
          </div>
        </div>
      </section>

      <section className="section category-strip">
        <div className="container">
          <div className="section-head slim">
            <div>
              <span className="eyebrow">Browse by craving</span>
              <h2 className="serif">Food categories</h2>
            </div>
            <button className="text-button" type="button" onClick={() => navigate('/menu')}>View full menu →</button>
          </div>
          <div className="category-grid">
            {categories.map((category) => {
              const count = products.filter((product) => product.categoryId === category.id).length
              return (
                <a
                  key={category.id}
                  className="category-tile"
                  href={`/menu?cat=${category.id}`}
                  onClick={(event) => { event.preventDefault(); navigate(`/menu?cat=${category.id}`) }}
                >
                  <span className="category-icon" aria-hidden="true">{category.icon || '🍽️'}</span>
                  <strong>{category.name}</strong>
                  <span className="muted small">{count} dishes</span>
                </a>
              )
            })}
            <a className="category-tile highlight" href="/offers" onClick={(event) => { event.preventDefault(); navigate('/offers') }}>
              <span className="category-icon" aria-hidden="true">🎁</span>
              <strong>Offers &amp; combos</strong>
              <span className="muted small">{coupons.length} live coupons</span>
            </a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Loved by the city</span>
              <h2 className="serif">Popular food items</h2>
            </div>
            <div className="tab-bar" role="tablist">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  className={tab === item.id ? 'chip active' : 'chip'}
                  onClick={() => setTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="dish-grid">
            {popular.map((product) => (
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
        </div>
      </section>

      <section className="section restaurants-strip">
        <div className="container">
          <div className="section-head slim">
            <div>
              <span className="eyebrow">Our kitchens</span>
              <h2 className="serif">Popular restaurants</h2>
            </div>
            <button className="text-button" type="button" onClick={() => navigate('/restaurants')}>All outlets →</button>
          </div>
          <div className="restaurant-grid">
            {outlets.slice(0, 3).map((outlet) => (
              <OutletCard key={outlet.id} outlet={outlet} navigate={navigate} />
            ))}
          </div>
        </div>
      </section>

      <section className="section offers-strip">
        <div className="container">
          <div className="section-head slim">
            <div>
              <span className="eyebrow">Save on every order</span>
              <h2 className="serif">Offers &amp; discounts</h2>
            </div>
          </div>
          <div className="coupon-grid">
            {coupons.slice(0, 4).map((coupon) => <CouponCard key={coupon.code} coupon={coupon} />)}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container testimonial-grid">
          <div className="testimonial-copy">
            <span className="eyebrow">Customer stories</span>
            <h2 className="serif">What the neighbourhood says</h2>
            <p className="muted">
              Over 2,700 ratings across our three kitchens. Here is what lands in the reviews most often.
            </p>
            <div className="rating-summary">
              <strong>4.7</strong>
              <div>
                <span className="stars" aria-hidden="true">★★★★★</span>
                <span className="muted small">Average of 2,703 ratings</span>
              </div>
            </div>
          </div>
          <div className="testimonial-list">
            {testimonials.slice(0, 3).map((item) => (
              <blockquote key={item.id} className="testimonial">
                <span className="stars" aria-hidden="true">{'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</span>
                <p>“{item.text}”</p>
                <footer>
                  <strong>{item.name}</strong>
                  <span className="muted small">{item.area}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      <section className="section newsletter-band">
        <div className="container newsletter-inner">
          <div>
            <span className="eyebrow">Get it first</span>
            <h2 className="serif">Offers, new dishes and weekend specials</h2>
            <p className="muted small">One email a week. No spam, and you can unsubscribe any time.</p>
          </div>
          <Newsletter />
        </div>
      </section>
    </div>
  )
}

export function OutletCard({ outlet, navigate }) {
  return (
    <article className="restaurant-card">
      <div className="restaurant-media">
        <img src={outlet.image} alt={outlet.name} loading="lazy" />
        {!outlet.open && <span className="closed-tag">Closed</span>}
        {outlet.offer && <span className="card-offer">{outlet.offer}</span>}
      </div>
      <div className="restaurant-body">
        <h3>{outlet.name}</h3>
        <p className="muted small">{outlet.cuisines?.join(' · ')}</p>
        <div className="restaurant-meta">
          <span className="rating-pill">★ {outlet.rating}</span>
          <span>{outlet.deliveryTime}</span>
          <span>{outlet.deliveryFee ? money(outlet.deliveryFee) : 'Free'} delivery</span>
        </div>
        <button className="btn ghost small" type="button" onClick={() => navigate('/menu')}>
          View restaurant
        </button>
      </div>
    </article>
  )
}

export function CouponCard({ coupon }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <article className="coupon-card">
      <div className="coupon-badge">{coupon.type === 'percent' ? `${coupon.value}%` : money(coupon.value)}<span>off</span></div>
      <div className="coupon-body">
        <h3>{coupon.description}</h3>
        <p className="muted small">Min order {money(coupon.minOrder)}{coupon.maxDiscount ? ` · up to ${money(coupon.maxDiscount)}` : ''}</p>
        <button className="code-chip" type="button" onClick={copy}>
          {copied ? 'Copied ✓' : coupon.code}
        </button>
      </div>
    </article>
  )
}

function Newsletter() {
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  return (
    <form
      className="newsletter-form"
      onSubmit={(event) => {
        event.preventDefault()
        setDone(true)
        setEmail('')
      }}
    >
      <input
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="you@example.com"
        aria-label="Email address"
      />
      <button className="btn" type="submit">{done ? 'Subscribed ✓' : 'Subscribe'}</button>
    </form>
  )
}
