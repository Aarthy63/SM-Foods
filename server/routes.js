import express from 'express'
import { randomUUID } from 'node:crypto'
import {
  adminIdentity,
  checkCredentials,
  createToken,
  hashPassword,
  optionalSession,
  requireAdmin,
  requireCustomer,
  requirePartner,
  verifyPassword,
} from './auth.js'
import { createRazorpayOrder, paymentConfig, paymentMode, verifySignature } from './payment.js'
import {
  createCategory,
  createOrder,
  createProduct,
  deleteCategory,
  deleteDoc,
  deleteProduct,
  findCoupon,
  findDoc,
  getAddons,
  getCoupons,
  getMenu,
  getOrder,
  getProduct,
  getSettings,
  insertDoc,
  listDocs,
  listOrders,
  ordersForCustomer,
  updateCategory,
  updateDoc,
  updateOrder,
  updateProduct,
  updateSettings,
} from './store.js'

const router = express.Router()
const wrap = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
const round = (value) => Math.round(value * 100) / 100
const now = () => new Date().toISOString()
const ORDER_STATUSES = ['placed', 'confirmed', 'preparing', 'ready', 'out-for-delivery', 'delivered', 'cancelled']
const ACTIVE_STATUSES = ['placed', 'confirmed', 'preparing', 'ready', 'out-for-delivery']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[0-9+\-\s()]{8,16}$/

const bad = (res, status, error) => res.status(status).json({ error })

router.get('/health', (_req, res) => res.json({ ok: true }))

/* ---------------------------------------------------------------- catalogue */

router.get('/menu', wrap(async (_req, res) => {
  const [{ categories, products, settings }, addons, coupons, outlets, testimonials] = await Promise.all([
    getMenu(),
    getAddons(),
    getCoupons({ activeOnly: true }),
    listDocs('outlets'),
    listDocs('testimonials'),
  ])
  res.set('Cache-Control', 'no-store')
  res.json({ categories, products, settings, addons, coupons, outlets, testimonials, payment: paymentConfig() })
}))

router.get('/products/:id', wrap(async (req, res) => {
  const product = await getProduct(req.params.id)
  if (!product) return bad(res, 404, 'That dish is no longer on the menu.')
  const [{ products, categories }, reviews, addons] = await Promise.all([
    getMenu(),
    listDocs('reviews'),
    getAddons(),
  ])
  res.json({
    product,
    reviews: reviews.filter((review) => review.productId === product.id),
    addons,
    category: categories.find((category) => category.id === product.categoryId) || null,
    related: products
      .filter((item) => item.categoryId === product.categoryId && item.id !== product.id)
      .slice(0, 4),
  })
}))

router.get('/restaurants', wrap(async (_req, res) => {
  const outlets = await listDocs('outlets')
  res.json({ restaurants: outlets })
}))

router.get('/offers', wrap(async (_req, res) => {
  const [coupons, testimonials] = await Promise.all([getCoupons({ activeOnly: true }), listDocs('testimonials')])
  res.json({ coupons, testimonials })
}))

router.post('/coupons/validate', wrap(async (req, res) => {
  const subtotal = Number(req.body?.subtotal) || 0
  const coupon = await findCoupon(req.body?.code)
  if (!coupon) return bad(res, 404, 'That coupon code is not valid.')
  const result = priceCoupon(coupon, subtotal)
  if (result.error) return bad(res, 400, result.error)
  res.json({ coupon: publicCoupon(coupon), discount: result.discount })
}))

function publicCoupon({ code, type, value, maxDiscount, minOrder, description, expiresAt }) {
  return { code, type, value, maxDiscount, minOrder, description, expiresAt }
}

function priceCoupon(coupon, subtotal) {
  if (!coupon || !coupon.active) return { error: 'That coupon is no longer active.' }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date(new Date().toDateString())) {
    return { error: 'That coupon has expired.' }
  }
  if (subtotal < Number(coupon.minOrder || 0)) {
    return { error: `Add ₹${Math.ceil(Number(coupon.minOrder) - subtotal)} more to use ${coupon.code}.` }
  }
  const raw = coupon.type === 'flat' ? Number(coupon.value) : (subtotal * Number(coupon.value)) / 100
  const capped = coupon.maxDiscount ? Math.min(raw, Number(coupon.maxDiscount)) : raw
  return { discount: round(Math.min(capped, subtotal)) }
}

/* ------------------------------------------------------------------ orders */

