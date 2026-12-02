import mongoose from 'mongoose'

const base = { versionKey: false, strict: false }

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    categoryId: { type: String, required: true, index: true },
    price: { type: Number, required: true },
    description: String,
    veg: Boolean,
    image: String,
    available: Boolean,
    featured: Boolean,
    order: Number,
    rating: Number,
    reviews: Number,
    discount: Number,
    tags: [String],
    spice: Number,
    sizes: { type: [mongoose.Schema.Types.Mixed], default: [] },
    prepTime: Number,
    calories: Number,
  },
  base
)

const categorySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    tagline: String,
    image: String,
    order: Number,
    icon: String,
  },
  base
)

const orderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    orderNo: { type: String, required: true, unique: true, index: true },
    items: { type: [mongoose.Schema.Types.Mixed], default: [] },
    subtotal: Number,
    discount: Number,
    coupon: { type: mongoose.Schema.Types.Mixed, default: null },
    deliveryFee: Number,
    tax: Number,
    total: Number,
    customer: { type: mongoose.Schema.Types.Mixed, default: {} },
    address: { type: mongoose.Schema.Types.Mixed, default: null },
    outletId: String,
    type: String,
    slot: String,
    instructions: String,
    partner: { type: mongoose.Schema.Types.Mixed, default: null },
    paymentMethod: String,
    paymentStatus: String,
    paymentRef: String,
    status: String,
    note: String,
    timeline: { type: [mongoose.Schema.Types.Mixed], default: [] },
    createdAt: String,
  },
  base
)

const settingsSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, default: 'main' },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  base
)

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: String,
    email: { type: String, index: true },
    phone: String,
    passwordHash: String,
    blocked: Boolean,
    addresses: { type: [mongoose.Schema.Types.Mixed], default: [] },
    wishlist: { type: [String], default: [] },
    createdAt: String,
  },
  base
)

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    type: String,
    value: Number,
    maxDiscount: Number,
    minOrder: Number,
    active: Boolean,
    expiresAt: String,
    description: String,
  },
  base
)

const outletSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: String,
    area: String,
    image: String,
    rating: Number,
    reviews: Number,
    deliveryTime: String,
    deliveryFee: Number,
    cuisines: [String],
    offer: String,
    open: Boolean,
    address: String,
    phone: String,
    hours: String,
  },
  base
)

const partnerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: String,
    email: { type: String, index: true },
    phone: String,
    passwordHash: String,
    vehicle: String,
    rating: Number,
    status: String,
  },
  base
)

const reviewSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    productId: { type: String, index: true },
    name: String,
    rating: Number,
    comment: String,
    at: String,
  },
  base
)

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema)
export const Category = mongoose.models.Category || mongoose.model('Category', categorySchema)
export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema)
export const Settings = mongoose.models.Settings || mongoose.model('Settings', settingsSchema)
export const User = mongoose.models.User || mongoose.model('User', userSchema)
export const Coupon = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema)
export const Outlet = mongoose.models.Outlet || mongoose.model('Outlet', outletSchema)
export const Partner = mongoose.models.Partner || mongoose.model('Partner', partnerSchema)
export const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema)
