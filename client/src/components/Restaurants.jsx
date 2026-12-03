import { useMemo, useState } from 'react'
import ScrollReveal from './ScrollReveal.jsx'
import { money } from '../api.js'

function OutletCard({ outlet, navigate }) {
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
          View menu
        </button>
      </div>
    </article>
  )
}

export default function Restaurants({ restaurants, navigate }) {
  const [query, setQuery] = useState('')
  const [minRating, setMinRating] = useState(0)
  const [maxFee, setMaxFee] = useState(50)
  const [openOnly, setOpenOnly] = useState(false)
  const [sort, setSort] = useState('popular')
  const [visible, setVisible] = useState(4)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = restaurants.filter((outlet) => {
      const matchSearch =
        !needle ||
        outlet.name.toLowerCase().includes(needle) ||
        outlet.area.toLowerCase().includes(needle) ||
        (outlet.cuisines || []).join(' ').toLowerCase().includes(needle)
      return matchSearch && outlet.rating >= minRating && outlet.deliveryFee <= maxFee && (!openOnly || outlet.open)
    })
    if (sort === 'rating') return list.sort((a, b) => b.rating - a.rating)
    if (sort === 'fee') return list.sort((a, b) => a.deliveryFee - b.deliveryFee)
    return list.sort((a, b) => b.reviews - a.reviews)
  }, [restaurants, query, minRating, maxFee, openOnly, sort])

  return (
    <div className="restaurants-page">
      <div className="container">
        <ScrollReveal as="div" className="page-head" variant="fade-up" scrub>
          <div>
            <span className="eyebrow">Smart search</span>
            <h1 className="serif">Restaurants near you</h1>
            <p className="muted">Three SM Foods kitchens serving {restaurants.length} delivery zones across Hyderabad.</p>
          </div>
          <label className="search">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by area or cuisine…" aria-label="Search restaurants" />
          </label>
        </ScrollReveal>

        <ScrollReveal as="div" className="filter-bar" variant="fade-in" delay={80}>
          <label className="inline-select">
            Min rating
            <select value={minRating} onChange={(event) => setMinRating(Number(event.target.value))}>
              <option value="0">Any</option>
              <option value="4.4">4.4★</option>
              <option value="4.5">4.5★</option>
              <option value="4.6">4.6★</option>
            </select>
          </label>
          <label className="inline-select">
            Delivery fee
            <select value={maxFee} onChange={(event) => setMaxFee(Number(event.target.value))}>
              <option value="30">Up to ₹30</option>
              <option value="40">Up to ₹40</option>
              <option value="50">Any</option>
            </select>
          </label>
          <label className="inline-select">
            Sort by
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="popular">Popularity</option>
              <option value="rating">Rating</option>
              <option value="fee">Lowest delivery fee</option>
            </select>
          </label>
          <label className="check small">
            <input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} />
            Open now
          </label>
        </ScrollReveal>

        <div className="restaurant-grid">
          {filtered.slice(0, visible).map((outlet, index) => (
            <ScrollReveal key={outlet.id} variant="zoom" delay={(index % 6) * 75}>
              <OutletCard outlet={outlet} navigate={navigate} />
            </ScrollReveal>
          ))}
        </div>

        {!filtered.length && (
          <div className="empty-state">
            <h3 className="serif">No restaurants match</h3>
            <p className="muted">Loosen the filters to see all kitchens.</p>
          </div>
        )}

        {visible < filtered.length && (
          <div className="center-row">
            <button className="btn ghost" type="button" onClick={() => setVisible((value) => value + 4)}>Load more</button>
          </div>
        )}
      </div>
    </div>
  )
}