router.post('/orders', optionalSession, wrap(async (req, res) => {
  const settings = await getSettings()
  if (!settings.restaurantOpen) return bad(res, 409, 'We are closed right now. Please order during opening hours.')

  const {
    items,
    customer = {},
    type = 'delivery',
    paymentMethod = 'razorpay',
    note = '',
    couponCode = '',
    address = null,
    slot = 'asap',
    instructions = '',
    outletId = '',
  } = req.body || {}

  if (!Array.isArray(items) || items.length === 0) return bad(res, 400, 'Your cart is empty.')
  if (items.length > 50) return bad(res, 400, 'Too many items in one order.')
  if (!['delivery', 'pickup'].includes(type)) return bad(res, 400, 'Choose delivery or pickup.')
  if (!['razorpay', 'upi', 'card', 'netbanking', 'cod'].includes(paymentMethod)) {
    return bad(res, 400, 'Choose a valid payment method.')
  }

  const name = String(customer.name || '').trim()
  const phone = String(customer.phone || '').trim()
  const email = String(customer.email || '').trim()
  const line1 = String(address?.line || customer.address || '').trim()

  if (name.length < 2) return bad(res, 400, 'Please enter your name.')
  if (!PHONE_RE.test(phone)) return bad(res, 400, 'Please enter a valid phone number.')
  if (type === 'delivery' && line1.length < 10) return bad(res, 400, 'Please enter a complete delivery address.')
  if (email && !EMAIL_RE.test(email)) return bad(res, 400, 'Please enter a valid email address.')

  const [{ products }, addons] = await Promise.all([getMenu(), getAddons()])
  const byId = new Map(products.map((product) => [product.id, product]))
  const addonById = new Map(addons.map((addon) => [addon.id, addon]))
  const lines = []

  for (const entry of items) {
    const product = byId.get(String(entry?.productId))
    const qty = Number(entry?.qty)
    if (!product) return bad(res, 400, 'One of the dishes is no longer on the menu.')
    if (!product.available) return bad(res, 409, `${product.name} is sold out right now.`)
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) return bad(res, 400, 'Each dish needs a quantity between 1 and 20.')

    const sizeDelta = Number(entry?.sizeDelta) || 0
    const chosenAddons = Array.isArray(entry?.addons)
      ? entry.addons
          .map((id) => addonById.get(String(id)))
          .filter(Boolean)
          .map((addon) => ({ id: addon.id, label: addon.label, price: addon.price }))
      : []
    const addonTotal = chosenAddons.reduce((sum, addon) => sum + addon.price, 0)
    const unit = round(Math.max(1, product.price + sizeDelta + addonTotal))

    lines.push({
      productId: product.id,
      name: product.name,
      image: product.image,
      veg: Boolean(product.veg),
      size: String(entry?.sizeLabel || ''),
      addons: chosenAddons,
      note: String(entry?.note || '').slice(0, 200),
      unitPrice: unit,
      price: unit,
      qty,
      lineTotal: round(unit * qty),
    })
  }

  const subtotal = round(lines.reduce((sum, line) => sum + line.lineTotal, 0))
  if (subtotal < Number(settings.minOrder || 0)) {
    return bad(res, 400, `Minimum order value is ₹${settings.minOrder}.`)
  }

  let coupon = null
  let discount = 0
  if (couponCode) {
    const found = await findCoupon(couponCode)
    const priced = priceCoupon(found, subtotal)
    if (priced.error) return bad(res, 400, priced.error)
    coupon = { code: found.code, description: found.description }
    discount = priced.discount
  }

  const deliveryFee = type === 'pickup' || subtotal >= settings.freeDeliveryAbove ? 0 : settings.deliveryFee
  const tax = round(((subtotal - discount) * settings.taxPercent) / 100)
  const total = round(subtotal - discount + deliveryFee + tax)

  const stamp = now().slice(0, 10).replaceAll('-', '')
  const order = {
    id: randomUUID(),
    orderNo: `SM${stamp}-${randomUUID().slice(0, 4).toUpperCase()}`,
    customerId: req.session?.role === 'customer' ? req.session.sub : '',
    items: lines,
    subtotal,
    discount,
    coupon,
    deliveryFee,
    tax,
    total,
    customer: { name, phone, email, address: type === 'delivery' ? line1 : '', notes: String(note || '').trim().slice(0, 300) },
    address:
      type === 'delivery'
        ? {
            label: String(address?.label || 'Home').slice(0, 40),
            line: line1,
            area: String(address?.area || '').slice(0, 80),
            city: String(address?.city || 'Hyderabad').slice(0, 60),
            pincode: String(address?.pincode || '').slice(0, 10),
          }
        : null,
    outletId: String(outletId || settings.outlet || ''),
    type,
    slot: String(slot || 'asap').slice(0, 40),
    instructions: String(instructions || note || '').trim().slice(0, 240),
    paymentMethod,
    paymentStatus: 'pending',
    paymentRef: '',
    status: 'placed',
    partner: null,
    note: String(note || '').trim().slice(0, 300),
    timeline: [{ status: 'placed', at: now() }],
    createdAt: now(),
  }

  await createOrder(order)
  res.status(201).json({ order })
}))

router.get('/orders/:key', wrap(async (req, res) => {
  const order = await getOrder(req.params.key)
  if (!order) return bad(res, 404, 'No order found with that number.')
  res.set('Cache-Control', 'no-store')
  res.json({ order })
}))

