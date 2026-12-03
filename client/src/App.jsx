import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Header from './components/Header.jsx'
import Home from './components/Home.jsx'
import MenuPage from './components/MenuPage.jsx'
import FoodDetail from './components/FoodDetail.jsx'
import Restaurants from './components/Restaurants.jsx'
import Offers from './components/Offers.jsx'
import { About, Contact } from './components/AboutContact.jsx'
import CartPage from './components/CartPage.jsx'
import Checkout from './components/Checkout.jsx'
import Auth from './components/Auth.jsx'
import Account from './components/Account.jsx'
import OrderView from './components/OrderView.jsx'
import TrackOrder from './components/TrackOrder.jsx'
import Legal from './components/Legal.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import Footer from './components/Footer.jsx'
import { isApiConfigured, splitDeploySetupHint } from '../../shared/api-url.js'
import { api, discountPrice, getToken, setToken } from './api.js'

const CART_KEY = 'sm-foods-cart-v2'
const WISH_KEY = 'sm-foods-wishlist'
const LOCATION_KEY = 'sm-foods-location'

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback))
  } catch {
    return fallback
  }
}

function readCart() {
  const stored = readJson(CART_KEY, [])
  return Array.isArray(stored) ? stored.filter((line) => line?.productId && line?.unitPrice > 0 && line?.qty > 0) : []
}

