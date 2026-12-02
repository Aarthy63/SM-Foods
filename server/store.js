import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { mongoReady } from './db.js'
import { seedData } from './seed.js'
import { Category, Coupon, Order, Outlet, Partner, Product, Review, Settings, User } from './models.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const storeFile = path.join(here, 'data', 'store.json')
const clone = (value) => JSON.parse(JSON.stringify(value))
const clean = ({ _id, __v, ...rest }) => rest

let cache = null

function local() {
  if (cache) return cache
  try {
    cache = JSON.parse(fs.readFileSync(storeFile, 'utf8'))
  } catch {
    cache = clone(seedData)
    persist()
  }
  for (const key of ['categories', 'products', 'coupons', 'outlets', 'partners', 'testimonials', 'reviews', 'users', 'orders']) {
    cache[key] ||= clone(seedData[key] || [])
  }
  cache.settings ||= clone(seedData.settings)
  cache.addons ||= clone(seedData.addons)
  return cache
}

function persist() {
  fs.mkdirSync(path.dirname(storeFile), { recursive: true })
  fs.writeFileSync(storeFile, JSON.stringify(cache, null, 2))
}

const slug = (value, fallback = 'item') => {
  const base = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  return base || fallback
}

const uniqueId = (value) => `${slug(value)}-${randomUUID().slice(0, 6)}`

/* ------------------------------------------------------------------- menu */