router.post('/orders/:id/cancel', wrap(async (req, res) => {
  const order = await getOrder(req.params.id)
  if (!order) return bad(res, 404, 'Order not found.')
  if (!['placed', 'confirmed'].includes(order.status)) {
    return bad(res, 409, 'This order is already being prepared. Call the kitchen to change it.')
  }
  const phone = String(req.body?.phone || '').trim()
  if (phone && phone.replace(/\D/g, '') !== String(order.customer?.phone || '').replace(/\D/g, '')) {
    return bad(res, 403, 'That phone number does not match the order.')
  }
  const updated = await updateOrder(order.id, {
    status: 'cancelled',
    paymentStatus: order.paymentStatus === 'paid' ? 'refunded' : order.paymentStatus,
    timeline: [...(order.timeline || []), { status: 'cancelled', at: now() }],
  })
  res.json({ order: updated })
}))

/* ------------------------------------------------------------ payment gateway */

router.post('/payments/razorpay/order', wrap(async (req, res) => {
  if (paymentMode() !== 'razorpay') {
    return bad(res, 409, 'Razorpay keys are not configured on the server.')
  }
  const order = await getOrder(req.body?.orderId)
  if (!order) return bad(res, 404, 'Order not found.')
  if (order.paymentStatus === 'paid') return bad(res, 409, 'This order is already paid.')

  try {
    const razorpayOrder = await createRazorpayOrder(order)
    await updateOrder(order.id, { paymentRef: razorpayOrder.id })
    res.json({
      keyId: paymentConfig().keyId,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency || 'INR',
      orderNo: order.orderNo,
    })
  } catch (error) {
    console.error('[payment] razorpay order failed:', error.message)
    return bad(res, 502, `Payment could not be started: ${error.message}`)
  }
}))

router.post('/payments/razorpay/verify', wrap(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {}
  const order = await getOrder(orderId)
  if (!order) return bad(res, 404, 'Order not found.')
  if (order.paymentStatus === 'paid') return res.json({ order })

  if (!verifySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature })) {
    console.warn('[payment] signature mismatch for order', order.orderNo)
    return bad(res, 400, 'Payment verification failed. No money has been captured by this site.')
  }
  if (order.paymentRef && order.paymentRef !== razorpay_order_id) {
    return bad(res, 400, 'This payment does not match the order.')
  }

  const updated = await updateOrder(order.id, {
    paymentStatus: 'paid',
    paymentRef: razorpay_payment_id,
    status: order.status === 'placed' ? 'confirmed' : order.status,
    timeline: [...(order.timeline || []), { status: 'paid', at: now() }],
  })
  res.json({ order: updated })
}))

// Demo checkout only works while Razorpay keys are absent, so a real deployment
// can never be marked paid without a verified Razorpay signature.
router.post('/payments/demo', wrap(async (req, res) => {
  if (paymentMode() === 'razorpay') return bad(res, 409, 'Demo payments are disabled once Razorpay is configured.')
  const order = await getOrder(req.body?.orderId)
  if (!order) return bad(res, 404, 'Order not found.')
  if (order.paymentStatus === 'paid') return res.json({ order })

  const method = ['upi', 'card', 'netbanking'].includes(req.body?.method) ? req.body.method : 'upi'
  const updated = await updateOrder(order.id, {
    paymentStatus: 'paid',
    paymentRef: `demo_${method}_${randomUUID().slice(0, 8)}`,
    status: order.status === 'placed' ? 'confirmed' : order.status,
    timeline: [...(order.timeline || []), { status: 'paid', at: now() }],
  })
  res.json({ order: updated })
}))

/* --------------------------------------------------------------- customers */

function publicUser(user) {
  const { passwordHash, ...rest } = user
  return rest
}

router.post('/customer/register', wrap(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim().toLowerCase()
  const phone = String(req.body?.phone || '').trim()
  const password = String(req.body?.password || '')

  if (name.length < 2) return bad(res, 400, 'Please enter your full name.')
  if (!EMAIL_RE.test(email)) return bad(res, 400, 'Please enter a valid email address.')
  if (!PHONE_RE.test(phone)) return bad(res, 400, 'Please enter a valid mobile number.')
  if (password.length < 6) return bad(res, 400, 'Password must be at least 6 characters.')

  if (await findDoc('users', 'email', email)) {
    return bad(res, 409, 'An account with this email already exists. Try signing in.')
  }

  const user = {
    id: `u-${randomUUID().slice(0, 8)}`,
    name,
    email,
    phone,
    passwordHash: hashPassword(password),
    blocked: false,
    addresses: [],
    wishlist: [],
    createdAt: now(),
  }
  await insertDoc('users', user)
  res.status(201).json({
    token: createToken({ sub: user.id, role: 'customer', email, name }),
    user: publicUser(user),
  })
}))

