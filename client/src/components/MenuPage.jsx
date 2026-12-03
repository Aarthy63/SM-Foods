import { useMemo, useState } from 'react'
import DishCard from './DishCard.jsx'
import ScrollReveal from './ScrollReveal.jsx'
import { discountPrice } from '../api.js'

const SORTS = [
  { id: 'popular', label: 'Popularity' },
  { id: 'rating', label: 'Rating' },
  { id: 'low', label: 'Price: low to high' },
  { id: 'high', label: 'Price: high to low' },
]

export default function MenuPage({ menu, navigate, query, setQuery, activeCategory, setActiveCategory, wishlist, onWish, onAdd }) {
  const { categories, products } = menu
  const [diet, setDiet] = useState('all')
  const [sort, setSort] = useState('popular')
  const [maxPrice, setMaxPrice] = useState(560)
  const [minRating, setMinRating] = useState(0)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = products.filter((product) => {
      const inCategory = activeCategory === 'all' || product.categoryId === activeCategory
      const inSearch =
        !needle ||
        product.name.toLowerCase().includes(needle) ||
        (product.description || '').toLowerCase().includes(needle)
      const inDiet = diet === 'all' || (diet === 'veg' ? product.veg : !product.veg)
      const inPrice = discountPrice(product) <= maxPrice
      const inRating = Number(product.rating || 0) >= minRating
      return inCategory && inSearch && inDiet && inPrice && inRating
    })

    if (sort === 'rating') return list.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    if (sort === 'low') return list.sort((a, b) => discountPrice(a) - discountPrice(b))
    if (sort === 'high') return list.sort((a, b) => discountPrice(b) - discountPrice(a))
    return list.sort((a, b) => Number(b.reviews || 0) - Number(a.reviews || 0))
  }, [products, query, activeCategory, diet, sort, maxPrice, minRating])

  return (
    <div className="menu-page">
      <div className="container">
        <ScrollReveal as="div" className="page-head" variant="fade-up" scrub>
          <div>
            <span className="eyebrow">The kitchen</span>
            <h1 className="serif">Food menu</h1>
            <p className="muted">38 dishes across four kitchens — filter it down to exactly what you crave.</p>
          </div>
          <label className="search">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search dishes…"
              aria-label="Search dishes"
            />
          </label>
        </ScrollReveal>

        <div className="menu-layout">
          <ScrollReveal as="aside" className="filter-panel" variant="fade-right">
            <h3>Categories</h3>
            <button
              type="button"
              className={activeCategory === 'all' ? 'filter-link active' : 'filter-link'}
              onClick={() => setActiveCategory('all')}
            >
              Everything <span>{products.length}</span>
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className={activeCategory === category.id ? 'filter-link active' : 'filter-link'}
                onClick={() => setActiveCategory(category.id)}
              >
                {category.name}
                <span>{products.filter((product) => product.categoryId === category.id).length}</span>
              </button>
            ))}

            <h3>Preference</h3>
            <div className="segmented small">
              {[
                { id: 'all', label: 'All' },
                { id: 'veg', label: 'Veg' },
                { id: 'nonveg', label: 'Non-veg' },
              ].map((option) => (
                <label key={option.id} className={diet === option.id ? 'segment active' : 'segment'}>
                  <input type="radio" name="diet" checked={diet === option.id} onChange={() => setDiet(option.id)} />
                  <strong>{option.label}</strong>
                </label>
              ))}
            </div>

            <h3>Max price</h3>
            <input
              type="range"
              min="30"
              max="560"
              step="10"
              value={maxPrice}
              onChange={(event) => setMaxPrice(Number(event.target.value))}
              aria-label="Maximum price"
            />
            <p className="muted small">Up to ₹{maxPrice}</p>

            <h3>Rating</h3>
            {[0, 4, 4.5].map((value) => (
              <label key={value} className="check small">
                <input type="radio" name="rating" checked={minRating === value} onChange={() => setMinRating(value)} />
                {value === 0 ? 'Any rating' : `${value}★ & above`}
              </label>
            ))}
          </ScrollReveal>

          <div>
            <div className="menu-toolbar">
              <span className="muted small">{filtered.length} dishes</span>
              <label className="inline-select">
                Sort by
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  {SORTS.map((option) => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>

            {filtered.length ? (
              <div className="dish-grid">
                {filtered.map((product, index) => (
                  <ScrollReveal key={product.id} variant="fade-up" scrub>
                    <DishCard
                      product={product}
                      navigate={navigate}
                      wished={wishlist.includes(product.id)}
                      onWish={onWish}
                      onAdd={onAdd}
                    />
                  </ScrollReveal>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <h3 className="serif">Nothing matches those filters</h3>
                <p className="muted">Try a wider price range or clear the search.</p>
                <button className="btn ghost small" type="button" onClick={() => { setQuery(''); setDiet('all'); setMinRating(0); setMaxPrice(560); setActiveCategory('all') }}>
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
