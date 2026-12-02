import { discountPrice, money } from '../api.js'

export default function DishCard({ product, navigate, wished = false, onWish, onAdd }) {
  const price = discountPrice(product)
  const hasDiscount = Number(product.discount) > 0

  return (
    <article className={product.available ? 'dish-card' : 'dish-card sold-out'}>
      <div className="dish-media">
        <a
          href={`/food/${product.id}`}
          onClick={(event) => {
            event.preventDefault()
            navigate(`/food/${product.id}`)
          }}
          aria-label={`View ${product.name}`}
        >
          <img src={product.image || '/images/hero.jpg'} alt={product.name} loading="lazy" />
        </a>
        <span className={`diet ${product.veg ? 'veg' : 'nonveg'}`} title={product.veg ? 'Vegetarian' : 'Non-vegetarian'}>
          <span />
        </span>
        {product.tags?.includes('bestseller') && <span className="card-ribbon">Bestseller</span>}
        {hasDiscount && <span className="card-offer">{product.discount}% off</span>}
        <button
          className={wished ? 'wish-button active' : 'wish-button'}
          type="button"
          onClick={() => onWish?.(product.id)}
          aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={wished}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M12 20s-7-4.4-7-9.2A4.1 4.1 0 0 1 12 7.9a4.1 4.1 0 0 1 7 2.9C19 15.6 12 20 12 20Z"
              fill={wished ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="dish-body">
        <div className="dish-title-row">
          <h4>
            <a
              href={`/food/${product.id}`}
              onClick={(event) => {
                event.preventDefault()
                navigate(`/food/${product.id}`)
              }}
            >
              {product.name}
            </a>
          </h4>
          <span className="rating-pill">★ {Number(product.rating || 4.5).toFixed(1)}</span>
        </div>

        <p className="dish-meta">
          {product.reviews ? `${product.reviews} ratings` : 'New'}
          {product.prepTime ? ` · ${product.prepTime} min` : ''}
          {product.spice > 1 ? ' · 🌶️'.repeat(product.spice - 1) : ''}
        </p>

        {product.description && <p className="dish-desc">{product.description}</p>}

        <div className="dish-foot">
          <div className="price-block">
            <span className="price">{money(price)}</span>
            {hasDiscount && <s className="strike">{money(product.price)}</s>}
          </div>
          {product.available ? (
            <button className="add-button" type="button" onClick={() => onAdd(product)}>
              Add +
            </button>
          ) : (
            <span className="sold-out-tag">Sold out</span>
          )}
        </div>
      </div>
    </article>
  )
}