router.post('/customer/login', wrap(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  const user = await findDoc('users', 'email', email)
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return bad(res, 401, 'Email or password is incorrect.')
  }
  if (user.blocked) return bad(res, 403, 'This account has been blocked. Please contact support.')
  res.json({ token: createToken({ sub: user.id, role: 'customer', email: user.email, name: user.name }), user: publicUser(user) })
}))

router.get('/customer/me', requireCustomer, wrap(async (req, res) => {
  const user = await findDoc('users', 'id', req.session.sub)
  if (!user) return bad(res, 404, 'Account not found.')
  const orders = await ordersForCustomer(user.id)
  res.set('Cache-Control', 'no-store')
  res.json({
    user: publicUser(user),
    orders: orders.slice(0, 30),
    coupons: await getCoupons({ activeOnly: true }),
  })
}))

router.patch('/customer/profile', requireCustomer, wrap(async (req, res) => {
  const user = await findDoc('users', 'id', req.session.sub)
  if (!user) return bad(res, 404, 'Account not found.')
  const patch = {}
  if (req.body?.name !== undefined) {
    if (String(req.body.name).trim().length < 2) return bad(res, 400, 'Please enter your full name.')
    patch.name = String(req.body.name).trim()
  }
  if (req.body?.phone !== undefined) {
    if (!PHONE_RE.test(String(req.body.phone))) return bad(res, 400, 'Please enter a valid mobile number.')
    patch.phone = String(req.body.phone).trim()
  }
  if (req.body?.email !== undefined) {
    const email = String(req.body.email).trim().toLowerCase()
    if (!EMAIL_RE.test(email)) return bad(res, 400, 'Please enter a valid email address.')
    const clash = await findDoc('users', 'email', email)
    if (clash && clash.id !== user.id) return bad(res, 409, 'That email is already in use.')
    patch.email = email
  }
  const updated = await updateDoc('users', user.id, patch)
  res.json({ user: publicUser(updated) })
}))

router.post('/customer/password', requireCustomer, wrap(async (req, res) => {
  const user = await findDoc('users', 'id', req.session.sub)
  if (!user) return bad(res, 404, 'Account not found.')
  if (!verifyPassword(String(req.body?.current || ''), user.passwordHash)) {
    return bad(res, 400, 'Your current password is incorrect.')
  }
  if (String(req.body?.next || '').length < 6) return bad(res, 400, 'New password must be at least 6 characters.')
  await updateDoc('users', user.id, { passwordHash: hashPassword(String(req.body.next)) })
  res.json({ ok: true })
}))

router.post('/customer/addresses', requireCustomer, wrap(async (req, res) => {
  const user = await findDoc('users', 'id', req.session.sub)
  if (!user) return bad(res, 404, 'Account not found.')
  const line = String(req.body?.line || '').trim()
  if (line.length < 10) return bad(res, 400, 'Please enter a complete address.')
  const address = {
    id: `a-${randomUUID().slice(0, 6)}`,
    label: String(req.body?.label || 'Home').slice(0, 20),
    line,
    area: String(req.body?.area || '').trim().slice(0, 80),
    city: String(req.body?.city || 'Hyderabad').trim().slice(0, 60),
    pincode: String(req.body?.pincode || '').trim().slice(0, 10),
  }
  const addresses = [...(user.addresses || []), address].slice(0, 10)
  await updateDoc('users', user.id, { addresses })
  res.status(201).json({ addresses })
}))

router.delete('/customer/addresses/:addressId', requireCustomer, wrap(async (req, res) => {
  const user = await findDoc('users', 'id', req.session.sub)
  if (!user) return bad(res, 404, 'Account not found.')
  const addresses = (user.addresses || []).filter((address) => address.id !== req.params.addressId)
  await updateDoc('users', user.id, { addresses })
  res.json({ addresses })
}))

router.post('/customer/wishlist', requireCustomer, wrap(async (req, res) => {
  const user = await findDoc('users', 'id', req.session.sub)
  if (!user) return bad(res, 404, 'Account not found.')
  const productId = String(req.body?.productId || '')
  if (!(await getProduct(productId))) return bad(res, 404, 'Dish not found.')
  const current = new Set(user.wishlist || [])
  if (current.has(productId)) current.delete(productId)
  else current.add(productId)
  const wishlist = [...current]
  await updateDoc('users', user.id, { wishlist })
  res.json({ wishlist })
}))

router.get('/customer/orders', requireCustomer, wrap(async (req, res) => {
  res.json({ orders: await ordersForCustomer(req.session.sub) })
}))

/* ------------------------------------------------------------------ admin */

router.post('/admin/login', wrap(async (req, res) => {
  if (!checkCredentials(req.body?.email, req.body?.password)) {
    return bad(res, 401, 'Those credentials do not match.')
  }
  res.json({ token: createToken({ sub: 'admin', role: 'admin', email: adminIdentity(), name: 'Owner' }), email: adminIdentity() })
}))

