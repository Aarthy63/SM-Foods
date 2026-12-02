import { useEffect, useMemo, useState } from 'react'
import DishCard from './DishCard.jsx'
import { api, discountPrice, money } from '../api.js'

export default function FoodDetail({ id, navigate, onAdd, wishlist, onWish }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [size, setSize] = useState(null)
  const [addons, setAddons] = useState([])
  const [spice, setSpice] = useState(0)
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')

  useEffect(() => {
    let active = true
    setData(null)
    setError('')
    api
      .product(id)
      .then((result) => {
        if (!active) return
        setData(result)
        setSize(result.product.sizes?.[0] || null)
        setSpice(Number(result.product.spice) || 0)
      })
      .catch((err) => active && setError(err.message))
    return () => {
      active = false
    }
  }, [id])

  const unit = useMemo(() => {
    if (!data) return 0
    const base = discountPrice(data.product)
    const addonTotal = addons.reduce((sum, addon) => sum + addon.price, 0)
    return Math.max(1, base + (size?.delta || 0) + addonTotal)
  }, [data, size, addons])

  if (error) {
    return (
      <div className="page-status">
        <h1 className="serif">Dish not found</h1>
        <p>{error}</p>
        <button className="btn" type="button" onClick={() => navigate('/menu')}>Back to the menu</button>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="page-status" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>Plating up…</p>
      </div>
    )
  }

  const { product, reviews, related, category, addons: allAddons } = data
  const wished = wishlist.includes(product.id)

  const toggleAddon = (addon) => {
    setAddons((current) =>
      current.some((item) => item.id === addon.id)
        ? current.filter((item) => item.id !== addon.id)
        : [...current, addon]
    )
  }

  return (
    <div className="food-page">
      <div className="container">
        <nav className="crumbs">
          <button type="button" onClick={() => navigate('/')}>Home</button>
          <span>/</span>
          <button type="button" onClick={() => navigate('/menu')}>Menu</button>
          <span>/</span>
          <span>{category?.name}</span>
        </nav>

        <div className="food-hero">
          <div className="food-image">
            <img src={product.image} alt={product.name} />
            <span className={`diet ${product.veg ? 'veg' : 'nonveg'}`}><span /></span>
            {product.discount > 0 && <span className="card-offer">{product.discount}% off</span>}
          </div>

          <div className="food-info">
            <span className="eyebrow">{category?.name}</span>
            <h1 className="serif">{product.name}</h1>
            <div className="food-rating">
              <span className="rating-pill">★ {Number(product.rating).toFixed(1)}</span>
              <span className="muted small">{product.reviews} ratings · {reviews.length} reviews</span>
            </div>
            <p className="food-desc">{product.description}</p>
            <div className="food-facts">
              <span>⏱ {product.prepTime} min</span>
              <span>🔥 {product.calories} kcal</span>
              <span>{product.veg ? '🟢 Vegetarian' : '🔴 Non-vegetarian'}</span>
            </div>

            {product.sizes?.length > 0 && (
              <div className="option-block">
                <h3>Choose a size</h3>
                <div className="segmented small">
                  {product.sizes.map((option) => (
                    <label key={option.label} className={size?.label === option.label ? 'segment active' : 'segment'}>
                      <input type="radio" name="size" checked={size?.label === option.label} onChange={() => setSize(option)} />
                      <strong>{option.label}</strong>
                      <span>{option.delta === 0 ? 'Included' : `${option.delta > 0 ? '+' : '−'}${money(Math.abs(option.delta))}`}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="option-block">
              <h3>Extra toppings &amp; add-ons</h3>
              <div className="addon-grid">
                {allAddons.map((addon) => (
                  <label key={addon.id} className={addons.some((item) => item.id === addon.id) ? 'addon active' : 'addon'}>
                    <input type="checkbox" checked={addons.some((item) => item.id === addon.id)} onChange={() => toggleAddon(addon)} />
                    <span>{addon.label}</span>
                    <em>+{money(addon.price)}</em>
                  </label>
                ))}
              </div>
            </div>

            <div className="option-block">
              <h3>Spice level</h3>
              <div className="segmented small">
                {[
                  { level: 0, label: 'Mild' },
                  { level: 1, label: 'Medium' },
                  { level: 2, label: 'Hot' },
                  { level: 3, label: 'Extra hot' },
                ].map((option) => (
                  <label key={option.level} className={spice === option.level ? 'segment active' : 'segment'}>
                    <input type="radio" name="spice" checked={spice === option.level} onChange={() => setSpice(option.level)} />
                    <strong>{option.label}</strong>
                  </label>
                ))}
              </div>
            </div>

            <label className="field">
              <span>Special instructions <em>(optional)</em></span>
              <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={200} placeholder="No onion, extra chutney…" />
            </label>

            <div className="food-buy">
              <div className="qty-stepper" aria-label="Quantity">
                <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">−</button>
                <span>{qty}</span>
                <button type="button" onClick={() => setQty((value) => Math.min(20, value + 1))} aria-label="Increase quantity">+</button>
              </div>
              <button
                className="btn grow"
                type="button"
                disabled={!product.available}
                onClick={() =>
                  onAdd(product, {
                    qty,
                    sizeLabel: size?.label || '',
                    sizeDelta: size?.delta || 0,
                    addons,
                    note,
                    spice,
                  })
                }
              >
                {product.available ? `Add to cart · ${money(unit * qty)}` : 'Sold out'}
              </button>
              <button
                className={wished ? 'wish-button inline active' : 'wish-button inline'}
                type="button"
                onClick={() => onWish(product.id)}
                aria-label="Toggle wishlist"
              >
                ♥
              </button>
            </div>
          </div>
        </div>

        <section className="reviews-block">
          <h2 className="serif">Ratings &amp; reviews</h2>
          <div className="review-grid">
            {reviews.map((review) => (
              <article key={review.id} className="review-card">
                <span className="stars" aria-hidden="true">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
                <p>“{review.comment}”</p>
                <footer>
                  <strong>{review.name}</strong>
                  <span className="muted small">{new Date(review.at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
                </footer>
              </article>
            ))}
            {!reviews.length && <p className="muted">No reviews yet — be the first after your order.</p>}
          </div>
        </section>

        {related.length > 0 && (
          <section className="related-block">
            <h2 className="serif">You might also like</h2>
            <div className="dish-grid">
              {related.map((item) => (
                <DishCard
                  key={item.id}
                  product={item}
                  navigate={navigate}
                  wished={wishlist.includes(item.id)}
                  onWish={onWish}
                  onAdd={(next) => onAdd(next, { qty: 1, addons: [], sizeLabel: '', sizeDelta: 0 })}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