export async function getMenu() {
  if (mongoReady()) {
    const [categories, products, settings] = await Promise.all([
      Category.find({}).sort({ order: 1 }).lean(),
      Product.find({}).sort({ order: 1 }).lean(),
      getSettings(),
    ])
    return { categories: categories.map(clean), products: products.map(clean), settings }
  }
  const db = local()
  return {
    categories: [...db.categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    products: [...db.products],
    settings: db.settings,
  }
}

export async function getProducts() {
  const { products } = await getMenu()
  return products
}

export async function getProduct(id) {
  const { products } = await getMenu()
  return products.find((product) => product.id === id) || null
}

export async function createProduct(input) {
  const { products, categories } = await getMenu()
  const price = Number(input.price)
  if (!input.name?.trim()) throw badRequest('Dish name is required')
  if (!Number.isFinite(price) || price <= 0) throw badRequest('Price must be greater than zero')
  if (!categories.some((category) => category.id === input.categoryId)) throw badRequest('Choose a valid category')

  const product = {
    id: uniqueId(input.name),
    name: String(input.name).trim(),
    categoryId: input.categoryId,
    price: Math.round(price),
    description: String(input.description || '').trim(),
    veg: Boolean(input.veg),
    image: String(input.image || '').trim(),
    available: input.available !== false,
    featured: Boolean(input.featured),
    order: products.length + 1,
    rating: Number(input.rating) || 4.5,
    reviews: 0,
    discount: Math.max(0, Math.min(80, Number(input.discount) || 0)),
    tags: Array.isArray(input.tags) ? input.tags.slice(0, 4) : [],
    spice: Math.max(0, Math.min(3, Number(input.spice) || 0)),
    sizes: Array.isArray(input.sizes) ? input.sizes : [],
    prepTime: Number(input.prepTime) || 15,
    calories: Number(input.calories) || 0,
  }

  if (mongoReady()) await Product.create(product)
  else {
    local().products.push(product)
    persist()
  }
  return product
}

export async function updateProduct(id, patch) {
  const allowed = {}
  if (patch.name !== undefined) {
    if (!String(patch.name).trim()) throw badRequest('Dish name cannot be empty')
    allowed.name = String(patch.name).trim()
  }
  if (patch.price !== undefined) {
    const price = Number(patch.price)
    if (!Number.isFinite(price) || price <= 0) throw badRequest('Price must be greater than zero')
    allowed.price = Math.round(price)
  }
  if (patch.categoryId !== undefined) {
    const { categories } = await getMenu()
    if (!categories.some((category) => category.id === patch.categoryId)) throw badRequest('Choose a valid category')
    allowed.categoryId = patch.categoryId
  }
  if (patch.description !== undefined) allowed.description = String(patch.description).trim()
  if (patch.veg !== undefined) allowed.veg = Boolean(patch.veg)
  if (patch.image !== undefined) allowed.image = String(patch.image).trim()
  if (patch.available !== undefined) allowed.available = Boolean(patch.available)
  if (patch.featured !== undefined) allowed.featured = Boolean(patch.featured)
  if (patch.discount !== undefined) allowed.discount = Math.max(0, Math.min(80, Number(patch.discount) || 0))
  if (patch.tags !== undefined) allowed.tags = Array.isArray(patch.tags) ? patch.tags.slice(0, 4) : []
  if (patch.spice !== undefined) allowed.spice = Math.max(0, Math.min(3, Number(patch.spice) || 0))
  if (patch.sizes !== undefined) allowed.sizes = Array.isArray(patch.sizes) ? patch.sizes : []
  if (patch.prepTime !== undefined) allowed.prepTime = Math.max(1, Number(patch.prepTime) || 15)

  if (mongoReady()) {
    const updated = await Product.findOneAndUpdate({ id }, { $set: allowed }, { new: true }).lean()
    if (!updated) return null
    return clean(updated)
  }
  const product = local().products.find((item) => item.id === id)
  if (!product) return null
  Object.assign(product, allowed)
  persist()
  return product
}

export async function deleteProduct(id) {
  if (mongoReady()) {
    const result = await Product.deleteOne({ id })
    return result.deletedCount > 0
  }
  const db = local()
  const before = db.products.length
  db.products = db.products.filter((product) => product.id !== id)
  persist()
  return db.products.length < before
}

export async function createCategory(input) {
  const name = String(input.name || '').trim()
  if (!name) throw badRequest('Category name is required')
  const { categories } = await getMenu()
  const category = {
    id: slug(name, `category-${randomUUID().slice(0, 6)}`),
    name,
    tagline: String(input.tagline || '').trim(),
    image: String(input.image || '').trim(),
    icon: String(input.icon || '').trim(),
    order: categories.length + 1,
  }
  if (categories.some((item) => item.id === category.id)) throw badRequest('That category already exists')

  if (mongoReady()) await Category.create(category)
  else {
    local().categories.push(category)
    persist()
  }
  return category
}

export async function updateCategory(id, patch) {
  const allowed = {}
  for (const key of ['name', 'tagline', 'image', 'icon']) {
    if (patch[key] !== undefined) allowed[key] = String(patch[key]).trim()
  }
  if (mongoReady()) {
    const updated = await Category.findOneAndUpdate({ id }, { $set: allowed }, { new: true }).lean()
    return updated ? clean(updated) : null
  }
  const category = local().categories.find((item) => item.id === id)
  if (!category) return null
  Object.assign(category, allowed)
  persist()
  return category
}

export async function deleteCategory(id) {
  const { products } = await getMenu()
  if (products.some((product) => product.categoryId === id)) {
    throw badRequest('Move or delete the dishes in this category first')
  }
  if (mongoReady()) {
    const result = await Category.deleteOne({ id })
    return result.deletedCount > 0
  }
  const db = local()
  const before = db.categories.length
  db.categories = db.categories.filter((category) => category.id !== id)
  persist()
  return db.categories.length < before
}

/* ------------------------------------------------------- simple collections */

const MODEL_BY_NAME = {
  users: User,
  coupons: Coupon,
  outlets: Outlet,
  partners: Partner,
  reviews: Review,
}

export async function listDocs(name) {
  if (mongoReady()) {
    const docs = await MODEL_BY_NAME[name].find({}).lean()
    return docs.map(clean)
  }
  return [...(local()[name] || [])]
}

export async function findDoc(name, field, value) {
  if (mongoReady()) {
    const doc = await MODEL_BY_NAME[name].findOne({ [field]: value }).lean()
    return doc ? clean(doc) : null
  }
  return (local()[name] || []).find((doc) => doc[field] === value) || null
}

export async function insertDoc(name, doc) {
  if (mongoReady()) {
    await MODEL_BY_NAME[name].create(doc)
    return doc
  }
  local()[name].push(doc)
  persist()
  return doc
}

export async function updateDoc(name, id, patch) {
  if (mongoReady()) {
    const updated = await MODEL_BY_NAME[name].findOneAndUpdate({ id }, { $set: patch }, { new: true }).lean()
    return updated ? clean(updated) : null
  }
  const doc = (local()[name] || []).find((item) => item.id === id)
  if (!doc) return null
  Object.assign(doc, patch)
  persist()
  return doc
}

export async function deleteDoc(name, id) {
  if (mongoReady()) {
    const result = await MODEL_BY_NAME[name].deleteOne({ id })
    return result.deletedCount > 0
  }
  const db = local()
  const before = (db[name] || []).length
  db[name] = (db[name] || []).filter((doc) => doc.id !== id)
  persist()
  return db[name].length < before
}

export async function getAddons() {
  return mongoReady() ? clone(seedData.addons) : clone(local().addons)
}

export async function getCoupons({ activeOnly = false } = {}) {
  const coupons = await listDocs('coupons')
  return activeOnly ? coupons.filter((coupon) => coupon.active) : coupons
}

export async function findCoupon(code) {
  return findDoc('coupons', 'code', String(code || '').trim().toUpperCase())
}

/* ----------------------------------------------------------------- orders */

export async function createOrder(order) {
  if (mongoReady()) await Order.create(order)
  else {
    local().orders.unshift(order)
    persist()
  }
  return order
}

export async function getOrder(key) {
  const needle = String(key || '').trim()
  if (!needle) return null

  if (mongoReady()) {
    const found = await Order.findOne({
      $or: [{ id: needle }, { orderNo: needle.toUpperCase() }],
    }).lean()
    return found ? clean(found) : null
  }
  const { orders } = local()
  return orders.find((order) => order.id === needle || order.orderNo === needle.toUpperCase()) || null
}

export async function listOrders() {
  if (mongoReady()) {
    const orders = await Order.find({}).sort({ createdAt: -1 }).lean()
    return orders.map(clean)
  }
  const { orders } = local()
  return [...orders].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
}

export async function ordersForCustomer(customerId) {
  const orders = await listOrders()
  return orders.filter((order) => order.customerId === customerId)
}

export async function updateOrder(id, patch) {
  if (mongoReady()) {
    const updated = await Order.findOneAndUpdate({ id }, { $set: patch }, { new: true }).lean()
    return updated ? clean(updated) : null
  }
  const order = local().orders.find((item) => item.id === id)
  if (!order) return null
  Object.assign(order, patch)
  persist()
  return order
}

/* --------------------------------------------------------------- settings */

export async function getSettings() {
  if (mongoReady()) {
    const doc = await Settings.findOne({ id: 'main' }).lean()
    return { ...seedData.settings, ...(doc?.data || {}) }
  }
  return { ...seedData.settings, ...local().settings }
}

export async function updateSettings(patch) {
  const next = { ...(await getSettings()) }

  if (patch.restaurantOpen !== undefined) next.restaurantOpen = Boolean(patch.restaurantOpen)
  if (patch.deliveryFee !== undefined) next.deliveryFee = clampNumber(patch.deliveryFee, 0, 500, 'Delivery fee')
  if (patch.freeDeliveryAbove !== undefined) next.freeDeliveryAbove = clampNumber(patch.freeDeliveryAbove, 0, 100000, 'Free delivery amount')
  if (patch.taxPercent !== undefined) next.taxPercent = clampNumber(patch.taxPercent, 0, 28, 'Tax percent')
  if (patch.minOrder !== undefined) next.minOrder = clampNumber(patch.minOrder, 0, 5000, 'Minimum order')
  for (const key of ['phone', 'address', 'hours', 'announcement', 'email', 'about', 'outlet', 'deliveryRadius']) {
    if (patch[key] !== undefined) next[key] = String(patch[key]).trim().slice(0, 600)
  }

  if (mongoReady()) await Settings.updateOne({ id: 'main' }, { $set: { data: next } }, { upsert: true })
  else {
    local().settings = next
    persist()
  }
  return next
}

function clampNumber(value, min, max, label) {
  const number = Number(value)
  if (!Number.isFinite(number) || number < min || number > max) {
    throw badRequest(`${label} must be between ${min} and ${max}`)
  }
  return number
}

function badRequest(message) {
  const error = new Error(message)
  error.status = 400
  return error
}