router.get('/admin/session', requireAdmin, (req, res) => res.json({ email: req.session.email }))

router.get('/admin/overview', requireAdmin, wrap(async (_req, res) => {
  const [orders, { products, categories, settings }, users, outlets, coupons] = await Promise.all([
    listOrders(),
    getMenu(),
    listDocs('users'),
    listDocs('outlets'),
    getCoupons(),
  ])
  const active = orders.filter((order) => order.status !== 'cancelled')
  const today = now().slice(0, 10)
  const revenue = round(active.reduce((sum, order) => sum + Number(order.total || 0), 0))

  const series = []
  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
    const dayOrders = active.filter((order) => String(order.createdAt).slice(0, 10) === day)
    series.push({
      day,
      orders: dayOrders.length,
      revenue: round(dayOrders.reduce((sum, order) => sum + Number(order.total || 0), 0)),
    })
  }

  const sold = new Map()
  for (const order of active) {
    for (const item of order.items || []) {
      const entry = sold.get(item.productId) || { name: item.name, qty: 0, revenue: 0 }
      entry.qty += item.qty
      entry.revenue += Number(item.lineTotal || 0)
      sold.set(item.productId, entry)
    }
  }
  const topDishes = [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 5)
  const cancelled = orders.filter((order) => order.status === 'cancelled')

  res.json({
    stats: {
      orders: orders.length,
      todayOrders: active.filter((order) => String(order.createdAt).slice(0, 10) === today).length,
      revenue,
      paidRevenue: round(active.filter((o) => o.paymentStatus === 'paid').reduce((sum, o) => sum + Number(o.total || 0), 0)),
      pending: active.filter((order) => ACTIVE_STATUSES.includes(order.status)).length,
      completed: orders.filter((order) => order.status === 'delivered').length,
      cancelled: cancelled.length,
      customers: users.length,
      products: products.length,
      categories: categories.length,
      outlets: outlets.length,
      partners: (await listDocs('partners')).length,
      coupons: coupons.length,
      avgOrder: active.length ? round(revenue / active.length) : 0,
    },
    series,
    topDishes,
    settings,
    payment: paymentConfig(),
    recent: orders.slice(0, 8),
  })
}))

router.get('/admin/orders', requireAdmin, wrap(async (req, res) => {
  let orders = await listOrders()
  const { status, q } = req.query
  if (status && status !== 'all') orders = orders.filter((order) => order.status === status)
  if (q) {
    const needle = String(q).toLowerCase()
    orders = orders.filter(
      (order) =>
        order.orderNo?.toLowerCase().includes(needle) ||
        order.customer?.name?.toLowerCase().includes(needle) ||
        order.customer?.phone?.includes(needle)
    )
  }
  res.json({ orders })
}))

router.patch('/admin/orders/:id', requireAdmin, wrap(async (req, res) => {
  const order = await getOrder(req.params.id)
  if (!order) return bad(res, 404, 'Order not found.')

  const patch = {}
  if (req.body?.status !== undefined) {
    if (!ORDER_STATUSES.includes(req.body.status)) return bad(res, 400, 'Unknown order status.')
    patch.status = req.body.status
    patch.timeline = [...(order.timeline || []), { status: req.body.status, at: now() }]
  }
  if (req.body?.paymentStatus !== undefined) {
    if (!['pending', 'paid', 'refunded', 'failed'].includes(req.body.paymentStatus)) {
      return bad(res, 400, 'Unknown payment status.')
    }
    patch.paymentStatus = req.body.paymentStatus
  }
  if (req.body?.partnerId !== undefined) {
    if (!req.body.partnerId) patch.partner = null
    else {
      const partner = await findDoc('partners', 'id', String(req.body.partnerId))
      if (!partner) return bad(res, 404, 'Delivery partner not found.')
      patch.partner = { id: partner.id, name: partner.name, phone: partner.phone, vehicle: partner.vehicle }
    }
  }
  res.json({ order: await updateOrder(order.id, patch) })
}))

router.get('/admin/products', requireAdmin, wrap(async (_req, res) => {
  const { products, categories } = await getMenu()
  res.json({ products, categories })
}))

router.post('/admin/products', requireAdmin, wrap(async (req, res) => {
  res.status(201).json({ product: await createProduct(req.body || {}) })
}))

router.patch('/admin/products/:id', requireAdmin, wrap(async (req, res) => {
  const product = await updateProduct(req.params.id, req.body || {})
  if (!product) return bad(res, 404, 'Dish not found.')
  res.json({ product })
}))

router.delete('/admin/products/:id', requireAdmin, wrap(async (req, res) => {
  if (!(await deleteProduct(req.params.id))) return bad(res, 404, 'Dish not found.')
  res.json({ ok: true })
}))

router.get('/admin/categories', requireAdmin, wrap(async (_req, res) => {
  const { categories } = await getMenu()
  res.json({ categories })
}))