function useLocation() {
  const [state, setState] = useState(() => ({
    path: window.location.pathname,
    search: window.location.search,
  }))

  useEffect(() => {
    const onPop = () => setState({ path: window.location.pathname, search: window.location.search })
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((to) => {
    const [path, search = ''] = String(to).split('?')
    const next = search ? `${path}?${search}` : path
    if (`${window.location.pathname}${window.location.search}` !== next) window.history.pushState({}, '', next)
    setState({ path, search: search ? `?${search}` : '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  return [state, navigate]
}

export default function App() {
  const [{ path, search }, navigate] = useLocation()
  const params = new URLSearchParams(search)

  const [menu, setMenu] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  const [cart, setCart] = useState(readCart)
  const [cartOpen, setCartOpen] = useState(false)
  const [coupon, setCoupon] = useState(null)
  const [query, setQuery] = useState(params.get('q') || '')
  const [activeCategory, setActiveCategory] = useState(params.get('cat') || 'all')
  const [location, setLocation] = useState(() => localStorage.getItem(LOCATION_KEY) || 'Jubilee Hills')
  const [user, setUser] = useState(null)
  const [wishlist, setWishlist] = useState(() => readJson(WISH_KEY, []))
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  useEffect(() => {
    if (import.meta.env.PROD && !isApiConfigured()) {
      setError(splitDeploySetupHint())
      setLoading(false)
      return undefined
    }
    const controller = new AbortController()
    setLoading(true)
    api
      .menu()
      .then((data) => {
        if (controller.signal.aborted) return
        setMenu(data)
        setLoading(false)
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        setError(err.message)
        setLoading(false)
      })
    return () => controller.abort()
  }, [attempt])

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem(LOCATION_KEY, location)
  }, [location])

  useEffect(() => {
    localStorage.setItem(WISH_KEY, JSON.stringify(wishlist))
  }, [wishlist])

  useEffect(() => {
    if (getToken()) {
      api
        .me()
        .then((data) => {
          setUser(data.user)
          setWishlist(data.user.wishlist || [])
        })
        .catch(() => {
          setToken('')
          setUser(null)
        })
    }
  }, [])

  useEffect(() => setQuery(params.get('q') || ''), [search]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setActiveCategory(params.get('cat') || 'all'), [search]) // eslint-disable-line react-hooks/exhaustive-deps

  const flash = useCallback((message) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2600)
  }, [])

  const productsById = useMemo(
    () => new Map((menu?.products || []).map((product) => [product.id, product])),
    [menu]
  )

  const addToCart = useCallback(
    (product, options = {}) => {
      const qty = Math.max(1, Math.min(20, Number(options.qty) || 1))
      const addons = options.addons || []
      const sizeLabel = options.sizeLabel || ''
      const sizeDelta = Number(options.sizeDelta) || 0
      const unitPrice = Math.max(1, discountPrice(product) + sizeDelta + addons.reduce((sum, addon) => sum + addon.price, 0))
      const key = [product.id, sizeLabel, addons.map((addon) => addon.id).sort().join('+')].join('|')

      setCart((current) => {
        const existing = current.find((line) => line.key === key)
        if (existing) {
          return current.map((line) => (line.key === key ? { ...line, qty: Math.min(20, line.qty + qty) } : line))
        }
        return [
          ...current,
          {
            key,
            productId: product.id,
            name: product.name,
            image: product.image,
            veg: product.veg,
            unitPrice,
            qty,
            sizeLabel,
            sizeDelta,
            addons,
            note: options.note || '',
          },
        ]
      })
      flash(`${product.name} added to cart`)
    },
    [flash]
  )

  const changeQty = useCallback((key, qty) => {
    setCart((current) =>
      qty <= 0
        ? current.filter((line) => line.key !== key)
        : current.map((line) => (line.key === key ? { ...line, qty: Math.min(qty, 20) } : line))
    )
  }, [])

  const removeLine = useCallback((key) => setCart((current) => current.filter((line) => line.key !== key)), [])

  const toggleWish = useCallback(
    async (productId) => {
      if (!user) {
        setWishlist((current) =>
          current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]
        )
        flash(user ? '' : 'Saved to wishlist — sign in to keep it on every device')
        return
      }
      try {
        const { wishlist: next } = await api.toggleWishlist(productId)
        setWishlist(next)
        setUser((current) => (current ? { ...current, wishlist: next } : current))
      } catch (err) {
        flash(err.message)
      }
    },
    [user, flash]
  )

  const settings = menu?.settings

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, line) => sum + line.unitPrice * line.qty, 0)
    const discount = coupon ? Math.min(coupon.discount, subtotal) : 0
    const deliveryFee = !settings || subtotal >= settings.freeDeliveryAbove ? 0 : settings.deliveryFee
    const tax = settings ? Math.round(((subtotal - discount) * settings.taxPercent) / 100 * 100) / 100 : 0
    const total = Math.round((subtotal - discount + deliveryFee + tax) * 100) / 100
    return { subtotal, discount, deliveryFee, tax, total }
  }, [cart, coupon, settings])

  // Re-price an applied coupon whenever the cart changes, so the bill always matches the server.
  useEffect(() => {
    if (!coupon) return
    let active = true
    api
      .validateCoupon(coupon.code, totals.subtotal)
      .then((result) => active && setCoupon({ code: result.coupon.code, discount: result.discount }))
      .catch(() => active && setCoupon(null))
    return () => {
      active = false
    }
  }, [totals.subtotal]) // eslint-disable-line react-hooks/exhaustive-deps

  const cartCount = cart.reduce((sum, line) => sum + line.qty, 0)
  const orderId = path.startsWith('/order/') ? decodeURIComponent(path.slice('/order/'.length)) : ''
  const foodId = path.startsWith('/food/') ? decodeURIComponent(path.slice('/food/'.length)) : ''

  const signOut = () => {
    setToken('')
    setUser(null)
    setWishlist([])
    flash('Signed out')
    navigate('/')
  }

  const onAuth = (nextUser) => {
    setUser(nextUser)
    setWishlist(nextUser.wishlist || [])
    flash(`Welcome, ${nextUser.name.split(' ')[0]}`)
  }

  const pages = {
    '/': () => (
      <Home
        menu={menu}
        navigate={navigate}
        onAdd={addToCart}
        wishlist={wishlist}
        onWish={toggleWish}
        location={location}
        onLocation={setLocation}
      />
    ),
    '/menu': () => (
      <MenuPage
        menu={menu}
        navigate={navigate}
        query={query}
        setQuery={setQuery}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        wishlist={wishlist}
        onWish={toggleWish}
        onAdd={addToCart}
      />
    ),
    '/restaurants': () => <Restaurants restaurants={menu.outlets} navigate={navigate} />,
    '/offers': () => <Offers coupons={menu.coupons} testimonials={menu.testimonials} navigate={navigate} />,
    '/about': () => <About settings={menu.settings} navigate={navigate} />,
    '/contact': () => <Contact settings={menu.settings} outlets={menu.outlets} />,
    '/cart': () => (
      <CartPage
        lines={cart}
        settings={menu.settings}
        coupon={coupon}
        setCoupon={setCoupon}
        totals={totals}
        onChangeQty={changeQty}
        onRemove={removeLine}
        navigate={navigate}
      />
    ),
    '/checkout': () => (
      <Checkout
        lines={cart}
        settings={menu.settings}
        payment={menu.payment}
        coupon={coupon}
        setCoupon={setCoupon}
        totals={totals}
        user={user}
        navigate={navigate}
        onPlaced={() => {
          setCart([])
          setCoupon(null)
          setCartOpen(false)
        }}
      />
    ),
    '/track': () => <TrackOrder navigate={navigate} initial={params.get('order') || ''} />,
    '/login': () => <Auth mode="login" navigate={navigate} onAuth={onAuth} />,
    '/signup': () => <Auth mode="signup" navigate={navigate} onAuth={onAuth} />,
    '/account': () =>
      user ? (
        <Account
          tab={params.get('tab') || 'profile'}
          setTab={(tab) => navigate(`/account?tab=${tab}`)}
          user={user}
          navigate={navigate}
          menu={menu}
          onAdd={addToCart}
          onWish={toggleWish}
          wishlist={wishlist}
          onUser={setUser}
        />
      ) : (
        <Auth mode="login" navigate={navigate} onAuth={onAuth} />
      ),
    '/privacy': () => <Legal page="privacy" settings={menu.settings} navigate={navigate} />,
    '/terms': () => <Legal page="terms" settings={menu.settings} navigate={navigate} />,
    '/refund': () => <Legal page="refund" settings={menu.settings} navigate={navigate} />,
  }

  const hideChrome = ['/login', '/signup'].includes(path)
  let page = pages[path]?.()

  if (!page && foodId) {
    page = (
      <FoodDetail
        id={foodId}
        navigate={navigate}
        onAdd={addToCart}
        wishlist={wishlist}
        onWish={toggleWish}
      />
    )
  }
  if (!page && orderId) {
    page = <OrderView orderId={orderId} navigate={navigate} settings={settings} />
  }

  if (menu && !page) {
    page = (
      <div className="page-status">
        <h1 className="serif">Page not found</h1>
        <p className="muted">The page you were looking for has been cleared from the table.</p>
        <button className="btn" type="button" onClick={() => navigate('/')}>Back to home</button>
      </div>
    )
  }

  return (
    <>
      {!hideChrome && (
        <Header
          cartCount={cartCount}
          onCart={() => setCartOpen(true)}
          navigate={navigate}
          path={path}
          query={query}
          onSearch={setQuery}
          outlets={menu?.outlets || []}
          location={location}
          onLocation={setLocation}
          user={user}
          onLogout={signOut}
        />
      )}

      {loading && (
        <div className="page-status" role="status">
          <span className="spinner" aria-hidden="true" />
          <p>Setting the table…</p>
        </div>
      )}

      {error && !loading && (
        <div className="page-status" role="alert">
          <strong>We couldn’t load the menu.</strong>
          <p>{error}</p>
          <button className="btn" type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
        </div>
      )}

      {menu && !loading && (
        <>
          {page}
          {!hideChrome && <Footer settings={menu.settings} payment={menu.payment} navigate={navigate} />}
        </>
      )}

      <CartDrawer
        open={cartOpen}
        lines={cart}
        onClose={() => setCartOpen(false)}
        onChangeQty={changeQty}
        onCheckout={() => {
          setCartOpen(false)
          navigate('/checkout')
        }}
        navigate={navigate}
      />

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}