router.post('/admin/categories', requireAdmin, wrap(async (req, res) => {
  res.status(201).json({ category: await createCategory(req.body || {}) })
}))

router.patch('/admin/categories/:id', requireAdmin, wrap(async (req, res) => {
  const category = await updateCategory(req.params.id, req.body || {})
  if (!category) return bad(res, 404, 'Category not found.')
  res.json({ category })
}))

router.delete('/admin/categories/:id', requireAdmin, wrap(async (req, res) => {
  if (!(await deleteCategory(req.params.id))) return bad(res, 404, 'Category not found.')
  res.json({ ok: true })
}))

router.get('/admin/customers', requireAdmin, wrap(async (_req, res) => {
  const [users, orders] = await Promise.all([listDocs('users'), listOrders()])
  const customers = users.map((user) => {
    const mine = orders.filter((order) => order.customerId === user.id)
    return {
      ...publicUser(user),
      orderCount: mine.length,
      spend: round(mine.filter((o) => o.status !== 'cancelled').reduce((sum, o) => sum + Number(o.total || 0), 0)),
      lastOrder: mine[0]?.createdAt || '',
    }
  })
  res.json({ customers })
}))

router.patch('/admin/customers/:id', requireAdmin, wrap(async (req, res) => {
  const user = await findDoc('users', 'id', req.params.id)
  if (!user) return bad(res, 404, 'Customer not found.')
  const updated = await updateDoc('users', user.id, { blocked: Boolean(req.body?.blocked) })
  res.json({ customer: publicUser(updated) })
}))

router.get('/admin/coupons', requireAdmin, wrap(async (_req, res) => res.json({ coupons: await getCoupons() })))

router.post('/admin/coupons', requireAdmin, wrap(async (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase()
  if (!/^[A-Z0-9]{4,16}$/.test(code)) return bad(res, 400, 'Coupon code must be 4–16 letters or numbers.')
  if (await findCoupon(code)) return bad(res, 409, 'That coupon code already exists.')
  const coupon = {
    id: `c-${randomUUID().slice(0, 6)}`,
    code,
    type: req.body?.type === 'flat' ? 'flat' : 'percent',
    value: Math.max(1, Number(req.body?.value) || 0),
    maxDiscount: Math.max(0, Number(req.body?.maxDiscount) || 0),
    minOrder: Math.max(0, Number(req.body?.minOrder) || 0),
    active: req.body?.active !== false,
    expiresAt: String(req.body?.expiresAt || '2027-12-31'),
    description: String(req.body?.description || '').slice(0, 120),
  }
  res.status(201).json({ coupon: await insertDoc('coupons', coupon) })
}))

router.patch('/admin/coupons/:code', requireAdmin, wrap(async (req, res) => {
  const coupon = await findCoupon(req.params.code)
  if (!coupon) return bad(res, 404, 'Coupon not found.')
  const patch = {}
  for (const key of ['active']) if (req.body?.[key] !== undefined) patch[key] = Boolean(req.body[key])
  for (const key of ['value', 'maxDiscount', 'minOrder']) {
    if (req.body?.[key] !== undefined) patch[key] = Number(req.body[key])
  }
  for (const key of ['description', 'expiresAt', 'type']) {
    if (req.body?.[key] !== undefined) patch[key] = String(req.body[key])
  }
  res.json({ coupon: await updateDoc('coupons', coupon.id, patch) })
}))

router.delete('/admin/coupons/:code', requireAdmin, wrap(async (req, res) => {
  const coupon = await findCoupon(req.params.code)
  if (!coupon) return bad(res, 404, 'Coupon not found.')
  await deleteDoc('coupons', coupon.id)
  res.json({ ok: true })
}))

router.get('/admin/outlets', requireAdmin, wrap(async (_req, res) => res.json({ outlets: await listDocs('outlets') })))

router.post('/admin/outlets', requireAdmin, wrap(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  if (!name) return bad(res, 400, 'Restaurant name is required.')
  const outlet = {
    id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${randomUUID().slice(0, 4)}`,
    name,
    area: String(req.body?.area || '').trim(),
    image: String(req.body?.image || '/images/hero.jpg'),
    rating: Math.min(5, Number(req.body?.rating) || 4.5),
    reviews: 0,
    deliveryTime: String(req.body?.deliveryTime || '30–35 min'),
    deliveryFee: Math.max(0, Number(req.body?.deliveryFee) || 40),
    cuisines: String(req.body?.cuisines || '').split(',').map((item) => item.trim()).filter(Boolean),
    offer: String(req.body?.offer || '').trim(),
    open: req.body?.open !== false,
    address: String(req.body?.address || '').trim(),
    phone: String(req.body?.phone || '').trim(),
    hours: String(req.body?.hours || '11:00 AM – 11:00 PM'),
  }
  res.status(201).json({ outlet: await insertDoc('outlets', outlet) })
}))

router.patch('/admin/outlets/:id', requireAdmin, wrap(async (req, res) => {
  const outlet = await findDoc('outlets', 'id', req.params.id)
  if (!outlet) return bad(res, 404, 'Restaurant not found.')
  const patch = {}
  for (const key of ['name', 'area', 'image', 'deliveryTime', 'offer', 'address', 'phone', 'hours']) {
    if (req.body?.[key] !== undefined) patch[key] = String(req.body[key]).trim()
  }
  if (req.body?.rating !== undefined) patch.rating = Math.min(5, Number(req.body.rating) || outlet.rating)
  if (req.body?.deliveryFee !== undefined) patch.deliveryFee = Number(req.body.deliveryFee) || 0
  if (req.body?.open !== undefined) patch.open = Boolean(req.body.open)
  if (req.body?.cuisines !== undefined) {
    patch.cuisines = String(req.body.cuisines).split(',').map((item) => item.trim()).filter(Boolean)
  }
  res.json({ outlet: await updateDoc('outlets', outlet.id, patch) })
}))

router.delete('/admin/outlets/:id', requireAdmin, wrap(async (req, res) => {
  if (!(await deleteDoc('outlets', req.params.id))) return bad(res, 404, 'Restaurant not found.')
  res.json({ ok: true })
}))

router.get('/admin/partners', requireAdmin, wrap(async (_req, res) => {
  const partners = await listDocs('partners')
  const orders = await listOrders()
  res.json({
    partners: partners.map(({ passwordHash, ...partner }) => ({
      ...partner,
      deliveries: orders.filter((order) => order.partner?.id === partner.id && order.status === 'delivered').length,
      active: orders.filter((order) => order.partner?.id === partner.id && ACTIVE_STATUSES.includes(order.status)).length,
    })),
  })
}))

router.post('/admin/partners', requireAdmin, wrap(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || 'rider@2026')
  if (name.length < 2) return bad(res, 400, 'Rider name is required.')
  if (!EMAIL_RE.test(email)) return bad(res, 400, 'Enter a valid rider email.')
  if (await findDoc('partners', 'email', email)) return bad(res, 409, 'A rider with that email already exists.')
  const partner = {
    id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomUUID().slice(0, 4)}`,
    name,
    email,
    phone: String(req.body?.phone || '').trim(),
    passwordHash: hashPassword(password),
    vehicle: String(req.body?.vehicle || 'Bike').trim(),
    rating: 4.5,
    status: 'available',
  }
  await insertDoc('partners', partner)
  res.status(201).json({ partner: { ...partner, passwordHash: undefined } })
}))

router.patch('/admin/partners/:id', requireAdmin, wrap(async (req, res) => {
  const partner = await findDoc('partners', 'id', req.params.id)
  if (!partner) return bad(res, 404, 'Rider not found.')
  const patch = {}
  for (const key of ['name', 'phone', 'vehicle', 'status']) if (req.body?.[key] !== undefined) patch[key] = String(req.body[key])
  if (req.body?.password) patch.passwordHash = hashPassword(String(req.body.password))
  const updated = await updateDoc('partners', partner.id, patch)
  res.json({ partner: { ...updated, passwordHash: undefined } })
}))

router.get('/admin/payments', requireAdmin, wrap(async (_req, res) => {
  const orders = await listOrders()
  const paid = orders.filter((order) => order.paymentStatus === 'paid')
  const refunded = orders.filter((order) => order.paymentStatus === 'refunded')
  res.json({
    summary: {
      total: round(paid.reduce((sum, order) => sum + Number(order.total || 0), 0)),
      paid: paid.length,
      pending: orders.filter((order) => order.paymentStatus === 'pending').length,
      refunded: round(refunded.reduce((sum, order) => sum + Number(order.total || 0), 0)),
      refundCount: refunded.length,
      cod: orders.filter((order) => order.paymentMethod === 'cod').length,
      online: orders.filter((order) => order.paymentMethod !== 'cod').length,
    },
    transactions: orders
      .filter((order) => order.paymentRef || order.paymentStatus !== 'pending')
      .slice(0, 60)
      .map((order) => ({
        id: order.id,
        orderNo: order.orderNo,
        customer: order.customer?.name || '',
        method: order.paymentMethod,
        status: order.paymentStatus,
        ref: order.paymentRef,
        total: order.total,
        at: order.createdAt,
      })),
    mode: paymentConfig().mode,
  })
}))

router.get('/admin/reports', requireAdmin, wrap(async (req, res) => {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 7))
  const orders = (await listOrders()).filter((order) => order.status !== 'cancelled')
  const series = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
    const dayOrders = orders.filter((order) => String(order.createdAt).slice(0, 10) === day)
    series.push({
      day,
      orders: dayOrders.length,
      revenue: round(dayOrders.reduce((sum, order) => sum + Number(order.total || 0), 0)),
      tax: round(dayOrders.reduce((sum, order) => sum + Number(order.tax || 0), 0)),
      discount: round(dayOrders.reduce((sum, order) => sum + Number(order.discount || 0), 0)),
    })
  }
  const byType = ['delivery', 'pickup'].map((type) => ({
    type,
    orders: orders.filter((order) => order.type === type).length,
  }))
  res.json({ series, byType, orders: orders.slice(0, 40) })
}))

router.get('/admin/settings', requireAdmin, wrap(async (_req, res) => {
  res.json({ settings: await getSettings(), payment: paymentConfig() })
}))

router.patch('/admin/settings', requireAdmin, wrap(async (req, res) => {
  res.json({ settings: await updateSettings(req.body || {}), payment: paymentConfig() })
}))

/* -------------------------------------------------------- delivery partners */

router.post('/partner/login', wrap(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const partner = await findDoc('partners', 'email', email)
  if (!partner || !verifyPassword(String(req.body?.password || ''), partner.passwordHash)) {
    return bad(res, 401, 'Email or password is incorrect.')
  }
  res.json({
    token: createToken({ sub: partner.id, role: 'partner', email: partner.email, name: partner.name }),
    partner: { id: partner.id, name: partner.name, email: partner.email, phone: partner.phone, vehicle: partner.vehicle, rating: partner.rating, status: partner.status },
  })
}))

router.get('/partner/me', requirePartner, wrap(async (req, res) => {
  const partner = await findDoc('partners', 'id', req.session.sub)
  if (!partner) return bad(res, 404, 'Rider not found.')
  const orders = await listOrders()
  const mine = orders.filter((order) => order.partner?.id === partner.id)
  const delivered = mine.filter((order) => order.status === 'delivered')
  res.json({
    partner: { ...partner, passwordHash: undefined },
    stats: {
      deliveries: delivered.length,
      active: mine.filter((order) => ACTIVE_STATUSES.includes(order.status)).length,
      earnings: round(delivered.reduce((sum, order) => sum + 40 + Number(order.total || 0) * 0.03, 0)),
      today: delivered.filter((order) => String(order.createdAt).slice(0, 10) === now().slice(0, 10)).length,
    },
    history: mine.filter((order) => order.status === 'delivered').slice(0, 20),
  })
}))

router.patch('/partner/status', requirePartner, wrap(async (req, res) => {
  const status = ['available', 'busy', 'off'].includes(req.body?.status) ? req.body.status : 'available'
  const partner = await updateDoc('partners', req.session.sub, { status })
  res.json({ partner: { ...partner, passwordHash: undefined } })
}))

router.get('/partner/deliveries', requirePartner, wrap(async (req, res) => {
  const orders = await listOrders()
  const pool = orders.filter(
    (order) =>
      ['confirmed', 'preparing', 'ready'].includes(order.status) &&
      !order.partner &&
      order.type === 'delivery'
  )
  const mine = orders.filter((order) => order.partner?.id === req.session.sub && order.status !== 'delivered')
  res.json({ available: pool, active: mine })
}))

router.post('/partner/orders/:id/accept', requirePartner, wrap(async (req, res) => {
  const partner = await findDoc('partners', 'id', req.session.sub)
  if (!partner) return bad(res, 404, 'Rider not found.')
  const order = await getOrder(req.params.id)
  if (!order) return bad(res, 404, 'Order not found.')
  if (order.partner) return bad(res, 409, 'Another rider has already accepted this order.')
  const updated = await updateOrder(order.id, {
    partner: { id: partner.id, name: partner.name, phone: partner.phone, vehicle: partner.vehicle },
    timeline: [...(order.timeline || []), { status: 'assigned', at: now() }],
  })
  res.json({ order: updated })
}))

router.patch('/partner/orders/:id', requirePartner, wrap(async (req, res) => {
  const order = await getOrder(req.params.id)
  if (!order) return bad(res, 404, 'Order not found.')
  if (order.partner?.id !== req.session.sub) return bad(res, 403, 'This order is not assigned to you.')

  const action = String(req.body?.action || '')
  const next = { picked: 'out-for-delivery', delivered: 'delivered', rejected: null }[action]
  if (action === 'rejected') {
    const updated = await updateOrder(order.id, { partner: null, timeline: [...(order.timeline || []), { status: 'reassigned', at: now() }] })
    return res.json({ order: updated })
  }
  if (!next) return bad(res, 400, 'Unknown delivery action.')
  const updated = await updateOrder(order.id, {
    status: next,
    timeline: [...(order.timeline || []), { status: next, at: now() }],
    ...(next === 'delivered' && order.paymentMethod === 'cod' ? { paymentStatus: 'paid' } : {}),
  })
  res.json({ order: updated })
}))

/* --------------------------------------------------------------- errors */

router.use((_req, res) => res.status(404).json({ error: 'Not found' }))

router.use((error, _req, res, _next) => {
  console.error('[api]', error)
  res.status(error.status || 500).json({ error: error.status ? error.message : 'Something went wrong on the server.' })
})

export default router
